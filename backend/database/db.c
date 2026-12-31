#include "db.h"
#include "../include/sqlite3.h"
#include "../utils/crypto.h"
#include "../utils/json.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static sqlite3 *g_db = NULL;

static int exec_sql(const char *sql) {
    char *errmsg = NULL;
    int rc = sqlite3_exec(g_db, sql, NULL, NULL, &errmsg);
    if (rc != SQLITE_OK) {
        fprintf(stderr, "[DB] SQL error: %s\n", errmsg ? errmsg : sqlite3_errmsg(g_db));
        sqlite3_free(errmsg);
        return DB_ERR;
    }
    return DB_OK;
}

static void seed_achievements(void) {
    static const struct {
        const char *name;
        const char *desc;
        int points;
    } seeds[] = {
        {"First Tower", "Complete a level in Tower Tumble (Stack).", 50},
        {"Sushi Master", "Complete a level in Sushi Rush (Circular Queue).", 50},
        {"Conductor", "Complete a level in Train Station Panic (Linked List).", 75},
        {"Candy Sorter", "Complete a batch in Candy Factory (Sorting).", 50},
        {"First Case Solved", "Solve your first case in Find the Imposter.", 40},
        {"Binary Detective", "Use Binary Search on 10 or more suspects.", 60},
        {"Not on the List", "Correctly return -1 when a suspect is absent.", 50},
        {"Sorted Out", "Sort a lineup before running Binary Search.", 60},
        {"Master Imposter Caught", "Complete the final boss case.", 150}
    };
    const char *sql =
        "INSERT OR IGNORE INTO achievements (name, description, points) VALUES (?, ?, ?);";
    sqlite3_stmt *stmt = NULL;
    if (sqlite3_prepare_v2(g_db, sql, -1, &stmt, NULL) != SQLITE_OK) {
        return;
    }
    for (size_t i = 0; i < sizeof(seeds) / sizeof(seeds[0]); i++) {
        sqlite3_reset(stmt);
        sqlite3_clear_bindings(stmt);
        sqlite3_bind_text(stmt, 1, seeds[i].name, -1, SQLITE_STATIC);
        sqlite3_bind_text(stmt, 2, seeds[i].desc, -1, SQLITE_STATIC);
        sqlite3_bind_int(stmt, 3, seeds[i].points);
        sqlite3_step(stmt);
    }
    sqlite3_finalize(stmt);
}

int db_init(const char *db_path) {
    if (g_db) {
        db_close();
    }
    const char *path = (db_path && db_path[0] != '\0') ? db_path : "dsa_arcade.db";
    if (sqlite3_open(path, &g_db) != SQLITE_OK) {
        fprintf(stderr, "[DB] Failed to open %s: %s\n", path, g_db ? sqlite3_errmsg(g_db) : "unknown");
        db_close();
        return DB_ERR;
    }

    if (exec_sql("PRAGMA foreign_keys = ON;") != DB_OK ||
        exec_sql("PRAGMA journal_mode = WAL;") != DB_OK) {
        db_close();
        return DB_ERR;
    }

    const char *schema =
        "CREATE TABLE IF NOT EXISTS users ("
        "  id INTEGER PRIMARY KEY AUTOINCREMENT,"
        "  username TEXT NOT NULL UNIQUE,"
        "  password_hash TEXT NOT NULL,"
        "  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP"
        ");"
        "CREATE TABLE IF NOT EXISTS game_sessions ("
        "  id INTEGER PRIMARY KEY AUTOINCREMENT,"
        "  user_id INTEGER NOT NULL,"
        "  game_name TEXT NOT NULL,"
        "  score INTEGER NOT NULL DEFAULT 0,"
        "  operations_completed INTEGER NOT NULL DEFAULT 0,"
        "  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,"
        "  completed_at DATETIME,"
        "  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE"
        ");"
        "CREATE TABLE IF NOT EXISTS progress ("
        "  id INTEGER PRIMARY KEY AUTOINCREMENT,"
        "  user_id INTEGER NOT NULL,"
        "  game_name TEXT NOT NULL,"
        "  level TEXT NOT NULL,"
        "  best_score INTEGER NOT NULL DEFAULT 0,"
        "  total_attempts INTEGER NOT NULL DEFAULT 0,"
        "  completed INTEGER NOT NULL DEFAULT 0,"
        "  UNIQUE(user_id, game_name, level),"
        "  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE"
        ");"
        "CREATE TABLE IF NOT EXISTS achievements ("
        "  id INTEGER PRIMARY KEY AUTOINCREMENT,"
        "  name TEXT NOT NULL UNIQUE,"
        "  description TEXT NOT NULL,"
        "  points INTEGER NOT NULL DEFAULT 0"
        ");"
        "CREATE TABLE IF NOT EXISTS user_achievements ("
        "  user_id INTEGER NOT NULL,"
        "  achievement_id INTEGER NOT NULL,"
        "  unlocked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,"
        "  PRIMARY KEY (user_id, achievement_id),"
        "  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,"
        "  FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE"
        ");"
        "CREATE INDEX IF NOT EXISTS idx_sessions_user ON game_sessions(user_id);"
        "CREATE INDEX IF NOT EXISTS idx_sessions_game_score ON game_sessions(game_name, score DESC);"
        "CREATE INDEX IF NOT EXISTS idx_progress_user ON progress(user_id);";

    if (exec_sql(schema) != DB_OK) {
        db_close();
        return DB_ERR;
    }

    seed_achievements();
    return DB_OK;
}

