#include "../dsa/searching.h"
#include <assert.h>
#include <stdio.h>

int main(void) {
    int empty[1] = {0};
    int single[] = {7};
    int sorted[] = {10, 20, 30, 40, 50, 60};
    int unsorted[] = {30, 10, 50, 20};
    SearchTrace trace;
    SearchResult r;

    /* Empty array */
    r = search_linear(empty, 0, 10, NULL);
    assert(r.status == SEARCH_OK && !r.found && r.index == -1 && r.comparisons == 0);
    r = search_binary(empty, 0, 10, NULL);
    assert(r.status == SEARCH_OK && !r.found && r.index == -1 && r.comparisons == 0);

    /* Single element */
    r = search_linear(single, 1, 7, NULL);
    assert(r.status == SEARCH_OK && r.found && r.index == 0 && r.comparisons == 1);
    r = search_linear(single, 1, 8, NULL);
    assert(r.status == SEARCH_OK && !r.found && r.index == -1 && r.comparisons == 1);
    r = search_binary(single, 1, 7, NULL);
    assert(r.status == SEARCH_OK && r.found && r.index == 0 && r.comparisons == 1);
    r = search_binary(single, 1, 8, NULL);
    assert(r.status == SEARCH_OK && !r.found && r.index == -1 && r.comparisons == 1);

    /* Linear search on unsorted */
    search_trace_init(&trace);
    r = search_linear(unsorted, 4, 50, &trace);
    assert(r.status == SEARCH_OK && r.found && r.index == 2 && r.comparisons == 3);
    assert(trace.count >= 3);
    search_trace_free(&trace);

    r = search_linear(unsorted, 4, 99, NULL);
    assert(r.status == SEARCH_OK && !r.found && r.index == -1 && r.comparisons == 4);

    /* Binary search on sorted */
    search_trace_init(&trace);
    r = search_binary(sorted, 6, 50, &trace);
    assert(r.status == SEARCH_OK && r.found && r.index == 4 && r.comparisons <= 3);
    assert(trace.count >= 3);
    search_trace_free(&trace);

    r = search_binary(sorted, 6, 10, NULL);
    assert(r.status == SEARCH_OK && r.found && r.index == 0);
    r = search_binary(sorted, 6, 60, NULL);
    assert(r.status == SEARCH_OK && r.found && r.index == 5);
    r = search_binary(sorted, 6, 35, NULL);
    assert(r.status == SEARCH_OK && !r.found && r.index == -1);

    /* Binary search rejects unsorted array */
    r = search_binary(unsorted, 4, 30, NULL);
    assert(r.status == SEARCH_ERR_NOT_SORTED && !r.found && r.index == -1);

    /* Unknown algorithm */
    r = search_execute("jump", sorted, 6, 30, NULL);
    assert(r.status == SEARCH_ERR_UNKNOWN_ALG);

    printf("test_searching: ALL PASSED\n");
    return 0;
}
