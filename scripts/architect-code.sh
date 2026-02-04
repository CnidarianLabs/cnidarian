#!/usr/bin/env bash
# ARCHITECT Coding Helper
# Executes OpenCode tasks for the ARCHITECT agent

set -euo pipefail

WORKSPACE="/home/saul/Desktop/Saul_Lovemans_Bizdev"
OPENCODE="/home/saul/.opencode/bin/opencode"
LOGDIR="$WORKSPACE/.sauls_Bizdevs_desk/scratch"

usage() {
    cat << EOF
ARCHITECT Coding Engine

Usage: architect-code.sh <command> [args...]

Commands:
  run <task>       Run OpenCode with a specific task
  interactive      Start interactive OpenCode session
  status           Show current project status
  commit <msg>     Commit changes with message
  pr <title>       Create a GitHub PR
  review <pr#>     Review a PR

Examples:
  architect-code.sh run "Fix the login bug in auth.py"
  architect-code.sh commit "Fix: resolved auth token expiration"
  architect-code.sh pr "Add user authentication"
EOF
}

log() {
    echo "[ARCHITECT $(date +%H:%M:%S)] $*"
}

run_task() {
    local task="$1"
    log "Starting coding task: $task"
    cd "$WORKSPACE"
    "$OPENCODE" run "$task" 2>&1
}

interactive() {
    log "Starting interactive OpenCode session"
    cd "$WORKSPACE"
    exec "$OPENCODE"
}

status() {
    cd "$WORKSPACE"
    echo "=== Git Status ==="
    git status --short 2>/dev/null || echo "Not a git repository"
    echo ""
    echo "=== Recent Commits ==="
    git log --oneline -5 2>/dev/null || echo "No commits"
}

commit_changes() {
    local msg="$1"
    cd "$WORKSPACE"
    git add -A
    git commit -m "$msg"
    log "Committed: $msg"
}

create_pr() {
    local title="$1"
    cd "$WORKSPACE"
    gh pr create --title "$title" --fill
}

review_pr() {
    local pr_num="$1"
    cd "$WORKSPACE"
    gh pr view "$pr_num"
    gh pr diff "$pr_num"
}

# Main
case "${1:-}" in
    run)
        shift
        run_task "$*"
        ;;
    interactive)
        interactive
        ;;
    status)
        status
        ;;
    commit)
        shift
        commit_changes "$*"
        ;;
    pr)
        shift
        create_pr "$*"
        ;;
    review)
        shift
        review_pr "$1"
        ;;
    *)
        usage
        exit 1
        ;;
esac
