#include "game_sessions.h"
#include "../dsa/searching.h"
#include "../utils/crypto.h"
#include "../utils/json.h"
#include <math.h>
#include <stdio.h>
#include <string.h>

#define MAX_SEARCH_ITEMS 128

typedef struct {
    bool active;
    char session_id[SESSION_ID_LEN];
    char level[16];
    int score;
    int ops;
    int stars;
    bool completed;
    time_t last_used;
} SearchingSession;

static SearchingSession g_sessions[MAX_GAME_SESSIONS];

void searching_games_init(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

void searching_games_cleanup(time_t ttl_seconds) {
    time_t now = time(NULL);
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active && (now - g_sessions[i].last_used) > ttl_seconds) {
            g_sessions[i].active = false;
        }
    }
}

void searching_games_destroy_all(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

static SearchingSession *find_or_create_session(const char *requested_id, const char *level) {
    if (requested_id && requested_id[0] != '\0') {
        for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
            if (g_sessions[i].active && strcmp(g_sessions[i].session_id, requested_id) == 0) {
                g_sessions[i].last_used = time(NULL);
                return &g_sessions[i];
            }
        }
    }
    int slot = -1;
    time_t oldest = 0;
    int oldest_idx = 0;
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (!g_sessions[i].active) {
            slot = i;
            break;
        }
        if (i == 0 || g_sessions[i].last_used < oldest) {
            oldest = g_sessions[i].last_used;
            oldest_idx = i;
        }
    }
    if (slot < 0) slot = oldest_idx;
    SearchingSession *ss = &g_sessions[slot];
    memset(ss, 0, sizeof(*ss));
    ss->active = true;
    if (requested_id && requested_id[0] != '\0' && strlen(requested_id) < SESSION_ID_LEN) {
        snprintf(ss->session_id, sizeof(ss->session_id), "%s", requested_id);
    } else {
        crypto_generate_token(ss->session_id, sizeof(ss->session_id), 16);
    }
    snprintf(ss->level, sizeof(ss->level), "%s",
             (level && (strcmp(level, "medium") == 0 || strcmp(level, "hard") == 0)) ? level : "easy");
    ss->last_used = time(NULL);
    return ss;
}

static int ceil_log2(int n) {
    if (n <= 1) return 1;
    int k = 0;
    int p = 1;
    while (p < n) {
        p <<= 1;
        k++;
    }
    return k;
}

cJSON *searching_game_execute(const cJSON *req, int *out_http_status) {
    *out_http_status = 200;
    const char *alg = json_get_string(req, "algorithm", NULL);
    if (!alg) {
        *out_http_status = 400;
        return json_error_object("invalid_request",
                                 "Field 'algorithm' is required (linear or binary).");
    }
    int input[MAX_SEARCH_ITEMS];
    int n = json_get_int_array(req, "array", input, MAX_SEARCH_ITEMS);
    if (n == -2) {
        *out_http_status = 400;
        return json_error_object("array_too_large", "Array exceeds maximum supported size (128).");
    }
    if (n < 0) {
        *out_http_status = 400;
        return json_error_object("invalid_array", "Field 'array' must be an array of integers.");
    }
    int target = 0;
    if (!json_get_int(req, "target", &target)) {
        *out_http_status = 400;
        return json_error_object("invalid_target", "Field 'target' must be an integer.");
    }

    SearchTrace trace;
    search_trace_init(&trace);
    SearchResult res = search_execute(alg, input, n, target, &trace);

    if (res.status == SEARCH_ERR_UNKNOWN_ALG) {
        search_trace_free(&trace);
        *out_http_status = 400;
        return json_error_object("unknown_algorithm",
                                 "Supported algorithms: linear, binary.");
    }
    if (res.status == SEARCH_ERR_NOT_SORTED) {
        search_trace_free(&trace);
        *out_http_status = 400;
        return json_error_object("array_not_sorted",
                                 "Binary search requires a sorted array in ascending order.");
    }

    const char *sid = json_get_string(req, "session_id", NULL);
    const char *level = json_get_string(req, "level", "easy");
    SearchingSession *ss = find_or_create_session(sid, level);

    int log_bound = ceil_log2(n) + 1;
    int stars = (res.comparisons <= log_bound) ? 3 : (res.comparisons <= (n + 1) / 2 ? 2 : 1);
    ss->ops = res.comparisons;
    ss->stars = stars;
    ss->score = 40 + stars * 20;
    ss->completed = true;

    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", true);
    cJSON_AddStringToObject(root, "session_id", ss->session_id);
    cJSON_AddStringToObject(root, "algorithm", alg);
    cJSON_AddNumberToObject(root, "target", target);
    cJSON_AddBoolToObject(root, "found", res.found);
    cJSON_AddNumberToObject(root, "index", res.index);
    cJSON_AddNumberToObject(root, "comparisons", res.comparisons);
    cJSON_AddBoolToObject(root, "is_sorted", search_is_sorted(input, n));
    cJSON_AddNumberToObject(root, "stars", stars);

    cJSON *steps_arr = cJSON_CreateArray();
    for (int i = 0; i < trace.count; i++) {
        const SearchStep *sp = &trace.steps[i];
        cJSON *o = cJSON_CreateObject();
        cJSON_AddStringToObject(o, "type", sp->type);
        cJSON_AddNumberToObject(o, "line", sp->line);
        cJSON_AddNumberToObject(o, "cur", sp->cur);
        cJSON_AddNumberToObject(o, "low", sp->low);
        cJSON_AddNumberToObject(o, "mid", sp->mid);
        cJSON_AddNumberToObject(o, "high", sp->high);
        cJSON_AddNumberToObject(o, "elim_from", sp->elim_from);
        cJSON_AddNumberToObject(o, "elim_to", sp->elim_to);
        cJSON_AddStringToObject(o, "message", sp->message);
        cJSON_AddItemToArray(steps_arr, o);
    }
    cJSON_AddItemToObject(root, "steps", steps_arr);
    search_trace_free(&trace);
    return root;
}

bool searching_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                              int *out_stars, bool *out_completed, char *out_level, size_t level_sz) {
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active && strcmp(g_sessions[i].session_id, session_id) == 0) {
            if (out_score) *out_score = g_sessions[i].score;
            if (out_ops) *out_ops = g_sessions[i].ops;
            if (out_stars) *out_stars = g_sessions[i].stars;
            if (out_completed) *out_completed = g_sessions[i].completed;
            if (out_level && level_sz > 0) snprintf(out_level, level_sz, "%s", g_sessions[i].level);
            return true;
        }
    }
    return false;
}
