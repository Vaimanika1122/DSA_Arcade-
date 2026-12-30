#include "game_sessions.h"
#include "../dsa/queue.h"
#include "../utils/crypto.h"
#include "../utils/json.h"
#include <stdio.h>
#include <string.h>

typedef struct {
    bool present;
    int value;
    int dish;
    int qty;
    int type;
    bool gone;
    char label[24];
} QueueSlotMeta;

typedef struct {
    bool active;
    char session_id[SESSION_ID_LEN];
    char level[16];
    CircularQueue queue;
    QueueSlotMeta meta[QUEUE_MAX_CAPACITY];
    int served;
    int lost;
    int combo;
    int coins;
    int stars;
    bool completed;
    time_t last_used;
} QueueSession;

static QueueSession g_sessions[MAX_GAME_SESSIONS];

static int level_cap(const char *level) {
    if (level && strcmp(level, "medium") == 0) return 7;
    if (level && strcmp(level, "hard") == 0) return 8;
    return 4;
}

void queue_games_init(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

void queue_games_cleanup(time_t ttl_seconds) {
    time_t now = time(NULL);
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active && (now - g_sessions[i].last_used) > ttl_seconds) {
            g_sessions[i].active = false;
        }
    }
}

void queue_games_destroy_all(void) {
    memset(g_sessions, 0, sizeof(g_sessions));
}

static QueueSession *find_session(const char *session_id) {
    if (!session_id || session_id[0] == '\0') return NULL;
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active && strcmp(g_sessions[i].session_id, session_id) == 0) {
            g_sessions[i].last_used = time(NULL);
            return &g_sessions[i];
        }
    }
    return NULL;
}

static QueueSession *create_session(const char *requested_id, const char *level, int custom_cap) {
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

    QueueSession *qs = &g_sessions[slot];
    memset(qs, 0, sizeof(*qs));
    qs->active = true;
    if (requested_id && requested_id[0] != '\0' && strlen(requested_id) < SESSION_ID_LEN) {
        snprintf(qs->session_id, sizeof(qs->session_id), "%s", requested_id);
    } else {
        crypto_generate_token(qs->session_id, sizeof(qs->session_id), 16);
    }
    snprintf(qs->level, sizeof(qs->level), "%s",
             (level && (strcmp(level, "medium") == 0 || strcmp(level, "hard") == 0)) ? level : "easy");
    int cap = (custom_cap >= 1 && custom_cap <= QUEUE_MAX_CAPACITY) ? custom_cap : level_cap(qs->level);
    queue_init(&qs->queue, cap);
    qs->last_used = time(NULL);
    return qs;
}