void db_close(void) {
    if (g_db) {
        sqlite3_close(g_db);
        g_db = NULL;
    }
}

bool db_is_open(void) {
    return g_db != NULL;
}

int db_create_user(const char *username, const char *password, int *out_user_id) {
    if (!g_db || !username || !password || strlen(username) < 2 || strlen(username) > 40 || strlen(password) < 4) {
        return DB_ERR;
    }
    char hash[CRYPTO_HASH_BUF_SIZE];
    if (crypto_hash_password(password, hash, sizeof(hash)) != 0) {
        return DB_ERR;
    }
    const char *sql = "INSERT INTO users (username, password_hash) VALUES (?, ?);";
    sqlite3_stmt *stmt = NULL;
    if (sqlite3_prepare_v2(g_db, sql, -1, &stmt, NULL) != SQLITE_OK) {
        return DB_ERR;
    }
    sqlite3_bind_text(stmt, 1, username, -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, hash, -1, SQLITE_TRANSIENT);
    int rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);

    if (rc == SQLITE_CONSTRAINT) {
        return DB_ERR_EXISTS;
    }
    if (rc != SQLITE_DONE) {
        return DB_ERR;
    }
    if (out_user_id) {
        *out_user_id = (int)sqlite3_last_insert_rowid(g_db);
    }
    return DB_OK;
}

int db_authenticate_user(const char *username, const char *password,
                         int *out_user_id, char *out_username, int name_sz) {
    if (!g_db || !username || !password) {
        return DB_ERR_AUTH;
    }
    const char *sql = "SELECT id, username, password_hash FROM users WHERE username = ?;";
    sqlite3_stmt *stmt = NULL;
    if (sqlite3_prepare_v2(g_db, sql, -1, &stmt, NULL) != SQLITE_OK) {
        return DB_ERR;
    }
    sqlite3_bind_text(stmt, 1, username, -1, SQLITE_TRANSIENT);
    int rc = sqlite3_step(stmt);
    if (rc != SQLITE_ROW) {
        sqlite3_finalize(stmt);
        return DB_ERR_AUTH;
    }
    int uid = sqlite3_column_int(stmt, 0);
    const unsigned char *uname = sqlite3_column_text(stmt, 1);
    const unsigned char *hash = sqlite3_column_text(stmt, 2);
    bool ok = hash && crypto_verify_password(password, (const char *)hash);
    if (ok) {
        if (out_user_id) *out_user_id = uid;
        if (out_username && uname && name_sz > 0) {
            snprintf(out_username, (size_t)name_sz, "%s", (const char *)uname);
        }
    }
    sqlite3_finalize(stmt);
    return ok ? DB_OK : DB_ERR_AUTH;
}

bool db_user_exists(int user_id) {
    if (!g_db || user_id <= 0) return false;
    const char *sql = "SELECT 1 FROM users WHERE id = ?;";
    sqlite3_stmt *stmt = NULL;
    if (sqlite3_prepare_v2(g_db, sql, -1, &stmt, NULL) != SQLITE_OK) return false;
    sqlite3_bind_int(stmt, 1, user_id);
    bool exists = (sqlite3_step(stmt) == SQLITE_ROW);
    sqlite3_finalize(stmt);
    return exists;
}

