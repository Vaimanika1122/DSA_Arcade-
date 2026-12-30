#include "../dsa/sorting.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static void run_case(const char *alg, const int *input, const int *expected, int n) {
    int out[32];
    SortStats stats;
    SortTrace trace;
    sort_trace_init(&trace);

    int rc = sort_execute(alg, input, n, out, &stats, &trace);
    assert(rc == SORT_OK);
    assert(sort_is_sorted(out, n));
    for (int i = 0; i < n; i++) {
        assert(out[i] == expected[i]);
    }
    assert(trace.count >= 1);
    if (n >= 2) {
        assert(stats.comparisons > 0);
    }
    sort_trace_free(&trace);
}

int main(void) {
    const char *algs[] = {"bubble", "selection", "insertion", "merge"};
    int empty[1] = {0};
    int single[] = {42};
    int sorted[] = {1, 2, 3, 4, 5};
    int reversed[] = {5, 4, 3, 2, 1};
    int reversed_exp[] = {1, 2, 3, 4, 5};
    int dups[] = {4, 2, 4, 1, 2, 1};
    int dups_exp[] = {1, 1, 2, 2, 4, 4};
    int negs[] = {-3, 10, -1, 0, -10, 5};
    int negs_exp[] = {-10, -3, -1, 0, 5, 10};

    for (int i = 0; i < 4; i++) {
        run_case(algs[i], empty, empty, 0);
        run_case(algs[i], single, single, 1);
        run_case(algs[i], sorted, sorted, 5);
        run_case(algs[i], reversed, reversed_exp, 5);
        run_case(algs[i], dups, dups_exp, 6);
        run_case(algs[i], negs, negs_exp, 6);
    }

    int out[4];
    SortStats stats;
    assert(sort_execute("bogus", single, 1, out, &stats, NULL) == SORT_ERR_UNKNOWN_ALG);

    printf("test_sorting: ALL PASSED\n");
    return 0;
}
