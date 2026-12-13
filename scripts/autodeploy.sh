#!/usr/bin/env bash
# autodeploy.sh – pull new commits from GitHub and redeploy the SCIEnT site.
#
# Installed on the college server by SERVER_SETUP.md: a systemd timer runs it
# twice a day (06:00 and 18:00) as root. Each run:
#   1. fetches origin/main (outbound only; GitHub never connects to the server)
#   2. exits if that commit was already attempted (so a broken commit is not
#      rebuilt at every check; push a fix or run with --force)
#   3. moves the working tree to it with `git reset --hard` (no `git clean`, so the
#      gitignored server/.env and ./.env are kept)
#   4. runs deploy_script.sh, logging to .autodeploy/logs/<sha>.log
#   5. if .autodeploy/github_token exists, posts a pending/success/failure commit
#      status on GitHub so the site team sees the result next to the commit.
#      Only a one-line summary is sent, never the log (it can contain passwords).
#
#   bash scripts/autodeploy.sh            deploy if origin/main has a new commit
#   bash scripts/autodeploy.sh --force    deploy origin/main even if already attempted

set -euo pipefail

BRANCH="${AUTODEPLOY_BRANCH:-main}"
KEEP_LOGS=20

FORCE=false
case "${1:-}" in
  --force) FORCE=true ;;
  "") ;;
  -h|--help) sed -n '2,18p' "$0"; exit 0 ;;
  *) echo "Unknown option: $1 (use --force or --help)" >&2; exit 2 ;;
esac

APP_DIR="$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)"
cd "$APP_DIR"

STATE_DIR="$APP_DIR/.autodeploy"
LOG_DIR="$STATE_DIR/logs"
mkdir -p "$LOG_DIR"
chmod 700 "$STATE_DIR"

log() { echo "[autodeploy $(date '+%F %T')] $*"; }

# Only one run at a time: a manual run and a timer run could otherwise overlap
exec 9>"$STATE_DIR/lock"
if ! flock -n 9; then
  log "another run is in progress; skipping"
  exit 0
fi

# ── GitHub commit status (optional) ───────────────────────────────────────────
TOKEN_FILE="$STATE_DIR/github_token"
REPO_SLUG=$(git config --get remote.origin.url | sed -E 's#^(git@|ssh://git@|https://)([^/:]+)[:/]##; s#\.git$##')

post_status() {   # post_status <sha> <pending|success|failure|error> <description>
  [[ -s "$TOKEN_FILE" ]] || return 0
  command -v curl >/dev/null 2>&1 || return 0
  local sha=$1 state=$2 desc=${3:0:139}
  desc=${desc//\\/\\\\}; desc=${desc//\"/\\\"}
  curl -fsS -o /dev/null --max-time 20 -X POST \
    -H "Authorization: Bearer $(tr -d '[:space:]' < "$TOKEN_FILE")" \
    -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/${REPO_SLUG}/statuses/${sha}" \
    -d "{\"state\":\"${state}\",\"context\":\"college-server/deploy\",\"description\":\"${desc}\"}" \
    || log "warning: could not post the GitHub status (check .autodeploy/github_token)"
}

# ── 1. Fetch ──────────────────────────────────────────────────────────────────
if ! git fetch --quiet origin "$BRANCH"; then
  log "git fetch failed (network problem or repository not public); will retry next run"
  exit 1
fi
target=$(git rev-parse "origin/$BRANCH")
short=${target:0:7}

# ── 2. Already attempted? ─────────────────────────────────────────────────────
last=$(cat "$STATE_DIR/last_attempt" 2>/dev/null || true)
if [[ "$target" == "$last" && "$FORCE" == false ]]; then
  exit 0
fi
echo "$target" > "$STATE_DIR/last_attempt"

# ── 3. Update the working tree ────────────────────────────────────────────────
log "deploying ${short}: $(git log -1 --format='%s' "$target")"
post_status "$target" pending "Deploying on the college server"
git reset --hard --quiet "$target"
chmod +x deploy_script.sh scripts/autodeploy.sh 2>/dev/null || true

# ── 4. Deploy ─────────────────────────────────────────────────────────────────
logfile="$LOG_DIR/$(date '+%Y%m%d-%H%M%S')-${short}.log"
set +e
bash deploy_script.sh > "$logfile" 2>&1 < /dev/null
code=$?
set -e
chmod 600 "$logfile"
ln -sfn "$(basename "$logfile")" "$LOG_DIR/latest"

# Keep the newest $KEEP_LOGS logs
ls -1t "$LOG_DIR"/*.log 2>/dev/null | tail -n +$((KEEP_LOGS + 1)) | xargs -r rm -f

# ── 5. Report ─────────────────────────────────────────────────────────────────
if (( code == 0 )); then
  log "deploy of ${short} succeeded (log: ${logfile})"
  post_status "$target" success "Live on the college server"
else
  reason=$(grep -a '\[FAIL\]' "$logfile" | tail -n 1 | sed -E 's/\x1b\[[0-9;]*m//g; s/^.*\[FAIL\] *//')
  log "deploy of ${short} FAILED (exit ${code}): ${reason:-see log} (log: ${logfile})"
  post_status "$target" failure "Deploy failed: ${reason:-exit code ${code}; see server log}"
  exit 1
fi
