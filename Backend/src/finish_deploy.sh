#!/usr/bin/env bash
# Run this once the scraper finishes to rebuild the course database (which the
# frontend loads) from the CSV and deploy.
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

echo "Rebuilding the course database..."
python3 "$SCRIPT_DIR/csv_to_db.py"

echo "Building frontend..."
cd "$REPO_ROOT/Frontend"
npm run build

echo "Committing..."
cd "$REPO_ROOT"
git add Backend/data/sdsu_all_courses.csv Backend/data/data.db \
        Frontend/public/data/data.db
git commit -m "Update SDSU course catalog

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"

echo "Pushing to GitHub (triggers Netlify auto-deploy)..."
git push

echo "Done! Netlify will deploy in ~1-2 minutes."
echo "Site: https://theteamwiththenamesdsucatalog.netlify.app/"
