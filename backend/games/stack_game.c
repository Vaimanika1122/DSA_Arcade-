#include "game_sessions.h"
#include "../dsa/stack.h"
#include "../utils/crypto.h"
#include "../utils/json.h"
#include <stdio.h>
#include <string.h>

#define MAX_TUBES 10
#define MAX_COLORS 8
#define TUBE_CAP 4
#define MAX_UNDO 256

typedef struct {
    int from;
    int to;
    int color;
} MoveRecord;

typedef struct {
    bool active;
    char session_id[SESSION_ID_LEN];
    char level[16];
    int level_num;
    int num_colors;
    int num_tubes;
    Stack tubes[MAX_TUBES];         /* Each tube is a Stack (max 4 balls used) */
    MoveRecord undo_stack[MAX_UNDO];
    int undo_top;                   /* -1 when undo history is empty */
    int moves;
    int undos;
    int invalid_moves;
    int score;
    int stars;
    bool won;
    bool completed;
    unsigned int rng;
    time_t last_used;
} BallSortSession;

static BallSortSession g_sessions[MAX_GAME_SESSIONS];

static unsigned int rng_next(unsigned int *state) {
    *state = (*state * 1664525u + 1013904223u);
    return *state;
}

static unsigned int make_seed(void) {
    unsigned char buf[4] = {0, 0, 0, 0};
    if (crypto_random_bytes(buf, sizeof(buf)) == 0) {
        return ((unsigned int)buf[0] << 24) |
               ((unsigned int)buf[1] << 16) |
               ((unsigned int)buf[2] << 8) |
               ((unsigned int)buf[3]);
    }
    return (unsigned int)time(NULL) ^ 0x5bd1e995u;
}

static bool tube_is_full(const Stack *t) {
    return stack_size(t) >= TUBE_CAP;
}

static bool is_tube_complete(const Stack *t) {
    if (isEmpty(t)) return true;
    if (stack_size(t) != TUBE_CAP) return false;
    int buf[TUBE_CAP];
    int n = stack_display(t, buf, TUBE_CAP);
    for (int i = 1; i < n; i++) {
        if (buf[i] != buf[0]) return false;
    }
    return true;
}

static int colors_for_level(int level_num) {
    int c = 3 + level_num;
    if (c < 4) c = 4;
    if (c > MAX_COLORS) c = MAX_COLORS;
    return c;
}

static int count_complete_tubes(const BallSortSession *bs) {
    int done = 0;
    for (int i = 0; i < bs->num_tubes; i++) {
        if (!isEmpty(&bs->tubes[i]) && is_tube_complete(&bs->tubes[i])) {
            done++;
        }
    }
    return done;
}

static bool is_game_won(const BallSortSession *bs) {
    for (int i = 0; i < bs->num_tubes; i++) {
        if (!is_tube_complete(&bs->tubes[i])) return false;
    }
    return true;
}

static void init_ball_sort_board(BallSortSession *bs, int level_num) {
    if (level_num < 1) level_num = 1;
    bs->level_num = level_num;
    bs->num_colors = colors_for_level(level_num);
    bs->num_tubes = bs->num_colors + 2; /* Always 2 empty helper tubes */

    for (int i = 0; i < MAX_TUBES; i++) {
        initialize(&bs->tubes[i]);
    }
    bs->undo_top = -1;
    bs->moves = 0;
    bs->undos = 0;
    bs->invalid_moves = 0;
    bs->won = false;
    bs->completed = false;

    int total_balls = bs->num_colors * TUBE_CAP;
    int pool[MAX_COLORS * TUBE_CAP];
    int k = 0;
    for (int c = 0; c < bs->num_colors; c++) {
        for (int n = 0; n < TUBE_CAP; n++) {
            pool[k++] = c;
        }
    }

    int tries = 0;
    do {
        for (int i = total_balls - 1; i > 0; i--) {
            int j = (int)(rng_next(&bs->rng) % (unsigned int)(i + 1));
            int tmp = pool[i];
            pool[i] = pool[j];
            pool[j] = tmp;
        }
        for (int i = 0; i < bs->num_tubes; i++) initialize(&bs->tubes[i]);
        for (int i = 0; i < bs->num_colors; i++) {
            for (int n = 0; n < TUBE_CAP; n++) {
                push(&bs->tubes[i], pool[i * TUBE_CAP + n]);
            }
        }
        tries++;
    } while (is_game_won(bs) && tries < 10);
}

