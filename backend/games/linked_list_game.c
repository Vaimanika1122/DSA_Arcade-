#include "game_sessions.h"
#include "../dsa/linked_list.h"
#include "../utils/crypto.h"
#include "../utils/json.h"
#include <stdio.h>
#include <string.h>

#define MAX_TRAIN_ITEMS 64

typedef struct {
    bool active;
    char session_id[SESSION_ID_LEN];
    char level[16];
    LinkedList list;
    int score;
    int combo;
    int stars;
    bool completed;
    time_t last_used;
} LinkedListSession;

static LinkedListSession g_sessions[MAX_GAME_SESSIONS];

void ll_games_init(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

void ll_games_cleanup(time_t ttl_seconds) {
    time_t now = time(NULL);
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active && (now - g_sessions[i].last_used) > ttl_seconds) {
            ll_free(&g_sessions[i].list);
            g_sessions[i].active = false;
        }
    }
}

void ll_games_destroy_all(void) {
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active) {
            ll_free(&g_sessions[i].list);
        }
    }
    memset(g_sessions, 0, sizeof(g_sessions));
}

static LinkedListSession *find_session(const char *session_id) {
    if (!session_id || session_id[0] == '\0') return NULL;
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active && strcmp(g_sessions[i].session_id, session_id) == 0) {
            g_sessions[i].last_used = time(NULL);
            return &g_sessions[i];
        }
    }
    return NULL;
}

static LinkedListSession *create_session(const char *requested_id, const char *level) {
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
        ll_free(&g_sessions[slot].list);
    }
    LinkedListSession *ls = &g_sessions[slot];
    memset(ls, 0, sizeof(*ls));
    ls->active = true;
    ll_init(&ls->list);
    if (requested_id && requested_id[0] != '\0' && strlen(requested_id) < SESSION_ID_LEN) {
        snprintf(ls->session_id, sizeof(ls->session_id), "%s", requested_id);
    } else {
        crypto_generate_token(ls->session_id, sizeof(ls->session_id), 16);
    }
    snprintf(ls->level, sizeof(ls->level), "%s",
             (level && (strcmp(level, "medium") == 0 || strcmp(level, "hard") == 0)) ? level : "easy");
    ls->last_used = time(NULL);
    return ls;
}

static void add_step(cJSON *steps, int line, const char *msg, int cur_idx, bool found) {
    cJSON *st = cJSON_CreateObject();
    cJSON_AddNumberToObject(st, "line", line);
    cJSON_AddStringToObject(st, "message", msg);
    cJSON_AddNumberToObject(st, "index", cur_idx);
    if (found) cJSON_AddBoolToObject(st, "found", true);
    cJSON_AddItemToArray(steps, st);
}

static cJSON *build_ll_response(const LinkedListSession *ls, const char *op, bool ok,
                                const char *status, const char *message, cJSON *steps,
                                bool has_index, int index, int comparisons,
                                bool has_val, int value) {
    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", ok);
    cJSON_AddStringToObject(root, "session_id", ls->session_id);
    cJSON_AddStringToObject(root, "level", ls->level);
    cJSON_AddStringToObject(root, "operation", op);
    cJSON_AddStringToObject(root, "status", status);
    cJSON_AddStringToObject(root, "message", message);
    cJSON_AddNumberToObject(root, "size", ls->list.size);
    cJSON_AddNumberToObject(root, "op_count", ls->list.op_count);
    cJSON_AddNumberToObject(root, "score", ls->score);
    cJSON_AddNumberToObject(root, "stars", ls->stars);
    cJSON_AddBoolToObject(root, "completed", ls->completed);
    if (has_index) cJSON_AddNumberToObject(root, "index", index);
    if (comparisons >= 0) cJSON_AddNumberToObject(root, "comparisons", comparisons);
    if (has_val) cJSON_AddNumberToObject(root, "value", value);

    int buf[MAX_TRAIN_ITEMS];
    int n = ll_traverseList(&ls->list, buf, MAX_TRAIN_ITEMS);
    cJSON_AddItemToObject(root, "items", json_int_array(buf, n));
    if (steps) {
        cJSON_AddItemToObject(root, "steps", steps);
    } else {
        cJSON_AddItemToObject(root, "steps", cJSON_CreateArray());
    }
    return root;
}

