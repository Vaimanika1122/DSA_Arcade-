#include "crypto.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef _WIN32
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>
#include <bcrypt.h>
#ifdef _MSC_VER
#pragma comment(lib, "bcrypt.lib")
#endif
#else
#include <fcntl.h>
#include <unistd.h>
#endif

#define PBKDF2_ITERATIONS 10000u
#define SALT_LEN 16u
#define HASH_LEN 32u

/* ---------- Minimal standalone SHA-256 (FIPS 180-4) ---------- */

typedef struct {
    uint8_t data[64];
    uint32_t datalen;
    uint64_t bitlen;
    uint32_t state[8];
} Sha256Ctx;

static const uint32_t K256[64] = {
    0x428a2f98u,0x71374491u,0xb5c0fbcfu,0xe9b5dba5u,0x3956c25bu,0x59f111f1u,0x923f82a4u,0xab1c5ed5u,
    0xd807aa98u,0x12835b01u,0x243185beu,0x550c7dc3u,0x72be5d74u,0x80deb1feu,0x9bdc06a7u,0xc19bf174u,
    0xe49b69c1u,0xefbe4786u,0x0fc19dc6u,0x240ca1ccu,0x2de92c6fu,0x4a7484aau,0x5cb0a9dcu,0x76f988dau,
    0x983e5152u,0xa831c66du,0xb00327c8u,0xbf597fc7u,0xc6e00bf3u,0xd5a79147u,0x06ca6351u,0x14292967u,
    0x27b70a85u,0x2e1b2138u,0x4d2c6dfcu,0x53380d13u,0x650a7354u,0x766a0abbu,0x81c2c92eu,0x92722c85u,
    0xa2bfe8a1u,0xa81a664bu,0xc24b8b70u,0xc76c51a3u,0xd192e819u,0xd6990624u,0xf40e3585u,0x106aa070u,
    0x19a4c116u,0x1e376c08u,0x2748774cu,0x34b0bcb5u,0x391c0cb3u,0x4ed8aa4au,0x5b9cca4fu,0x682e6ff3u,
    0x748f82eeu,0x78a5636fu,0x84c87814u,0x8cc70208u,0x90befffau,0xa4506cebu,0xbef9a3f7u,0xc67178f2u
};

static uint32_t rotr(uint32_t x, uint32_t n) { return (x >> n) | (x << (32u - n)); }

static void sha256_transform(Sha256Ctx *ctx, const uint8_t data[]) {
    uint32_t m[64];
    for (int i = 0, j = 0; i < 16; i++, j += 4) {
        m[i] = ((uint32_t)data[j] << 24) | ((uint32_t)data[j + 1] << 16) |
               ((uint32_t)data[j + 2] << 8) | ((uint32_t)data[j + 3]);
    }
    for (int i = 16; i < 64; i++) {
        uint32_t s0 = rotr(m[i - 15], 7) ^ rotr(m[i - 15], 18) ^ (m[i - 15] >> 3);
        uint32_t s1 = rotr(m[i - 2], 17) ^ rotr(m[i - 2], 19) ^ (m[i - 2] >> 10);
        m[i] = m[i - 16] + s0 + m[i - 7] + s1;
    }
    uint32_t a = ctx->state[0], b = ctx->state[1], c = ctx->state[2], d = ctx->state[3];
    uint32_t e = ctx->state[4], f = ctx->state[5], g = ctx->state[6], h = ctx->state[7];
    for (int i = 0; i < 64; i++) {
        uint32_t S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        uint32_t ch = (e & f) ^ ((~e) & g);
        uint32_t t1 = h + S1 + ch + K256[i] + m[i];
        uint32_t S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        uint32_t maj = (a & b) ^ (a & c) ^ (b & c);
        uint32_t t2 = S0 + maj;
        h = g; g = f; f = e; e = d + t1;
        d = c; c = b; b = a; a = t1 + t2;
    }
    ctx->state[0] += a; ctx->state[1] += b; ctx->state[2] += c; ctx->state[3] += d;
    ctx->state[4] += e; ctx->state[5] += f; ctx->state[6] += g; ctx->state[7] += h;
}

static void sha256_init(Sha256Ctx *ctx) {
    ctx->datalen = 0;
    ctx->bitlen = 0;
    ctx->state[0] = 0x6a09e667u; ctx->state[1] = 0xbb67ae85u;
    ctx->state[2] = 0x3c6ef372u; ctx->state[3] = 0xa54ff53au;
    ctx->state[4] = 0x510e527fu; ctx->state[5] = 0x9b05688cu;
    ctx->state[6] = 0x1f83d9abu; ctx->state[7] = 0x5be0cd19u;
}

