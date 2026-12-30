#include "../dsa/stack.h"
#include <assert.h>
#include <stdio.h>

int main(void) {
    Stack s;
    int val = 0;
    int buf[16];

    assert(stack_init(&s, 3) == STACK_OK);
    assert(stack_isEmpty(&s) == true);
    assert(stack_isFull(&s) == false);
    assert(stack_size(&s) == 0);

    /* Underflow on empty stack */
    assert(stack_pop(&s, &val) == STACK_ERR_UNDERFLOW);
    assert(stack_peek(&s, &val) == STACK_ERR_UNDERFLOW);
    assert(s.underflow_count == 1);

    /* Push multiple elements (LIFO) */
    assert(stack_push(&s, 10) == STACK_OK);
    assert(stack_push(&s, 20) == STACK_OK);
    assert(stack_push(&s, 30) == STACK_OK);
    assert(stack_isFull(&s) == true);
    assert(stack_size(&s) == 3);
    assert(s.op_count == 3);

    /* Overflow */
    assert(stack_push(&s, 40) == STACK_ERR_OVERFLOW);
    assert(s.overflow_count == 1);

    /* Peek does not mutate */
    assert(stack_peek(&s, &val) == STACK_OK);
    assert(val == 30);
    assert(stack_size(&s) == 3);

    /* Display bottom-to-top */
    int n = stack_display(&s, buf, 16);
    assert(n == 3 && buf[0] == 10 && buf[1] == 20 && buf[2] == 30);

    /* Pop in LIFO order */
    assert(stack_pop(&s, &val) == STACK_OK && val == 30);
    assert(stack_pop(&s, &val) == STACK_OK && val == 20);
    assert(stack_pop(&s, &val) == STACK_OK && val == 10);
    assert(stack_isEmpty(&s) == true);
    assert(s.op_count == 6);

    /* Underflow again */
    assert(stack_pop(&s, &val) == STACK_ERR_UNDERFLOW);
    assert(s.underflow_count == 2);

    /* Invalid capacity */
    assert(stack_init(&s, 0) == STACK_ERR_INVALID);
    assert(stack_init(&s, STACK_MAX_CAPACITY + 1) == STACK_ERR_INVALID);

    printf("test_stack: ALL PASSED\n");
    return 0;
}
