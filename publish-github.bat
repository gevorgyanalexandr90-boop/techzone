@echo off
chcp 65001 >nul
title TECHZONE - publish to GitHub
cd /d "%~dp0"
echo ============================================
echo   TECHZONE - upload to GitHub
echo ============================================
echo.

where git >nul 2>nul
if errorlevel 1 (
  echo [X] Git is not installed. Download it from https://git-scm.com/download/win
  pause
  exit /b 1
)

if not exist ".git" (
  git init -b main >nul
  echo [OK] Created a new Git repository
)

git config user.name >nul 2>nul
if errorlevel 1 goto askname
goto checkemail
:askname
set /p GITNAME=Your name for Git commits: 
git config user.name "%GITNAME%"

:checkemail
git config user.email >nul 2>nul
if errorlevel 1 goto askemail
goto commit
:askemail
set /p GITEMAIL=Your GitHub email: 
git config user.email "%GITEMAIL%"

:commit
git add -A
git commit -m "TECHZONE e-commerce platform" >nul 2>nul
if errorlevel 1 (echo [OK] Nothing new to commit) else (echo [OK] Files committed)
git branch -M main

echo.
echo Create an EMPTY public repository at https://github.com/new
echo (name: techzone, do NOT add a README, .gitignore or license)
echo.
set /p REPO=Paste the repository URL here (https://github.com/YOUR-NAME/techzone.git): 
if "%REPO%"=="" (
  echo [X] No URL entered.
  pause
  exit /b 1
)
git remote remove origin >nul 2>nul
git remote add origin %REPO%

echo.
echo Uploading... A GitHub sign-in window may open in your browser - sign in there.
git push -u origin main
if errorlevel 1 (
  echo.
  echo [X] Upload failed. Check the URL and that you signed in to GitHub, then run this file again.
  pause
  exit /b 1
)
echo.
echo ============================================
echo   Done! Your code is on GitHub: %REPO%
echo ============================================
pause
