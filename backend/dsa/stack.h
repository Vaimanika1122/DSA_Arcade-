#ifndef DSA_STACK_H
#define DSA_STACK_H

#include <stdbool.h>

#define MAX 10

#define STACK_OK 0
#define STACK_ERR_OVERFLOW -1
#define STACK_ERR_UNDERFLOW -2
#define STACK_ERR_INVALID -3

typedef struct {
    int blocks[MAX];
    int top;
} Stack;

/* Core array-based Stack API */
void initialize(Stack *s);
bool isEmpty(const Stack *s);
bool isFull(const Stack *s);
int push(Stack *s, int value);
int pop(Stack *s, int *out_value);
int peek(const Stack *s, int *out_value);

/* Helpers */
int stack_size(const Stack *s);
int stack_display(const Stack *s, int *out_buffer, int max_count);
void stack_print(const Stack *s);

#endif
