#include "game_sessions.h"
#include "../dsa/stack.h"
#include "../utils/crypto.h"
#include "../utils/json.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    bool active;
    char session_id[SESSION_ID_LEN];
    char level[16];
    Stack stack;
    int colors[STACK_MAX_CAPACITY];
    int block_ids[STACK_MAX_CAPACITY];
    int score;
    int mistakes;
    int max_mistakes;
    int stars;
    bool completed;
    time_t last_used;
} StackSession;

static StackSession g_sessions[MAX_GAME_SESSIONS];

static int level_cap(const char *level) {
    if (level && strcmp(level, "medium") == 0) return 7;
    if (level && strcmp(level, "hard") == 0) return 6;
    return 8;
}

static int level_max_miss(const char *level) {
    if (level && strcmp(level, "medium") == 0) return 4;
    if (level && strcmp(level, "hard") == 0) return 3;
    return 6;
}

void stack_games_init(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

void stack_games_cleanup(time_t ttl_seconds) {
    time_t now = time(NULL);
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active && (now - g_sessions[i].last_used) > ttl_seconds) {
            g_sessions[i].active = false;
        }
    }
}

void stack_games_destroy_all(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

static StackSession *find_session(const char *session_id) {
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

static StackSession *create_session(const char *requested_id, const char *level, int custom_cap) {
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
    if (slot < 0) {
        slot = oldest_idx;
    }
    StackSession *ss = &g_sessions[slot];
    memset(ss, 0, sizeof(*ss));
    ss->active = true;
    if (requested_id && requested_id[0] != '\0' && strlen(requested_id) < SESSION_ID_LEN) {
        snprintf(ss->session_id, sizeof(ss->session_id), "%s", requested_id);
    } else {
        crypto_generate_token(ss->session_id, sizeof(ss->session_id), 16);
    }
    snprintf(ss->level, sizeof(ss->level), "%s",
             (level && (strcmp(level, "medium") == 0 || strcmp(level, "hard") == 0)) ? level : "easy");
    int cap = (custom_cap >= 1 && custom_cap <= STACK_MAX_CAPACITY) ? custom_cap : level_cap(ss->level);
    stack_init(&ss->stack, cap);
    ss->max_mistakes = level_max_miss(ss->level);
    ss->last_used = time(NULL);
    return ss;
}

static cJSON *build_stack_state(const StackSession *ss, const char *op, bool ok,
                                const char *status, const char *message,
                                bool has_val, int val, int val_color, bool bool_res, bool has_bool) {
    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", ok);
    cJSON_AddStringToObject(root, "session_id", ss->session_id);
    cJSON_AddStringToObject(root, "level", ss->level);
    cJSON_AddStringToObject(root, "operation", op);
    cJSON_AddStringToObject(root, "status", status);
    cJSON_AddStringToObject(root, "message", message);

    int size = stack_size(&ss->stack);
    cJSON_AddNumberToObject(root, "top", ss->stack.top);
    cJSON_AddNumberToObject(root, "size", size);
    cJSON_AddNumberToObject(root, "capacity", ss->stack.capacity);
    cJSON_AddNumberToObject(root, "op_count", ss->stack.op_count);
    cJSON_AddNumberToObject(root, "overflow_count", ss->stack.overflow_count);
    cJSON_AddNumberToObject(root, "underflow_count", ss->stack.underflow_count);
    cJSON_AddBoolToObject(root, "is_empty", stack_isEmpty(&ss->stack));
    cJSON_AddBoolToObject(root, "is_full", stack_isFull(&ss->stack));
    cJSON_AddNumberToObject(root, "score", ss->score);
    cJSON_AddNumberToObject(root, "mistakes", ss->mistakes);
    cJSON_AddNumberToObject(root, "stars", ss->stars);
    cJSON_AddBoolToObject(root, "completed", ss->completed);

    if (has_val) {
        cJSON_AddNumberToObject(root, "value", val);
        cJSON_AddNumberToObject(root, "color", val_color);
    }
    if (has_bool) {
        cJSON_AddBoolToObject(root, "result", bool_res);
    }

    int items_buf[STACK_MAX_CAPACITY];
    int count = stack_display(&ss->stack, items_buf, STACK_MAX_CAPACITY);
    cJSON_AddItemToObject(root, "items", json_int_array(items_buf, count));

    cJSON *slots = cJSON_CreateArray();
    for (int i = 0; i < ss->stack.capacity; i++) {
        if (i <= ss->stack.top) {
            cJSON *cell = cJSON_CreateObject();
            cJSON_AddNumberToObject(cell, "value", ss->stack.items[i]);
            cJSON_AddNumberToObject(cell, "color", ss->colors[i]);
            cJSON_AddNumberToObject(cell, "n", ss->block_ids[i]);
            cJSON_AddItemToArray(slots, cell);
        } else {
            cJSON_AddItemToArray(slots, cJSON_CreateNull());
        }
    }
    cJSON_AddItemToObject(root, "slots", slots);
    return root;
}

cJSON *stack_game_handle_op(const cJSON *req, int *out_http_status) {
    *out_http_status = 200;
    const char *op = json_get_string(req, "operation", NULL);
    if (!op) {
        *out_http_status = 400;
        return json_error_object("invalid_request", "Field 'operation' is required.");
    }
    const char *sid = json_get_string(req, "session_id", NULL);
    const char *level = json_get_string(req, "level", "easy");
    int custom_cap = 0;
    json_get_int(req, "capacity", &custom_cap);

    StackSession *ss = NULL;
    if (strcmp(op, "init") == 0 || strcmp(op, "reset") == 0) {
        ss = create_session(sid, level, custom_cap);
        return build_stack_state(ss, op, true, "ok", "Stack initialized with TOP = -1.",
                                 false, 0, 0, false, false);
    }

    ss = find_session(sid);
    if (!ss) {
        ss = create_session(sid, level, custom_cap);
    }

    if (strcmp(op, "push") == 0) {
        int val = 0;
        if (!json_get_int(req, "value", &val)) {
            *out_http_status = 400;
            return json_error_object("invalid_value", "Push requires integer field 'value'.");
        }
        int color = 0;
        int block_id = val;
        json_get_int(req, "color", &color);
        json_get_int(req, "n", &block_id);
        bool match = false;
        json_get_bool(req, "match", &match);

        int rc = stack_push(&ss->stack, val);
        if (rc == STACK_ERR_OVERFLOW) {
            ss->mistakes++;
            *out_http_status = 409;
            return build_stack_state(ss, op, false, "overflow",
                                     "Stack overflow: the array is full.",
                                     false, 0, 0, false, false);
        }
        if (rc != STACK_OK) {
            *out_http_status = 400;
            return json_error_object("push_failed", "Unable to push onto stack.");
        }
        ss->colors[ss->stack.top] = (color >= 0 && color <= 3) ? color : (val % 4);
        ss->block_ids[ss->stack.top] = block_id;
        if (match) {
            ss->score += 100;
        }
        return build_stack_state(ss, op, true, "ok",
                                 "Pushed value onto TOP of stack.",
                                 true, val, ss->colors[ss->stack.top], false, false);
    }

    if (strcmp(op, "pop") == 0) {
        int old_top = ss->stack.top;
        int color = (old_top >= 0) ? ss->colors[old_top] : 0;
        int val = 0;
        int rc = stack_pop(&ss->stack, &val);
        if (rc == STACK_ERR_UNDERFLOW) {
            ss->mistakes++;
            *out_http_status = 409;
            return build_stack_state(ss, op, false, "underflow",
                                     "Stack underflow: the stack is empty.",
                                     false, 0, 0, false, false);
        }
        bool cracked = false;
        if (json_get_bool(req, "cracked", &cracked) && cracked) {
            ss->score += 200;
        }
        return build_stack_state(ss, op, true, "ok",
                                 "Popped TOP value from stack (LIFO).",
                                 true, val, color, false, false);
    }

    if (strcmp(op, "peek") == 0) {
        int val = 0;
        int rc = stack_peek(&ss->stack, &val);
        if (rc == STACK_ERR_UNDERFLOW) {
            return build_stack_state(ss, op, true, "empty",
                                     "Stack is empty; nothing to peek.",
                                     false, 0, 0, false, false);
        }
        int color = ss->colors[ss->stack.top];
        return build_stack_state(ss, op, true, "ok",
                                 "Peeked at TOP element without removing it.",
                                 true, val, color, false, false);
    }

    if (strcmp(op, "isEmpty") == 0) {
        bool res = stack_isEmpty(&ss->stack);
        return build_stack_state(ss, op, true, "ok",
                                 res ? "Stack is empty (TOP == -1)." : "Stack is not empty.",
                                 false, 0, 0, res, true);
    }

    if (strcmp(op, "isFull") == 0) {
        bool res = stack_isFull(&ss->stack);
        return build_stack_state(ss, op, true, "ok",
                                 res ? "Stack is full." : "Stack has available space.",
                                 false, 0, 0, res, true);
    }

    if (strcmp(op, "clear") == 0) {
        stack_clear(&ss->stack);
        memset(ss->colors, 0, sizeof(ss->colors));
        memset(ss->block_ids, 0, sizeof(ss->block_ids));
        return build_stack_state(ss, op, true, "ok", "Stack cleared (TOP = -1).",
                                 false, 0, 0, false, false);
    }

    if (strcmp(op, "display") == 0 || strcmp(op, "state") == 0) {
        return build_stack_state(ss, op, true, "ok", "Current stack state.",
                                 false, 0, 0, false, false);
    }

    if (strcmp(op, "complete") == 0) {
        int time_left = 0;
        json_get_int(req, "time_left", &time_left);
        if (time_left < 0) time_left = 0;
        if (time_left > 150) time_left = 150;
        ss->completed = true;
        ss->score += time_left * 5;
        ss->stars = 3 - (ss->mistakes + 1) / 2;
        if (ss->stars < 1) ss->stars = 1;
        return build_stack_state(ss, op, true, "completed", "Tower complete!",
                                 false, 0, 0, true, true);
    }

    *out_http_status = 400;
    return json_error_object("unknown_operation",
                             "Supported stack ops: init, push, pop, peek, isEmpty, isFull, clear, display, complete, reset.");
}

bool stack_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                          int *out_stars, bool *out_completed, char *out_level, size_t level_sz) {
    StackSession *ss = find_session(session_id);
    if (!ss) return false;
    if (out_score) *out_score = ss->score;
    if (out_ops) *out_ops = ss->stack.op_count;
    if (out_stars) *out_stars = ss->stars;
    if (out_completed) *out_completed = ss->completed;
    if (out_level && level_sz > 0) snprintf(out_level, level_sz, "%s", ss->level);
    return true;
}
