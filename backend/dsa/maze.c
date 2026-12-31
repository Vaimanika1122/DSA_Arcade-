#include "maze.h"
#include <stdlib.h>
#include <string.h>

static unsigned int rng_next(unsigned int *state) {
    /* Simple LCG for deterministic testing and fast generation */
    *state = (*state * 1664525u + 1013904223u);
    return *state;
}

static bool dfs_find_path(Maze *m, int r, int c,
                          bool seen[MAZE_MAX_DIM][MAZE_MAX_DIM]) {
    if (seen[r][c]) {
        return false;
    }
    seen[r][c] = true;
    if (m->path_len < MAZE_MAX_CELLS) {
        m->path[m->path_len].r = r;
        m->path[m->path_len].c = c;
        m->path_len++;
    }
    if (r == m->goal.r && c == m->goal.c) {
        return true;
    }
    const MazeCell *cell = &m->grid[r][c];
    for (int i = 0; i < cell->child_count; i++) {
        if (dfs_find_path(m, cell->children[i].r, cell->children[i].c, seen)) {
            return true;
        }
    }
    /* Backtrack: pop node from solution path */
    m->path_len--;
    return false;
}

int maze_generate(Maze *m, int rows, int cols, unsigned int seed) {
    if (!m || rows < 2 || cols < 2 || rows > MAZE_MAX_DIM || cols > MAZE_MAX_DIM) {
        return MAZE_ERR_INVALID;
    }

    memset(m, 0, sizeof(*m));
    m->rows = rows;
    m->cols = cols;
    m->start.r = 0;
    m->start.c = 0;
    m->goal.r = rows - 1;
    m->goal.c = cols - 1;

    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            MazeCell *cell = &m->grid[r][c];
            cell->r = r;
            cell->c = c;
            cell->walls[0] = cell->walls[1] = cell->walls[2] = cell->walls[3] = true;
            cell->visited = false;
            cell->parent_r = -1;
            cell->parent_c = -1;
            cell->child_count = 0;
        }
    }

    /* Direction table: {dr, dc, cur_wall, next_wall} */
    static const int DIRS[4][4] = {
        {-1, 0, 0, 2}, /* N */
        {0, 1, 1, 3},  /* E */
        {1, 0, 2, 0},  /* S */
        {0, -1, 3, 1}  /* W */
    };

    /* Iterative DFS carving with explicit stack + backtracking */
    MazeCoord stack[MAZE_MAX_CELLS];
    int top = 0;
    unsigned int rng = seed ? seed : 0x5f3759dfu;

    stack[top].r = 0;
    stack[top].c = 0;
    top++;
    m->grid[0][0].visited = true;

    while (top > 0) {
        int cr = stack[top - 1].r;
        int cc = stack[top - 1].c;

        int choices[4];
        int choice_count = 0;
        for (int d = 0; d < 4; d++) {
            int nr = cr + DIRS[d][0];
            int nc = cc + DIRS[d][1];
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !m->grid[nr][nc].visited) {
                choices[choice_count++] = d;
            }
        }

        if (choice_count == 0) {
            /* Dead end while carving -> backtrack */
            top--;
            continue;
        }

        int pick = choices[rng_next(&rng) % (unsigned int)choice_count];
        int nr = cr + DIRS[pick][0];
        int nc = cc + DIRS[pick][1];

        MazeCell *cur = &m->grid[cr][cc];
        MazeCell *next = &m->grid[nr][nc];
        cur->walls[DIRS[pick][2]] = false;
        next->walls[DIRS[pick][3]] = false;
        next->visited = true;
        next->parent_r = cr;
        next->parent_c = cc;
        if (cur->child_count < 4) {
            cur->children[cur->child_count].r = nr;
            cur->children[cur->child_count].c = nc;
            cur->child_count++;
        }

        stack[top].r = nr;
        stack[top].c = nc;
        top++;
    }

    /* Compute unique Start -> Goal solution path via recursive DFS + backtracking */
    bool seen[MAZE_MAX_DIM][MAZE_MAX_DIM];
    memset(seen, 0, sizeof(seen));
    m->path_len = 0;
    if (!dfs_find_path(m, m->start.r, m->start.c, seen)) {
        return MAZE_ERR_INVALID;
    }

    for (int i = 0; i < m->path_len; i++) {
        m->on_path[m->path[i].r][m->path[i].c] = true;
    }

    /* Count branch forks and dead-end leaf nodes */
    m->forks = 0;
    m->dead_ends = 0;
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            const MazeCell *cell = &m->grid[r][c];
            if (cell->child_count >= 2) {
                m->forks++;
            }
            if (cell->child_count == 0 && !(r == m->goal.r && c == m->goal.c)) {
                m->dead_ends++;
            }
        }
    }

    return MAZE_OK;
}

bool maze_is_on_path(const Maze *m, int r, int c) {
    if (!m || r < 0 || r >= m->rows || c < 0 || c >= m->cols) {
        return false;
    }
    return m->on_path[r][c];
}

bool maze_is_dead_end(const Maze *m, int r, int c) {
    if (!m || r < 0 || r >= m->rows || c < 0 || c >= m->cols) {
        return false;
    }
    if (r == m->goal.r && c == m->goal.c) {
        return false;
    }
    return m->grid[r][c].child_count == 0;
}

int maze_validate_move(const Maze *m, int trail_len, int prev_r, int prev_c,
                       int nr, int nc) {
    if (!m || nr < 0 || nr >= m->rows || nc < 0 || nc >= m->cols) {
        return MAZE_MOVE_OUT_OF_BOUNDS;
    }
    if (trail_len >= 2 && nr == prev_r && nc == prev_c) {
        return MAZE_MOVE_BACKTRACK;
    }
    if (trail_len >= 0 && trail_len < m->path_len) {
        if (m->path[trail_len].r == nr && m->path[trail_len].c == nc) {
            if (nr == m->goal.r && nc == m->goal.c) {
                return MAZE_MOVE_GOAL;
            }
            return MAZE_MOVE_CORRECT;
        }
    }
    if (maze_is_dead_end(m, nr, nc) && !maze_is_on_path(m, nr, nc)) {
        return MAZE_MOVE_DEAD_END;
    }
    return MAZE_MOVE_WRONG_TURN;
}
