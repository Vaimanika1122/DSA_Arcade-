# DSA Arcade

**Play. Peek under the hood. Learn how games actually work.**

**DSA Arcade** is an interactive 3D/2D browser arcade paired with a custom C11 HTTP + SQLite backend. Each game demonstrates a core Data Structure or Algorithm through live visualization, C code highlighting, and a built-in **How it works** breakdown connecting the mechanic to real-world game engines.

---

## Games

Every game launches directly with a single **Play** button and includes a **How it works** modal (available both on the hub cards and inside the gameplay side panel).

| Game | DSA Concept(s) | Gameplay | Controls |
| --- | --- | --- | --- |
| **Ball Sort** | Stack (`push`, `pop`, `peek`, `isEmpty`, `isFull`, `size` + Undo Stack) | Starts with 4 colours × 4 balls in 4 tubes + 2 empty tubes (`Stack(4)` each) and an Undo `Stack(256)`. Only the top ball moves onto an empty or matching non-full tube. Clearing a level shows **Mission Successful!** and advances to harder levels (`4 → 8` colours, `6 → 10` tubes). | Click source then destination tube (or keys `1`–`9`, `0` for `T10`), `U`/`Ctrl+Z` Undo, `R` Replay Level, `Esc` Pause |
| **Sushi Rush** | Circular Queue (`FIFO`, modulo wrap-around) | Serve waiting customers in order before their patience runs out. Expired customers leave a cancelled `✗` ticket in the queue until it reaches `FRONT`, showing head-of-line blocking in real time. | `P` Prepare order, `Space` Serve front, click front customer, `Esc` Pause |
| **Train Station Panic** | Singly Linked List (`HEAD`, `next` pointers) | Build, edit, traverse, search, and reverse a 3D train of linked carriages. Watch step-by-step pointer rewiring and highlighted C statements as each mission runs. | UI controls + Index/Value inputs, drag to orbit, scroll to zoom, `Esc` Pause |
| **Memory Maze** | Binary Trees, DFS & Backtracking | Clear as many randomly generated 2D mazes as possible in **60 seconds**. Each maze shows its glowing DFS solution path for **5 seconds** with **no visible walls or outer boundary**, then hides it. Wrong turns (`-2s`) and dead ends (`-3s`) mark `✕` and trigger backtracking. | Arrow keys / `WASD` / on-screen arrows / click adjacent dot, `Space`/`Enter` skip preview, `Esc` Pause |
| **DSA Runner** | Binary Search (`< = >`) & Bubble Sort (`SWAP / KEEP`) | A unified endless 3D lane runner that cycles seamlessly between Binary Search and Bubble Sort decision gates while you dodge obstacles, collect coins, and chase high scores. | `A`/`D` or `←`/`→` lane, `Space`/`W`/`↑` jump, `S`/`↓` slide, swipe/wheel supported, `P`/`Esc` pause |

> **Offline-friendly:** All 5 games run immediately in the browser even if the C backend is stopped (falling back to local storage). When the C backend is running, the bottom-right status badge switches from `● Offline (local)` to `● C Backend`, enabling accounts, server-validated scores, progress sync, and the SQLite leaderboard.

---

## Project Structure

```text
DSA_Arcade-/
├── README.md
├── .gitignore
├── backend/                     # Custom C11 HTTP + SQLite server
│   ├── main.c                   # Env config & server startup
│   ├── server.c / server.h      # Mongoose HTTP router & CORS handling
│   ├── Makefile                 # Linux / macOS / MinGW GCC build & tests
│   ├── build_msvc.bat           # Windows MSVC build & tests
│   ├── .env.example             # Default runtime configuration
│   ├── README.md                # Backend-specific documentation
│   ├── database/                # SQLite schema, auth, scores, leaderboard
│   ├── dsa/                     # Stack, Queue, Linked List, Sorting, Searching, Maze (DFS)
│   ├── games/                   # Server handlers (stack/Ball Sort, queue, linked list, maze, runner, sorting, searching)
│   ├── include/                 # Vendored mongoose, sqlite3, cJSON
│   ├── tests/                   # 6 C unit test suites (stack, queue, linked_list, sorting, searching, maze)
│   └── utils/                   # JSON helpers & PBKDF2-SHA256 crypto
└── dsa-arcade-v13/              # Frontend web app (Three.js + Canvas)
    ├── index.html               # Main hub & gameplay shell
    ├── ui.css / ui.js           # Hub layout, sidebar, search & card skins
    ├── assets/mascot.png
    ├── js/
    │   ├── core.js              # Three.js renderer, audio, modal & profile
    │   ├── api.js               # C backend HTTP client, auth & leaderboard
    │   ├── stack.js             # Stack class (push/pop/peek/isEmpty/isFull/size + read-only items())
    │   ├── ballsort.js          # Ball Sort (progressive levels, Stack(4) tubes + Undo Stack)
    │   ├── sushi.js             # Sushi Rush (3D Circular Queue)
    │   ├── train.js             # Train Station Panic (3D Linked List)
    │   ├── maze.js              # Memory Maze (2D Binary Tree / DFS, synced with maze.c)
    │   ├── how.js               # "How it works" modals & panel button
    │   └── hub.js               # Hub islands, single Play cards & routing
    └── runner/
        ├── index.html           # Unified DSA Runner entry point (loads ../js/api.js)
        ├── style.css
        ├── env.js               # Scenery & obstacle builders
        ├── worlds.js            # Binary Search & Bubble Sort phases
        └── game.js              # Endless runner loop & C backend sync
```

