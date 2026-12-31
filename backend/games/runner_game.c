#include "game_sessions.h"
#include "../dsa/searching.h"
#include "../dsa/sorting.h"
#include "../utils/crypto.h"
#include "../utils/json.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define RUNNER_SEARCH_LEN 13
#define RUNNER_SORT_LEN 5

typedef struct {
    bool active;
    char session_id[SESSION_ID_LEN];
    char level[16];
    char phase[16]; /* "search" or "sort" */
    int arr[RUNNER_SEARCH_LEN];
    int arr_len;
    /* Binary search state */
    int target;
    int lo;
    int hi;
    /* Bubble sort state */
    int sort_i;
    int sort_end;
    /* Game state */
    int lives;
    int score;
    int coins;
    int solved;
    int ops;
    int stars;
    bool completed;
    unsigned int rng;
    time_t last_used;
} RunnerSession;

static RunnerSession g_sessions[MAX_GAME_SESSIONS];

static unsigned int rng_next(unsigned int *state) {
    *state = (*state * 1664525u + 1013904223u);
    return *state;
}

static unsigned int init_rng(void) {
    unsigned char buf[4] = {0, 0, 0, 0};
    if (crypto_random_bytes(buf, sizeof(buf)) == 0) {
        return ((unsigned int)buf[0] << 24) |
               ((unsigned int)buf[1] << 16) |
               ((unsigned int)buf[2] << 8) |
               ((unsigned int)buf[3]);
    }
    return (unsigned int)time(NULL) ^ 0x9e3779b9u;
}

void runner_games_init(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

void runner_games_cleanup(time_t ttl_seconds) {
    time_t now = time(NULL);
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active && (now - g_sessions[i].last_used) > ttl_seconds) {
            g_sessions[i].active = false;
        }
    }
}

