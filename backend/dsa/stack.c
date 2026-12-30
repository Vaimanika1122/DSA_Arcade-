#include "stack.h"
#include <stdio.h>
#include <string.h>

int stack_init(Stack *s, int capacity) {
    if (!s || capacity <= 0 || capacity > STACK_MAX_CAPACITY) {
        return STACK_ERR_INVALID;
    }
    memset(s->items, 0, sizeof(s->items));
    s->capacity = capacity;
    s->top = -1;
    s->op_count = 0;
    s->overflow_count = 0;
    s->underflow_count = 0;
    return STACK_OK;
}

bool stack_isEmpty(const Stack *s) {
    if (!s) {
        return true;
    }
    return s->top == -1;
}

bool stack_isFull(const Stack *s) {
    if (!s) {
        return false;
    }
    return s->top >= s->capacity - 1;
}

int stack_size(const Stack *s) {
    if (!s || s->top < 0) {
        return 0;
    }
    return s->top + 1;
}

int stack_push(Stack *s, int value) {
    if (!s) {
        return STACK_ERR_INVALID;
    }
    if (stack_isFull(s)) {
        s->overflow_count++;
        return STACK_ERR_OVERFLOW;
    }
    s->items[++s->top] = value;
    s->op_count++;
    return STACK_OK;
}

int stack_pop(Stack *s, int *out_value) {
    if (!s) {
        return STACK_ERR_INVALID;
    }
    if (stack_isEmpty(s)) {
        s->underflow_count++;
        return STACK_ERR_UNDERFLOW;
    }
    int val = s->items[s->top];
    s->items[s->top--] = 0;
    s->op_count++;
    if (out_value) {
        *out_value = val;
    }
    return STACK_OK;
}

int stack_peek(const Stack *s, int *out_value) {
    if (!s) {
        return STACK_ERR_INVALID;
    }
    if (stack_isEmpty(s)) {
        return STACK_ERR_UNDERFLOW;
    }
    if (out_value) {
        *out_value = s->items[s->top];
    }
    return STACK_OK;
}

void stack_clear(Stack *s) {
    if (!s) {
        return;
    }
    memset(s->items, 0, sizeof(s->items));
    s->top = -1;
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
        out_buffer[i] = s->items[i];
    }
    return count;
}

void stack_print(const Stack *s) {
    if (!s) {
        printf("Stack: (null)\n");
        return;
    }
    printf("Stack [top=%d, size=%d/%d, ops=%d]: [",
           s->top, stack_size(s), s->capacity, s->op_count);
    for (int i = 0; i <= s->top; i++) {
        printf("%d%s", s->items[i], (i < s->top) ? ", " : "");
    }
    printf("]\n");
}
