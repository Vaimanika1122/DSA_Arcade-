#ifndef DSA_DB_H
#define DSA_DB_H

#include "../include/cJSON.h"
#include <stdbool.h>

#define DB_OK 0
#define DB_ERR -1
#define DB_ERR_EXISTS -2
#define DB_ERR_NOT_FOUND -3
#define DB_ERR_AUTH -4

int db_init(const char *db_path);
void db_close(void);
bool db_is_open(void);

int db_create_user(const char *username, const char *password, int *out_user_id);
int db_authenticate_user(const char *username, const char *password, int *out_user_id, char *out_username, int name_sz);
bool db_user_exists(int user_id);
int db_get_or_create_guest(int *out_user_id);

int db_record_game_score(int user_id, const char *game_name, const char *level,
                         int score, int operations_completed, bool completed,
                         int *out_session_db_id);

int db_unlock_achievement_by_name(int user_id, const char *ach_name);

cJSON *db_get_leaderboard(const char *game_filter, int limit);
cJSON *db_get_user_progress(int user_id);
int db_sync_local_progress(int user_id, const cJSON *local_profile);

#endif
