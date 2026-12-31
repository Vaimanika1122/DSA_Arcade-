@echo off
setlocal
set VCVARS=C:\Program Files (x86)\Microsoft Visual Studio\2019\BuildTools\VC\Auxiliary\Build\vcvars64.bat
if exist "%VCVARS%" (
  call "%VCVARS%" >nul
) else (
  echo [INFO] Assuming cl.exe is already in PATH.
)

if not exist build mkdir build

set ACTION=%1
if "%ACTION%"=="" set ACTION=build

if /I "%ACTION%"=="clean" (
  if exist build rmdir /s /q build
  exit /b 0
)

if /I "%ACTION%"=="test" (
  cl /nologo /W4 /D_CRT_SECURE_NO_WARNINGS /Iinclude /Fe:build\test_stack.exe tests\test_stack.c dsa\stack.c games\stack_game.c utils\json.c utils\crypto.c include\cJSON.c /Fo:build\ /link bcrypt.lib || exit /b 1
  cl /nologo /W4 /D_CRT_SECURE_NO_WARNINGS /Fe:build\test_queue.exe tests\test_queue.c dsa\queue.c /Fo:build\ || exit /b 1
  cl /nologo /W4 /D_CRT_SECURE_NO_WARNINGS /Fe:build\test_linked_list.exe tests\test_linked_list.c dsa\linked_list.c /Fo:build\ || exit /b 1
  cl /nologo /W4 /D_CRT_SECURE_NO_WARNINGS /Fe:build\test_sorting.exe tests\test_sorting.c dsa\sorting.c /Fo:build\ || exit /b 1
  cl /nologo /W4 /D_CRT_SECURE_NO_WARNINGS /Fe:build\test_searching.exe tests\test_searching.c dsa\searching.c /Fo:build\ || exit /b 1
  cl /nologo /W4 /D_CRT_SECURE_NO_WARNINGS /Fe:build\test_maze.exe tests\test_maze.c dsa\maze.c /Fo:build\ || exit /b 1
  build\test_stack.exe || exit /b 1
  build\test_queue.exe || exit /b 1
  build\test_linked_list.exe || exit /b 1
  build\test_sorting.exe || exit /b 1
  build\test_searching.exe || exit /b 1
  build\test_maze.exe || exit /b 1
  exit /b 0
)

if not exist build\sqlite3.obj (
  echo [BUILD] Compiling sqlite3.c ...
  cl /nologo /O2 /c /D_CRT_SECURE_NO_WARNINGS include\sqlite3.c /Fo:build\sqlite3.obj || exit /b 1
)
if not exist build\mongoose.obj (
  echo [BUILD] Compiling mongoose.c ...
  cl /nologo /O2 /c /D_CRT_SECURE_NO_WARNINGS include\mongoose.c /Fo:build\mongoose.obj || exit /b 1
)
if not exist build\cJSON.obj (
  echo [BUILD] Compiling cJSON.c ...
  cl /nologo /O2 /c /D_CRT_SECURE_NO_WARNINGS include\cJSON.c /Fo:build\cJSON.obj || exit /b 1
)

echo [BUILD] Compiling DSA Arcade C server ...
cl /nologo /O2 /W3 /D_CRT_SECURE_NO_WARNINGS /Iinclude ^
  main.c server.c ^
  dsa\stack.c dsa\queue.c dsa\linked_list.c dsa\sorting.c dsa\searching.c dsa\maze.c ^
  games\stack_game.c games\queue_game.c games\linked_list_game.c games\sorting_game.c games\searching_game.c games\maze_game.c games\runner_game.c ^
  database\db.c utils\json.c utils\crypto.c ^
  build\sqlite3.obj build\mongoose.obj build\cJSON.obj ^
  /Fo:build\ /Fe:build\dsa_arcade_server.exe /link ws2_32.lib bcrypt.lib || exit /b 1

if /I "%ACTION%"=="run" (
  build\dsa_arcade_server.exe
)
exit /b 0
