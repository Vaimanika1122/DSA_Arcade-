#include "json.h"
#include <stdlib.h>
#include <string.h>

cJSON *json_parse_body(const char *body, size_t len) {
    if (!body || len == 0) {
        return NULL;
    }
    return cJSON_ParseWithLength(body, len);
}

const char *json_get_string(const cJSON *obj, const char *key, const char *fallback) {
    if (!obj || !key) {
        return fallback;
    }
    const cJSON *item = cJSON_GetObjectItemCaseSensitive(obj, key);
    if (cJSON_IsString(item) && item->valuestring) {
        return item->valuestring;
    }
    return fallback;
}

bool json_get_int(const cJSON *obj, const char *key, int *out_val) {
    if (!obj || !key || !out_val) {
        return false;
    }
    const cJSON *item = cJSON_GetObjectItemCaseSensitive(obj, key);
    if (!cJSON_IsNumber(item)) {
        return false;
    }
    *out_val = item->valueint;
    return true;
}

bool json_get_bool(const cJSON *obj, const char *key, bool *out_val) {
    if (!obj || !key || !out_val) {
        return false;
    }
    const cJSON *item = cJSON_GetObjectItemCaseSensitive(obj, key);
    if (!cJSON_IsBool(item)) {
        return false;
    }
    *out_val = cJSON_IsTrue(item) ? true : false;
    return true;
}

int json_get_int_array(const cJSON *obj, const char *key, int *out_arr, int max_len) {
    if (!obj || !key || !out_arr || max_len <= 0) {
        return -1;
    }
    const cJSON *arr = cJSON_GetObjectItemCaseSensitive(obj, key);
    if (!cJSON_IsArray(arr)) {
        return -1;
    }
    int count = cJSON_GetArraySize(arr);
    if (count > max_len) {
        return -2;
    }
    for (int i = 0; i < count; i++) {
        const cJSON *el = cJSON_GetArrayItem(arr, i);
        if (!cJSON_IsNumber(el)) {
            return -1;
        }
        out_arr[i] = el->valueint;
    }
    return count;
}

cJSON *json_int_array(const int *arr, int n) {
    cJSON *out = cJSON_CreateArray();
    if (!out) {
        return NULL;
    }
    for (int i = 0; i < n; i++) {
        cJSON_AddItemToArray(out, cJSON_CreateNumber(arr[i]));
    }
    return out;
}

cJSON *json_error_object(const char *code, const char *message) {
    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", false);
    cJSON_AddStringToObject(root, "error", code ? code : "error");
    cJSON_AddStringToObject(root, "message", message ? message : "Request failed");
    return root;
}

char *json_stringify_and_free(cJSON *root) {
    if (!root) {
        return NULL;
    }
    char *text = cJSON_PrintUnformatted(root);
    cJSON_Delete(root);
    return text;
}