static cJSON *build_queue_state(const QueueSession *qs, const char *op, bool ok,
                                const char *status, const char *message,
                                bool has_val, int val, const char *label,
                                bool has_bool, bool bool_res) {
    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", ok);
    cJSON_AddStringToObject(root, "session_id", qs->session_id);
    cJSON_AddStringToObject(root, "level", qs->level);
    cJSON_AddStringToObject(root, "operation", op);
    cJSON_AddStringToObject(root, "status", status);
    cJSON_AddStringToObject(root, "message", message);

    cJSON_AddNumberToObject(root, "front", qs->queue.front);
    cJSON_AddNumberToObject(root, "rear", qs->queue.rear);
    cJSON_AddNumberToObject(root, "size", qs->queue.size);
    cJSON_AddNumberToObject(root, "capacity", qs->queue.capacity);
    cJSON_AddNumberToObject(root, "op_count", qs->queue.op_count);
    cJSON_AddNumberToObject(root, "overflow_count", qs->queue.overflow_count);
    cJSON_AddNumberToObject(root, "underflow_count", qs->queue.underflow_count);
    cJSON_AddBoolToObject(root, "is_empty", queue_isEmpty(&qs->queue));
    cJSON_AddBoolToObject(root, "is_full", queue_isFull(&qs->queue));
    cJSON_AddNumberToObject(root, "served", qs->served);
    cJSON_AddNumberToObject(root, "lost", qs->lost);
    cJSON_AddNumberToObject(root, "combo", qs->combo);
    cJSON_AddNumberToObject(root, "coins", qs->coins);
    cJSON_AddNumberToObject(root, "stars", qs->stars);
    cJSON_AddBoolToObject(root, "completed", qs->completed);

    if (has_val) {
        cJSON_AddNumberToObject(root, "value", val);
        if (label && label[0] != '\0') {
            cJSON_AddStringToObject(root, "label", label);
        }
    }
    if (has_bool) {
        cJSON_AddBoolToObject(root, "result", bool_res);
    }

    int items_buf[QUEUE_MAX_CAPACITY];
    int count = queue_display(&qs->queue, items_buf, QUEUE_MAX_CAPACITY);
    cJSON_AddItemToObject(root, "items", json_int_array(items_buf, count));

    cJSON *slots = cJSON_CreateArray();
    for (int i = 0; i < qs->queue.capacity; i++) {
        if (qs->queue.occupied[i]) {
            const QueueSlotMeta *m = &qs->meta[i];
            cJSON *cell = cJSON_CreateObject();
            cJSON_AddNumberToObject(cell, "value", qs->queue.items[i]);
            cJSON_AddStringToObject(cell, "label", m->label);
            cJSON_AddNumberToObject(cell, "dish", m->dish);
            cJSON_AddNumberToObject(cell, "qty", m->qty);
            cJSON_AddNumberToObject(cell, "type", m->type);
            cJSON_AddBoolToObject(cell, "gone", m->gone);
            cJSON_AddItemToArray(slots, cell);
        } else {
            cJSON_AddItemToArray(slots, cJSON_CreateNull());
        }
    }
    cJSON_AddItemToObject(root, "slots", slots);
    return root;
}

