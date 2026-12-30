#include "server.h"
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void handle_signal(int sig) {
    (void)sig;
    server_request_stop();
}

static void load_env_default(const char *name, const char *fallback, char *out, size_t out_sz) {
    const char *val = getenv(name);
    if (val && val[0] != '\0') {
        snprintf(out, out_sz, "%s", val);
    } else {
        snprintf(out, out_sz, "%s", fallback);
    }
}

int main(void) {
    signal(SIGINT, handle_signal);
    signal(SIGTERM, handle_signal);

    ServerConfig cfg;
    memset(&cfg, 0, sizeof(cfg));

    char port_buf[16];
    load_env_default("PORT", "8080", port_buf, sizeof(port_buf));
    cfg.port = atoi(port_buf);
    if (cfg.port <= 0 || cfg.port > 65535) {
        cfg.port = 8080;
    }

    load_env_default("DB_PATH", "dsa_arcade.db", cfg.db_path, sizeof(cfg.db_path));
    load_env_default("ALLOWED_ORIGIN", "*", cfg.allowed_origin, sizeof(cfg.allowed_origin));

    char ttl_buf[16];
    load_env_default("SESSION_TTL_SECONDS", "3600", ttl_buf, sizeof(ttl_buf));
    cfg.session_ttl_seconds = atoi(ttl_buf);
    if (cfg.session_ttl_seconds < 60) {
        cfg.session_ttl_seconds = 3600;
    }

    return server_start(&cfg);
}
