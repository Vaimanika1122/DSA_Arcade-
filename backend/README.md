# DSA Arcade — C Backend

A complete, lightweight, zero-external-service backend for **DSA Arcade**, implemented in **C** with **Mongoose** (HTTP server), **cJSON** (JSON parsing/serialization), and **SQLite3** (persistent database).

---

## 1. Architecture Overview

```text
Existing Frontend (HTML / CSS / Vanilla JS / Three.js)
        │
        │  HTTP / JSON  (fetch via js/api.js)
        ▼
C HTTP Server (main.c + server.c + Mongoose)
        │
        ▼
Isolated Game Session Managers (games/*.c)
        │
        ▼
Pure C Data Structures & Algorithms (dsa/*.c)
        │
        ▼
SQLite3 Persistence Layer (database/db.c)
```

- **No Node.js, Python, Java, or Express** is used for the backend. Every DSA operation and REST API handler runs in compiled C.
- Each game run gets its own opaque `session_id` so two players never overwrite each other's stack, queue, linked list, sorting stats, or searching stats.
- The frontend **preserves all existing Three.js scenes, animations, CSS, and `localStorage` offline fallback** (`dsa3`), automatically synchronizing progress to SQLite when connected.

---

## 2. Why C Is Used for the Backend

1. **Authentic DSA execution:** The data structures taught by the games (array stack, circular queue, pointer-based singly linked list, sorting, and searching) run directly in C—the same language shown in the in-game code panel.
2. **Manual memory management:** The singly linked list allocates and frees `struct ListNode` instances dynamically with `malloc()` / `free()`, demonstrating real pointer semantics.
3. **Performance & low footprint:** The entire server, HTTP library, JSON parser, and SQLite engine compile into a single native executable with no runtime dependencies.

---

## 3. Data Structures Implemented in C (`dsa/`)

| Module | Files | Key Functions | Details |
| :--- | :--- | :--- | :--- |
| **Stack** (Tower Tumble) | `dsa/stack.c`, `dsa/stack.h` | `stack_push`, `stack_pop`, `stack_peek`, `stack_isEmpty`, `stack_isFull`, `stack_display` | Fixed-capacity array stack (`top = -1` when empty), LIFO order, overflow/underflow counters, tracks `op_count`. |
| **Circular Queue** (Sushi Rush) | `dsa/queue.c`, `dsa/queue.h` | `queue_enqueue`, `queue_dequeue`, `queue_peek`, `queue_isEmpty`, `queue_isFull`, `queue_display` | Circular array buffer using modulo arithmetic `(index + 1) % capacity`, FIFO order, full/empty checks, tracks wraparound state. |
| **Linked List** (Train Station Panic) | `dsa/linked_list.c`, `dsa/linked_list.h` | `ll_insertAtBeginning`, `ll_insertAtEnd`, `ll_insertAtPosition`, `ll_deleteNode`, `ll_deleteAtPosition`, `ll_searchNode`, `ll_getAt`, `ll_traverseList`, `ll_reverseList`, `ll_free` | Dynamically allocated singly linked nodes (`malloc`/`free`), empty & out-of-range guards, iterative 3-pointer in-place reversal, leak-free cleanup. |
| **Sorting** (Candy Factory) | `dsa/sorting.c`, `dsa/sorting.h` | `sort_bubble`, `sort_selection`, `sort_insertion`, `sort_merge`, `sort_execute` | Tracks comparisons, swaps, shifts, and passes. Emits a step trace (`steps[]`) used to animate the Three.js candies and highlight C code lines. |
| **Searching** (Find the Imposter) | `dsa/searching.c`, `dsa/searching.h` | `search_linear`, `search_binary`, `search_is_sorted`, `search_execute` | Returns `{ found, index, comparisons }` (`-1` when absent). Rejects unsorted input before running Binary Search (`HTTP 400`). Emits `steps[]` for magnifier & LOW/MID/HIGH replay. |

---

## 4. How the HTTP Server Works