cJSON *queue_game_handle_op(const cJSON *req, int *out_http_status) {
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

    if (strcmp(op, "init") == 0 || strcmp(op, "reset") == 0) {
        QueueSession *qs = create_session(sid, level, custom_cap);
        return build_queue_state(qs, op, true, "ok",
                                 "Circular queue initialized (FIFO).",
                                 false, 0, NULL, false, false);
    }

    QueueSession *qs = find_session(sid);
    if (!qs) {
        qs = create_session(sid, level, custom_cap);
    }

    if (strcmp(op, "enqueue") == 0) {
        int val = 0;
        if (!json_get_int(req, "value", &val)) {
            *out_http_status = 400;
            return json_error_object("invalid_value", "Enqueue requires integer field 'value'.");
        }
        int rc = queue_enqueue(&qs->queue, val);
        if (rc == QUEUE_ERR_OVERFLOW) {
            qs->lost++;
            qs->combo = 0;
            *out_http_status = 409;
            return build_queue_state(qs, op, false, "overflow",
                                     "Queue overflow: circular buffer is full.",
                                     false, 0, NULL, false, false);
        }
        QueueSlotMeta *m = &qs->meta[qs->queue.rear];
        memset(m, 0, sizeof(*m));
        m->present = true;
        m->value = val;
        json_get_int(req, "dish", &m->dish);
        json_get_int(req, "qty", &m->qty);
        if (m->qty <= 0) m->qty = 1;
        json_get_int(req, "type", &m->type);
        const char *label = json_get_string(req, "label", NULL);
        if (label) {
            snprintf(m->label, sizeof(m->label), "%s", label);
        } else {
            snprintf(m->label, sizeof(m->label), "C%d", val);
        }
        return build_queue_state(qs, op, true, "ok",
                                 "Enqueued customer at REAR.",
                                 true, val, m->label, false, false);
    }

    if (strcmp(op, "dequeue") == 0) {
        int old_front = qs->queue.front;
        QueueSlotMeta served_meta = qs->meta[old_front];
        int val = 0;
        int rc = queue_dequeue(&qs->queue, &val);
        if (rc == QUEUE_ERR_UNDERFLOW) {
            *out_http_status = 409;
            return build_queue_state(qs, op, false, "underflow",
                                     "Queue underflow: queue is empty.",
                                     false, 0, NULL, false, false);
        }
        memset(&qs->meta[old_front], 0, sizeof(qs->meta[old_front]));
        bool cancelled = false;
        json_get_bool(req, "cancelled", &cancelled);
        if (!cancelled && !served_meta.gone) {
            bool quick = false;
            json_get_bool(req, "quick", &quick);
            int gain = served_meta.qty * 10 + (quick ? 15 : 0) + qs->combo * 5;
            qs->combo++;
            qs->served++;
            qs->coins += gain;
        }
        return build_queue_state(qs, op, true, "ok",
                                 served_meta.gone ? "Removed cancelled ticket from FRONT." : "Dequeued customer from FRONT (FIFO).",
                                 true, val, served_meta.label, false, false);
    }

    if (strcmp(op, "markGone") == 0) {
        int val = 0;
        if (!json_get_int(req, "value", &val)) {
            *out_http_status = 400;
            return json_error_object("invalid_value", "markGone requires 'value'.");
        }
        for (int i = 0; i < qs->queue.capacity; i++) {
            if (qs->queue.occupied[i] && qs->queue.items[i] == val) {
                if (!qs->meta[i].gone) {
                    qs->meta[i].gone = true;
                    qs->lost++;
                    qs->combo = 0;
                }
                break;
            }
        }
        return build_queue_state(qs, op, true, "ok",
                                 "Marked customer ticket expired; will dequeue at FRONT.",
                                 true, val, NULL, false, false);
    }

    if (strcmp(op, "peek") == 0) {
        int val = 0;
        if (queue_peek(&qs->queue, &val) != QUEUE_OK) {
            return build_queue_state(qs, op, true, "empty", "Queue is empty.",
                                     false, 0, NULL, false, false);
        }
        return build_queue_state(qs, op, true, "ok", "Front customer inspected.",
                                 true, val, qs->meta[qs->queue.front].label, false, false);
    }

    if (strcmp(op, "isEmpty") == 0) {
        bool res = queue_isEmpty(&qs->queue);
        return build_queue_state(qs, op, true, "ok",
                                 res ? "Queue is empty." : "Queue is not empty.",
                                 false, 0, NULL, true, res);
    }

    if (strcmp(op, "isFull") == 0) {
        bool res = queue_isFull(&qs->queue);
        return build_queue_state(qs, op, true, "ok",
                                 res ? "Queue is full." : "Queue has free slots.",
                                 false, 0, NULL, true, res);
    }

    if (strcmp(op, "display") == 0 || strcmp(op, "state") == 0) {
        return build_queue_state(qs, op, true, "ok", "Current circular queue state.",
                                 false, 0, NULL, false, false);
    }

    if (strcmp(op, "complete") == 0) {
        qs->completed = true;
        qs->stars = 3 - qs->lost;
        if (qs->stars < 1) qs->stars = 1;
        return build_queue_state(qs, op, true, "completed", "Lunch rush cleared!",
                                 false, 0, NULL, true, true);
    }

    *out_http_status = 400;
    return json_error_object("unknown_operation",
                             "Supported queue ops: init, enqueue, dequeue, peek, markGone, isEmpty, isFull, display, complete, reset.");
}

bool queue_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                          int *out_stars, bool *out_completed, char *out_level, size_t level_sz) {
    QueueSession *qs = find_session(session_id);
    if (!qs) return false;
    if (out_score) *out_score = qs->coins;
    if (out_ops) *out_ops = qs->queue.op_count;
    if (out_stars) *out_stars = qs->stars;
    if (out_completed) *out_completed = qs->completed;
    if (out_level && level_sz > 0) snprintf(out_level, level_sz, "%s", qs->level);
    return true;
}
