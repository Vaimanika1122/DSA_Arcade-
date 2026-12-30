#include "sorting.h"
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

void sort_trace_init(SortTrace *trace) {
    if (!trace) {
        return;
    }
    trace->steps = NULL;
    trace->count = 0;
    trace->capacity = 0;
}

void sort_trace_free(SortTrace *trace) {
    if (!trace) {
        return;
    }
    free(trace->steps);
    trace->steps = NULL;
    trace->count = 0;
    trace->capacity = 0;
}

static void record_step(SortTrace *trace, const int *arr, int n,
                        const char *type, int line, int idx_a, int idx_b,
                        int min_idx, int key_idx, int key_val, int hole_idx,
                        int pass, const char *fmt, ...) {
    if (!trace || trace->count >= SORT_TRACE_MAX_STEPS) {
        return;
    }
    if (trace->count >= trace->capacity) {
        int new_cap = (trace->capacity == 0) ? 32 : trace->capacity * 2;
        if (new_cap > SORT_TRACE_MAX_STEPS) {
            new_cap = SORT_TRACE_MAX_STEPS;
        }
        SortStep *grown = (SortStep *)realloc(trace->steps, (size_t)new_cap * sizeof(SortStep));
        if (!grown) {
            return;
        }
        trace->steps = grown;
        trace->capacity = new_cap;
    }
    SortStep *step = &trace->steps[trace->count++];
    memset(step, 0, sizeof(*step));
    step->line = line;
    step->idx_a = idx_a;
    step->idx_b = idx_b;
    step->min_idx = min_idx;
    step->key_idx = key_idx;
    step->key_val = key_val;
    step->hole_idx = hole_idx;
    step->pass = pass;
    snprintf(step->type, sizeof(step->type), "%s", type ? type : "step");

    va_list args;
    va_start(args, fmt);
    vsnprintf(step->message, sizeof(step->message), fmt, args);
    va_end(args);

    int copy_n = (n > SORT_MAX_ITEMS) ? SORT_MAX_ITEMS : n;
    for (int i = 0; i < copy_n; i++) {
        step->snapshot[i] = arr[i];
    }
    step->snapshot_len = copy_n;
}

static void reset_stats(SortStats *stats) {
    if (stats) {
        stats->comparisons = 0;
        stats->swaps = 0;
        stats->shifts = 0;
        stats->passes = 0;
    }
}

bool sort_is_sorted(const int *arr, int n) {
    if (n <= 1) {
        return true;
    }
    if (!arr) {
        return false;
    }
    for (int i = 1; i < n; i++) {
        if (arr[i - 1] > arr[i]) {
            return false;
        }
    }
    return true;
}

int sort_bubble(int *arr, int n, SortStats *stats, SortTrace *trace) {
    if (n < 0 || (n > 0 && !arr)) {
        return SORT_ERR_INVALID;
    }
    reset_stats(stats);
    if (n <= 1) {
        record_step(trace, arr, n, "done", 10, -1, -1, -1, -1, 0, -1, 0,
                    "Array is already sorted.");
        return SORT_OK;
    }
    for (int i = 0; i < n - 1; i++) {
        int pass = i + 1;
        if (stats) {
            stats->passes++;
        }
        record_step(trace, arr, n, "pass", 1, -1, -1, -1, -1, 0, -1, pass,
                    "Pass %d: push the largest of the first %d values to index %d.",
                    pass, n - i, n - i - 1);
        for (int j = 0; j < n - i - 1; j++) {
            int x = arr[j];
            int y = arr[j + 1];
            if (stats) {
                stats->comparisons++;
            }
            record_step(trace, arr, n, "compare", 3, j, j + 1, -1, -1, 0, -1, pass,
                        "Compare %d and %d: is %d > %d?", x, y, x, y);
            if (x > y) {
                arr[j] = y;
                arr[j + 1] = x;
                if (stats) {
                    stats->swaps++;
                }
                record_step(trace, arr, n, "swap", 4, j, j + 1, -1, -1, 0, -1, pass,
                            "%d > %d, so swap indices %d and %d.", x, y, j, j + 1);
            } else {
                record_step(trace, arr, n, "keep", 3, j, j + 1, -1, -1, 0, -1, pass,
                            "%d <= %d: already in order, no swap needed.", x, y);
            }
        }
        record_step(trace, arr, n, "pass_done", 8, n - i - 1, -1, -1, -1, 0, -1, pass,
                    "Pass %d done: %d is in its final place.", pass, arr[n - i - 1]);
    }
    record_step(trace, arr, n, "done", 10, -1, -1, -1, -1, 0, -1, n - 1,
                "Bubble Sort complete.");
    return SORT_OK;
}