int db_get_or_create_guest(int *out_user_id) {
    if (!g_db || !out_user_id) return DB_ERR;
    const char *sel = "SELECT id FROM users WHERE username = 'guest';";
    sqlite3_stmt *stmt = NULL;
    if (sqlite3_prepare_v2(g_db, sel, -1, &stmt, NULL) == SQLITE_OK) {
        if (sqlite3_step(stmt) == SQLITE_ROW) {
            *out_user_id = sqlite3_column_int(stmt, 0);
            sqlite3_finalize(stmt);
            return DB_OK;
        }
        sqlite3_finalize(stmt);
    }
    char random_pw[40];
    crypto_generate_token(random_pw, sizeof(random_pw), 16);
    int rc = db_create_user("guest", random_pw, out_user_id);
    if (rc == DB_ERR_EXISTS) {
        if (sqlite3_prepare_v2(g_db, sel, -1, &stmt, NULL) == SQLITE_OK) {
            if (sqlite3_step(stmt) == SQLITE_ROW) {
                *out_user_id = sqlite3_column_int(stmt, 0);
                sqlite3_finalize(stmt);
                return DB_OK;
            }
            sqlite3_finalize(stmt);
        }
        return DB_ERR;
    }
    return rc;
}

int db_unlock_achievement_by_name(int user_id, const char *ach_name) {
    if (!g_db || user_id <= 0 || !ach_name) return DB_ERR;
    const char *sql =
        "INSERT OR IGNORE INTO user_achievements (user_id, achievement_id) "
        "SELECT ?, id FROM achievements WHERE name = ?;";
    sqlite3_stmt *stmt = NULL;
    if (sqlite3_prepare_v2(g_db, sql, -1, &stmt, NULL) != SQLITE_OK) return DB_ERR;
    sqlite3_bind_int(stmt, 1, user_id);
    sqlite3_bind_text(stmt, 2, ach_name, -1, SQLITE_TRANSIENT);
    int rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    return (rc == SQLITE_DONE) ? DB_OK : DB_ERR;
}

int db_record_game_score(int user_id, const char *game_name, const char *level,
                         int score, int operations_completed, bool completed,
                         int *out_session_db_id) {
    if (!g_db || !game_name || !level) return DB_ERR;
    if (!db_user_exists(user_id)) return DB_ERR_NOT_FOUND;

    if (score < 0) score = 0;
    if (operations_completed < 0) operations_completed = 0;

    if (exec_sql("BEGIN IMMEDIATE TRANSACTION;") != DB_OK) {
        return DB_ERR;
    }

    const char *ins_session =
        "INSERT INTO game_sessions (user_id, game_name, score, operations_completed, completed_at) "
        "VALUES (?, ?, ?, ?, CASE WHEN ? THEN CURRENT_TIMESTAMP ELSE NULL END);";
    sqlite3_stmt *stmt = NULL;
    if (sqlite3_prepare_v2(g_db, ins_session, -1, &stmt, NULL) != SQLITE_OK) {
        exec_sql("ROLLBACK;");
        return DB_ERR;
    }
    sqlite3_bind_int(stmt, 1, user_id);
    sqlite3_bind_text(stmt, 2, game_name, -1, SQLITE_TRANSIENT);
    sqlite3_bind_int(stmt, 3, score);
    sqlite3_bind_int(stmt, 4, operations_completed);
    sqlite3_bind_int(stmt, 5, completed ? 1 : 0);
    if (sqlite3_step(stmt) != SQLITE_DONE) {
        sqlite3_finalize(stmt);
        exec_sql("ROLLBACK;");
        return DB_ERR;
    }
    int sid = (int)sqlite3_last_insert_rowid(g_db);
    sqlite3_finalize(stmt);

    const char *upsert =
        "INSERT INTO progress (user_id, game_name, level, best_score, total_attempts, completed) "
        "VALUES (?, ?, ?, ?, 1, ?) "
        "ON CONFLICT(user_id, game_name, level) DO UPDATE SET "
        "  best_score = MAX(progress.best_score, excluded.best_score),"
        "  total_attempts = progress.total_attempts + 1,"
        "  completed = MAX(progress.completed, excluded.completed);";
    if (sqlite3_prepare_v2(g_db, upsert, -1, &stmt, NULL) != SQLITE_OK) {
        exec_sql("ROLLBACK;");
        return DB_ERR;
    }
    sqlite3_bind_int(stmt, 1, user_id);
    sqlite3_bind_text(stmt, 2, game_name, -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, level, -1, SQLITE_TRANSIENT);
    sqlite3_bind_int(stmt, 4, score);
    sqlite3_bind_int(stmt, 5, completed ? 1 : 0);
    if (sqlite3_step(stmt) != SQLITE_DONE) {
        sqlite3_finalize(stmt);
        exec_sql("ROLLBACK;");
        return DB_ERR;
    }
    sqlite3_finalize(stmt);

    if (exec_sql("COMMIT;") != DB_OK) {
        exec_sql("ROLLBACK;");
        return DB_ERR;
    }

    if (completed) {
        if (strcmp(game_name, "stack") == 0) db_unlock_achievement_by_name(user_id, "Ball Sort Solved");
        else if (strcmp(game_name, "queue") == 0) db_unlock_achievement_by_name(user_id, "Sushi Master");
        else if (strcmp(game_name, "linked-list") == 0) db_unlock_achievement_by_name(user_id, "Conductor");
        else if (strcmp(game_name, "sorting") == 0) db_unlock_achievement_by_name(user_id, "Candy Sorter");
        else if (strcmp(game_name, "searching") == 0) db_unlock_achievement_by_name(user_id, "First Case Solved");
    }

    if (out_session_db_id) *out_session_db_id = sid;
    return DB_OK;
}

