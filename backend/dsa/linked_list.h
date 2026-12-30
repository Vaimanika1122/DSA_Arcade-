#ifndef DSA_LINKED_LIST_H
#define DSA_LINKED_LIST_H

#include <stdbool.h>

#define LL_OK 0
#define LL_ERR_EMPTY -1
#define LL_ERR_NOT_FOUND -2
#define LL_ERR_OUT_OF_RANGE -3
#define LL_ERR_ALLOC -4
#define LL_ERR_INVALID -5

typedef struct ListNode {
    int data;
    struct ListNode *next;
} ListNode;

typedef struct {
    ListNode *head;
    int size;
    int op_count;
} LinkedList;

void ll_init(LinkedList *list);
void ll_free(LinkedList *list);
int ll_insertAtBeginning(LinkedList *list, int value);
int ll_insertAtEnd(LinkedList *list, int value);
int ll_insertAtPosition(LinkedList *list, int value, int position);
int ll_deleteNode(LinkedList *list, int value);
int ll_deleteAtPosition(LinkedList *list, int position, int *out_value);
int ll_searchNode(const LinkedList *list, int value, int *out_comparisons);
int ll_getAt(const LinkedList *list, int position, int *out_value, int *out_comparisons);
int ll_traverseList(const LinkedList *list, int *out_buffer, int max_count);
int ll_reverseList(LinkedList *list);
void ll_print(const LinkedList *list);

#endif