static void push_undo(BallSortSession *bs, int from, int to, int color) {
    if (bs->undo_top >= MAX_UNDO - 1) return;
    bs->undo_top++;
    bs->undo_stack[bs->undo_top].from = from;
    bs->undo_stack[bs->undo_top].to = to;
    bs->undo_stack[bs->undo_top].color = color;
}

static bool pop_undo(BallSortSession *bs, MoveRecord *out) {
    if (bs->undo_top < 0) return false;
    *out = bs->undo_stack[bs->undo_top--];
    return true;
}

static int compute_score(const BallSortSession *bs) {
    int base = 800 + bs->level_num * 250;
    int s = base - bs->moves * 12 - bs->undos * 8 - bs->invalid_moves * 5;
    return s > 100 ? s : 100;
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

static BallSortSession *find_session(const char *session_id) {
    if (!session_id || session_id[0] == '\0') return NULL;
    for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
        if (g_sessions[i].active && strcmp(g_sessions[i].session_id, session_id) == 0) {
            g_sessions[i].last_used = time(NULL);
            return &g_sessions[i];
        }
    }
    return NULL;
}

static BallSortSession *create_or_reset_session(const char *requested_id) {
    int slot = -1;
    if (requested_id && requested_id[0] != '\0') {
        for (int i = 0; i < MAX_GAME_SESSIONS; i++) {
            if (g_sessions[i].active && strcmp(g_sessions[i].session_id, requested_id) == 0) {
                slot = i;
                break;
            }
        }
    }
    time_t oldest = 0;
    int oldest_idx = 0;
    for (int i = 0; slot < 0 && i < MAX_GAME_SESSIONS; i++) {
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

    BallSortSession *bs = &g_sessions[slot];
    memset(bs, 0, sizeof(*bs));
    bs->active = true;
    if (requested_id && requested_id[0] != '\0' && strlen(requested_id) < SESSION_ID_LEN) {
        snprintf(bs->session_id, sizeof(bs->session_id), "%s", requested_id);
    } else {
        crypto_generate_token(bs->session_id, sizeof(bs->session_id), 16);
    }
    snprintf(bs->level, sizeof(bs->level), "%s", "play");
    bs->rng = make_seed();
    bs->last_used = time(NULL);
    bs->score = 0;
    bs->stars = 0;
    init_ball_sort_board(bs, 1);
    return bs;
}

static cJSON *build_state_json(const BallSortSession *bs, const char *op, bool ok,
                               const char *status, const char *message,
                               bool has_ball, int ball) {
    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", ok);
    cJSON_AddStringToObject(root, "session_id", bs->session_id);
    cJSON_AddStringToObject(root, "operation", op);
    cJSON_AddStringToObject(root, "status", status);
    cJSON_AddStringToObject(root, "message", message);
    cJSON_AddNumberToObject(root, "capacity", TUBE_CAP);
    cJSON_AddNumberToObject(root, "level_num", bs->level_num);
    cJSON_AddNumberToObject(root, "num_colors", bs->num_colors);
    cJSON_AddNumberToObject(root, "num_tubes", bs->num_tubes);
    cJSON_AddNumberToObject(root, "moves", bs->moves);
    cJSON_AddNumberToObject(root, "undos", bs->undos);
    cJSON_AddNumberToObject(root, "invalid_moves", bs->invalid_moves);
    cJSON_AddNumberToObject(root, "undo_size", bs->undo_top + 1);
    cJSON_AddNumberToObject(root, "complete_tubes", count_complete_tubes(bs));
    cJSON_AddNumberToObject(root, "score", bs->score);
    cJSON_AddNumberToObject(root, "stars", bs->stars);
    cJSON_AddBoolToObject(root, "won", bs->won);
    cJSON_AddBoolToObject(root, "completed", bs->completed);
    if (has_ball) {
        cJSON_AddNumberToObject(root, "ball", ball);
    }

    cJSON *tubes_arr = cJSON_CreateArray();
    for (int i = 0; i < bs->num_tubes; i++) {
        int buf[TUBE_CAP];
        int n = stack_display(&bs->tubes[i], buf, TUBE_CAP);
        cJSON_AddItemToArray(tubes_arr, json_int_array(buf, n));
    }
    cJSON_AddItemToObject(root, "tubes", tubes_arr);
    return root;
}

cJSON *stack_game_handle_op(const cJSON *req, int *out_http_status) {
    *out_http_status = 200;
    const char *op = json_get_string(req, "operation", NULL);
    const char *sid = json_get_string(req, "session_id", NULL);

    if (!op) {
        *out_http_status = 400;
        return json_error_object("invalid_request", "Field 'operation' is required.");
    }

    if (strcmp(op, "init") == 0) {
        BallSortSession *bs = create_or_reset_session(sid);
        int lvl = 1;
        if (json_get_int(req, "level_num", &lvl) && lvl >= 1) {
            init_ball_sort_board(bs, lvl);
        }
        return build_state_json(bs, op, true, "ok",
                                "Ball Sort initialized.",
                                false, 0);
    }

    BallSortSession *bs = find_session(sid);
    if (!bs) {
        bs = create_or_reset_session(sid);
    }

    if (strcmp(op, "reset") == 0) {
        int lvl = bs->level_num;
        json_get_int(req, "level_num", &lvl);
        init_ball_sort_board(bs, lvl);
        return build_state_json(bs, op, true, "ok",
                                "Level restarted.", false, 0);
    }

    if (strcmp(op, "next_level") == 0) {
        init_ball_sort_board(bs, bs->level_num + 1);
        return build_state_json(bs, op, true, "ok",
                                "Advanced to next harder level!", false, 0);
    }

    if (strcmp(op, "move") == 0) {
        int from = -1, to = -1;
        if (!json_get_int(req, "from", &from) || !json_get_int(req, "to", &to) ||
            from < 0 || from >= bs->num_tubes || to < 0 || to >= bs->num_tubes) {
            *out_http_status = 400;
            return json_error_object("invalid_tubes", "Tube index out of range.");
        }
        if (from == to) {
            *out_http_status = 409;
            return build_state_json(bs, op, false, "same_tube",
                                    "Pick a different destination tube.", false, 0);
        }

        Stack *src = &bs->tubes[from];
        Stack *dst = &bs->tubes[to];

        /* Matches the exact C logic displayed in the game panel */
        if (isEmpty(src)) {
            bs->invalid_moves++;
            *out_http_status = 409;
            return build_state_json(bs, op, false, "empty_source",
                                    "Source tube is empty (isEmpty == true).", false, 0);
        }
        if (tube_is_full(dst)) {
            bs->invalid_moves++;
            *out_http_status = 409;
            return build_state_json(bs, op, false, "tube_full",
                                    "Destination tube is full (size == 4).", false, 0);
        }
        int top_src = 0, top_dst = 0;
        peek(src, &top_src);
        if (!isEmpty(dst)) {
            peek(dst, &top_dst);
            if (top_dst != top_src) {
                bs->invalid_moves++;
                *out_http_status = 409;
                return build_state_json(bs, op, false, "color_mismatch",
                                        "Top colors do not match (peek mismatch).", false, 0);
            }
        }

        int ball = 0;
        pop(src, &ball);
        push(dst, ball);
        push_undo(bs, from, to, ball);
        bs->moves++;

        if (is_game_won(bs)) {
            bs->won = true;
            bs->completed = true;
            bs->score += compute_score(bs);
            bs->stars = (bs->moves <= bs->num_colors * 5) ? 3 : (bs->moves <= bs->num_colors * 8) ? 2 : 1;
            return build_state_json(bs, op, true, "won",
                                    "Mission Successful! All tubes sorted!", true, ball);
        }
        return build_state_json(bs, op, true, "ok",
                                "Moved top ball (pop -> push).", true, ball);
    }

    if (strcmp(op, "undo") == 0) {
        MoveRecord m;
        if (!pop_undo(bs, &m)) {
            *out_http_status = 409;
            return build_state_json(bs, op, false, "undo_empty",
                                    "Nothing to undo (undo stack is empty).", false, 0);
        }
        int ball = 0;
        pop(&bs->tubes[m.to], &ball);
        push(&bs->tubes[m.from], ball);
        bs->undos++;
        bs->won = false;
        bs->completed = false;
        return build_state_json(bs, op, true, "ok",
                                "Undid last move (undo pop -> reverse push).", true, ball);
    }

    if (strcmp(op, "state") == 0 || strcmp(op, "display") == 0) {
        return build_state_json(bs, op, true, "ok", "Current Ball Sort state.", false, 0);
    }

    *out_http_status = 400;
    return json_error_object("unknown_operation",
                             "Supported ops: init, reset, next_level, move, undo, state.");
}

bool stack_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                          int *out_stars, bool *out_completed, char *out_level, size_t level_sz) {
    BallSortSession *bs = find_session(session_id);
    if (!bs) return false;
    if (out_score) *out_score = bs->score;
    if (out_ops) *out_ops = bs->moves;
    if (out_stars) *out_stars = bs->stars;
    if (out_completed) *out_completed = bs->completed;
    if (out_level && level_sz > 0) snprintf(out_level, level_sz, "%s", bs->level);
    return true;
}
