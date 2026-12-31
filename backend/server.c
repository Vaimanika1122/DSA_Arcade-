#include "server.h"
#include "database/db.h"
#include "games/game_sessions.h"
#include "include/mongoose.h"
#include "utils/json.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

#define MAX_BODY_BYTES (256 * 1024)

static volatile int g_running = 1;
static ServerConfig g_cfg;
static time_t g_last_cleanup = 0;

void server_request_stop(void) {
    g_running = 0;
}

static void send_json(struct mg_connection *c, int status, cJSON *payload) {
    char *body = json_stringify_and_free(payload);
    if (!body) {
        mg_http_reply(c, 500,
                      "Content-Type: application/json\r\nAccess-Control-Allow-Origin: *\r\n",
                      "{\"ok\":false,\"error\":\"serialization_error\"}\n");
        return;
    }
    char headers[512];
    snprintf(headers, sizeof(headers),
             "Content-Type: application/json; charset=utf-8\r\n"
             "Access-Control-Allow-Origin: %s\r\n"
             "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
             "Access-Control-Allow-Headers: Content-Type, Authorization\r\n",
             g_cfg.allowed_origin[0] ? g_cfg.allowed_origin : "*");
    mg_http_reply(c, status, headers, "%s", body);
    free(body);
}

static void send_cors_preflight(struct mg_connection *c) {
    char headers[512];
    snprintf(headers, sizeof(headers),
             "Access-Control-Allow-Origin: %s\r\n"
             "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
             "Access-Control-Allow-Headers: Content-Type, Authorization\r\n"
             "Access-Control-Max-Age: 86400\r\n",
             g_cfg.allowed_origin[0] ? g_cfg.allowed_origin : "*");
    mg_http_reply(c, 204, headers, "");
}

static bool method_is(const struct mg_http_message *hm, const char *method) {
    size_t len = strlen(method);
    return hm->method.len == len && memcmp(hm->method.buf, method, len) == 0;
}

static bool uri_is(const struct mg_http_message *hm, const char *uri) {
    size_t len = strlen(uri);
    return hm->uri.len == len && memcmp(hm->uri.buf, uri, len) == 0;
}

static bool uri_starts_with(const struct mg_http_message *hm, const char *prefix) {
    size_t len = strlen(prefix);
    return hm->uri.len >= len && memcmp(hm->uri.buf, prefix, len) == 0;
}

static cJSON *parse_req_json(struct mg_connection *c, const struct mg_http_message *hm) {
    if (hm->body.len > MAX_BODY_BYTES) {
        send_json(c, 413, json_error_object("payload_too_large", "Request body exceeds 256 KB limit."));
        return NULL;
    }
    cJSON *req = json_parse_body(hm->body.buf, hm->body.len);
    if (!req || !cJSON_IsObject(req)) {
        if (req) cJSON_Delete(req);
        send_json(c, 400, json_error_object("invalid_json", "Request body must be a valid JSON object."));
        return NULL;
    }
    return req;
}

static void handle_health(struct mg_connection *c) {
    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", true);
    cJSON_AddStringToObject(root, "status", "up");
    cJSON_AddStringToObject(root, "backend", "DSA Arcade C Server");
    cJSON_AddBoolToObject(root, "database", db_is_open());
    cJSON_AddNumberToObject(root, "timestamp", (double)time(NULL));
    send_json(c, 200, root);
}