cJSON *db_get_leaderboard(const char *game_filter, int limit) {
    cJSON *root = cJSON_CreateObject();
    cJSON *entries = cJSON_CreateArray();
    cJSON_AddBoolToObject(root, "ok", true);
    if (game_filter && game_filter[0] != '\0') {
        cJSON_AddStringToObject(root, "game", game_filter);
    } else {
        cJSON_AddStringToObject(root, "game", "all");
    }
    if (!g_db) {
        cJSON_AddItemToObject(root, "leaderboard", entries);
        return root;
    }
    if (limit <= 0 || limit > 100) limit = 20;

    sqlite3_stmt *stmt = NULL;
    if (game_filter && game_filter[0] != '\0' && strcmp(game_filter, "all") != 0) {
        const char *sql =
            "SELECT u.id, u.username, gs.game_name, MAX(gs.score) AS best_score, "
            "       SUM(gs.operations_completed) AS total_ops, COUNT(*) AS sessions "
            "FROM game_sessions gs "
            "JOIN users u ON u.id = gs.user_id "
            "WHERE gs.game_name = ? "
            "GROUP BY u.id, gs.game_name "
            "ORDER BY best_score DESC, total_ops ASC "
            "LIMIT ?;";
        if (sqlite3_prepare_v2(g_db, sql, -1, &stmt, NULL) == SQLITE_OK) {
            sqlite3_bind_text(stmt, 1, game_filter, -1, SQLITE_TRANSIENT);
            sqlite3_bind_int(stmt, 2, limit);
        }
    } else {
        const char *sql =
            "SELECT u.id, u.username, 'all' AS game_name, SUM(p.best_score) AS total_score, "
            "       SUM(p.total_attempts) AS total_attempts, SUM(p.completed) AS completed_levels "
            "FROM progress p "
            "JOIN users u ON u.id = p.user_id "
            "GROUP BY u.id "
            "ORDER BY total_score DESC, completed_levels DESC "
            "LIMIT ?;";
        if (sqlite3_prepare_v2(g_db, sql, -1, &stmt, NULL) == SQLITE_OK) {
            sqlite3_bind_int(stmt, 1, limit);
        }
    }

    if (stmt) {
        int rank = 1;
        while (sqlite3_step(stmt) == SQLITE_ROW) {
            cJSON *row = cJSON_CreateObject();
            cJSON_AddNumberToObject(row, "rank", rank++);
            cJSON_AddNumberToObject(row, "user_id", sqlite3_column_int(stmt, 0));
            const unsigned char *uname = sqlite3_column_text(stmt, 1);
            const unsigned char *gname = sqlite3_column_text(stmt, 2);
            cJSON_AddStringToObject(row, "username", uname ? (const char *)uname : "player");
            cJSON_AddStringToObject(row, "game_name", gname ? (const char *)gname : "all");
            cJSON_AddNumberToObject(row, "score", sqlite3_column_int(stmt, 3));
            cJSON_AddNumberToObject(row, "operations", sqlite3_column_int(stmt, 4));
            cJSON_AddNumberToObject(row, "sessions", sqlite3_column_int(stmt, 5));
            cJSON_AddItemToArray(entries, row);
        }
        sqlite3_finalize(stmt);
    }

    cJSON_AddItemToObject(root, "leaderboard", entries);
    return root;
}