---

## Running Locally

### 1. Start the Frontend
From the repository root:

```bash
cd dsa-arcade-v13
python3 -m http.server 5500
```

*(On Windows, you can use `python -m http.server 5500` or VS Code Live Server.)*  
Then open `http://127.0.0.1:5500`.

### 2. Start the C Backend (Optional)

**Windows (PowerShell + MSVC):**
```powershell
cd backend
.\build_msvc.bat run
```
*(In PowerShell, always include the `.\` prefix. In Command Prompt, `build_msvc.bat run` works without it.)*

Run C unit tests:
```powershell
.\build_msvc.bat test
```

**Linux / macOS (GCC + Make):**
```bash
cd backend
make run
```

Run C unit tests:
```bash
make test
```

By default, the backend listens on `http://127.0.0.1:8080` and creates `backend/dsa_arcade.db` automatically.

---

## Running in GitHub Codespaces

1. Open the repository on GitHub and switch to the **`final_1`** branch.
2. Click **`<> Code`** → **Codespaces** → **Create codespace on final_1**.
3. **Terminal 1 — Start the C backend:**
   ```bash
   cd backend
   make run
   ```
   *(If `gcc`/`make` is missing, run `sudo apt-get update && sudo apt-get install -y build-essential` first.)*
4. **Terminal 2 — Start the frontend:**
   ```bash
   cd dsa-arcade-v13
   python3 -m http.server 5500
   ```
5. In the **Ports** tab:
   - Right-click port **`8080`** → **Port Visibility** → **Public** *(so browser `fetch()` requests aren't blocked by GitHub auth redirects)*.
   - Copy the forwarded URL for port **`8080`** (e.g. `https://<codespace>-8080.app.github.dev`).
   - Open port **`5500`** in your browser.
6. *(One-time per browser)* Point the frontend to your forwarded backend URL in DevTools Console (`F12` → Console):
   ```js
   localStorage.setItem('dsa_api_url', 'https://<YOUR-CODESPACE>-8080.app.github.dev');
   location.reload();
   ```
   The bottom-right badge will switch to green (`● C Backend · Guest`).

---

## Backend Configuration & API

### Environment Variables ([`backend/.env.example`](backend/.env.example))

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `8080` | HTTP server port |
| `DB_PATH` | `dsa_arcade.db` | SQLite database file path |
| `ALLOWED_ORIGIN` | `*` | CORS `Access-Control-Allow-Origin` header |
| `SESSION_TTL_SECONDS` | `3600` | In-memory game session TTL before cleanup |

### HTTP Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server & SQLite status check |
| `GET` | `/api/games` | List backend game metadata |
| `POST` | `/api/auth/register` | Register a player account (PBKDF2-SHA256 hashed) |
| `POST` | `/api/auth/login` | Sign in to an existing account |
| `POST` | `/api/games/stack/operation` | Ball Sort Stack operations (`init`, `reset`, `next_level`, `move`, `undo`, `state`) |
| `POST` | `/api/games/queue/operation` | Circular queue session operations (Sushi Rush) |
| `POST` | `/api/games/linked-list/operation` | Linked list session operations (Train Station Panic) |
| `POST` | `/api/games/maze/operation` | Memory Maze DFS/backtracking operations (`init`, `new_maze`, `move`, `complete`) |
| `POST` | `/api/games/runner/operation` | DSA Runner decision-gate operations (`init`, `gate`, `coin`, `hit`, `complete`) |
| `POST` | `/api/games/sorting/execute` | Sorting algorithm trace execution |
| `POST` | `/api/games/searching/execute` | Searching algorithm trace execution |
| `POST` | `/api/scores` | Submit server-validated game score |
| `GET` | `/api/leaderboard` | Fetch SQLite leaderboard (`?game=...&limit=...` — supports `stack`, `queue`, `linked-list`, `maze`, `runner`) |
| `GET` | `/api/progress/:user_id` | Fetch saved user progress & achievements |
| `POST` | `/api/progress/sync` | One-time sync from `localStorage` to SQLite |

> **Note:** The standalone *Find the Imposter* and *Candy Factory* frontend cards were removed from the hub, while the C backend still retains the `sorting` and `searching` modules and unit tests.

---

## Tech Stack

- **Frontend:** Vanilla HTML/CSS/JavaScript, Three.js (`r128`), HTML5 2D Canvas, Web Audio API
- **Backend:** C11, [Mongoose](backend/include/mongoose.h) (embedded HTTP server), [SQLite3](backend/include/sqlite3.h), [cJSON](backend/include/cJSON.h), standalone SHA-256 / PBKDF2-SHA256 (`BCryptGenRandom` on Windows, `/dev/urandom` on Linux)
- **Persistence:** SQLite (`dsa_arcade.db`) when connected + `localStorage` fallback
