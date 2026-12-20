#!/usr/bin/env bash
set -euo pipefail

echo "=== Validating data/portfolio.json ==="
python3 -c "import json; json.load(open('data/portfolio.json', encoding='utf-8')); print('data/portfolio.json is valid JSON!')"

git status -s
read -r -p "Commit message (press Enter for 'Update portfolio'): " MSG
MSG="${MSG:-Update portfolio}"

git add -A
git commit -m "$MSG"
git push origin main

echo ""
echo "Done! Your live site updates automatically in ~30-60 seconds:"
echo "https://krish-w4u.github.io/krish-github.io/"
