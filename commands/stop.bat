@echo off

echo Stopping Clui CC processes...

taskkill /f /im electron.exe 2>nul

echo Clui CC stopped.