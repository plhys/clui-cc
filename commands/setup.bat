@echo off
setlocal enabledelayedexpansion

echo.
echo === Clui CC Setup for Windows ===
echo.

set FAIL=0
set MISSING_DEPS=

echo Checking environment...

REM Node.js
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo   FAIL: Node.js is not installed.
    echo   Download from https://nodejs.org/
    set FAIL=1
) else (
    for /f "tokens=*" %%i in ('node --version') do set NODE_VER=%%i
    echo   OK: Node.js !NODE_VER!
)

REM npm
where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo   FAIL: npm is not installed.
    set FAIL=1
) else (
    for /f "tokens=*" %%i in ('npm --version') do set NPM_VER=%%i
    echo   OK: npm !NPM_VER!
)

REM Python
where python3 >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    where python >nul 2>&1
    if %ERRORLEVEL% NEQ 0 (
        echo   FAIL: Python 3 is not installed.
        echo   Download from https://www.python.org/downloads/
        set FAIL=1
    ) else (
        echo   OK: Python found
    )
) else (
    echo   OK: Python 3 found
)

REM C++ Build Tools
where clang++ >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    where cl.exe >nul 2>&1
    if %ERRORLEVEL% NEQ 0 (
        echo   FAIL: C++ compiler not found.
        echo   Install Visual Studio Build Tools from https://visualstudio.microsoft.com/downloads/
        set FAIL=1
    ) else (
        echo   OK: MSVC compiler found
    )
) else (
    echo   OK: clang++ found
)

REM Claude CLI
where claude >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo   FAIL: Claude Code CLI is not installed.
    echo   Run: npm install -g @anthropic-ai/claude-code
    set FAIL=1
) else (
    echo   OK: Claude Code CLI found
)

if %FAIL% NEQ 0 (
    echo.
    echo Some checks failed. Fix them above, then rerun:
    echo   commands\setup.bat
    echo.
    exit /b 1
)

echo.
echo All checks passed.
echo.

echo Installing dependencies...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo npm install failed. Try:
    echo   rmdir /s /q node_modules
    echo   del package-lock.json
    echo   npm install
    echo.
    exit /b 1
)

echo.
echo Setup complete. To launch the app, run:
echo   commands\start.bat
echo.