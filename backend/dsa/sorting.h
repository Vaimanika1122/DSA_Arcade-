#ifndef DSA_SORTING_H
#define DSA_SORTING_H

#include <stdbool.h>

#define SORT_MAX_ITEMS 128
#define SORT_TRACE_MAX_STEPS 1024

#define SORT_OK 0
#define SORT_ERR_INVALID -1
#define SORT_ERR_UNKNOWN_ALG -2
#define SORT_ERR_ALLOC -3

typedef struct {
    int comparisons;
    int swaps;
    int shifts;
    int passes;
} SortStats;

typedef struct {
    int line;
    int idx_a;
    int idx_b;
    int min_idx;
    int key_idx;
    int key_val;
    int hole_idx;
    int pass;
    char type[16];
    char message[160];
    int snapshot[SORT_MAX_ITEMS];
    int snapshot_len;
} SortStep;

typedef struct {
    SortStep *steps;
    int count;
    int capacity;
} SortTrace;

void sort_trace_init(SortTrace *trace);
void sort_trace_free(SortTrace *trace);
bool sort_is_sorted(const int *arr, int n);

int sort_bubble(int *arr, int n, SortStats *stats, SortTrace *trace);
int sort_selection(int *arr, int n, SortStats *stats, SortTrace *trace);
int sort_insertion(int *arr, int n, SortStats *stats, SortTrace *trace);
int sort_merge(int *arr, int n, SortStats *stats, SortTrace *trace);
int sort_execute(const char *algorithm, const int *input, int n,
                 int *output, SortStats *stats, SortTrace *trace);

#endif
