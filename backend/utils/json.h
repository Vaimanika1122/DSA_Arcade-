#ifndef UTIL_JSON_H
#define UTIL_JSON_H

#include "../include/cJSON.h"
#include <stdbool.h>
#include <stddef.h>

cJSON *json_parse_body(const char *body, size_t len);
const char *json_get_string(const cJSON *obj, const char *key, const char *fallback);
bool json_get_int(const cJSON *obj, const char *key, int *out_val);
bool json_get_bool(const cJSON *obj, const char *key, bool *out_val);
int json_get_int_array(const cJSON *obj, const char *key, int *out_arr, int max_len);

cJSON *json_int_array(const int *arr, int n);
cJSON *json_error_object(const char *code, const char *message);
char *json_stringify_and_free(cJSON *root);

#endif
