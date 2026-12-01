#!/bin/bash
input=$(cat)

MODEL=$(echo "$input" | jq -r '.model.display_name')
# Absent when the model has no effort setting.
EFFORT=$(echo "$input" | jq -r '.effort.level // empty')
DIR=$(echo "$input" | jq -r '.workspace.current_dir')
USED=$(echo "$input" | jq -r '.context_window.total_input_tokens // 0')
TOTAL=$(echo "$input" | jq -r '.context_window.context_window_size // 0')
PCT=$(echo "$input" | jq -r '.context_window.used_percentage // 0' | cut -d. -f1)
DUR_MS=$(echo "$input" | jq -r '.cost.total_duration_ms // 0')

CYAN='\033[36m'
GREEN='\033[32m'
YELLOW='\033[33m'
BLUE='\033[34m'
BOLD_YELLOW='\033[1;33m'
BOLD_RED='\033[1;31m'
Z='\033[0m'

CTX_C=$BOLD_YELLOW
[[ "$PCT" -ge 90 ]] && CTX_C=$BOLD_RED

HOURS=$((DUR_MS / 3600000))
MINS=$(((DUR_MS % 3600000) / 60000))
SECS=$(((DUR_MS % 60000) / 1000))
DUR_S="${MINS}m ${SECS}s"
[[ "$HOURS" -gt 0 ]] && DUR_S="${HOURS}h ${DUR_S}"
TIME=$(date +%H:%M:%S)

MODEL_S="$MODEL"
[[ -n "$EFFORT" ]] && MODEL_S="$MODEL ($EFFORT)"

# PS1-derived prompt: [\u@\h \W]
PS1_PART="[$(whoami)@$(hostname -s) $(basename "$DIR")]"

GIT_S=""
if git -C "$DIR" rev-parse --git-dir >/dev/null 2>&1; then
    BRANCH=$(git -C "$DIR" branch --show-current 2>/dev/null)
    STAGED=$(git -C "$DIR" diff --cached --numstat 2>/dev/null | wc -l | tr -d ' ')
    MODIFIED=$(git -C "$DIR" diff --numstat 2>/dev/null | wc -l | tr -d ' ')
    GIT_S=" | ${GREEN}${BRANCH}${Z}"
    [[ "$STAGED" -gt 0 ]] && GIT_S="$GIT_S ${GREEN}+${STAGED}${Z}"
    [[ "$MODIFIED" -gt 0 ]] && GIT_S="$GIT_S ${YELLOW}~${MODIFIED}${Z}"

    AHEAD_BEHIND=$(git -C "$DIR" rev-list --left-right --count '@{upstream}...HEAD' 2>/dev/null)
    if [[ -n "$AHEAD_BEHIND" ]]; then
        BEHIND=$(echo "$AHEAD_BEHIND" | cut -f1)
        AHEAD=$(echo "$AHEAD_BEHIND" | cut -f2)
        [[ "$AHEAD" -gt 0 ]] && GIT_S="$GIT_S ${CYAN}↑${AHEAD}${Z}"
        [[ "$BEHIND" -gt 0 ]] && GIT_S="$GIT_S ${BOLD_RED}↓${BEHIND}${Z}"
    fi
fi

# Rate limits — only shown when available (claude.ai subscribers)
RATE_S=""
FIVE_PCT=$(echo "$input" | jq -r '.rate_limits.five_hour.used_percentage // empty')
FIVE_RESET=$(echo "$input" | jq -r '.rate_limits.five_hour.resets_at // empty')
WEEK_PCT=$(echo "$input" | jq -r '.rate_limits.seven_day.used_percentage // empty')
WEEK_RESET=$(echo "$input" | jq -r '.rate_limits.seven_day.resets_at // empty')

fmt_reset() {
    local reset_epoch="$1" now diff
    now=$(date +%s)
    diff=$((reset_epoch - now))
    if [[ "$diff" -le 0 ]]; then
        echo "now"
    elif [[ "$diff" -lt 3600 ]]; then
        echo "$((diff / 60))m"
    elif [[ "$diff" -lt 86400 ]]; then
        echo "$((diff / 3600))h $(((diff % 3600) / 60))m"
    else
        echo "$((diff / 86400))d $(((diff % 86400) / 3600))h"
    fi
}

if [[ -n "$FIVE_PCT" ]] || [[ -n "$WEEK_PCT" ]]; then
    RATE_S=" |"
    if [[ -n "$FIVE_PCT" ]]; then
        FIVE_INT=$(printf '%.0f' "$FIVE_PCT")
        FIVE_C=$GREEN
        [[ "$FIVE_INT" -ge 75 ]] && FIVE_C=$YELLOW
        [[ "$FIVE_INT" -ge 90 ]] && FIVE_C=$BOLD_RED
        RATE_S="${RATE_S} ${FIVE_C}5h:${FIVE_INT}%"
        [[ -n "$FIVE_RESET" ]] && RATE_S="${RATE_S} ⏱$(fmt_reset "$FIVE_RESET")"
        RATE_S="${RATE_S}${Z}"
    fi
    if [[ -n "$WEEK_PCT" ]]; then
        WEEK_INT=$(printf '%.0f' "$WEEK_PCT")
        WEEK_C=$GREEN
        [[ "$WEEK_INT" -ge 75 ]] && WEEK_C=$YELLOW
        [[ "$WEEK_INT" -ge 90 ]] && WEEK_C=$BOLD_RED
        RATE_S="${RATE_S} ${WEEK_C}7d:${WEEK_INT}%"
        [[ -n "$WEEK_RESET" ]] && RATE_S="${RATE_S} ⏱$(fmt_reset "$WEEK_RESET")"
        RATE_S="${RATE_S}${Z}"
    fi
fi

printf '%b\n' "${CYAN}${PS1_PART}${Z} | ${CYAN}${MODEL_S}${Z}${GIT_S} | ${CTX_C}ctx:${USED}/${TOTAL} (${PCT}%)${Z}${RATE_S} | ${BLUE}${DUR_S}${Z} | ${TIME}"