- Built on **Mongoose 7.14** (vendored in `include/mongoose.c` and `include/mongoose.h`).
- Binds to `http://127.0.0.1:8080` by default (configurable via `PORT`).
- Single-threaded non-blocking event loop (`mg_mgr_poll`) handles concurrent connections safely without data-race locks on game sessions.
- Includes CORS headers (`OPTIONS` preflight supported) so the existing frontend can call the C API from `file://` or a local static server.
- Request body size is capped at 256 KB; all JSON fields are type-checked before touching DSA or SQLite code.

---

## 5. How the Frontend Communicates with C

- `dsa-arcade-v13/js/api.js` exposes `window.DSA_API` using `fetch()` with a 3.5-second timeout.
- On page load, `DSA_API.health()` pings `GET /api/health` and updates the bottom-right status pill (`● C Backend` or `● Offline (local)`).
- Clicking the pill (or **Following** / **Log out** in the sidebar) opens the **Account, Progress & Leaderboard** modal.
- **Game mapping:**
  - Tower Tumble (`js/tower.js`) → `POST /api/games/stack/operation`
  - Sushi Rush (`js/sushi.js`) → `POST /api/games/queue/operation`
  - Train Station Panic (`js/train.js`) → `POST /api/games/linked-list/operation` (includes **Reverse list**)
  - Candy Factory (`js/candy.js`) → `POST /api/games/sorting/execute` (includes **Merge Sort**)
  - Find the Imposter (`js/imposter.js`) → `POST /api/games/searching/execute` (and sorting endpoint for **Sort suspects**)
- When a player finishes a game, `POST /api/scores` sends `{ game_name, session_id, user_id }`. The C backend reads the **server-tracked score, operations, stars, and completion flag** from the active C session—frontend-spoofed scores are ignored.
- **Safe `localStorage` migration:** Existing `localStorage['dsa3']` data is preserved as an offline fallback. After registering or signing in, local stats are synced once per user via `POST /api/progress/sync` (tracked with `localStorage['dsa_synced_users']` to avoid duplicate syncing).

---

## 6. SQLite Database Structure (`database/db.c`)

Uses the vendored **SQLite3 amalgamation** (`include/sqlite3.c` / `include/sqlite3.h`) with `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL`. All queries use prepared statements (`sqlite3_prepare_v2` + `sqlite3_bind_*`).

| Table | Columns | Purpose |
| :--- | :--- | :--- |
| `users` | `id`, `username` (UNIQUE), `password_hash`, `created_at` | Accounts. Passwords are hashed using CSPRNG-salted **PBKDF2-HMAC-SHA256** (`utils/crypto.c`). Never stored in plaintext. |
| `game_sessions` | `id`, `user_id` (FK), `game_name`, `score`, `operations_completed`, `started_at`, `completed_at` | Individual validated game attempts. |
| `progress` | `id`, `user_id` (FK), `game_name`, `level`, `best_score`, `total_attempts`, `completed` | Per-game, per-level summary (UNIQUE on `user_id, game_name, level`). |
| `achievements` | `id`, `name` (UNIQUE), `description`, `points` | Pre-seeded arcade badges (First Tower, Sushi Master, Conductor, Candy Sorter, First Case Solved, etc.). |
| `user_achievements` | `user_id` (FK), `achievement_id` (FK), `unlocked_at` | Badges unlocked by each player. |

---

## 7. API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server & database health check |
| `GET` | `/api/games` | Lists the 5 games and their DSA endpoints |
| `POST` | `/api/games/stack/operation` | Stack ops (`init`, `push`, `pop`, `peek`, `isEmpty`, `isFull`, `clear`, `display`, `complete`, `reset`) |
| `POST` | `/api/games/queue/operation` | Circular queue ops (`init`, `enqueue`, `dequeue`, `peek`, `markGone`, `isEmpty`, `isFull`, `display`, `complete`, `reset`) |
| `POST` | `/api/games/linked-list/operation` | Linked list ops (`init`, `front`, `end`, `at`, `delFront`, `delEnd`, `delAt`, `deleteNode`, `search`, `get`, `traverse`, `reverse`, `display`, `reset`, `award`, `complete`) |
| `POST` | `/api/games/sorting/execute` | Executes `bubble`, `selection`, `insertion`, or `merge` sort and returns stats + animation trace |
| `POST` | `/api/games/searching/execute` | Executes `linear` or `binary` search (rejects unsorted binary input with `400`) and returns stats + trace |
| `POST` | `/api/scores` | Validates score against server session and persists to SQLite |
| `GET` | `/api/leaderboard?game=all&limit=20` | Overall or per-game leaderboard |
| `GET` | `/api/progress/:user_id` | Player profile, progress, recent sessions, and unlocked achievements |
| `POST` | `/api/progress/sync` | Idempotent migration from `localStorage` into SQLite |
| `POST` | `/api/auth/register` | Create player account (hashed password) |
| `POST` | `/api/auth/login` | Authenticate player account |