cJSON *ll_game_handle_op(const cJSON *req, int *out_http_status) {
    *out_http_status = 200;
    const char *op = json_get_string(req, "operation", NULL);
    if (!op) {
        *out_http_status = 400;
        return json_error_object("invalid_request", "Field 'operation' is required.");
    }
    const char *sid = json_get_string(req, "session_id", NULL);
    const char *level = json_get_string(req, "level", "easy");

    if (strcmp(op, "init") == 0 || strcmp(op, "reset") == 0) {
        LinkedListSession *ls = create_session(sid, level);
        return build_ll_response(ls, op, true, "ok", "Linked list initialized (head = NULL).",
                                 NULL, false, -1, -1, false, 0);
    }

    LinkedListSession *ls = find_session(sid);
    if (!ls) {
        ls = create_session(sid, level);
    }

    int max_len = MAX_TRAIN_ITEMS;
    int req_max = 0;
    if (json_get_int(req, "max_length", &req_max) && req_max > 0 && req_max <= MAX_TRAIN_ITEMS) {
        max_len = req_max;
    }

    cJSON *steps = cJSON_CreateArray();

    if (strcmp(op, "front") == 0 || strcmp(op, "insertAtBeginning") == 0) {
        int val = 0;
        if (!json_get_int(req, "value", &val)) {
            cJSON_Delete(steps);
            *out_http_status = 400;
            return json_error_object("invalid_value", "Insert requires integer 'value'.");
        }
        if (ls->list.size >= max_len) {
            cJSON_Delete(steps);
            *out_http_status = 409;
            return build_ll_response(ls, op, false, "full", "The station is full.",
                                     NULL, false, -1, -1, false, 0);
        }
        int rc = ll_insertAtBeginning(&ls->list, val);
        if (rc != LL_OK) {
            cJSON_Delete(steps);
            *out_http_status = 500;
            return json_error_object("alloc_error", "Memory allocation failed.");
        }
        add_step(steps, 0, "A new node is created with NEXT = NULL.", 0, false);
        add_step(steps, 1, "Connect the new node to the old HEAD first so nothing is lost.", 0, false);
        add_step(steps, 2, "Now HEAD moves to the new node.", 0, false);
        return build_ll_response(ls, op, true, "ok", "Inserted node at HEAD.",
                                 steps, true, 0, 0, true, val);
    }

    if (strcmp(op, "end") == 0 || strcmp(op, "insertAtEnd") == 0) {
        int val = 0;
        if (!json_get_int(req, "value", &val)) {
            cJSON_Delete(steps);
            *out_http_status = 400;
            return json_error_object("invalid_value", "Insert requires integer 'value'.");
        }
        if (ls->list.size >= max_len) {
            cJSON_Delete(steps);
            *out_http_status = 409;
            return build_ll_response(ls, op, false, "full", "The station is full.",
                                     NULL, false, -1, -1, false, 0);
        }
        int old_size = ls->list.size;
        int rc = ll_insertAtEnd(&ls->list, val);
        if (rc != LL_OK) {
            cJSON_Delete(steps);
            *out_http_status = 500;
            return json_error_object("alloc_error", "Memory allocation failed.");
        }
        add_step(steps, 0, old_size == 0 ? "List is empty; start at HEAD." : "Start at HEAD and walk to the last node.", 0, false);
        if (old_size > 0) {
            for (int i = 0; i < old_size - 1; i++) {
                add_step(steps, 1, "Follow NEXT to the next carriage.", i + 1, false);
            }
            add_step(steps, 2, "Link new node at the end (next = NULL).", old_size, false);
        } else {
            add_step(steps, 2, "HEAD points to the new node.", 0, false);
        }
        return build_ll_response(ls, op, true, "ok", "Inserted node at end.",
                                 steps, true, ls->list.size - 1, old_size, true, val);
    }

    if (strcmp(op, "at") == 0 || strcmp(op, "insertAtPosition") == 0) {
        int val = 0, pos = 0;
        if (!json_get_int(req, "value", &val) || !json_get_int(req, "position", &pos)) {
            cJSON_Delete(steps);
            *out_http_status = 400;
            return json_error_object("invalid_args", "insertAtPosition requires 'value' and 'position'.");
        }
        if (ls->list.size >= max_len) {
            cJSON_Delete(steps);
            *out_http_status = 409;
            return build_ll_response(ls, op, false, "full", "The station is full.",
                                     NULL, false, -1, -1, false, 0);
        }
        int rc = ll_insertAtPosition(&ls->list, val, pos);
        if (rc == LL_ERR_OUT_OF_RANGE) {
            cJSON_Delete(steps);
            *out_http_status = 400;
            return json_error_object("out_of_range", "Insert position is out of range.");
        }
        if (pos == 0) {
            add_step(steps, 0, "A new node is created with NEXT = NULL.", 0, false);
            add_step(steps, 1, "Connect the new node to the old HEAD.", 0, false);
            add_step(steps, 2, "Move HEAD to the new node.", 0, false);
        } else {
            add_step(steps, 0, "Start at HEAD.", 0, false);
            for (int i = 0; i < pos - 1; i++) {
                add_step(steps, 1, "Follow NEXT to position - 1.", i + 1, false);
            }
            add_step(steps, 2, "New node points to the rest of the list.", pos, false);
            add_step(steps, 3, "Previous node now points to the new node.", pos - 1, false);
        }
        return build_ll_response(ls, op, true, "ok", "Inserted node at requested position.",
                                 steps, true, pos, pos, true, val);
    }

    if (strcmp(op, "delFront") == 0 || strcmp(op, "delEnd") == 0 || strcmp(op, "delAt") == 0) {
        int pos = 0;
        if (strcmp(op, "delEnd") == 0) {
            pos = ls->list.size - 1;
        } else if (strcmp(op, "delAt") == 0) {
            if (!json_get_int(req, "position", &pos)) {
                cJSON_Delete(steps);
                *out_http_status = 400;
                return json_error_object("invalid_position", "delAt requires integer 'position'.");
            }
        }
        int removed = 0;
        int rc = ll_deleteAtPosition(&ls->list, pos, &removed);
        if (rc == LL_ERR_EMPTY) {
            cJSON_Delete(steps);
            *out_http_status = 409;
            return build_ll_response(ls, op, false, "empty", "The list is empty.",
                                     NULL, false, -1, -1, false, 0);
        }
        if (rc == LL_ERR_OUT_OF_RANGE) {
            cJSON_Delete(steps);
            *out_http_status = 400;
            return json_error_object("out_of_range", "Delete position is out of range.");
        }
        if (pos == 0) {
            add_step(steps, 0, "TEMP remembers the first node.", 0, false);
            add_step(steps, 1, "HEAD moves to the second node.", 0, false);
            add_step(steps, 2, "free() releases the old node.", 0, false);
        } else {
            add_step(steps, 0, "Start at HEAD.", 0, false);
            for (int i = 0; i < pos - 1; i++) {
                add_step(steps, 1, "Walk to the node before the target.", i + 1, false);
            }
            add_step(steps, 2, "TEMP points to the target node.", pos, false);
            add_step(steps, 3, "Bypass TEMP by linking around it.", pos - 1, false);
            add_step(steps, 4, "free() releases the target node.", pos, false);
        }
        return build_ll_response(ls, op, true, "ok", "Deleted node and freed memory.",
                                 steps, true, pos, pos, true, removed);
    }

    if (strcmp(op, "deleteNode") == 0) {
        int val = 0;
        if (!json_get_int(req, "value", &val)) {
            cJSON_Delete(steps);
            *out_http_status = 400;
            return json_error_object("invalid_value", "deleteNode requires integer 'value'.");
        }
        int rc = ll_deleteNode(&ls->list, val);
        if (rc == LL_ERR_EMPTY || rc == LL_ERR_NOT_FOUND) {
            cJSON_Delete(steps);
            *out_http_status = 404;
            return build_ll_response(ls, op, false, "not_found",
                                     rc == LL_ERR_EMPTY ? "List is empty." : "Value not found in list.",
                                     NULL, false, -1, -1, false, val);
        }
        return build_ll_response(ls, op, true, "ok", "Deleted matching node.",
                                 steps, false, -1, -1, true, val);
    }

    if (strcmp(op, "search") == 0 || strcmp(op, "searchNode") == 0) {
        int val = 0;
        if (!json_get_int(req, "value", &val)) {
            cJSON_Delete(steps);
            *out_http_status = 400;
            return json_error_object("invalid_value", "Search requires integer 'value'.");
        }
        int buf[MAX_TRAIN_ITEMS];
        int n = ll_traverseList(&ls->list, buf, MAX_TRAIN_ITEMS);
        int comps = 0;
        int idx = ll_searchNode(&ls->list, val, &comps);
        add_step(steps, 0, "temp starts at HEAD.", 0, false);
        for (int i = 0; i < n; i++) {
            char msg[128];
            if (buf[i] == val) {
                snprintf(msg, sizeof(msg), "Found %d at index %d after %d comparisons.", val, i, i + 1);
                add_step(steps, 2, msg, i, true);
                break;
            }
            snprintf(msg, sizeof(msg), "Index %d: %d is not %d.", i, buf[i], val);
            add_step(steps, 2, msg, i, false);
            add_step(steps, 3, "Move to the next carriage.", i + 1, false);
        }
        if (idx < 0) {
            char msg[128];
            snprintf(msg, sizeof(msg), "%d is not in the list. %d comparisons.", val, comps);
            add_step(steps, 5, msg, -1, false);
        }
        return build_ll_response(ls, op, true, idx >= 0 ? "found" : "not_found",
                                 idx >= 0 ? "Value found in linked list." : "Value not found in linked list.",
                                 steps, true, idx, comps, true, val);
    }

    if (strcmp(op, "get") == 0) {
        int pos = 0;
        if (!json_get_int(req, "position", &pos)) {
            cJSON_Delete(steps);
            *out_http_status = 400;
            return json_error_object("invalid_position", "get requires integer 'position'.");
        }
        int val = 0, comps = 0;
        int rc = ll_getAt(&ls->list, pos, &val, &comps);
        if (rc != LL_OK) {
            cJSON_Delete(steps);
            *out_http_status = 400;
            return json_error_object("out_of_range", "Index out of range.");
        }
        add_step(steps, 0, "temp starts at HEAD, which is index 0.", 0, false);
        for (int i = 1; i <= pos; i++) {
            char msg[96];
            snprintf(msg, sizeof(msg), "Follow NEXT to index %d.", i);
            add_step(steps, 2, msg, i, false);
        }
        char done_msg[128];
        snprintf(done_msg, sizeof(done_msg), "Index %d holds carriage %d.", pos, val);
        add_step(steps, 3, done_msg, pos, true);
        return build_ll_response(ls, op, true, "found", done_msg,
                                 steps, true, pos, comps, true, val);
    }

    if (strcmp(op, "traverse") == 0 || strcmp(op, "traverseList") == 0) {
        int buf[MAX_TRAIN_ITEMS];
        int n = ll_traverseList(&ls->list, buf, MAX_TRAIN_ITEMS);
        add_step(steps, 0, "temp starts at HEAD.", 0, false);
        for (int i = 0; i < n; i++) {
            char msg[96];
            snprintf(msg, sizeof(msg), "Visit %d: %d.", i + 1, buf[i]);
            add_step(steps, 2, msg, i, false);
            add_step(steps, 3, i + 1 < n ? "temp = temp->next moves forward." : "temp is NULL, traversal ends.",
                     i + 1 < n ? i + 1 : -1, false);
        }
        return build_ll_response(ls, op, true, "ok", "Traversed full linked list.",
                                 steps, false, -1, n, false, 0);
    }

    if (strcmp(op, "reverse") == 0 || strcmp(op, "reverseList") == 0) {
        ll_reverseList(&ls->list);
        add_step(steps, 0, "Reverse every NEXT pointer iteratively (prev, curr, next).", 0, false);
        return build_ll_response(ls, op, true, "ok", "Linked list reversed in place.",
                                 steps, false, -1, ls->list.size, false, 0);
    }

    if (strcmp(op, "display") == 0 || strcmp(op, "state") == 0) {
        cJSON_Delete(steps);
        return build_ll_response(ls, op, true, "ok", "Current linked list state.",
                                 NULL, false, -1, -1, false, 0);
    }

    if (strcmp(op, "award") == 0) {
        cJSON_Delete(steps);
        bool task_ok = false;
        json_get_bool(req, "task_ok", &task_ok);
        if (task_ok) {
            ls->combo++;
            ls->score += 100 + ls->combo * 10;
        }
        return build_ll_response(ls, op, true, "ok", "Score updated.",
                                 NULL, false, -1, -1, false, 0);
    }

    if (strcmp(op, "complete") == 0) {
        cJSON_Delete(steps);
        int time_left = 0, misses = 0;
        json_get_int(req, "time_left", &time_left);
        json_get_int(req, "misses", &misses);
        if (time_left < 0) time_left = 0;
        if (time_left > 300) time_left = 300;
        ls->completed = true;
        ls->score += time_left * 3;
        ls->stars = 3 - (misses / 3);
        if (ls->stars < 1) ls->stars = 1;
        return build_ll_response(ls, op, true, "completed", "All missions complete!",
                                 NULL, false, -1, -1, false, 0);
    }

    cJSON_Delete(steps);
    *out_http_status = 400;
    return json_error_object("unknown_operation",
                             "Supported linked-list ops: init, front, end, at, delFront, delEnd, delAt, deleteNode, search, get, traverse, reverse, display, reset, award, complete.");
}

bool ll_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                       int *out_stars, bool *out_completed, char *out_level, size_t level_sz) {
    LinkedListSession *ls = find_session(session_id);
    if (!ls) return false;
    if (out_score) *out_score = ls->score;
    if (out_ops) *out_ops = ls->list.op_count;
    if (out_stars) *out_stars = ls->stars;
    if (out_completed) *out_completed = ls->completed;
    if (out_level && level_sz > 0) snprintf(out_level, level_sz, "%s", ls->level);
    return true;
}
