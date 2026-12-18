@echo off
cd /d "%~dp0"
start "TECHZONE API" cmd /k "cd /d "%~dp0server" && npm run dev"
start "TECHZONE Web" cmd /k "cd /d "%~dp0client" && npm run dev"
echo Waiting for the servers to start...
timeout /t 8 /nobreak >nul
start "" http://localhost:5173