static void handle_games_list(struct mg_connection *c) {
    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", true);
    cJSON *games = cJSON_CreateArray();

    static const struct {
        const char *id;
        const char *title;
        const char *topic;
        const char *endpoint;
    } info[] = {
        {"stack", "Ball Sort", "Stack (Array, LIFO)", "/api/games/stack/operation"},
        {"queue", "Sushi Rush", "Circular Queue (FIFO)", "/api/games/queue/operation"},
        {"linked-list", "Train Station Panic", "Singly Linked List", "/api/games/linked-list/operation"},
        {"sorting", "Candy Factory", "Bubble, Selection, Insertion, Merge Sort", "/api/games/sorting/execute"},
        {"searching", "Find the Imposter", "Linear & Binary Search", "/api/games/searching/execute"},
        {"maze", "Memory Maze", "Binary Trees, DFS & Backtracking", "/api/games/maze/operation"},
        {"runner", "DSA Runner", "Binary Search & Bubble Sort Decision Gates", "/api/games/runner/operation"}
    };
    for (size_t i = 0; i < sizeof(info) / sizeof(info[0]); i++) {
        cJSON *g = cJSON_CreateObject();
        cJSON_AddStringToObject(g, "id", info[i].id);
        cJSON_AddStringToObject(g, "title", info[i].title);
        cJSON_AddStringToObject(g, "dsa", info[i].topic);
        cJSON_AddStringToObject(g, "endpoint", info[i].endpoint);
        cJSON_AddItemToArray(games, g);
    }
    cJSON_AddItemToObject(root, "games", games);
    send_json(c, 200, root);
}

static void handle_auth_register(struct mg_connection *c, const struct mg_http_message *hm) {
    cJSON *req = parse_req_json(c, hm);
    if (!req) return;
    const char *username = json_get_string(req, "username", NULL);
    const char *password = json_get_string(req, "password", NULL);
    if (!username || !password || strlen(username) < 2 || strlen(username) > 40 || strlen(password) < 4) {
        cJSON_Delete(req);
        send_json(c, 400, json_error_object("invalid_credentials",
                                            "Username must be 2-40 chars and password at least 4 chars."));
        return;
    }
    int uid = 0;
    int rc = db_create_user(username, password, &uid);
    if (rc == DB_ERR_EXISTS) {
        cJSON_Delete(req);
        send_json(c, 409, json_error_object("username_taken", "That username is already registered."));
        return;
    }
    if (rc != DB_OK) {
        cJSON_Delete(req);
        send_json(c, 500, json_error_object("db_error", "Failed to create user."));
        return;
    }
    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", true);
    cJSON_AddNumberToObject(root, "user_id", uid);
    cJSON_AddStringToObject(root, "username", username);
    cJSON_Delete(req);
    send_json(c, 201, root);
}

static void handle_auth_login(struct mg_connection *c, const struct mg_http_message *hm) {
    cJSON *req = parse_req_json(c, hm);
    if (!req) return;
    const char *username = json_get_string(req, "username", NULL);
    const char *password = json_get_string(req, "password", NULL);
    int uid = 0;
    char uname[64];
    int rc = db_authenticate_user(username, password, &uid, uname, sizeof(uname));
    cJSON_Delete(req);
    if (rc != DB_OK) {
        send_json(c, 401, json_error_object("invalid_login", "Invalid username or password."));
        return;
    }
    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", true);
    cJSON_AddNumberToObject(root, "user_id", uid);
    cJSON_AddStringToObject(root, "username", uname);
    send_json(c, 200, root);
}

