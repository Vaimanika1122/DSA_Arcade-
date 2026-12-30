#ifndef DSA_SEARCHING_H
#define DSA_SEARCHING_H

#include <stdbool.h>

#define SEARCH_TRACE_MAX_STEPS 512

#define SEARCH_OK 0
#define SEARCH_ERR_NOT_SORTED -1
#define SEARCH_ERR_INVALID -2
#define SEARCH_ERR_UNKNOWN_ALG -3

typedef struct {
    int line;
    int cur;
    int low;
    int mid;
    int high;
    int elim_from;
    int elim_to;
    char type[16];
    char message[160];
} SearchStep;

typedef struct {
    SearchStep *steps;
    int count;
    int capacity;
} SearchTrace;

typedef struct {
    int index;
    bool found;
    int comparisons;
    int status;
} SearchResult;

void search_trace_init(SearchTrace *trace);
void search_trace_free(SearchTrace *trace);
bool search_is_sorted(const int *arr, int n);

SearchResult search_linear(const int *arr, int n, int target, SearchTrace *trace);
SearchResult search_binary(const int *arr, int n, int target, SearchTrace *trace);
SearchResult search_execute(const char *algorithm, const int *arr, int n,
                            int target, SearchTrace *trace);

#endif
