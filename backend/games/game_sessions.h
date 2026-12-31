#ifndef GAME_SESSIONS_H
#define GAME_SESSIONS_H

#include "../include/cJSON.h"
#include <stdbool.h>
#include <time.h>

#define MAX_GAME_SESSIONS 128
#define SESSION_ID_LEN 33

/* Stack game (Tower Tumble) */
void stack_games_init(void);
void stack_games_cleanup(time_t ttl_seconds);
void stack_games_destroy_all(void);
cJSON *stack_game_handle_op(const cJSON *req, int *out_http_status);
bool stack_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                          int *out_stars, bool *out_completed, char *out_level, size_t level_sz);

/* Queue game (Sushi Rush) */
void queue_games_init(void);
void queue_games_cleanup(time_t ttl_seconds);
void queue_games_destroy_all(void);
cJSON *queue_game_handle_op(const cJSON *req, int *out_http_status);
bool queue_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                          int *out_stars, bool *out_completed, char *out_level, size_t level_sz);

/* Linked List game (Train Station Panic) */
void ll_games_init(void);
void ll_games_cleanup(time_t ttl_seconds);
void ll_games_destroy_all(void);
cJSON *ll_game_handle_op(const cJSON *req, int *out_http_status);
bool ll_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                       int *out_stars, bool *out_completed, char *out_level, size_t level_sz);

/* Sorting game (Candy Factory) */
void sorting_games_init(void);
void sorting_games_cleanup(time_t ttl_seconds);
void sorting_games_destroy_all(void);
cJSON *sorting_game_execute(const cJSON *req, int *out_http_status);
bool sorting_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                            int *out_stars, bool *out_completed, char *out_level, size_t level_sz);

/* Searching game (Find the Imposter) */
void searching_games_init(void);
void searching_games_cleanup(time_t ttl_seconds);
void searching_games_destroy_all(void);
cJSON *searching_game_execute(const cJSON *req, int *out_http_status);
bool searching_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                              int *out_stars, bool *out_completed, char *out_level, size_t level_sz);

/* Maze game (Memory Maze) */
void maze_games_init(void);
void maze_games_cleanup(time_t ttl_seconds);
void maze_games_destroy_all(void);
cJSON *maze_game_handle_op(const cJSON *req, int *out_http_status);
bool maze_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                         int *out_stars, bool *out_completed, char *out_level, size_t level_sz);

/* Runner game (DSA Runner - Binary Search & Bubble Sort gates) */
void runner_games_init(void);
void runner_games_cleanup(time_t ttl_seconds);
void runner_games_destroy_all(void);
cJSON *runner_game_handle_op(const cJSON *req, int *out_http_status);
bool runner_game_get_stats(const char *session_id, int *out_score, int *out_ops,
                           int *out_stars, bool *out_completed, char *out_level, size_t level_sz);

#endif
