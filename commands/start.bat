@echo off

echo Building Clui CC...
call npx electron-vite build --mode production
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Build failed. Try: rmdir /s /q node_modules ^&^& npm install
    exit /b 1
)

echo Clui CC running. Alt+Space to toggle. Close this window or use tray icon to quit.

call npx electron .