static void sha256_update(Sha256Ctx *ctx, const uint8_t *data, size_t len) {
    for (size_t i = 0; i < len; i++) {
        ctx->data[ctx->datalen++] = data[i];
        if (ctx->datalen == 64) {
            sha256_transform(ctx, ctx->data);
            ctx->bitlen += 512;
            ctx->datalen = 0;
        }
    }
}

static void sha256_final(Sha256Ctx *ctx, uint8_t hash[32]) {
    uint32_t i = ctx->datalen;
    ctx->data[i++] = 0x80;
    if (i > 56) {
        while (i < 64) ctx->data[i++] = 0;
        sha256_transform(ctx, ctx->data);
        i = 0;
    }
    while (i < 56) ctx->data[i++] = 0;
    ctx->bitlen += (uint64_t)ctx->datalen * 8u;
    for (int k = 7; k >= 0; k--) {
        ctx->data[56 + (7 - k)] = (uint8_t)((ctx->bitlen >> (k * 8)) & 0xffu);
    }
    sha256_transform(ctx, ctx->data);
    for (int k = 0; k < 4; k++) {
        hash[k]      = (uint8_t)((ctx->state[0] >> (24 - k * 8)) & 0xffu);
        hash[k + 4]  = (uint8_t)((ctx->state[1] >> (24 - k * 8)) & 0xffu);
        hash[k + 8]  = (uint8_t)((ctx->state[2] >> (24 - k * 8)) & 0xffu);
        hash[k + 12] = (uint8_t)((ctx->state[3] >> (24 - k * 8)) & 0xffu);
        hash[k + 16] = (uint8_t)((ctx->state[4] >> (24 - k * 8)) & 0xffu);
        hash[k + 20] = (uint8_t)((ctx->state[5] >> (24 - k * 8)) & 0xffu);
        hash[k + 24] = (uint8_t)((ctx->state[6] >> (24 - k * 8)) & 0xffu);
        hash[k + 28] = (uint8_t)((ctx->state[7] >> (24 - k * 8)) & 0xffu);
    }
}

static void hmac_sha256(const uint8_t *key, size_t key_len,
                        const uint8_t *msg, size_t msg_len, uint8_t out[32]) {
    uint8_t k_pad[64];
    uint8_t ipad[64];
    uint8_t opad[64];
    uint8_t inner[32];
    Sha256Ctx ctx;

    memset(k_pad, 0, sizeof(k_pad));
    if (key_len > 64) {
        sha256_init(&ctx);
        sha256_update(&ctx, key, key_len);
        sha256_final(&ctx, k_pad);
    } else {
        memcpy(k_pad, key, key_len);
    }
    for (int i = 0; i < 64; i++) {
        ipad[i] = k_pad[i] ^ 0x36u;
        opad[i] = k_pad[i] ^ 0x5cu;
    }
    sha256_init(&ctx);
    sha256_update(&ctx, ipad, 64);
    sha256_update(&ctx, msg, msg_len);
    sha256_final(&ctx, inner);

    sha256_init(&ctx);
    sha256_update(&ctx, opad, 64);
    sha256_update(&ctx, inner, 32);
    sha256_final(&ctx, out);
}

static void pbkdf2_sha256(const char *password, const uint8_t *salt, size_t salt_len,
                          uint32_t iterations, uint8_t out[32]) {
    uint8_t salt_block[68];
    uint8_t u[32];
    uint8_t t[32];
    size_t pw_len = strlen(password);

    if (salt_len > 64) {
        salt_len = 64;
    }
    memcpy(salt_block, salt, salt_len);
    salt_block[salt_len] = 0;
    salt_block[salt_len + 1] = 0;
    salt_block[salt_len + 2] = 0;
    salt_block[salt_len + 3] = 1;

    hmac_sha256((const uint8_t *)password, pw_len, salt_block, salt_len + 4, u);
    memcpy(t, u, 32);

    for (uint32_t i = 1; i < iterations; i++) {
        uint8_t next[32];
        hmac_sha256((const uint8_t *)password, pw_len, u, 32, next);
        memcpy(u, next, 32);
        for (int j = 0; j < 32; j++) {
            t[j] ^= u[j];
        }
    }
    memcpy(out, t, 32);
}

