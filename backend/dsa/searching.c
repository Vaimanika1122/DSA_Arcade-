#include "searching.h"
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

void search_trace_init(SearchTrace *trace) {
    if (!trace) {
        return;
    }
    trace->steps = NULL;
    trace->count = 0;
    trace->capacity = 0;
}

void search_trace_free(SearchTrace *trace) {
    if (!trace) {
        return;
    }
    free(trace->steps);
    trace->steps = NULL;
    trace->count = 0;
    trace->capacity = 0;
}

static void record_step(SearchTrace *trace, const char *type, int line,
                        int cur, int low, int mid, int high,
                        int elim_from, int elim_to, const char *fmt, ...) {
    if (!trace || trace->count >= SEARCH_TRACE_MAX_STEPS) {
        return;
    }
    if (trace->count >= trace->capacity) {
        int new_cap = (trace->capacity == 0) ? 16 : trace->capacity * 2;
        if (new_cap > SEARCH_TRACE_MAX_STEPS) {
            new_cap = SEARCH_TRACE_MAX_STEPS;
        }
        SearchStep *grown = (SearchStep *)realloc(trace->steps, (size_t)new_cap * sizeof(SearchStep));
        if (!grown) {
            return;
        }
        trace->steps = grown;
        trace->capacity = new_cap;
    }
    SearchStep *step = &trace->steps[trace->count++];
    memset(step, 0, sizeof(*step));
    step->line = line;
    step->cur = cur;
    step->low = low;
    step->mid = mid;
    step->high = high;
    step->elim_from = elim_from;
    step->elim_to = elim_to;
    snprintf(step->type, sizeof(step->type), "%s", type ? type : "step");

    va_list args;
    va_start(args, fmt);
    vsnprintf(step->message, sizeof(step->message), fmt, args);
    va_end(args);
}

bool search_is_sorted(const int *arr, int n) {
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

SearchResult search_linear(const int *arr, int n, int target, SearchTrace *trace) {
    SearchResult res = {-1, false, 0, SEARCH_OK};
    if (n < 0 || (n > 0 && !arr)) {
        res.status = SEARCH_ERR_INVALID;
        return res;
    }
    for (int i = 0; i < n; i++) {
        res.comparisons++;
        record_step(trace, "check", 2, i, -1, -1, -1, -1, -1,
                    "Is arr[%d] = %d equal to the target %d?", i, arr[i], target);
        if (arr[i] == target) {
            res.index = i;
            res.found = true;
            record_step(trace, "found", 3, i, -1, -1, -1, -1, -1,
                        "Match! Target %d found at index %d. return %d;", target, i, i);
            return res;
        }
        record_step(trace, "miss", 2, i, -1, -1, -1, i, i,
                    "%d is not %d. Eliminate index %d and move on.", arr[i], target, i);
    }
    record_step(trace, "not_found", 6, -1, -1, -1, -1, -1, -1,
                "End of the list and no match. return -1;");
    return res;
}

SearchResult search_binary(const int *arr, int n, int target, SearchTrace *trace) {
    SearchResult res = {-1, false, 0, SEARCH_OK};
    if (n < 0 || (n > 0 && !arr)) {
        res.status = SEARCH_ERR_INVALID;
        return res;
    }
    if (!search_is_sorted(arr, n)) {
        res.status = SEARCH_ERR_NOT_SORTED;
        return res;
    }
    if (n == 0) {
        record_step(trace, "not_found", 11, -1, 0, -1, -1, -1, -1,
                    "Array is empty. return -1;");
        return res;
    }
    int low = 0;
    int high = n - 1;
    record_step(trace, "init", 1, -1, low, -1, high, -1, -1,
                "low = 0, high = %d. Every item is still in range.", high);
    while (low <= high) {
        record_step(trace, "loop", 2, -1, low, -1, high, -1, -1,
                    "low (%d) <= high (%d), so the range is not empty.", low, high);
        int mid = low + (high - low) / 2;
        record_step(trace, "mid", 3, -1, low, mid, high, -1, -1,
                    "mid = low + (high - low) / 2 = %d.", mid);
        res.comparisons++;
        record_step(trace, "check", 4, -1, low, mid, high, -1, -1,
                    "Compare arr[%d] = %d with target %d.", mid, arr[mid], target);
        if (arr[mid] == target) {
            res.index = mid;
            res.found = true;
            record_step(trace, "found", 5, -1, low, mid, high, -1, -1,
                        "Equal! Target %d found at index %d. return %d;", target, mid, mid);
            return res;
        }
        if (arr[mid] < target) {
            int old_low = low;
            low = mid + 1;
            record_step(trace, "right", 6, -1, low, mid, high, old_low, mid,
                        "%d < %d: target must be to the RIGHT. low = %d.",
                        arr[mid], target, low);
        } else {
            int old_high = high;
            high = mid - 1;
            record_step(trace, "left", 8, -1, low, mid, high, mid, old_high,
                        "%d > %d: target must be to the LEFT. high = %d.",
                        arr[mid], target, high);
        }
    }
    record_step(trace, "not_found", 11, -1, low, -1, high, -1, -1,
                "low (%d) > high (%d): target not found. return -1;", low, high);
    return res;
}

SearchResult search_execute(const char *algorithm, const int *arr, int n,
                            int target, SearchTrace *trace) {
    SearchResult res = {-1, false, 0, SEARCH_ERR_UNKNOWN_ALG};
    if (!algorithm) {
        res.status = SEARCH_ERR_INVALID;
        return res;
    }
    if (strcmp(algorithm, "linear") == 0) {
        return search_linear(arr, n, target, trace);
    }
    if (strcmp(algorithm, "binary") == 0) {
        return search_binary(arr, n, target, trace);
    }
    return res;
}
