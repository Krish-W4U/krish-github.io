@echo off
title Publish Portfolio to GitHub Pages
echo.
echo === Checking portfolio files ===
python -c "import json; json.load(open('data/portfolio.json', encoding='utf-8')); print('data/portfolio.json is valid JSON!')"
if errorlevel 1 (
  echo.
  echo ERROR: Fix the typo in data/portfolio.json above before publishing.
  pause
  exit /b 1
)

echo.
git status -s
echo.
set /p MSG="Commit message (press Enter for 'Update portfolio'): "
if "%MSG%"=="" set MSG=Update portfolio

git add -A
git commit -m "%MSG%"
git push origin main

echo.
echo Done! Your live site updates automatically in ~30-60 seconds:
echo https://krish-w4u.github.io/krish-github.io/
pause
