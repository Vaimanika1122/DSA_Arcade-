#include "game_sessions.h"
#include "../dsa/sorting.h"
#include "../utils/crypto.h"
#include "../utils/json.h"
#include <stdio.h>
#include <string.h>

typedef struct {
    bool active;
    char session_id[SESSION_ID_LEN];
    char level[16];
    int score;
    int ops;
    int stars;
    bool completed;
    time_t last_used;
} SortingSession;

static SortingSession g_sessions[MAX_GAME_SESSIONS];

void sorting_games_init(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

void sorting_games_cleanup(time_t ttl_seconds) {
    time_t now = time(NULL);
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active && (now - g_sessions[i].last_used) > ttl_seconds) {
            g_sessions[i].active = false;
        }
    }
}

void sorting_games_destroy_all(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

static SortingSession *find_or_create_session(const char *requested_id, const char *level) {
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
    SortingSession *ss = &g_sessions[slot];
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

static int compute_best_ops(const int *input, int n) {
    const char *algs[] = {"bubble", "selection", "insertion", "merge"};
    int tmp[SORT_MAX_ITEMS];
    int best = -1;
    for (int i = 0; i < 4; i++) {
        SortStats st;
        if (sort_execute(algs[i], input, n, tmp, &st, NULL) == SORT_OK) {
            int total = st.comparisons + st.swaps + st.shifts;
            if (best < 0 || total < best) {
                best = total;
            }
        }
    }
    return best < 0 ? 0 : best;
}

cJSON *sorting_game_execute(const cJSON *req, int *out_http_status) {
    *out_http_status = 200;
    const char *alg = json_get_string(req, "algorithm", NULL);
    if (!alg) {
        *out_http_status = 400;
        return json_error_object("invalid_request",
                                 "Field 'algorithm' is required (bubble, selection, insertion, merge).");
    }
    int input[SORT_MAX_ITEMS];
    int n = json_get_int_array(req, "array", input, SORT_MAX_ITEMS);
    if (n == -2) {
        *out_http_status = 400;
        return json_error_object("array_too_large", "Array exceeds maximum supported size (128).");
    }
    if (n < 0) {
        *out_http_status = 400;
        return json_error_object("invalid_array", "Field 'array' must be an array of integers.");
    }

    int output[SORT_MAX_ITEMS];
    SortStats stats;
    SortTrace trace;
    sort_trace_init(&trace);

    int rc = sort_execute(alg, input, n, output, &stats, &trace);
    if (rc == SORT_ERR_UNKNOWN_ALG) {
        sort_trace_free(&trace);
        *out_http_status = 400;
        return json_error_object("unknown_algorithm",
                                 "Supported algorithms: bubble, selection, insertion, merge.");
    }
    if (rc != SORT_OK) {
        sort_trace_free(&trace);
        *out_http_status = 500;
        return json_error_object("sort_failed", "Sorting execution failed.");
    }

    const char *sid = json_get_string(req, "session_id", NULL);
    const char *level = json_get_string(req, "level", "easy");
    SortingSession *ss = find_or_create_session(sid, level);

    int total_ops = stats.comparisons + stats.swaps + stats.shifts;
    int best_ops = compute_best_ops(input, n);
    int stars = (total_ops <= best_ops) ? 3 : (total_ops <= (best_ops * 3) / 2 ? 2 : 1);
    ss->ops = total_ops;
    ss->stars = stars;
    ss->score = 50 + stars * 30;
    ss->completed = true;

    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", true);
    cJSON_AddStringToObject(root, "session_id", ss->session_id);
    cJSON_AddStringToObject(root, "algorithm", alg);
    cJSON_AddItemToObject(root, "input", json_int_array(input, n));
    cJSON_AddItemToObject(root, "sorted", json_int_array(output, n));
    cJSON_AddBoolToObject(root, "is_sorted", sort_is_sorted(output, n));

    cJSON *st_obj = cJSON_CreateObject();
    cJSON_AddNumberToObject(st_obj, "comparisons", stats.comparisons);
    cJSON_AddNumberToObject(st_obj, "swaps", stats.swaps);
    cJSON_AddNumberToObject(st_obj, "shifts", stats.shifts);
    cJSON_AddNumberToObject(st_obj, "passes", stats.passes);
    cJSON_AddNumberToObject(st_obj, "total_ops", total_ops);
    cJSON_AddNumberToObject(st_obj, "best_ops", best_ops);
    cJSON_AddNumberToObject(st_obj, "stars", stars);
    cJSON_AddItemToObject(root, "stats", st_obj);

    cJSON *steps_arr = cJSON_CreateArray();
    for (int i = 0; i < trace.count; i++) {
        const SortStep *sp = &trace.steps[i];
        cJSON *o = cJSON_CreateObject();
        cJSON_AddStringToObject(o, "type", sp->type);
        cJSON_AddNumberToObject(o, "line", sp->line);
        cJSON_AddNumberToObject(o, "pass", sp->pass);
        cJSON_AddNumberToObject(o, "idx_a", sp->idx_a);
        cJSON_AddNumberToObject(o, "idx_b", sp->idx_b);
        cJSON_AddNumberToObject(o, "min_idx", sp->min_idx);
        cJSON_AddNumberToObject(o, "key_idx", sp->key_idx);
        cJSON_AddNumberToObject(o, "key_val", sp->key_val);
        cJSON_AddNumberToObject(o, "hole_idx", sp->hole_idx);
        cJSON_AddStringToObject(o, "message", sp->message);
        cJSON_AddItemToObject(o, "snapshot", json_int_array(sp->snapshot, sp->snapshot_len));
        cJSON_AddItemToArray(steps_arr, o);
    }
    cJSON_AddItemToObject(root, "steps", steps_arr);
    sort_trace_free(&trace);
    return root;
}

bool sorting_game_get_stats(const char *session_id, int *out_score, int *out_ops,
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