cJSON *db_get_user_progress(int user_id) {
    if (!g_db || !db_user_exists(user_id)) {
        return NULL;
    }
    cJSON *root = cJSON_CreateObject();
    cJSON_AddBoolToObject(root, "ok", true);
    cJSON_AddNumberToObject(root, "user_id", user_id);

    sqlite3_stmt *stmt = NULL;
    if (sqlite3_prepare_v2(g_db, "SELECT username, created_at FROM users WHERE id = ?;", -1, &stmt, NULL) == SQLITE_OK) {
        sqlite3_bind_int(stmt, 1, user_id);
        if (sqlite3_step(stmt) == SQLITE_ROW) {
            cJSON_AddStringToObject(root, "username", (const char *)sqlite3_column_text(stmt, 0));
            cJSON_AddStringToObject(root, "created_at", (const char *)sqlite3_column_text(stmt, 1));
        }
        sqlite3_finalize(stmt);
    }

    int total_score = 0;
    cJSON *progress_arr = cJSON_CreateArray();
    const char *psql =
        "SELECT game_name, level, best_score, total_attempts, completed "
        "FROM progress WHERE user_id = ? ORDER BY game_name, level;";
    if (sqlite3_prepare_v2(g_db, psql, -1, &stmt, NULL) == SQLITE_OK) {
        sqlite3_bind_int(stmt, 1, user_id);
        while (sqlite3_step(stmt) == SQLITE_ROW) {
            int best = sqlite3_column_int(stmt, 2);
            total_score += best;
            cJSON *p = cJSON_CreateObject();
            cJSON_AddStringToObject(p, "game_name", (const char *)sqlite3_column_text(stmt, 0));
            cJSON_AddStringToObject(p, "level", (const char *)sqlite3_column_text(stmt, 1));
            cJSON_AddNumberToObject(p, "best_score", best);
            cJSON_AddNumberToObject(p, "total_attempts", sqlite3_column_int(stmt, 3));
            cJSON_AddBoolToObject(p, "completed", sqlite3_column_int(stmt, 4) != 0);
            cJSON_AddItemToArray(progress_arr, p);
        }
        sqlite3_finalize(stmt);
    }
    cJSON_AddNumberToObject(root, "total_best_score", total_score);
    cJSON_AddItemToObject(root, "progress", progress_arr);

    cJSON *sessions_arr = cJSON_CreateArray();
    const char *ssql =
        "SELECT id, game_name, score, operations_completed, started_at, completed_at "
        "FROM game_sessions WHERE user_id = ? ORDER BY id DESC LIMIT 20;";
    if (sqlite3_prepare_v2(g_db, ssql, -1, &stmt, NULL) == SQLITE_OK) {
        sqlite3_bind_int(stmt, 1, user_id);
        while (sqlite3_step(stmt) == SQLITE_ROW) {
            cJSON *s = cJSON_CreateObject();
            cJSON_AddNumberToObject(s, "id", sqlite3_column_int(stmt, 0));
            cJSON_AddStringToObject(s, "game_name", (const char *)sqlite3_column_text(stmt, 1));
            cJSON_AddNumberToObject(s, "score", sqlite3_column_int(stmt, 2));
            cJSON_AddNumberToObject(s, "operations_completed", sqlite3_column_int(stmt, 3));
            cJSON_AddStringToObject(s, "started_at", (const char *)sqlite3_column_text(stmt, 4));
            const unsigned char *cat = sqlite3_column_text(stmt, 5);
            if (cat) cJSON_AddStringToObject(s, "completed_at", (const char *)cat);
            else cJSON_AddNullToObject(s, "completed_at");
            cJSON_AddItemToArray(sessions_arr, s);
        }
        sqlite3_finalize(stmt);
    }
    cJSON_AddItemToObject(root, "recent_sessions", sessions_arr);

    cJSON *ach_arr = cJSON_CreateArray();
    const char *asql =
        "SELECT a.id, a.name, a.description, a.points, ua.unlocked_at "
        "FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id "
        "WHERE ua.user_id = ? ORDER BY ua.unlocked_at DESC;";
    if (sqlite3_prepare_v2(g_db, asql, -1, &stmt, NULL) == SQLITE_OK) {
        sqlite3_bind_int(stmt, 1, user_id);
        while (sqlite3_step(stmt) == SQLITE_ROW) {
            cJSON *a = cJSON_CreateObject();
            cJSON_AddNumberToObject(a, "id", sqlite3_column_int(stmt, 0));
            cJSON_AddStringToObject(a, "name", (const char *)sqlite3_column_text(stmt, 1));
            cJSON_AddStringToObject(a, "description", (const char *)sqlite3_column_text(stmt, 2));
            cJSON_AddNumberToObject(a, "points", sqlite3_column_int(stmt, 3));
            cJSON_AddStringToObject(a, "unlocked_at", (const char *)sqlite3_column_text(stmt, 4));
            cJSON_AddItemToArray(ach_arr, a);
        }
        sqlite3_finalize(stmt);
    }
    cJSON_AddItemToObject(root, "achievements", ach_arr);
    return root;
}

