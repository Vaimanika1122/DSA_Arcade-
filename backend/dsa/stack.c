#include "stack.h"
#include <stdio.h>
#include <string.h>

void initialize(Stack *s) {
    if (!s) {
        return;
    }
    memset(s->blocks, 0, sizeof(s->blocks));
    s->top = -1;
}

bool isEmpty(const Stack *s) {
    if (!s) {
        return true;
    }
    return s->top == -1;
}

bool isFull(const Stack *s) {
    if (!s) {
        return false;
    }
    return s->top >= MAX - 1;
}

int push(Stack *s, int value) {
    if (!s) {
        return STACK_ERR_INVALID;
    }
    if (isFull(s)) {
        return STACK_ERR_OVERFLOW;
    }
    s->blocks[++s->top] = value;
    return STACK_OK;
}

int pop(Stack *s, int *out_value) {
    if (!s) {
        return STACK_ERR_INVALID;
    }
    if (isEmpty(s)) {
        return STACK_ERR_UNDERFLOW;
    }
    int val = s->blocks[s->top];
    s->blocks[s->top--] = 0;
    if (out_value) {
        *out_value = val;
    }
    return STACK_OK;
}

int peek(const Stack *s, int *out_value) {
    if (!s) {
        return STACK_ERR_INVALID;
    }
    if (isEmpty(s)) {
        return STACK_ERR_UNDERFLOW;
    }
    if (out_value) {
        *out_value = s->blocks[s->top];
    }
    return STACK_OK;
}

int stack_size(const Stack *s) {
    if (!s || s->top < 0) {
        return 0;
    }
    return s->top + 1;
}

int stack_display(const Stack *s, int *out_buffer, int max_count) {
    if (!s || !out_buffer || max_count <= 0) {
        return 0;
    }
    int count = stack_size(s);
    if (count > max_count) {
        count = max_count;
    }
    for (int i = 0; i < count; i++) {
        out_buffer[i] = s->blocks[i];
    }
    return count;
}

void stack_print(const Stack *s) {
    if (!s) {
        printf("Stack: (null)\n");
        return;
    }
    printf("Stack [top=%d, height=%d/%d]: [",
           s->top, stack_size(s), MAX);
    for (int i = 0; i <= s->top; i++) {
        printf("%d%s", s->blocks[i], (i < s->top) ? ", " : "");
    }
    printf("]\n");
}