static void handle_scores_post(struct mg_connection *c, const struct mg_http_message *hm) {
    cJSON *req = parse_req_json(c, hm);
    if (!req) return;

    const char *game_name_raw = json_get_string(req, "game_name", NULL);
    const char *session_id_raw = json_get_string(req, "session_id", NULL);
    if (!game_name_raw || !session_id_raw) {
        cJSON_Delete(req);
        send_json(c, 400, json_error_object("invalid_request",
                                            "Fields 'game_name' and 'session_id' are required for server-side validation."));
        return;
    }

    char game_name[32];
    char session_id[SESSION_ID_LEN];
    snprintf(game_name, sizeof(game_name), "%s", game_name_raw);
    snprintf(session_id, sizeof(session_id), "%s", session_id_raw);

    int user_id = 0;
    if (!json_get_int(req, "user_id", &user_id) || user_id <= 0) {
        if (db_get_or_create_guest(&user_id) != DB_OK) {
            cJSON_Delete(req);
            send_json(c, 500, json_error_object("db_error", "Failed to resolve player account."));
            return;
        }
    }
    cJSON_Delete(req);

    /* Validate score against the REAL server-side C game session */
    int server_score = 0, server_ops = 0, server_stars = 0;
    bool completed = false;
    char level[16] = "easy";
    bool found = false;

    if (strcmp(game_name, "stack") == 0) {
        found = stack_game_get_stats(session_id, &server_score, &server_ops, &server_stars, &completed, level, sizeof(level));
    } else if (strcmp(game_name, "queue") == 0) {
        found = queue_game_get_stats(session_id, &server_score, &server_ops, &server_stars, &completed, level, sizeof(level));
    } else if (strcmp(game_name, "linked-list") == 0) {
        found = ll_game_get_stats(session_id, &server_score, &server_ops, &server_stars, &completed, level, sizeof(level));
    } else if (strcmp(game_name, "sorting") == 0) {
        found = sorting_game_get_stats(session_id, &server_score, &server_ops, &server_stars, &completed, level, sizeof(level));
    } else if (strcmp(game_name, "searching") == 0) {
        found = searching_game_get_stats(session_id, &server_score, &server_ops, &server_stars, &completed, level, sizeof(level));
    } else if (strcmp(game_name, "maze") == 0) {
        found = maze_game_get_stats(session_id, &server_score, &server_ops, &server_stars, &completed, level, sizeof(level));
    } else if (strcmp(game_name, "runner") == 0) {
        found = runner_game_get_stats(session_id, &server_score, &server_ops, &server_stars, &completed, level, sizeof(level));
    } else {
        send_json(c, 400, json_error_object("invalid_game", "Unknown game_name."));
        return;
    }

    if (!found) {
        send_json(c, 404, json_error_object("session_not_found",
                                            "No active server-side session matches that session_id."));
        return;
    }

    int db_session_id = 0;
    int rc = db_record_game_score(user_id, game_name, level, server_score, server_ops, completed, &db_session_id);
    if (rc == DB_ERR_NOT_FOUND) {
        send_json(c, 404, json_error_object("user_not_found", "Specified user_id does not exist."));
        return;
    }
    if (rc != DB_OK) {
        send_json(c, 500, json_error_object("db_error", "Failed to save score to SQLite."));
        return;
    }

    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", true);
    cJSON_AddNumberToObject(root, "user_id", user_id);
    cJSON_AddNumberToObject(root, "game_session_id", db_session_id);
    cJSON_AddStringToObject(root, "game_name", game_name);
    cJSON_AddStringToObject(root, "level", level);
    cJSON_AddNumberToObject(root, "validated_score", server_score);
    cJSON_AddNumberToObject(root, "operations_completed", server_ops);
    cJSON_AddNumberToObject(root, "stars", server_stars);
    cJSON_AddBoolToObject(root, "completed", completed);
    send_json(c, 201, root);
}

static void handle_leaderboard(struct mg_connection *c, const struct mg_http_message *hm) {
    char game[32] = {0};
    char limit_buf[16] = {0};
    int limit = 20;
    mg_http_get_var(&hm->query, "game", game, sizeof(game));
    if (mg_http_get_var(&hm->query, "limit", limit_buf, sizeof(limit_buf)) > 0) {
        limit = atoi(limit_buf);
    }
    send_json(c, 200, db_get_leaderboard(game, limit));
}

