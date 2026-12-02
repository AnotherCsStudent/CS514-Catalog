#!/usr/bin/env bash
# Run this once the scraper finishes to copy the CSV into the frontend and deploy.
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
SRC="$REPO_ROOT/Backend/data/sdsu_all_courses.csv"
DEST="$REPO_ROOT/Frontend/src/data/sdsu_all_courses.csv"

echo "Copying CSV to frontend..."
cp "$SRC" "$DEST"

echo "Course count: $(( $(wc -l < "$DEST") - 1 ))"

echo "Building frontend..."
cd "$REPO_ROOT/Frontend"
npm run build

echo "Committing..."
cd "$REPO_ROOT"
git add Backend/data/sdsu_all_courses.csv Frontend/src/data/sdsu_all_courses.csv \
        Frontend/src/data/courses.js Frontend/src/pages/CourseCatalog.jsx
git commit -m "Add full SDSU course catalog (~5k courses) with prerequisites

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"

echo "Pushing to GitHub (triggers Netlify auto-deploy)..."
git push

echo "Done! Netlify will deploy in ~1-2 minutes."
echo "Site: https://theteamwiththenamesdsucatalog.netlify.app/"
