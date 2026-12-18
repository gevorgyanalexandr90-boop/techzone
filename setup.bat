@echo off
chcp 65001 >nul
title TECHZONE setup
cd /d "%~dp0"
echo ============================================
echo   TECHZONE - installation
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [X] Node.js is not installed.
  echo     Download Node.js 22 LTS from https://nodejs.org , install it, then run setup.bat again.
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node -v') do echo [OK] Node.js %%v

if not exist "server\.env" copy "server\.env.example" "server\.env" >nul && echo [OK] Created server\.env
if not exist "client\.env" copy "client\.env.example" "client\.env" >nul && echo [OK] Created client\.env

echo.
echo --- Installing server packages (this takes a few minutes) ---
cd server
call npm install
if errorlevel 1 ( echo [X] npm install failed in server & pause & exit /b 1 )

echo.
echo --- Creating database tables ---
call npx prisma migrate deploy
if errorlevel 1 (
  echo.
  echo [X] Could not connect to PostgreSQL.
  echo     1. Make sure PostgreSQL is installed and running ^(https://www.postgresql.org/download/windows/^)
  echo        or run:  docker compose up -d   in the techzone folder.
  echo     2. Create a database named techzone.
  echo     3. Check DATABASE_URL in server\.env ^(user, password, port^).
  echo     Then run setup.bat again.
  pause
  exit /b 1
)

echo.
echo --- Loading sample data ---
call npm run db:seed
if errorlevel 1 ( echo [X] Seeding failed & pause & exit /b 1 )
cd ..

echo.
echo --- Installing client packages ---
cd client
call npm install
if errorlevel 1 ( echo [X] npm install failed in client & pause & exit /b 1 )
cd ..

echo.
echo ============================================
echo   Done! Run start.bat to launch the store.
echo ============================================
pause