static void sync_level_map(int user_id, const char *game_name, const cJSON *stars_obj, const cJSON *best_obj) {
    static const char *levels[] = {"easy", "medium", "hard"};
    for (int i = 0; i < 3; i++) {
        int stars = 0;
        int best = 0;
        if (stars_obj) json_get_int(stars_obj, levels[i], &stars);
        if (best_obj) json_get_int(best_obj, levels[i], &best);
        if (stars > 0 || best > 0) {
            const char *sql =
                "INSERT INTO progress (user_id, game_name, level, best_score, total_attempts, completed) "
                "VALUES (?, ?, ?, ?, 1, ?) "
                "ON CONFLICT(user_id, game_name, level) DO UPDATE SET "
                "  best_score = MAX(progress.best_score, excluded.best_score),"
                "  completed = MAX(progress.completed, excluded.completed);";
            sqlite3_stmt *stmt = NULL;
            if (sqlite3_prepare_v2(g_db, sql, -1, &stmt, NULL) == SQLITE_OK) {
                sqlite3_bind_int(stmt, 1, user_id);
                sqlite3_bind_text(stmt, 2, game_name, -1, SQLITE_TRANSIENT);
                sqlite3_bind_text(stmt, 3, levels[i], -1, SQLITE_TRANSIENT);
                sqlite3_bind_int(stmt, 4, best > 0 ? best : stars * 100);
                sqlite3_bind_int(stmt, 5, stars > 0 ? 1 : 0);
                sqlite3_step(stmt);
                sqlite3_finalize(stmt);
            }
        }
    }
}

int db_sync_local_progress(int user_id, const cJSON *local_profile) {
    if (!g_db || !local_profile || !db_user_exists(user_id)) return DB_ERR;

    sync_level_map(user_id, "stack",
                   cJSON_GetObjectItemCaseSensitive(local_profile, "stars"),
                   cJSON_GetObjectItemCaseSensitive(local_profile, "best"));
    sync_level_map(user_id, "queue",
                   cJSON_GetObjectItemCaseSensitive(local_profile, "sushi"), NULL);
    int sushi_best = 0;
    if (json_get_int(local_profile, "sushiBest", &sushi_best) && sushi_best > 0) {
        cJSON *tmp = cJSON_CreateObject();
        cJSON_AddNumberToObject(tmp, "easy", sushi_best);
        sync_level_map(user_id, "queue", NULL, tmp);
        cJSON_Delete(tmp);
    }
    sync_level_map(user_id, "linked-list",
                   cJSON_GetObjectItemCaseSensitive(local_profile, "train"), NULL);
    sync_level_map(user_id, "sorting",
                   cJSON_GetObjectItemCaseSensitive(local_profile, "candy"), NULL);

    const cJSON *imp = cJSON_GetObjectItemCaseSensitive(local_profile, "imp");
    sync_level_map(user_id, "searching", imp, NULL);
    if (imp) {
        const cJSON *ach = cJSON_GetObjectItemCaseSensitive(imp, "ach");
        if (ach) {
            int flag = 0;
            if (json_get_int(ach, "first", &flag) && flag) db_unlock_achievement_by_name(user_id, "First Case Solved");
            if (json_get_int(ach, "bin", &flag) && flag) db_unlock_achievement_by_name(user_id, "Binary Detective");
            if (json_get_int(ach, "miss", &flag) && flag) db_unlock_achievement_by_name(user_id, "Not on the List");
            if (json_get_int(ach, "sort", &flag) && flag) db_unlock_achievement_by_name(user_id, "Sorted Out");
            if (json_get_int(ach, "boss", &flag) && flag) db_unlock_achievement_by_name(user_id, "Master Imposter Caught");
        }
    }
    return DB_OK;
}
