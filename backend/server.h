#ifndef DSA_SERVER_H
#define DSA_SERVER_H

typedef struct {
    int port;
    char db_path[256];
    char allowed_origin[128];
    int session_ttl_seconds;
} ServerConfig;

int server_start(const ServerConfig *cfg);
void server_request_stop(void);

#endif
