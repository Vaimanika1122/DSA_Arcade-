#include "linked_list.h"
#include <stdio.h>
#include <stdlib.h>

static ListNode *create_node(int value) {
    ListNode *node = (ListNode *)malloc(sizeof(ListNode));
    if (!node) {
        return NULL;
    }
    node->data = value;
    node->next = NULL;
    return node;
}

void ll_init(LinkedList *list) {
    if (!list) {
        return;
    }
    list->head = NULL;
    list->size = 0;
    list->op_count = 0;
}

void ll_free(LinkedList *list) {
    if (!list) {
        return;
    }
    ListNode *curr = list->head;
    while (curr) {
        ListNode *next = curr->next;
        free(curr);
        curr = next;
    }
    list->head = NULL;
    list->size = 0;
}

int ll_insertAtBeginning(LinkedList *list, int value) {
    if (!list) {
        return LL_ERR_INVALID;
    }
    ListNode *node = create_node(value);
    if (!node) {
        return LL_ERR_ALLOC;
    }
    node->next = list->head;
    list->head = node;
    list->size++;
    list->op_count++;
    return LL_OK;
}

int ll_insertAtEnd(LinkedList *list, int value) {
    if (!list) {
        return LL_ERR_INVALID;
    }
    ListNode *node = create_node(value);
    if (!node) {
        return LL_ERR_ALLOC;
    }
    if (!list->head) {
        list->head = node;
    } else {
        ListNode *curr = list->head;
        while (curr->next) {
            curr = curr->next;
        }
        curr->next = node;
    }
    list->size++;
    list->op_count++;
    return LL_OK;
}

int ll_insertAtPosition(LinkedList *list, int value, int position) {
    if (!list) {
        return LL_ERR_INVALID;
    }
    if (position < 0 || position > list->size) {
        return LL_ERR_OUT_OF_RANGE;
    }
    if (position == 0) {
        return ll_insertAtBeginning(list, value);
    }
    ListNode *node = create_node(value);
    if (!node) {
        return LL_ERR_ALLOC;
    }
    ListNode *curr = list->head;
    for (int i = 0; i < position - 1; i++) {
        curr = curr->next;
    }
    node->next = curr->next;
    curr->next = node;
    list->size++;
    list->op_count++;
    return LL_OK;
}

int ll_deleteNode(LinkedList *list, int value) {
    if (!list) {
        return LL_ERR_INVALID;
    }
    if (!list->head) {
        return LL_ERR_EMPTY;
    }
    ListNode *curr = list->head;
    ListNode *prev = NULL;
    while (curr && curr->data != value) {
        prev = curr;
        curr = curr->next;
    }
    if (!curr) {
        return LL_ERR_NOT_FOUND;
    }
    if (!prev) {
        list->head = curr->next;
    } else {
        prev->next = curr->next;
    }
    free(curr);
    list->size--;
    list->op_count++;
    return LL_OK;
}

int ll_deleteAtPosition(LinkedList *list, int position, int *out_value) {
    if (!list) {
        return LL_ERR_INVALID;
    }
    if (!list->head) {
        return LL_ERR_EMPTY;
    }
    if (position < 0 || position >= list->size) {
        return LL_ERR_OUT_OF_RANGE;
    }
    ListNode *target = NULL;
    if (position == 0) {
        target = list->head;
        list->head = target->next;
    } else {
        ListNode *curr = list->head;
        for (int i = 0; i < position - 1; i++) {
            curr = curr->next;
        }
        target = curr->next;
        curr->next = target->next;
    }
    if (out_value) {
        *out_value = target->data;
    }
    free(target);
    list->size--;
    list->op_count++;
    return LL_OK;
}

int ll_searchNode(const LinkedList *list, int value, int *out_comparisons) {
    if (out_comparisons) {
        *out_comparisons = 0;
    }
    if (!list || !list->head) {
        return -1;
    }
    int comparisons = 0;
    int index = 0;
    ListNode *curr = list->head;
    while (curr) {
        comparisons++;
        if (curr->data == value) {
            if (out_comparisons) {
                *out_comparisons = comparisons;
            }
            return index;
        }
        curr = curr->next;
        index++;
    }
    if (out_comparisons) {
        *out_comparisons = comparisons;
    }
    return -1;
}

int ll_getAt(const LinkedList *list, int position, int *out_value, int *out_comparisons) {
    if (out_comparisons) {
        *out_comparisons = 0;
    }
    if (!list) {
        return LL_ERR_INVALID;
    }
    if (!list->head) {
        return LL_ERR_EMPTY;
    }
    if (position < 0 || position >= list->size) {
        return LL_ERR_OUT_OF_RANGE;
    }
    ListNode *curr = list->head;
    int comparisons = 1;
    for (int i = 0; i < position; i++) {
        curr = curr->next;
        comparisons++;
    }
    if (out_value) {
        *out_value = curr->data;
    }
    if (out_comparisons) {
        *out_comparisons = comparisons;
    }
    return LL_OK;
}

int ll_traverseList(const LinkedList *list, int *out_buffer, int max_count) {
    if (!list || !out_buffer || max_count <= 0) {
        return 0;
    }
    int count = 0;
    ListNode *curr = list->head;
    while (curr && count < max_count) {
        out_buffer[count++] = curr->data;
        curr = curr->next;
    }
    return count;
}

int ll_reverseList(LinkedList *list) {
    if (!list) {
        return LL_ERR_INVALID;
    }
    ListNode *prev = NULL;
    ListNode *curr = list->head;
    while (curr) {
        ListNode *next = curr->next;
        curr->next = prev;
        prev = curr;
        curr = next;
    }
    list->head = prev;
    list->op_count++;
    return LL_OK;
}

void ll_print(const LinkedList *list) {
    if (!list) {
        printf("LinkedList: (null)\n");
        return;
    }
    printf("HEAD -> ");
    ListNode *curr = list->head;
    while (curr) {
        printf("%d -> ", curr->data);
        curr = curr->next;
    }
    printf("NULL (size=%d, ops=%d)\n", list->size, list->op_count);
}
