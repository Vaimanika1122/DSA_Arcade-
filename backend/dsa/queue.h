#ifndef DSA_QUEUE_H
#define DSA_QUEUE_H

#include <stdbool.h>

#define QUEUE_MAX_CAPACITY 64

#define QUEUE_OK 0
#define QUEUE_ERR_OVERFLOW -1
#define QUEUE_ERR_UNDERFLOW -2
#define QUEUE_ERR_INVALID -3

typedef struct {
    int items[QUEUE_MAX_CAPACITY];
    bool occupied[QUEUE_MAX_CAPACITY];
    int capacity;
    int front;
    int rear;
    int size;
    int op_count;
    int overflow_count;
    int underflow_count;
} CircularQueue;

int queue_init(CircularQueue *q, int capacity);
bool queue_isEmpty(const CircularQueue *q);
bool queue_isFull(const CircularQueue *q);
int queue_size(const CircularQueue *q);
int queue_enqueue(CircularQueue *q, int value);
int queue_dequeue(CircularQueue *q, int *out_value);
int queue_peek(const CircularQueue *q, int *out_value);
int queue_peekRear(const CircularQueue *q, int *out_value);
void queue_clear(CircularQueue *q);
int queue_display(const CircularQueue *q, int *out_buffer, int max_count);
void queue_print(const CircularQueue *q);

#endif
