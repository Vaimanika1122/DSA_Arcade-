#include "../dsa/stack.h"
#include "../games/game_sessions.h"
#include "../include/cJSON.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static cJSON *call_op(const char *json_str, int *out_status) {
    cJSON *req = cJSON_Parse(json_str);
    assert(req != NULL);
    cJSON *res = stack_game_handle_op(req, out_status);
    cJSON_Delete(req);
    assert(res != NULL);
    return res;
}

static void test_core_stack(void) {
    Stack s;
    int val = 0;
    int buf[MAX];

    initialize(&s);
    assert(s.top == -1);
    assert(isEmpty(&s) == true);
    assert(isFull(&s) == false);
    assert(stack_size(&s) == 0);

    assert(pop(&s, &val) == STACK_ERR_UNDERFLOW);
    assert(peek(&s, &val) == STACK_ERR_UNDERFLOW);

    for (int i = 0; i < MAX; i++) {
        assert(push(&s, (i + 1) * 10) == STACK_OK);
        assert(s.top == i);
        assert(stack_size(&s) == i + 1);
    }
    assert(isFull(&s) == true);
    assert(push(&s, 999) == STACK_ERR_OVERFLOW);

    assert(peek(&s, &val) == STACK_OK && val == 100);
    assert(stack_size(&s) == MAX);

    assert(stack_display(&s, buf, MAX) == MAX);
    assert(buf[0] == 10 && buf[MAX - 1] == 100);

    for (int i = MAX - 1; i >= 0; i--) {
        assert(pop(&s, &val) == STACK_OK && val == (i + 1) * 10);
    }
    assert(isEmpty(&s) == true);
    assert(pop(&s, &val) == STACK_ERR_UNDERFLOW);
}

static void test_ball_sort_session(void) {
    stack_games_init();
    int status = 0;

    cJSON *init = call_op("{\"operation\":\"init\",\"session_id\":\"bs_1\"}", &status);
    assert(status == 200);
    cJSON *tubes = cJSON_GetObjectItem(init, "tubes");
    assert(cJSON_GetArraySize(tubes) == 6);
    assert(cJSON_GetArraySize(cJSON_GetArrayItem(tubes, 0)) == 4);
    assert(cJSON_GetArraySize(cJSON_GetArrayItem(tubes, 4)) == 0);
    assert(cJSON_GetArraySize(cJSON_GetArrayItem(tubes, 5)) == 0);
    int t0_top = cJSON_GetArrayItem(cJSON_GetArrayItem(tubes, 0), 3)->valueint;
    cJSON_Delete(init);

    /* Invalid: move from empty tube 4 -> tube 5 */
    cJSON *empty_mv = call_op("{\"operation\":\"move\",\"session_id\":\"bs_1\",\"from\":4,\"to\":5}", &status);
    assert(status == 409);
    assert(strcmp(cJSON_GetObjectItem(empty_mv, "status")->valuestring, "empty_source") == 0);
    cJSON_Delete(empty_mv);

    /* Invalid: move into full tube 0 -> tube 1 */
    cJSON *full_mv = call_op("{\"operation\":\"move\",\"session_id\":\"bs_1\",\"from\":0,\"to\":1}", &status);
    assert(status == 409);
    assert(strcmp(cJSON_GetObjectItem(full_mv, "status")->valuestring, "tube_full") == 0);
    cJSON_Delete(full_mv);

    /* Valid: move top of tube 0 -> empty tube 4 */
    cJSON *ok_mv = call_op("{\"operation\":\"move\",\"session_id\":\"bs_1\",\"from\":0,\"to\":4}", &status);
    assert(status == 200);
    assert(cJSON_GetObjectItem(ok_mv, "moves")->valueint == 1);
    assert(cJSON_GetObjectItem(ok_mv, "undo_size")->valueint == 1);
    assert(cJSON_GetObjectItem(ok_mv, "ball")->valueint == t0_top);
    cJSON_Delete(ok_mv);

    /* Undo restores tube 0 & empties tube 4 */
    cJSON *undo = call_op("{\"operation\":\"undo\",\"session_id\":\"bs_1\"}", &status);
    assert(status == 200);
    assert(cJSON_GetObjectItem(undo, "undos")->valueint == 1);
    assert(cJSON_GetObjectItem(undo, "undo_size")->valueint == 0);
    cJSON *u_tubes = cJSON_GetObjectItem(undo, "tubes");
    assert(cJSON_GetArraySize(cJSON_GetArrayItem(u_tubes, 0)) == 4);
    assert(cJSON_GetArraySize(cJSON_GetArrayItem(u_tubes, 4)) == 0);
    cJSON_Delete(undo);

    /* Undo on empty history -> 409 undo_empty */
    cJSON *undo2 = call_op("{\"operation\":\"undo\",\"session_id\":\"bs_1\"}", &status);
    assert(status == 409);
    assert(strcmp(cJSON_GetObjectItem(undo2, "status")->valuestring, "undo_empty") == 0);
    cJSON_Delete(undo2);

    /* Second independent session does not affect bs_1 */
    cJSON *init2 = call_op("{\"operation\":\"init\",\"session_id\":\"bs_2\"}", &status);
    assert(status == 200);
    cJSON_Delete(init2);
    cJSON *mv2 = call_op("{\"operation\":\"move\",\"session_id\":\"bs_2\",\"from\":1,\"to\":5}", &status);
    assert(status == 200 && cJSON_GetObjectItem(mv2, "moves")->valueint == 1);
    cJSON_Delete(mv2);

    cJSON *st1 = call_op("{\"operation\":\"state\",\"session_id\":\"bs_1\"}", &status);
    assert(status == 200 && cJSON_GetObjectItem(st1, "moves")->valueint == 1);
    assert(cJSON_GetObjectItem(st1, "undo_size")->valueint == 0);
    cJSON_Delete(st1);

    /* Next level progresses difficulty (5 colours, 7 tubes, then 6 colours, 8 tubes) */
    cJSON *lv2 = call_op("{\"operation\":\"next_level\",\"session_id\":\"bs_1\"}", &status);
    assert(status == 200);
    assert(cJSON_GetObjectItem(lv2, "level_num")->valueint == 2);
    assert(cJSON_GetObjectItem(lv2, "num_colors")->valueint == 5);
    assert(cJSON_GetObjectItem(lv2, "num_tubes")->valueint == 7);
    assert(cJSON_GetArraySize(cJSON_GetObjectItem(lv2, "tubes")) == 7);
    cJSON_Delete(lv2);

    cJSON *lv3 = call_op("{\"operation\":\"next_level\",\"session_id\":\"bs_1\"}", &status);
    assert(status == 200);
    assert(cJSON_GetObjectItem(lv3, "level_num")->valueint == 3);
    assert(cJSON_GetObjectItem(lv3, "num_colors")->valueint == 6);
    assert(cJSON_GetObjectItem(lv3, "num_tubes")->valueint == 8);
    cJSON_Delete(lv3);

    stack_games_destroy_all();
}

int main(void) {
    test_core_stack();
    test_ball_sort_session();
    printf("test_stack: ALL PASSED\n");
    return 0;
}
