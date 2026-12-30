#include "queue.h"
#include <stdio.h>
#include <string.h>

int queue_init(CircularQueue *q, int capacity) {
    if (!q || capacity <= 0 || capacity > QUEUE_MAX_CAPACITY) {
        return QUEUE_ERR_INVALID;
    }
    memset(q->items, 0, sizeof(q->items));
    memset(q->occupied, 0, sizeof(q->occupied));
    q->capacity = capacity;
    q->front = 0;
    q->rear = -1;
    q->size = 0;
    q->op_count = 0;
    q->overflow_count = 0;
    q->underflow_count = 0;
    return QUEUE_OK;
}

bool queue_isEmpty(const CircularQueue *q) {
    if (!q) {
        return true;
    }
    return q->size == 0;
}

bool queue_isFull(const CircularQueue *q) {
    if (!q) {
        return false;
    }
    return q->size >= q->capacity;
}

int queue_size(const CircularQueue *q) {
    if (!q) {
        return 0;
    }
    return q->size;
}

int queue_enqueue(CircularQueue *q, int value) {
    if (!q) {
        return QUEUE_ERR_INVALID;
    }
    if (queue_isFull(q)) {
        q->overflow_count++;
        return QUEUE_ERR_OVERFLOW;
    }
    q->rear = (q->rear + 1) % q->capacity;
    q->items[q->rear] = value;
    q->occupied[q->rear] = true;
    q->size++;
    q->op_count++;
    return QUEUE_OK;
}

int queue_dequeue(CircularQueue *q, int *out_value) {
    if (!q) {
        return QUEUE_ERR_INVALID;
    }
    if (queue_isEmpty(q)) {
        q->underflow_count++;
        return QUEUE_ERR_UNDERFLOW;
    }
    int val = q->items[q->front];
    q->items[q->front] = 0;
    q->occupied[q->front] = false;
    q->front = (q->front + 1) % q->capacity;
    q->size--;
    q->op_count++;
    if (out_value) {
        *out_value = val;
    }
    return QUEUE_OK;
}

int queue_peek(const CircularQueue *q, int *out_value) {
    if (!q) {
        return QUEUE_ERR_INVALID;
    }
    if (queue_isEmpty(q)) {
        return QUEUE_ERR_UNDERFLOW;
    }
    if (out_value) {
        *out_value = q->items[q->front];
    }
    return QUEUE_OK;
}

int queue_peekRear(const CircularQueue *q, int *out_value) {
    if (!q) {
        return QUEUE_ERR_INVALID;
    }
    if (queue_isEmpty(q)) {
        return QUEUE_ERR_UNDERFLOW;
    }
    if (out_value) {
        *out_value = q->items[q->rear];
    }
    return QUEUE_OK;
}

void queue_clear(CircularQueue *q) {
    if (!q) {
        return;
    }
    memset(q->items, 0, sizeof(q->items));
    memset(q->occupied, 0, sizeof(q->occupied));
    q->front = 0;
    q->rear = -1;
    q->size = 0;
}

int queue_display(const CircularQueue *q, int *out_buffer, int max_count) {
    if (!q || !out_buffer || max_count <= 0) {
        return 0;
    }
    int count = q->size;
    if (count > max_count) {
        count = max_count;
    }
    for (int i = 0; i < count; i++) {
        out_buffer[i] = q->items[(q->front + i) % q->capacity];
    }
    return count;
}

void queue_print(const CircularQueue *q) {
    if (!q) {
        printf("Queue: (null)\n");
        return;
    }
    printf("Queue [front=%d, rear=%d, size=%d/%d, ops=%d]: [",
           q->front, q->rear, q->size, q->capacity, q->op_count);
    for (int i = 0; i < q->size; i++) {
        int idx = (q->front + i) % q->capacity;
        printf("%d%s", q->items[idx], (i < q->size - 1) ? ", " : "");
    }
    printf("]\n");
}