int crypto_random_bytes(uint8_t *out, size_t len) {
    if (!out || len == 0) {
        return -1;
    }
#ifdef _WIN32
    NTSTATUS status = BCryptGenRandom(NULL, out, (ULONG)len, BCRYPT_USE_SYSTEM_PREFERRED_RNG);
    return (status == 0) ? 0 : -1;
#else
    int fd = open("/dev/urandom", O_RDONLY);
    if (fd < 0) {
        return -1;
    }
    size_t got = 0;
    while (got < len) {
        ssize_t n = read(fd, out + got, len - got);
        if (n <= 0) {
            close(fd);
            return -1;
        }
        got += (size_t)n;
    }
    close(fd);
    return 0;
#endif
}

void crypto_hex_encode(const uint8_t *in, size_t len, char *out) {
    static const char hex[] = "0123456789abcdef";
    for (size_t i = 0; i < len; i++) {
        out[i * 2] = hex[(in[i] >> 4) & 0x0fu];
        out[i * 2 + 1] = hex[in[i] & 0x0fu];
    }
    out[len * 2] = '\0';
}

static int hex_val(char c) {
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'a' && c <= 'f') return c - 'a' + 10;
    if (c >= 'A' && c <= 'F') return c - 'A' + 10;
    return -1;
}

int crypto_hex_decode(const char *hex, uint8_t *out, size_t max_len) {
    size_t len = strlen(hex);
    if (len % 2 != 0 || len / 2 > max_len) {
        return -1;
    }
    for (size_t i = 0; i < len / 2; i++) {
        int hi = hex_val(hex[i * 2]);
        int lo = hex_val(hex[i * 2 + 1]);
        if (hi < 0 || lo < 0) {
            return -1;
        }
        out[i] = (uint8_t)((hi << 4) | lo);
    }
    return (int)(len / 2);
}

void crypto_generate_token(char *out_hex, size_t hex_buf_size, size_t raw_bytes) {
    uint8_t buf[32];
    if (raw_bytes > sizeof(buf)) {
        raw_bytes = sizeof(buf);
    }
    if (hex_buf_size < raw_bytes * 2 + 1) {
        if (hex_buf_size > 0) out_hex[0] = '\0';
        return;
    }
    if (crypto_random_bytes(buf, raw_bytes) != 0) {
        for (size_t i = 0; i < raw_bytes; i++) {
            buf[i] = (uint8_t)(rand() & 0xff);
        }
    }
    crypto_hex_encode(buf, raw_bytes, out_hex);
}

int crypto_hash_password(const char *password, char *out_buf, size_t out_size) {
    if (!password || !out_buf || out_size < CRYPTO_HASH_BUF_SIZE) {
        return -1;
    }
    uint8_t salt[SALT_LEN];
    uint8_t hash[HASH_LEN];
    char salt_hex[SALT_LEN * 2 + 1];
    char hash_hex[HASH_LEN * 2 + 1];

    if (crypto_random_bytes(salt, SALT_LEN) != 0) {
        return -1;
    }
    pbkdf2_sha256(password, salt, SALT_LEN, PBKDF2_ITERATIONS, hash);
    crypto_hex_encode(salt, SALT_LEN, salt_hex);
    crypto_hex_encode(hash, HASH_LEN, hash_hex);

    int written = snprintf(out_buf, out_size, "pbkdf2_sha256$%u$%s$%s",
                           PBKDF2_ITERATIONS, salt_hex, hash_hex);
    return (written > 0 && (size_t)written < out_size) ? 0 : -1;
}

bool crypto_verify_password(const char *password, const char *stored_hash) {
    if (!password || !stored_hash) {
        return false;
    }
    unsigned int iterations = 0;
    char salt_hex[65];
    char expected_hex[65];
    if (sscanf(stored_hash, "pbkdf2_sha256$%u$%64[^$]$%64s",
               &iterations, salt_hex, expected_hex) != 3) {
        return false;
    }
    if (iterations < 1000u || iterations > 500000u) {
        return false;
    }
    uint8_t salt[32];
    uint8_t expected[32];
    uint8_t actual[32];
    int salt_len = crypto_hex_decode(salt_hex, salt, sizeof(salt));
    int exp_len = crypto_hex_decode(expected_hex, expected, sizeof(expected));
    if (salt_len <= 0 || exp_len != 32) {
        return false;
    }
    pbkdf2_sha256(password, salt, (size_t)salt_len, iterations, actual);
    uint8_t diff = 0;
    for (int i = 0; i < 32; i++) {
        diff |= (uint8_t)(actual[i] ^ expected[i]);
    }
    return diff == 0;
}