---

## 8. Example JSON Requests & Responses

### Stack Push
Request (`POST /api/games/stack/operation`):
```json
{ "session_id": "...", "operation": "push", "value": 101, "color": 1, "match": true }
```
Response (`200 OK`):
```json
{
  "ok": true,
  "session_id": "...",
  "operation": "push",
  "status": "ok",
  "top": 0,
  "size": 1,
  "capacity": 8,
  "op_count": 1,
  "score": 100,
  "items": [101],
  "slots": [{ "value": 101, "color": 1, "n": 101 }, null, null, null, null, null, null, null]
}
```

### Sorting Execute
Request (`POST /api/games/sorting/execute`):
```json
{ "algorithm": "merge", "array": [9, -2, 5, 2, 5, 0] }
```
Response (`200 OK`):
```json
{
  "ok": true,
  "algorithm": "merge",
  "input": [9, -2, 5, 2, 5, 0],
  "sorted": [-2, 0, 2, 5, 5, 9],
  "is_sorted": true,
  "stats": { "comparisons": 10, "swaps": 0, "shifts": 14, "passes": 5, "total_ops": 24, "best_ops": 19, "stars": 2 },
  "steps": [ ... ]
}
```

### Binary Search Error on Unsorted Input
Request (`POST /api/games/searching/execute`):
```json
{ "algorithm": "binary", "array": [30, 10, 20], "target": 10 }
```
Response (`400 Bad Request`):
```json
{
  "ok": false,
  "error": "array_not_sorted",
  "message": "Binary search requires a sorted array in ascending order."
}
```

---

## 9. Dependencies & Setup

All third-party C libraries are **already vendored** in `backend/include/`:
- `mongoose.h` / `mongoose.c` (v7.14)
- `cJSON.h` / `cJSON.c` (v1.7.18)
- `sqlite3.h` / `sqlite3.c` (amalgamation 3.47.2)

You only need **either**:
- **GCC + Make** (Linux, macOS, or Windows MSYS2/MinGW-w64), **or**
- **Microsoft Visual Studio Build Tools (`cl.exe`)** on Windows (used during local verification).

To install GCC + Make on Windows later (optional):
```powershell
winget install MSYS2.MSYS2
```

---

## 10. Compiling, Running & Testing

### Using GCC + Makefile
```bash
cd backend
make          # builds build/dsa_arcade_server
make run      # starts server on http://127.0.0.1:8080
make test     # compiles & runs all 5 C DSA unit tests
make clean    # removes build artifacts
```

### Using Windows MSVC (`cl.exe`)
```bat
cd backend
build_msvc.bat          :: compiles build\dsa_arcade_server.exe
build_msvc.bat run      :: compiles (if needed) and starts the server
build_msvc.bat test     :: compiles and runs all 5 C DSA unit tests
build_msvc.bat clean    :: removes build\
```

### Environment Variables (see `.env.example`)
- `PORT` (default `8080`)
- `DB_PATH` (default `dsa_arcade.db`)
- `ALLOWED_ORIGIN` (default `*`)
- `SESSION_TTL_SECONDS` (default `3600`)

### Running the Frontend
1. Start the C backend server (`build\dsa_arcade_server.exe` or `make run`).
2. Open `dsa-arcade-v13/index.html` in a browser (or serve `dsa-arcade-v13/` with any static HTTP server).
3. Verify the bottom-right pill reads **`● C Backend · Guest`** (green).
4. Optional: click the pill to register/sign in, sync existing `localStorage` progress, and view the SQLite leaderboard.
