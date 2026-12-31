#include "../dsa/maze.h"
#include <assert.h>
#include <stdio.h>

int main(void) {
    Maze m;

    /* Invalid dimensions */
    assert(maze_generate(&m, 1, 5, 42) == MAZE_ERR_INVALID);
    assert(maze_generate(&m, 5, MAZE_MAX_DIM + 1, 42) == MAZE_ERR_INVALID);

    /* Generate a 6x6 maze deterministically */
    assert(maze_generate(&m, 6, 6, 12345u) == MAZE_OK);
    assert(m.rows == 6 && m.cols == 6);
    assert(m.path_len >= 11); /* Manhattan distance from (0,0) to (5,5) is 10 -> >= 11 nodes */
    assert(m.path[0].r == 0 && m.path[0].c == 0);
    assert(m.path[m.path_len - 1].r == 5 && m.path[m.path_len - 1].c == 5);

    /* Every consecutive step along the DFS path must be adjacent & open */
    for (int i = 0; i < m.path_len - 1; i++) {
        MazeCoord a = m.path[i];
        MazeCoord b = m.path[i + 1];
        int dr = b.r - a.r;
        int dc = b.c - a.c;
        assert((dr == 0 && (dc == 1 || dc == -1)) || (dc == 0 && (dr == 1 || dr == -1)));
        if (dr == -1) assert(!m.grid[a.r][a.c].walls[0]);
        if (dc == 1)  assert(!m.grid[a.r][a.c].walls[1]);
        if (dr == 1)  assert(!m.grid[a.r][a.c].walls[2]);
        if (dc == -1) assert(!m.grid[a.r][a.c].walls[3]);
    }

    /* Validate correct step along path */
    MazeCoord next = m.path[1];
    assert(maze_validate_move(&m, 1, -1, -1, next.r, next.c) == MAZE_MOVE_CORRECT);

    /* Validate backtrack to previous cell */
    assert(maze_validate_move(&m, 2, m.path[0].r, m.path[0].c, m.path[0].r, m.path[0].c) == MAZE_MOVE_BACKTRACK);

    /* Validate out-of-bounds */
    assert(maze_validate_move(&m, 1, -1, -1, -1, 0) == MAZE_MOVE_OUT_OF_BOUNDS);
    assert(maze_validate_move(&m, 1, -1, -1, 6, 0) == MAZE_MOVE_OUT_OF_BOUNDS);

    /* Validate goal detection */
    MazeCoord goal = m.path[m.path_len - 1];
    assert(maze_validate_move(&m, m.path_len - 1, -1, -1, goal.r, goal.c) == MAZE_MOVE_GOAL);

    /* Verify every cell was visited (connected spanning tree) */
    for (int r = 0; r < m.rows; r++) {
        for (int c = 0; c < m.cols; c++) {
            assert(m.grid[r][c].visited);
        }
    }

    /* Test larger 9x9 maze too */
    assert(maze_generate(&m, 9, 9, 99999u) == MAZE_OK);
    assert(m.path[0].r == 0 && m.path[0].c == 0);
    assert(m.path[m.path_len - 1].r == 8 && m.path[m.path_len - 1].c == 8);

    printf("test_maze: ALL PASSED\n");
    return 0;
}
