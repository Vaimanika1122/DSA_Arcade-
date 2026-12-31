#ifndef MAZE_H
#define MAZE_H

#include <stdbool.h>

#define MAZE_MAX_DIM 16
#define MAZE_MAX_CELLS (MAZE_MAX_DIM * MAZE_MAX_DIM)

#define MAZE_OK 0
#define MAZE_ERR_INVALID -1

/* Move validation results */
#define MAZE_MOVE_CORRECT 1
#define MAZE_MOVE_BACKTRACK 2
#define MAZE_MOVE_GOAL 3
#define MAZE_MOVE_WRONG_TURN 4
#define MAZE_MOVE_DEAD_END 5
#define MAZE_MOVE_OUT_OF_BOUNDS 6

typedef struct {
    int r;
    int c;
} MazeCoord;

typedef struct {
    int r;
    int c;
    bool walls[4];       /* 0=N, 1=E, 2=S, 3=W */
    bool visited;
    int parent_r;
    int parent_c;
    MazeCoord children[4];
    int child_count;
} MazeCell;

typedef struct {
    int rows;
    int cols;
    MazeCell grid[MAZE_MAX_DIM][MAZE_MAX_DIM];
    MazeCoord start;
    MazeCoord goal;
    MazeCoord path[MAZE_MAX_CELLS];
    int path_len;
    bool on_path[MAZE_MAX_DIM][MAZE_MAX_DIM];
    int forks;
    int dead_ends;
} Maze;

/* Generate a connected spanning-tree maze using iterative DFS + backtracking,
 * then compute the unique Start -> Goal solution path via recursive DFS. */
int maze_generate(Maze *m, int rows, int cols, unsigned int seed);

/* Validate a single step from the current DFS trail index. */
int maze_validate_move(const Maze *m, int trail_len, int prev_r, int prev_c,
                       int nr, int nc);

/* Check whether a cell is on the unique DFS solution path. */
bool maze_is_on_path(const Maze *m, int r, int c);

/* Check whether a cell is a dead-end leaf node (not goal). */
bool maze_is_dead_end(const Maze *m, int r, int c);

#endif
