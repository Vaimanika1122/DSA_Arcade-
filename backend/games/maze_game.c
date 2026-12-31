#include "game_sessions.h"
#include "../dsa/maze.h"
#include "../utils/crypto.h"
#include "../utils/json.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    bool active;
    char session_id[SESSION_ID_LEN];
    char level[16];
    Maze maze;
    MazeCoord trail[MAZE_MAX_CELLS];
    int trail_len;
    int cleared;
    int mistakes;
    int score;
    int ops;
    int stars;
    bool completed;
    unsigned int seed_counter;
    time_t last_used;
} MazeSession;

static MazeSession g_sessions[MAX_GAME_SESSIONS];

static int size_for_cleared(int cleared) {
    if (cleared < 2) return 6;
    if (cleared < 4) return 7;
    if (cleared < 6) return 8;
    return 9;
}

static unsigned int make_seed(unsigned int salt) {
    unsigned char buf[4] = {0, 0, 0, 0};
    if (crypto_random_bytes(buf, sizeof(buf)) == 0) {
        return ((unsigned int)buf[0] << 24) |
               ((unsigned int)buf[1] << 16) |
               ((unsigned int)buf[2] << 8) |
               ((unsigned int)buf[3]) ^ salt;
    }
    return (unsigned int)time(NULL) ^ (salt * 2654435761u);
}

void maze_games_init(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

void maze_games_cleanup(time_t ttl_seconds) {
    time_t now = time(NULL);
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active && (now - g_sessions[i].last_used) > ttl_seconds) {
            g_sessions[i].active = false;
        }
    }
}

void maze_games_destroy_all(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

static MazeSession *find_session(const char *session_id) {
    if (!session_id || session_id[0] == '\0') {
        return NULL;
    }
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active && strcmp(g_sessions[i].session_id, session_id) == 0) {
            g_sessions[i].last_used = time(NULL);
            return &g_sessions[i];
        }
    }
    return NULL;
}

static MazeSession *create_session(const char *requested_id) {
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

    MazeSession *ms = &g_sessions[slot];
    memset(ms, 0, sizeof(*ms));
    ms->active = true;
    if (requested_id && requested_id[0] != '\0' && strlen(requested_id) < SESSION_ID_LEN) {
        snprintf(ms->session_id, sizeof(ms->session_id), "%s", requested_id);
    } else {
        crypto_generate_token(ms->session_id, sizeof(ms->session_id), 16);
    }
    snprintf(ms->level, sizeof(ms->level), "%s", "play");
    ms->seed_counter = 1u;
    ms->last_used = time(NULL);
    return ms;
}

static void reset_trail(MazeSession *ms) {
    ms->trail[0].r = 0;
    ms->trail[0].c = 0;
    ms->trail_len = 1;
}

static cJSON *build_maze_json(const Maze *m) {
    cJSON *obj = cJSON_CreateObject();
    cJSON_AddNumberToObject(obj, "rows", m->rows);
    cJSON_AddNumberToObject(obj, "cols", m->cols);
    cJSON_AddNumberToObject(obj, "forks", m->forks);
    cJSON_AddNumberToObject(obj, "dead_ends", m->dead_ends);
    cJSON_AddNumberToObject(obj, "path_len", m->path_len);

    cJSON *path = cJSON_CreateArray();
    for (int i = 0; i < m->path_len; i++) {
        cJSON *pt = cJSON_CreateObject();
        cJSON_AddNumberToObject(pt, "r", m->path[i].r);
        cJSON_AddNumberToObject(pt, "c", m->path[i].c);
        cJSON_AddItemToArray(path, pt);
    }
    cJSON_AddItemToObject(obj, "path", path);

    /* Export dead-end mask so the frontend can classify wrong steps consistently */
    cJSON *dead_ends = cJSON_CreateArray();
    for (int r = 0; r < m->rows; r++) {
        for (int c = 0; c < m->cols; c++) {
            if (maze_is_dead_end(m, r, c)) {
                cJSON *pt = cJSON_CreateObject();
                cJSON_AddNumberToObject(pt, "r", r);
                cJSON_AddNumberToObject(pt, "c", c);
                cJSON_AddItemToArray(dead_ends, pt);
            }
        }
    }
    cJSON_AddItemToObject(obj, "dead_end_cells", dead_ends);
    return obj;
}

