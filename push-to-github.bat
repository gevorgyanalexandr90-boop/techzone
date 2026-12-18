@echo off
chcp 65001 >nul
title TECHZONE - push to GitHub
cd /d "%~dp0"
set REPO=https://github.com/gevorgyanalexandr90-boop/techzone.git

where git >nul 2>nul
if errorlevel 1 (
  echo [X] Git is not installed. Download it from https://git-scm.com/download/win
  pause
  exit /b 1
)
if not exist ".git" git init -b main
git config user.name >nul 2>nul || git config user.name "gevorgyanalexandr90-boop"
git config user.email >nul 2>nul || git config user.email "gevorgyanalexandr90-boop@users.noreply.github.com"

git add -A
git commit -m "TECHZONE e-commerce platform" 
git branch -M main
git remote remove origin >nul 2>nul
git remote add origin %REPO%
echo.
echo Uploading to %REPO% ...
echo If a GitHub sign-in window opens, sign in there.
git push -u origin main
if errorlevel 1 (
  echo.
  echo [X] Upload failed - see the message above.
  pause
  exit /b 1
)
echo.
echo ============================================
echo   Done! https://github.com/gevorgyanalexandr90-boop/techzone
echo ============================================
pause
