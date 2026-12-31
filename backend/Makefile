CC      = gcc
CFLAGS  = -std=c11 -O2 -Wall -Wextra -Iinclude -Idsa -Igames -Idatabase -Iutils
LDFLAGS =

ifeq ($(OS),Windows_NT)
  EXE = .exe
  LDFLAGS += -lws2_32 -lbcrypt
  MKDIR = if not exist build mkdir build
  RM = if exist build rmdir /s /q build
else
  EXE =
  LDFLAGS += -lpthread -ldl -lm
  MKDIR = mkdir -p build
  RM = rm -rf build
endif

DSA_SRCS = dsa/stack.c dsa/queue.c dsa/linked_list.c dsa/sorting.c dsa/searching.c dsa/maze.c
GAME_SRCS = games/stack_game.c games/queue_game.c games/linked_list_game.c games/sorting_game.c games/searching_game.c games/maze_game.c games/runner_game.c
UTIL_SRCS = utils/json.c utils/crypto.c
DB_SRCS = database/db.c
VENDOR_SRCS = include/mongoose.c include/cJSON.c include/sqlite3.c
APP_SRCS = main.c server.c $(DSA_SRCS) $(GAME_SRCS) $(UTIL_SRCS) $(DB_SRCS) $(VENDOR_SRCS)

TARGET = build/dsa_arcade_server$(EXE)

.PHONY: all run test clean

all: $(TARGET)

$(TARGET): $(APP_SRCS)
	$(MKDIR)
	$(CC) $(CFLAGS) $(APP_SRCS) -o $(TARGET) $(LDFLAGS)

run: $(TARGET)
	./$(TARGET)

test:
	$(MKDIR)
	$(CC) -std=c11 -O2 -Wall -Wextra -Iinclude tests/test_stack.c dsa/stack.c games/stack_game.c utils/json.c utils/crypto.c include/cJSON.c -o build/test_stack$(EXE) $(if $(filter Windows_NT,$(OS)),-lbcrypt,)
	$(CC) -std=c11 -O2 -Wall -Wextra tests/test_queue.c dsa/queue.c -o build/test_queue$(EXE)
	$(CC) -std=c11 -O2 -Wall -Wextra tests/test_linked_list.c dsa/linked_list.c -o build/test_linked_list$(EXE)
	$(CC) -std=c11 -O2 -Wall -Wextra tests/test_sorting.c dsa/sorting.c -o build/test_sorting$(EXE)
	$(CC) -std=c11 -O2 -Wall -Wextra tests/test_searching.c dsa/searching.c -o build/test_searching$(EXE)
	$(CC) -std=c11 -O2 -Wall -Wextra tests/test_maze.c dsa/maze.c -o build/test_maze$(EXE)
	./build/test_stack$(EXE)
	./build/test_queue$(EXE)
	./build/test_linked_list$(EXE)
	./build/test_sorting$(EXE)
	./build/test_searching$(EXE)
	./build/test_maze$(EXE)

clean:
	$(RM)
