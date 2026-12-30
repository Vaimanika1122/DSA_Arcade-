#include "../dsa/linked_list.h"
#include <assert.h>
#include <stdio.h>

int main(void) {
    LinkedList list;
    int buf[16];
    int val = 0;
    int comps = 0;

    ll_init(&list);
    assert(list.head == NULL && list.size == 0);

    /* Empty list operations */
    assert(ll_deleteNode(&list, 10) == LL_ERR_EMPTY);
    assert(ll_deleteAtPosition(&list, 0, &val) == LL_ERR_EMPTY);
    assert(ll_searchNode(&list, 10, &comps) == -1 && comps == 0);
    assert(ll_reverseList(&list) == LL_OK && list.head == NULL);
    assert(ll_traverseList(&list, buf, 16) == 0);

    /* Insert beginning, end, position */
    assert(ll_insertAtBeginning(&list, 20) == LL_OK);
    assert(ll_insertAtBeginning(&list, 10) == LL_OK);
    assert(ll_insertAtEnd(&list, 40) == LL_OK);
    assert(ll_insertAtPosition(&list, 30, 2) == LL_OK);
    assert(ll_insertAtPosition(&list, 5, 0) == LL_OK);
    assert(ll_insertAtPosition(&list, 50, 5) == LL_OK);

    /* Invalid positions */
    assert(ll_insertAtPosition(&list, 99, -1) == LL_ERR_OUT_OF_RANGE);
    assert(ll_insertAtPosition(&list, 99, 7) == LL_ERR_OUT_OF_RANGE);

    int n = ll_traverseList(&list, buf, 16);
    assert(n == 6);
    assert(buf[0] == 5 && buf[1] == 10 && buf[2] == 20 &&
           buf[3] == 30 && buf[4] == 40 && buf[5] == 50);

    /* Search & getAt */
    assert(ll_searchNode(&list, 5, &comps) == 0 && comps == 1);
    assert(ll_searchNode(&list, 30, &comps) == 3 && comps == 4);
    assert(ll_searchNode(&list, 999, &comps) == -1 && comps == 6);
    assert(ll_getAt(&list, 2, &val, &comps) == LL_OK && val == 20 && comps == 3);
    assert(ll_getAt(&list, 6, &val, &comps) == LL_ERR_OUT_OF_RANGE);

    /* Reverse list */
    assert(ll_reverseList(&list) == LL_OK);
    n = ll_traverseList(&list, buf, 16);
    assert(n == 6);
    assert(buf[0] == 50 && buf[1] == 40 && buf[2] == 30 &&
           buf[3] == 20 && buf[4] == 10 && buf[5] == 5);

    /* Delete by value & position */
    assert(ll_deleteNode(&list, 50) == LL_OK);
    assert(ll_deleteNode(&list, 5) == LL_OK);
    assert(ll_deleteNode(&list, 30) == LL_OK);
    assert(ll_deleteNode(&list, 999) == LL_ERR_NOT_FOUND);
    assert(ll_deleteAtPosition(&list, 1, &val) == LL_OK && val == 20);
    assert(ll_deleteAtPosition(&list, 5, &val) == LL_ERR_OUT_OF_RANGE);

    n = ll_traverseList(&list, buf, 16);
    assert(n == 2 && buf[0] == 40 && buf[1] == 10);

    ll_free(&list);
    assert(list.head == NULL && list.size == 0);

    printf("test_linked_list: ALL PASSED\n");
    return 0;
}
