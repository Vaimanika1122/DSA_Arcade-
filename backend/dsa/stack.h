#ifndef DSA_STACK_H
#define DSA_STACK_H

#include <stdbool.h>

#define STACK_MAX_CAPACITY 64

#define STACK_OK 0
#define STACK_ERR_OVERFLOW -1
#define STACK_ERR_UNDERFLOW -2
#define STACK_ERR_INVALID -3

typedef struct {
    int items[STACK_MAX_CAPACITY];
    int capacity;
    int top;
    int op_count;
    int overflow_count;
    int underflow_count;
} Stack;

int stack_init(Stack *s, int capacity);
bool stack_isEmpty(const Stack *s);
bool stack_isFull(const Stack *s);
int stack_size(const Stack *s);
int stack_push(Stack *s, int value);
int stack_pop(Stack *s, int *out_value);
int stack_peek(const Stack *s, int *out_value);
void stack_clear(Stack *s);
int stack_display(const Stack *s, int *out_buffer, int max_count);
void stack_print(const Stack *s);

#endif