static void handle_progress_get(struct mg_connection *c, const struct mg_http_message *hm) {
    const char *prefix = "/api/progress/";
    size_t plen = strlen(prefix);
    if (hm->uri.len <= plen) {
        send_json(c, 400, json_error_object("invalid_user_id", "Missing user_id in path."));
        return;
    }
    char id_buf[32];
    size_t copy_len = hm->uri.len - plen;
    if (copy_len >= sizeof(id_buf)) copy_len = sizeof(id_buf) - 1;
    memcpy(id_buf, hm->uri.buf + plen, copy_len);
    id_buf[copy_len] = '\0';

    int uid = atoi(id_buf);
    if (uid <= 0) {
        send_json(c, 400, json_error_object("invalid_user_id", "user_id must be a positive integer."));
        return;
    }
    cJSON *res = db_get_user_progress(uid);
    if (!res) {
        send_json(c, 404, json_error_object("user_not_found", "No player found with that user_id."));
        return;
    }
    send_json(c, 200, res);
}

static void handle_progress_sync(struct mg_connection *c, const struct mg_http_message *hm) {
    cJSON *req = parse_req_json(c, hm);
    if (!req) return;
    int uid = 0;
    if (!json_get_int(req, "user_id", &uid) || uid <= 0) {
        if (db_get_or_create_guest(&uid) != DB_OK) {
            cJSON_Delete(req);
            send_json(c, 500, json_error_object("db_error", "Unable to resolve guest user."));
            return;
        }
    }
    const cJSON *profile = cJSON_GetObjectItemCaseSensitive(req, "profile");
    if (!profile || !cJSON_IsObject(profile)) {
        cJSON_Delete(req);
        send_json(c, 400, json_error_object("invalid_profile", "Field 'profile' must be a JSON object."));
        return;
    }
    int rc = db_sync_local_progress(uid, profile);
    cJSON_Delete(req);
    if (rc != DB_OK) {
        send_json(c, 500, json_error_object("sync_failed", "Failed to migrate localStorage progress."));
        return;
    }
    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", true);
    cJSON_AddNumberToObject(root, "user_id", uid);
    cJSON_AddStringToObject(root, "message", "Local progress synchronized to SQLite.");
    send_json(c, 200, root);
}

static void ev_handler(struct mg_connection *c, int ev, void *ev_data) {
    if (ev != MG_EV_HTTP_MSG) return;
    struct mg_http_message *hm = (struct mg_http_message *)ev_data;

    if (method_is(hm, "OPTIONS")) {
        send_cors_preflight(c);
        return;
    }

    if (method_is(hm, "GET") && uri_is(hm, "/api/health")) {
        handle_health(c);
        return;
    }
    if (method_is(hm, "GET") && uri_is(hm, "/api/games")) {
        handle_games_list(c);
        return;
    }
    if (method_is(hm, "POST") && uri_is(hm, "/api/games/stack/operation")) {
        cJSON *req = parse_req_json(c, hm);
        if (!req) return;
        int status = 200;
        cJSON *res = stack_game_handle_op(req, &status);
        cJSON_Delete(req);
        send_json(c, status, res);
        return;
    }
    if (method_is(hm, "POST") && uri_is(hm, "/api/games/queue/operation")) {
        cJSON *req = parse_req_json(c, hm);
        if (!req) return;
        int status = 200;
        cJSON *res = queue_game_handle_op(req, &status);
        cJSON_Delete(req);
        send_json(c, status, res);
        return;
    }
    if (method_is(hm, "POST") && uri_is(hm, "/api/games/linked-list/operation")) {
        cJSON *req = parse_req_json(c, hm);
        if (!req) return;
        int status = 200;
        cJSON *res = ll_game_handle_op(req, &status);
        cJSON_Delete(req);
        send_json(c, status, res);
        return;
    }
    if (method_is(hm, "POST") && uri_is(hm, "/api/games/sorting/execute")) {
        cJSON *req = parse_req_json(c, hm);
        if (!req) return;
        int status = 200;
        cJSON *res = sorting_game_execute(req, &status);
        cJSON_Delete(req);
        send_json(c, status, res);
        return;
    }
    if (method_is(hm, "POST") && uri_is(hm, "/api/games/searching/execute")) {
        cJSON *req = parse_req_json(c, hm);
        if (!req) return;
        int status = 200;
        cJSON *res = searching_game_execute(req, &status);
        cJSON_Delete(req);
        send_json(c, status, res);
        return;
    }
    if (method_is(hm, "POST") && uri_is(hm, "/api/games/maze/operation")) {
        cJSON *req = parse_req_json(c, hm);
        if (!req) return;
        int status = 200;
        cJSON *res = maze_game_handle_op(req, &status);
        cJSON_Delete(req);
        send_json(c, status, res);
        return;
    }
    if (method_is(hm, "POST") && uri_is(hm, "/api/games/runner/operation")) {
        cJSON *req = parse_req_json(c, hm);
        if (!req) return;
        int status = 200;
        cJSON *res = runner_game_handle_op(req, &status);
        cJSON_Delete(req);
        send_json(c, status, res);
        return;
    }
    if (method_is(hm, "POST") && uri_is(hm, "/api/scores")) {
        handle_scores_post(c, hm);
        return;
    }
    if (method_is(hm, "GET") && uri_is(hm, "/api/leaderboard")) {
        handle_leaderboard(c, hm);
        return;
    }
    if (method_is(hm, "GET") && uri_starts_with(hm, "/api/progress/")) {
        handle_progress_get(c, hm);
        return;
    }
    if (method_is(hm, "POST") && uri_is(hm, "/api/progress/sync")) {
        handle_progress_sync(c, hm);
        return;
    }
    if (method_is(hm, "POST") && uri_is(hm, "/api/auth/register")) {
        handle_auth_register(c, hm);
        return;
    }
    if (method_is(hm, "POST") && uri_is(hm, "/api/auth/login")) {
        handle_auth_login(c, hm);
        return;
    }

    send_json(c, 404, json_error_object("not_found", "API endpoint not found."));
}

