#include "../dsa/queue.h"
#include <assert.h>
#include <stdio.h>

int main(void) {
    CircularQueue q;
    int val = 0;
    int buf[16];

    assert(queue_init(&q, 3) == QUEUE_OK);
    assert(queue_isEmpty(&q) == true);
    assert(queue_isFull(&q) == false);

    /* Underflow */
    assert(queue_dequeue(&q, &val) == QUEUE_ERR_UNDERFLOW);
    assert(queue_peek(&q, &val) == QUEUE_ERR_UNDERFLOW);
    assert(q.underflow_count == 1);

    /* Enqueue to full */
    assert(queue_enqueue(&q, 100) == QUEUE_OK);
    assert(queue_enqueue(&q, 200) == QUEUE_OK);
    assert(queue_enqueue(&q, 300) == QUEUE_OK);
    assert(queue_isFull(&q) == true);
    assert(queue_size(&q) == 3);

    /* Overflow */
    assert(queue_enqueue(&q, 400) == QUEUE_ERR_OVERFLOW);
    assert(q.overflow_count == 1);

    /* Peek front & rear */
    assert(queue_peek(&q, &val) == QUEUE_OK && val == 100);
    assert(queue_peekRear(&q, &val) == QUEUE_OK && val == 300);

    /* Dequeue two elements to free slots at front */
    assert(queue_dequeue(&q, &val) == QUEUE_OK && val == 100);
    assert(queue_dequeue(&q, &val) == QUEUE_OK && val == 200);
    assert(q.front == 2 && q.size == 1);

    /* Circular wraparound enqueue */
    assert(queue_enqueue(&q, 400) == QUEUE_OK);
    assert(q.rear == 0);
    assert(queue_enqueue(&q, 500) == QUEUE_OK);
    assert(q.rear == 1);
    assert(queue_isFull(&q) == true);

    /* Logical FIFO display order */
    int n = queue_display(&q, buf, 16);
    assert(n == 3 && buf[0] == 300 && buf[1] == 400 && buf[2] == 500);

    /* Drain in FIFO order */
    assert(queue_dequeue(&q, &val) == QUEUE_OK && val == 300);
    assert(queue_dequeue(&q, &val) == QUEUE_OK && val == 400);
    assert(queue_dequeue(&q, &val) == QUEUE_OK && val == 500);
    assert(queue_isEmpty(&q) == true);

    /* Invalid capacity */
    assert(queue_init(&q, -2) == QUEUE_ERR_INVALID);
    assert(queue_init(&q, QUEUE_MAX_CAPACITY + 1) == QUEUE_ERR_INVALID);

    printf("test_queue: ALL PASSED\n");
    return 0;
}
