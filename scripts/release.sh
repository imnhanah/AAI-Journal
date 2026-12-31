#!/usr/bin/env bash

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

BRANCH="setup-redesign-v2"
REMOTE="origin"
PROJECT="aai-journal"
PRODUCTION_BRANCH="main"
RESULT_FILE="Claude outputs/last-release.txt"

if [[ "$(git branch --show-current)" != "$BRANCH" ]]; then
  echo "This release script must run on $BRANCH." >&2
  exit 1
fi

EXCLUDED_PATHS=(
  ':(exclude)supabase/.temp/cli-latest'
  ':(exclude)Claude outputs/'
  ':(exclude)__preview__/'
  ':(exclude).env'
  ':(exclude).env.local'
  ':(exclude).env.production'
  ':(exclude).env.production.local'
  ':(exclude).claude/'
)

if ! git diff --quiet HEAD -- . "${EXCLUDED_PATHS[@]}" || \
   ! git diff --cached --quiet -- . "${EXCLUDED_PATHS[@]}"; then
  echo "Tracked files have uncommitted changes. Commit or restore them before releasing." >&2
  git status --short
  exit 1
fi

echo "Fetching $REMOTE/$BRANCH..."
git fetch "$REMOTE" "$BRANCH"
echo "Local HEAD:  $(git rev-parse HEAD)"
echo "Remote HEAD: $(git rev-parse "$REMOTE/$BRANCH")"

if [[ -f "$RESULT_FILE" ]]; then
  LAST_SHA="$(sed -n 's/^commit=//p' "$RESULT_FILE" | head -1)"
  if [[ "$LAST_SHA" == "$(git rev-parse HEAD)" ]]; then
    echo "Already released: $LAST_SHA is the last deployed commit. Nothing to do."
    exit 0
  fi
fi

echo "Pushing $BRANCH..."
git push "$REMOTE" "$BRANCH"

echo "Running tests..."
npm test

echo "Building production assets..."
npm run build

RELEASE_SHA="$(git rev-parse HEAD)"
echo "Deploying $RELEASE_SHA to Cloudflare Pages..."

if command -v wrangler >/dev/null 2>&1; then
  WRANGLER=(wrangler)
else
  WRANGLER=(npx --yes wrangler@4.171.1)
fi

DEPLOY_LOG="$(mktemp)"
trap 'rm -f "$DEPLOY_LOG"' EXIT

if ! "${WRANGLER[@]}" pages deploy dist \
  --project-name "$PROJECT" \
  --branch "$PRODUCTION_BRANCH" \
  --commit-hash "$RELEASE_SHA" \
  --commit-dirty=false 2>&1 | tee "$DEPLOY_LOG"; then
  echo "Deploy FAILED (Cloudflare's message is above). $RESULT_FILE was not updated." >&2
  exit 1
fi

DEPLOY_URL="$(sed -nE 's/.*(https:\/\/[^[:space:]]+\.pages\.dev).*/\1/p' "$DEPLOY_LOG" | head -1)"
if [[ -z "$DEPLOY_URL" ]]; then
  echo "Deploy finished but no deployment URL was found in the output above." >&2
  echo "Check the Cloudflare dashboard before running again. $RESULT_FILE was not updated." >&2
  exit 1
fi
DEPLOY_ID="${DEPLOY_URL##https://}"
DEPLOY_ID="${DEPLOY_ID%%.*}"

mkdir -p "$(dirname "$RESULT_FILE")"
{
  printf 'commit=%s\n' "$RELEASE_SHA"
  printf 'deployment_id=%s\n' "$DEPLOY_ID"
  printf 'deployment_url=%s\n' "$DEPLOY_URL"
  printf 'project=%s\n' "$PROJECT"
  printf 'branch=%s\n' "$PRODUCTION_BRANCH"
  printf 'timestamp=%s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')"
} > "$RESULT_FILE"

echo "Release complete."
echo "Commit: $RELEASE_SHA"
echo "Deployment ID: $DEPLOY_ID"
echo "Deployment URL: $DEPLOY_URL"
echo "Result: $RESULT_FILE"