int sort_selection(int *arr, int n, SortStats *stats, SortTrace *trace) {
    if (n < 0 || (n > 0 && !arr)) {
        return SORT_ERR_INVALID;
    }
    reset_stats(stats);
    if (n <= 1) {
        record_step(trace, arr, n, "done", 14, -1, -1, -1, -1, 0, -1, 0,
                    "Array is already sorted.");
        return SORT_OK;
    }
    for (int i = 0; i < n - 1; i++) {
        int pass = i + 1;
        int min_idx = i;
        if (stats) {
            stats->passes++;
        }
        record_step(trace, arr, n, "pass", 2, -1, -1, min_idx, -1, 0, -1, pass,
                    "Pass %d: assume index %d (value %d) is the minimum.",
                    pass, i, arr[i]);
        for (int j = i + 1; j < n; j++) {
            if (stats) {
                stats->comparisons++;
            }
            record_step(trace, arr, n, "compare", 4, j, -1, min_idx, -1, 0, -1, pass,
                        "Is %d < current minimum %d?", arr[j], arr[min_idx]);
            if (arr[j] < arr[min_idx]) {
                min_idx = j;
                record_step(trace, arr, n, "new_min", 5, j, -1, min_idx, -1, 0, -1, pass,
                            "Yes: %d is smaller, so minIndex = %d.", arr[min_idx], min_idx);
            }
        }
        if (min_idx != i) {
            int tmp = arr[i];
            arr[i] = arr[min_idx];
            arr[min_idx] = tmp;
            if (stats) {
                stats->swaps++;
            }
            record_step(trace, arr, n, "swap", 9, i, min_idx, min_idx, -1, 0, -1, pass,
                        "Smallest is %d: swap it into index %d.", arr[i], i);
        } else {
            record_step(trace, arr, n, "keep", 8, i, -1, min_idx, -1, 0, -1, pass,
                        "minIndex equals i: %d is already in the right place.", arr[i]);
        }
    }
    record_step(trace, arr, n, "done", 14, -1, -1, -1, -1, 0, -1, n - 1,
                "Selection Sort complete.");
    return SORT_OK;
}

int sort_insertion(int *arr, int n, SortStats *stats, SortTrace *trace) {
    if (n < 0 || (n > 0 && !arr)) {
        return SORT_ERR_INVALID;
    }
    reset_stats(stats);
    if (n <= 1) {
        record_step(trace, arr, n, "done", 10, -1, -1, -1, -1, 0, -1, 0,
                    "Array is already sorted.");
        return SORT_OK;
    }
    for (int i = 1; i < n; i++) {
        int key = arr[i];
        int j = i - 1;
        if (stats) {
            stats->passes++;
        }
        record_step(trace, arr, n, "lift", 2, -1, -1, -1, i, key, i, i,
                    "KEY = %d: lift it out of index %d to make room.", key, i);
        while (j >= 0) {
            if (stats) {
                stats->comparisons++;
            }
            record_step(trace, arr, n, "compare", 4, j, -1, -1, j + 1, key, j + 1, i,
                        "Is arr[%d] = %d > key %d?", j, arr[j], key);
            if (arr[j] <= key) {
                break;
            }
            arr[j + 1] = arr[j];
            if (stats) {
                stats->shifts++;
            }
            record_step(trace, arr, n, "shift", 5, j + 1, -1, -1, j, key, j, i,
                        "%d > %d: shift %d one place right.", arr[j + 1], key, arr[j + 1]);
            j--;
        }
        arr[j + 1] = key;
        record_step(trace, arr, n, "insert", 8, j + 1, -1, -1, -1, key, -1, i,
                    "Insert KEY %d at index %d. Sorted section has %d items.",
                    key, j + 1, i + 1);
    }
    record_step(trace, arr, n, "done", 10, -1, -1, -1, -1, 0, -1, n - 1,
                "Insertion Sort complete.");
    return SORT_OK;
}