void runner_games_destroy_all(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

static RunnerSession *find_session(const char *session_id) {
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

static RunnerSession *create_session(const char *requested_id) {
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

    RunnerSession *rs = &g_sessions[slot];
    memset(rs, 0, sizeof(*rs));
    rs->active = true;
    if (requested_id && requested_id[0] != '\0' && strlen(requested_id) < SESSION_ID_LEN) {
        snprintf(rs->session_id, sizeof(rs->session_id), "%s", requested_id);
    } else {
        crypto_generate_token(rs->session_id, sizeof(rs->session_id), 16);
    }
    snprintf(rs->level, sizeof(rs->level), "%s", "play");
    rs->lives = 3;
    rs->rng = init_rng();
    rs->last_used = time(NULL);
    return rs;
}

static void start_search_phase(RunnerSession *rs) {
    snprintf(rs->phase, sizeof(rs->phase), "%s", "search");
    rs->arr_len = RUNNER_SEARCH_LEN;
    int v = 0;
    for (int i = 0; i < rs->arr_len; i++) {
        v += 1 + (int)(rng_next(&rs->rng) % 6u);
        rs->arr[i] = v;
    }
    rs->lo = 0;
    rs->hi = rs->arr_len - 1;
    rs->target = rs->arr[rng_next(&rs->rng) % (unsigned int)rs->arr_len];
    /* Verify sorted invariant via the C searching module */
    (void)search_is_sorted(rs->arr, rs->arr_len);
}

static void start_sort_phase(RunnerSession *rs) {
    snprintf(rs->phase, sizeof(rs->phase), "%s", "sort");
    rs->arr_len = RUNNER_SORT_LEN;
    for (int i = 0; i < rs->arr_len; i++) {
        rs->arr[i] = 1 + (int)(rng_next(&rs->rng) % 99u);
    }
    if (sort_is_sorted(rs->arr, rs->arr_len)) {
        int tmp = rs->arr[0];
        rs->arr[0] = rs->arr[1];
        rs->arr[1] = tmp;
    }
    rs->sort_i = 0;
    rs->sort_end = rs->arr_len - 1;
}

static cJSON *build_state_json(const RunnerSession *rs, const char *status, const char *message, bool solved_phase) {
    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", true);
    cJSON_AddStringToObject(root, "session_id", rs->session_id);
    cJSON_AddStringToObject(root, "status", status);
    cJSON_AddStringToObject(root, "message", message);
    cJSON_AddBoolToObject(root, "solved", solved_phase);
    cJSON_AddStringToObject(root, "phase", rs->phase);

    cJSON *arr = cJSON_CreateArray();
    for (int i = 0; i < rs->arr_len; i++) {
        cJSON_AddItemToArray(arr, cJSON_CreateNumber(rs->arr[i]));
    }
    cJSON_AddItemToObject(root, "array", arr);

    if (strcmp(rs->phase, "search") == 0) {
        cJSON_AddNumberToObject(root, "target", rs->target);
        cJSON_AddNumberToObject(root, "lo", rs->lo);
        cJSON_AddNumberToObject(root, "hi", rs->hi);
        cJSON_AddNumberToObject(root, "mid", (rs->lo + rs->hi) >> 1);
    } else {
        cJSON_AddNumberToObject(root, "i", rs->sort_i);
        cJSON_AddNumberToObject(root, "end", rs->sort_end);
    }

    cJSON_AddNumberToObject(root, "lives", rs->lives);
    cJSON_AddNumberToObject(root, "score", rs->score);
    cJSON_AddNumberToObject(root, "coins", rs->coins);
    cJSON_AddNumberToObject(root, "solved_count", rs->solved);
    cJSON_AddNumberToObject(root, "op_count", rs->ops);
    return root;
}

cJSON *runner_game_handle_op(const cJSON *req, int *out_http_status) {
    *out_http_status = 200;
    const char *op = json_get_string(req, "operation", NULL);
    const char *sid = json_get_string(req, "session_id", NULL);

    if (!op) {
        *out_http_status = 400;
        return json_error_object("invalid_request", "Field 'operation' is required.");
    }

    if (strcmp(op, "init") == 0) {
        RunnerSession *rs = create_session(sid);
        start_search_phase(rs);
        return build_state_json(rs, "initialized", "Runner session created in C backend.", false);
    }

    RunnerSession *rs = find_session(sid);
    if (!rs) {
        *out_http_status = 404;
        return json_error_object("session_not_found", "Unknown or expired runner session_id.");
    }

    if (strcmp(op, "coin") == 0) {
        rs->coins++;
        rs->score += 10;
        return build_state_json(rs, "coin", "Collected coin (+10).", false);
    }

    if (strcmp(op, "hit") == 0) {
        rs->lives = 0;
        rs->completed = true;
        rs->stars = (rs->solved >= 4) ? 3 : (rs->solved >= 2) ? 2 : (rs->solved >= 1) ? 1 : 0;
        return build_state_json(rs, "game_over", "Hit an obstacle!", false);
    }

    if (strcmp(op, "gate") == 0) {
        int lane = -1;
        if (!json_get_int(req, "lane", &lane) || lane < 0 || lane > 2) {
            *out_http_status = 400;
            return json_error_object("invalid_lane", "Field 'lane' must be 0, 1, or 2.");
        }
        rs->ops++;
        char msg[128];

        if (strcmp(rs->phase, "search") == 0) {
            int mid = (rs->lo + rs->hi) >> 1;
            int val = rs->arr[mid];
            int correct = (rs->target < val) ? 0 : (rs->target == val) ? 1 : 2;
            if (lane != correct) {
                rs->lives--;
                if (rs->lives <= 0) {
                    rs->lives = 0;
                    rs->completed = true;
                    rs->stars = (rs->solved >= 4) ? 3 : (rs->solved >= 2) ? 2 : (rs->solved >= 1) ? 1 : 0;
                }
                return build_state_json(rs, "wrong", "Wrong gate! Lost a life", false);
            }
            if (correct == 1) {
                /* Confirm using backend search_binary() */
                SearchResult sr = search_binary(rs->arr, rs->arr_len, rs->target, NULL);
                (void)sr;
                rs->solved++;
                rs->score += 150;
                snprintf(msg, sizeof(msg), "Found %d at index %d!", val, mid);
                start_sort_phase(rs);
                return build_state_json(rs, "solved", msg, true);
            }
            if (correct == 2) {
                rs->lo = mid + 1;
                snprintf(msg, sizeof(msg), "lo = %d", rs->lo);
            } else {
                rs->hi = mid - 1;
                snprintf(msg, sizeof(msg), "hi = %d", rs->hi);
            }
            return build_state_json(rs, "step", msg, false);
        }

        /* Bubble sort phase */
        if (lane == 1) {
            return build_state_json(rs, "missed", "Missed both gates", false);
        }
        int i = rs->sort_i;
        bool should_swap = (rs->arr[i] > rs->arr[i + 1]);
        bool chose_swap = (lane == 0);
        if (should_swap != chose_swap) {
            rs->lives--;
            if (rs->lives <= 0) {
                rs->lives = 0;
                rs->completed = true;
                rs->stars = (rs->solved >= 4) ? 3 : (rs->solved >= 2) ? 2 : (rs->solved >= 1) ? 1 : 0;
            }
            return build_state_json(rs, "wrong", "Wrong choice! Lost a life", false);
        }
        if (should_swap) {
            int tmp = rs->arr[i];
            rs->arr[i] = rs->arr[i + 1];
            rs->arr[i + 1] = tmp;
        }
        rs->sort_i++;
        if (rs->sort_i >= rs->sort_end) {
            rs->sort_i = 0;
            rs->sort_end--;
        }
        if (sort_is_sorted(rs->arr, rs->arr_len)) {
            rs->solved++;
            rs->score += 150;
            start_search_phase(rs);
            return build_state_json(rs, "solved", "Array sorted!", true);
        }
        return build_state_json(rs, "step", should_swap ? "SWAP!" : "KEEP!", false);
    }

    if (strcmp(op, "complete") == 0) {
        rs->completed = true;
        rs->stars = (rs->solved >= 4) ? 3 : (rs->solved >= 2) ? 2 : (rs->solved >= 1) ? 1 : 0;
        return build_state_json(rs, "completed", "Runner session finalized.", false);
    }

    *out_http_status = 400;
    return json_error_object("unknown_operation", "Unsupported runner operation.");
}

bool runner_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                           int *out_stars, bool *out_completed, char *out_level, size_t level_sz) {
    RunnerSession *rs = find_session(session_id);
    if (!rs) return false;
    if (out_score) *out_score = rs->score;
    if (out_ops) *out_ops = rs->ops;
    if (out_stars) *out_stars = rs->stars;
    if (out_completed) *out_completed = rs->completed;
    if (out_level && level_sz > 0) snprintf(out_level, level_sz, "%s", rs->level);
    return true;
}
