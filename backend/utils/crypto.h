#ifndef UTIL_CRYPTO_H
#define UTIL_CRYPTO_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#define CRYPTO_HASH_BUF_SIZE 160

int crypto_random_bytes(uint8_t *out, size_t len);
void crypto_hex_encode(const uint8_t *in, size_t len, char *out);
int crypto_hex_decode(const char *hex, uint8_t *out, size_t max_len);
void crypto_generate_token(char *out_hex, size_t hex_buf_size, size_t raw_bytes);

int crypto_hash_password(const char *password, char *out_buf, size_t out_size);
bool crypto_verify_password(const char *password, const char *stored_hash);

#endif