static void merge_ranges(int *arr, int n, int *temp, int left, int mid, int right,
                         SortStats *stats, SortTrace *trace) {
    int i = left;
    int j = mid + 1;
    int k = left;
    int pass = (stats) ? ++stats->passes : 0;

    while (i <= mid && j <= right) {
        if (stats) {
            stats->comparisons++;
        }
        record_step(trace, arr, n, "compare", 4, i, j, -1, -1, 0, -1, pass,
                    "Merge compare arr[%d]=%d and arr[%d]=%d.", i, arr[i], j, arr[j]);
        if (arr[i] <= arr[j]) {
            temp[k++] = arr[i++];
        } else {
            temp[k++] = arr[j++];
        }
    }
    while (i <= mid) {
        temp[k++] = arr[i++];
    }
    while (j <= right) {
        temp[k++] = arr[j++];
    }
    for (int idx = left; idx <= right; idx++) {
        if (arr[idx] != temp[idx] && stats) {
            stats->shifts++;
        }
        arr[idx] = temp[idx];
    }
    record_step(trace, arr, n, "merge", 8, left, right, -1, -1, 0, -1, pass,
                "Merged sorted range [%d..%d].", left, right);
}

static void merge_sort_rec(int *arr, int n, int *temp, int left, int right,
                           SortStats *stats, SortTrace *trace) {
    if (left >= right) {
        return;
    }
    int mid = left + (right - left) / 2;
    merge_sort_rec(arr, n, temp, left, mid, stats, trace);
    merge_sort_rec(arr, n, temp, mid + 1, right, stats, trace);
    merge_ranges(arr, n, temp, left, mid, right, stats, trace);
}

int sort_merge(int *arr, int n, SortStats *stats, SortTrace *trace) {
    if (n < 0 || (n > 0 && !arr)) {
        return SORT_ERR_INVALID;
    }
    reset_stats(stats);
    if (n <= 1) {
        record_step(trace, arr, n, "done", 10, -1, -1, -1, -1, 0, -1, 0,
                    "Array is already sorted.");
        return SORT_OK;
    }
    int *temp = (int *)malloc((size_t)n * sizeof(int));
    if (!temp) {
        return SORT_ERR_ALLOC;
    }
    merge_sort_rec(arr, n, temp, 0, n - 1, stats, trace);
    free(temp);
    record_step(trace, arr, n, "done", 10, -1, -1, -1, -1, 0, -1,
                stats ? stats->passes : 0, "Merge Sort complete.");
    return SORT_OK;
}

int sort_execute(const char *algorithm, const int *input, int n,
                 int *output, SortStats *stats, SortTrace *trace) {
    if (!algorithm || n < 0 || (n > 0 && (!input || !output))) {
        return SORT_ERR_INVALID;
    }
    if (n > 0 && output != input) {
        memcpy(output, input, (size_t)n * sizeof(int));
    }
    if (strcmp(algorithm, "bubble") == 0) {
        return sort_bubble(output, n, stats, trace);
    }
    if (strcmp(algorithm, "selection") == 0) {
        return sort_selection(output, n, stats, trace);
    }
    if (strcmp(algorithm, "insertion") == 0) {
        return sort_insertion(output, n, stats, trace);
    }
    if (strcmp(algorithm, "merge") == 0) {
        return sort_merge(output, n, stats, trace);
    }
    return SORT_ERR_UNKNOWN_ALG;
}