int server_start(const ServerConfig *cfg) {
    if (!cfg) return 1;
    g_cfg = *cfg;
    g_running = 1;
    g_last_cleanup = time(NULL);

    stack_games_init();
    queue_games_init();
    ll_games_init();
    sorting_games_init();
    searching_games_init();
    maze_games_init();
    runner_games_init();

    if (db_init(g_cfg.db_path) != DB_OK) {
        fprintf(stderr, "[SERVER] Database initialization failed.\n");
        return 1;
    }

    struct mg_mgr mgr;
    mg_mgr_init(&mgr);

    char addr[64];
    snprintf(addr, sizeof(addr), "http://127.0.0.1:%d", g_cfg.port);
    if (!mg_http_listen(&mgr, addr, ev_handler, NULL)) {
        fprintf(stderr, "[SERVER] Failed to bind %s\n", addr);
        mg_mgr_free(&mgr);
        db_close();
        return 1;
    }

    printf("==================================================\n");
    printf(" DSA Arcade C Backend running on %s\n", addr);
    printf(" SQLite DB: %s\n", g_cfg.db_path);
    printf(" Press Ctrl+C to stop.\n");
    printf("==================================================\n");
    fflush(stdout);

    while (g_running) {
        mg_mgr_poll(&mgr, 100);
        time_t now = time(NULL);
        if (now - g_last_cleanup >= 60) {
            time_t ttl = g_cfg.session_ttl_seconds > 0 ? g_cfg.session_ttl_seconds : 3600;
            stack_games_cleanup(ttl);
            queue_games_cleanup(ttl);
            ll_games_cleanup(ttl);
            sorting_games_cleanup(ttl);
            searching_games_cleanup(ttl);
            maze_games_cleanup(ttl);
            runner_games_cleanup(ttl);
            g_last_cleanup = now;
        }
    }

    printf("[SERVER] Shutting down...\n");
    mg_mgr_free(&mgr);
    ll_games_destroy_all();
    stack_games_destroy_all();
    queue_games_destroy_all();
    sorting_games_destroy_all();
    searching_games_destroy_all();
    maze_games_destroy_all();
    runner_games_destroy_all();
    db_close();
    return 0;
}