static int compute_score(int cleared, int mistakes) {
    int s = cleared * 250 - mistakes * 25;
    return s > 0 ? s : 0;
}

cJSON *maze_game_handle_op(const cJSON *req, int *out_http_status) {
    *out_http_status = 200;
    const char *op = json_get_string(req, "operation", NULL);
    const char *sid = json_get_string(req, "session_id", NULL);

    if (!op) {
        *out_http_status = 400;
        return json_error_object("invalid_request", "Field 'operation' is required.");
    }

    if (strcmp(op, "init") == 0) {
        MazeSession *ms = create_session(sid);
        int sz = size_for_cleared(0);
        maze_generate(&ms->maze, sz, sz, make_seed(ms->seed_counter++));
        reset_trail(ms);

        cJSON *root = cJSON_CreateObject();
        cJSON_AddBoolToObject(root, "ok", true);
        cJSON_AddStringToObject(root, "session_id", ms->session_id);
        cJSON_AddStringToObject(root, "status", "initialized");
        cJSON_AddItemToObject(root, "maze", build_maze_json(&ms->maze));
        cJSON_AddNumberToObject(root, "cleared", ms->cleared);
        cJSON_AddNumberToObject(root, "mistakes", ms->mistakes);
        cJSON_AddNumberToObject(root, "score", ms->score);
        cJSON_AddNumberToObject(root, "op_count", ms->ops);
        return root;
    }

    MazeSession *ms = find_session(sid);
    if (!ms) {
        *out_http_status = 404;
        return json_error_object("session_not_found", "Unknown or expired maze session_id.");
    }

    if (strcmp(op, "new_maze") == 0) {
        int sz = size_for_cleared(ms->cleared);
        maze_generate(&ms->maze, sz, sz, make_seed(ms->seed_counter++));
        reset_trail(ms);

        cJSON *root = cJSON_CreateObject();
        cJSON_AddBoolToObject(root, "ok", true);
        cJSON_AddStringToObject(root, "session_id", ms->session_id);
        cJSON_AddStringToObject(root, "status", "new_maze");
        cJSON_AddItemToObject(root, "maze", build_maze_json(&ms->maze));
        cJSON_AddNumberToObject(root, "cleared", ms->cleared);
        cJSON_AddNumberToObject(root, "mistakes", ms->mistakes);
        cJSON_AddNumberToObject(root, "score", ms->score);
        cJSON_AddNumberToObject(root, "op_count", ms->ops);
        return root;
    }

    if (strcmp(op, "move") == 0) {
        int dir = -1;
        if (!json_get_int(req, "dir", &dir) || dir < 0 || dir > 3) {
            *out_http_status = 400;
            return json_error_object("invalid_dir", "Field 'dir' must be 0 (N), 1 (E), 2 (S), or 3 (W).");
        }
        static const int DR[4] = {-1, 0, 1, 0};
        static const int DC[4] = {0, 1, 0, -1};
        int cur_r = ms->trail[ms->trail_len - 1].r;
        int cur_c = ms->trail[ms->trail_len - 1].c;
        int prev_r = (ms->trail_len >= 2) ? ms->trail[ms->trail_len - 2].r : -1;
        int prev_c = (ms->trail_len >= 2) ? ms->trail[ms->trail_len - 2].c : -1;
        int nr = cur_r + DR[dir];
        int nc = cur_c + DC[dir];

        ms->ops++;
        int result = maze_validate_move(&ms->maze, ms->trail_len, prev_r, prev_c, nr, nc);
        const char *status_str = "wrong_turn";
        int penalty = 0;
        bool generate_next = false;

        if (result == MAZE_MOVE_CORRECT) {
            ms->trail[ms->trail_len].r = nr;
            ms->trail[ms->trail_len].c = nc;
            ms->trail_len++;
            status_str = "correct";
        } else if (result == MAZE_MOVE_BACKTRACK) {
            ms->trail_len--;
            status_str = "backtrack";
        } else if (result == MAZE_MOVE_GOAL) {
            ms->cleared++;
            ms->score = compute_score(ms->cleared, ms->mistakes);
            status_str = "goal";
            generate_next = true;
            int sz = size_for_cleared(ms->cleared);
            maze_generate(&ms->maze, sz, sz, make_seed(ms->seed_counter++));
            reset_trail(ms);
        } else if (result == MAZE_MOVE_DEAD_END) {
            ms->mistakes++;
            ms->score = compute_score(ms->cleared, ms->mistakes);
            penalty = 3;
            status_str = "dead_end";
        } else if (result == MAZE_MOVE_OUT_OF_BOUNDS) {
            ms->mistakes++;
            ms->score = compute_score(ms->cleared, ms->mistakes);
            penalty = 2;
            status_str = "out_of_bounds";
        } else {
            ms->mistakes++;
            ms->score = compute_score(ms->cleared, ms->mistakes);
            penalty = 2;
            status_str = "wrong_turn";
        }

        cJSON *root = cJSON_CreateObject();
        cJSON_AddBoolToObject(root, "ok", true);
        cJSON_AddStringToObject(root, "session_id", ms->session_id);
        cJSON_AddStringToObject(root, "status", status_str);
        cJSON_AddNumberToObject(root, "penalty", penalty);
        cJSON_AddNumberToObject(root, "player_r", ms->trail[ms->trail_len - 1].r);
        cJSON_AddNumberToObject(root, "player_c", ms->trail[ms->trail_len - 1].c);
        cJSON_AddNumberToObject(root, "trail_len", ms->trail_len);
        cJSON_AddNumberToObject(root, "cleared", ms->cleared);
        cJSON_AddNumberToObject(root, "mistakes", ms->mistakes);
        cJSON_AddNumberToObject(root, "score", ms->score);
        cJSON_AddNumberToObject(root, "op_count", ms->ops);
        if (generate_next) {
            cJSON_AddItemToObject(root, "maze", build_maze_json(&ms->maze));
        }
        return root;
    }

    if (strcmp(op, "complete") == 0) {
        ms->completed = true;
        ms->score = compute_score(ms->cleared, ms->mistakes);
        ms->stars = (ms->cleared >= 4) ? 3 : (ms->cleared >= 2) ? 2 : (ms->cleared >= 1) ? 1 : 0;

        cJSON *root = cJSON_CreateObject();
        cJSON_AddBoolToObject(root, "ok", true);
        cJSON_AddStringToObject(root, "session_id", ms->session_id);
        cJSON_AddStringToObject(root, "status", "completed");
        cJSON_AddNumberToObject(root, "cleared", ms->cleared);
        cJSON_AddNumberToObject(root, "mistakes", ms->mistakes);
        cJSON_AddNumberToObject(root, "score", ms->score);
        cJSON_AddNumberToObject(root, "stars", ms->stars);
        cJSON_AddNumberToObject(root, "op_count", ms->ops);
        return root;
    }

    *out_http_status = 400;
    return json_error_object("unknown_operation", "Unsupported maze operation.");
}

bool maze_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                         int *out_stars, bool *out_completed, char *out_level, size_t level_sz) {
    MazeSession *ms = find_session(session_id);
    if (!ms) return false;
    if (out_score) *out_score = ms->score;
    if (out_ops) *out_ops = ms->ops;
    if (out_stars) *out_stars = ms->stars;
    if (out_completed) *out_completed = ms->completed;
    if (out_level && level_sz > 0) snprintf(out_level, level_sz, "%s", ms->level);
    return true;
}
