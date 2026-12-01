#!/usr/bin/env bash
# Install config/ into ~/.claude by symlinking it. Presence in config/ is what
# installs an item: delete it and re-run to uninstall. Only symlinks
# that point into this repo are created or removed; anything else in ~/.claude
# is left alone unless --adopt is given.
#
# Usage:
#   ./sync.sh [-n|--dry-run] [--adopt] [--no-plugins]
#
# Departs from the no-.sh-extension rule for executables: the user asked for sync.sh by name.
# --help/--version go to stdout; every progress and status line goes to stderr.
set -euo pipefail

readonly PROGNAME="sync.sh"
readonly VERSION="1.3.0"
readonly INVOKED_AS="${0##*/}"
readonly EX_USAGE=64 EX_DATAERR=65

ROOT=$(cd "$(dirname -- "$(readlink -f -- "${BASH_SOURCE[0]}")")" && pwd)
CONFIG="$ROOT/config"
CLAUDE_HOME="${CLAUDE_HOME:-$HOME/.claude}"
DRY=0 ADOPT=0 PLUGINS=1
BACKUP="$CLAUDE_HOME/.sync-backup/$(date +%Y%m%d-%H%M%S)"
n_link=0 n_prune=0 n_skip=0 n_same=0

usage() {
    echo "Usage: $INVOKED_AS [-n|--dry-run] [--adopt] [--no-plugins]"
}

help() {
    usage
    cat <<EOF

Symlink the installed set in config/ into CLAUDE_HOME, prune links to anything
no longer in config/, then reinstall each local plugin in config/plugins/<name>/
so its edits land. Marketplace plugins are managed by Claude Code, not here.
Every run rewrites the Description cell of each skill, agent and plugin row in
config/index.md from that item's frontmatter (plugin.json for a plugin); with
--dry-run it only lists the rows that would change. It also warns (and changes
nothing) when a tool has no row or two rows in its index (config/index.md, or
config/home/bin/index.md for a script), when a row points at a missing path,
when config/ holds an entry that is not a tool type, or when a hook in
config/hooks/ and the hooks in settings.json disagree.

  config/skills/**/<name>/SKILL.md   ->  skills/<name>
  config/{rules,agents,hooks}/*      ->  {rules,agents,hooks}/*
  config/home/*                      ->  *

Options:
  -n, --dry-run     print what would change and change nothing
      --adopt       move a same-named real file or dir to
                    CLAUDE_HOME/.sync-backup/<timestamp>/, then link it
      --no-plugins  skip the local-plugin reinstall
  -h, --help        display this help and exit
      --version     output version information and exit

Environment:
  CLAUDE_HOME       target directory (default: ~/.claude)

Exit status:
  0    success
  64   usage error
  65   bad config/: missing config/skills/, or two sources for one target

Examples:
  $INVOKED_AS                      link config/ and reinstall local plugins
  $INVOKED_AS -n                   show what would change
  $INVOKED_AS --adopt              first run: replace real copies, keeping a backup
  CLAUDE_HOME=/tmp/h $INVOKED_AS --no-plugins
                               try it against a scratch home
EOF
}

say() { printf '%s\n' "$*" >&2; }
run() { if ((DRY)); then say "  (dry) $*"; else "$@"; fi; }

usage_error() { # usage_error <message>
    say "$INVOKED_AS: $1"
    usage >&2
    say "Try '$INVOKED_AS --help' for more information."
    exit "$EX_USAGE"
}

while (($#)); do
    case "$1" in
        -n | --dry-run) DRY=1 ;;
        --adopt) ADOPT=1 ;;
        --no-plugins) PLUGINS=0 ;;
        -h | --help)
            help
            exit 0
            ;;
        --version)
            echo "$PROGNAME $VERSION"
            exit 0
            ;;
        --)
            shift
            break
            ;;
        -*) usage_error "unknown argument: $1" ;;
        *) break ;;
    esac
    shift
done

(($# == 0)) || usage_error "unexpected operand: $1"
# A missing config/skills would make the prune step remove every installed link.
[[ -d "$CONFIG/skills" ]] || {
    say "$INVOKED_AS: no config/skills/ at $CONFIG"
    exit "$EX_DATAERR"
}

# --- tool types: where each one links in CLAUDE_HOME and which index lists it -----
# LINK_DIR: the directory its link goes in ("." = top level, empty = not linked).
# INDEX: its index under config/ (empty = needs no row).
declare -rA LINK_DIR=([skill]=skills [rule]=rules [agent]=agents [hook]=hooks [home]=. [script]='' [plugin]='')
declare -rA INDEX=([skill]=index.md [rule]=index.md [agent]=index.md [hook]=index.md [plugin]=index.md [script]=home/bin/index.md [home]='')
readonly CLAIMED=" skills rules agents hooks plugins home index.md "

# tools — print "<type><TAB><path under config/>" for every tool in config/, and
# "unclaimed<TAB><path>" for each top-level entry no type owns.
tools() (
    cd "$CONFIG" || exit
    shopt -s nullglob
    find skills -name SKILL.md -printf 'skill\t%h\n'
    local type entry
    for type in rule agent hook; do
        for entry in "${type}s"/*; do
            printf '%s\t%s\n' "$type" "$entry"
        done
    done
    for entry in plugins/*/; do
        printf 'plugin\t%s\n' "${entry%/}"
    done
    for entry in home/*; do
        printf 'home\t%s\n' "$entry"
    done
    for entry in home/bin/*; do
        [[ $entry == home/bin/index.md || $entry == *.bats ]] || printf 'script\t%s\n' "$entry"
    done
    for entry in *; do
        [[ $CLAIMED == *" $entry "* ]] || printf 'unclaimed\t%s\n' "$entry"
    done
)

# --- build the wanted set: target path -> source path --------------------------
declare -A want=()
add() { # add <target> <source>
    if [[ -n "${want[$1]:-}" ]]; then
        say "$INVOKED_AS: two sources for $1: ${want[$1]} and $2"
        exit "$EX_DATAERR"
    fi
    want[$1]=$2
}

inventory=$(tools)
while IFS=$'\t' read -r type path; do
    dir=${LINK_DIR[$type]:-}
    [[ -n "$dir" ]] || continue
    target="$CLAUDE_HOME/$dir/${path##*/}"
    add "${target/\/.\//\/}" "$CONFIG/$path"
done <<<"$inventory"

# --- link ------------------------------------------------------------------------
for target in "${!want[@]}"; do
    src=${want[$target]}
    if [[ -L "$target" ]]; then
        if [[ "$(readlink "$target")" == "$src" ]]; then
            n_same=$((n_same + 1))
            continue
        fi
        current=$(readlink -f "$target" || true)
        if [[ "$current" != "$ROOT"/* && -e "$target" ]]; then
            say "! ${target#"$CLAUDE_HOME"/} is a symlink to $current (not this repo) — skipped"
            n_skip=$((n_skip + 1))
            continue
        fi
        run rm "$target"
    elif [[ -e "$target" ]]; then
        if ((! ADOPT)); then
            say "! ${target#"$CLAUDE_HOME"/} exists and is not a symlink — skipped (re-run with --adopt to back it up and replace it)"
            n_skip=$((n_skip + 1))
            continue
        fi
        rel=${target#"$CLAUDE_HOME"/}
        run mkdir -p "$(dirname "$BACKUP/$rel")"
        run mv "$target" "$BACKUP/$rel"
    fi
    run mkdir -p "$(dirname "$target")"
    run ln -s "$src" "$target"
    say "+ ${target#"$CLAUDE_HOME"/}"
    n_link=$((n_link + 1))
done

# --- prune repo symlinks that are no longer wanted -------------------------------
mapfile -t link_dirs < <(printf '%s\n' "${LINK_DIR[@]}" | sort -u)
for dir in "${link_dirs[@]}"; do
    [[ -n "$dir" ]] || continue
    for target in "$CLAUDE_HOME/$dir"/*; do
        target=${target/\/.\//\/}
        [[ -L "$target" ]] || continue
        [[ "$(readlink "$target")" == "$ROOT"/* ]] || continue
        [[ -n "${want[$target]:-}" ]] && continue
        run rm "$target"
        say "- ${target#"$CLAUDE_HOME"/}"
        n_prune=$((n_prune + 1))
    done
done

n_warn=0
warn() {
    say "! $*"
    n_warn=$((n_warn + 1))
}

# --- config/index.md descriptions: generated from each item's own frontmatter ------
# description_of <index path> <var> — set <var> to the item's description on one line,
# or to nothing when it has none; warn when its frontmatter or plugin.json is unreadable.
description_of() {
    local path=$1 src d
    local -a reader=(yq --front-matter=extract '.description // ""')
    printf -v "$2" '%s' ''
    case "$path" in
        skills/*) src="$CONFIG/$path/SKILL.md" ;;
        agents/*.md) src="$CONFIG/$path" ;;
        plugins/*)
            src="$CONFIG/$path/.claude-plugin/plugin.json"
            reader=(jq -r '.description // empty')
            ;;
        *) return 0 ;;
    esac
    [[ -f "$src" ]] || return 0
    if ! d=$("${reader[@]}" "$src" 2>/dev/null); then
        warn "index.md: cannot read the description in config/${src#"$CONFIG"/}"
        return 0
    fi
    d=${d//$'\n'/ }
    d=${d%"${d##*[![:space:]]}"}
    printf -v "$2" '%s' "${d//|/\\|}"
}

n_desc=0
index="$CONFIG/index.md"
if [[ -f "$index" ]] && command -v yq >/dev/null && command -v jq >/dev/null; then
    out=""
    # A row's first link is its Path cell; description_of decides which kinds have one.
    path_re='^\|[^]]*\]\(([^)]*)\)'
    while IFS= read -r line || [[ -n "$line" ]]; do
        if [[ "$line" =~ $path_re ]]; then
            path=${BASH_REMATCH[1]}
            description_of "$path" desc
            body=${line%|}
            new="${body% | *} | $desc |"
            if [[ -n "$desc" && "$new" != "$line" ]]; then
                say "~ index.md: $path description"
                n_desc=$((n_desc + 1))
                line=$new
            fi
        fi
        out+="$line"$'\n'
    done <"$index"
    if ((! DRY && n_desc > 0)); then
        tmp=$(mktemp "$index.XXXXXX")
        trap 'rm -f -- "$tmp"' EXIT
        trap 'exit 130' INT
        trap 'exit 143' TERM
        printf '%s' "$out" >"$tmp"
        chmod --reference="$index" -- "$tmp"
        mv -- "$tmp" "$index"
    fi
else
    warn "config/index.md or yq/jq missing — index descriptions not generated"
fi

# --- validate (read-only; warns, never blocks the sync) ---------------------------

# rows_of <index> — print the path each row of config/<index> names, one per line.
# shellcheck disable=SC2016 # the backticks are Markdown, not a command substitution
rows_of() {
    case "$1" in
        # the row's first link, its Path cell
        index.md) sed -nE 's/^\|[^]]*\]\(([^)]*)\).*/\1/p' "$CONFIG/$1" ;;
        # the row's first cell, a script name in backticks
        home/bin/index.md) sed -nE 's#^\| `([^`]+)` \|.*#home/bin/\1#p' "$CONFIG/$1" ;;
    esac
}

# Every tool has exactly one row in its type's index, and every row points at something that exists.
declare -A rows=()
mapfile -t indexes < <(printf '%s\n' "${INDEX[@]}" | sort -u)
for idx in "${indexes[@]}"; do
    [[ -n "$idx" ]] || continue
    if [[ ! -f "$CONFIG/$idx" ]]; then
        warn "config/$idx is missing"
        continue
    fi
    rows[$idx]=$(rows_of "$idx")
    while IFS= read -r row; do
        [[ -z "$row" || -e "$CONFIG/$row" ]] || warn "config/$idx row points at missing config/$row"
    done <<<"${rows[$idx]}"
done
while IFS=$'\t' read -r type path; do
    if [[ $type == unclaimed ]]; then
        warn "config/$path is not a tool type sync.sh installs"
        continue
    fi
    idx=${INDEX[$type]}
    [[ -n "$idx" && -n "${rows[$idx]+set}" ]] || continue
    n=$(grep -cxF -e "$path" <<<"${rows[$idx]}") || true
    if ((n == 0)); then
        # a parent folder such as rules/ecc is covered by rows for its sub-paths
        [[ $'\n'"${rows[$idx]}" == *$'\n'"$path/"* ]] || warn "config/$path has no row in config/$idx"
    elif ((n > 1)); then
        warn "config/$path has $n rows in config/$idx"
    fi
done <<<"$inventory"

# hooks: a script in config/hooks/ should be wired in settings.json, and every
# wired ~/.claude/hooks/ script should exist.
settings="$CLAUDE_HOME/settings.json"
if [[ -f "$settings" ]] && command -v jq >/dev/null; then
    if commands=$(jq -r '[.hooks // {} | .. | .command? // empty] | .[]' "$settings" 2>/dev/null); then
        for f in "$CONFIG"/hooks/*; do
            [[ -e "$f" ]] || continue
            grep -qF "hooks/$(basename "$f")" <<<"$commands" ||
                warn "hooks/$(basename "$f") is linked but not wired in $settings"
        done
        while IFS= read -r hook; do
            if [[ -n "$hook" && ! -e "$CLAUDE_HOME/hooks/$hook" ]]; then
                warn "$settings runs hooks/$hook, which does not exist"
            fi
        done < <(grep -o '\.claude/hooks/[^"[:space:]]*' <<<"$commands" | sed 's|.*/||' | sort -u)
    else
        warn "$settings is not valid JSON — hook wiring not checked"
    fi
elif [[ -f "$settings" ]]; then
    warn "jq not on PATH — hook wiring not checked"
fi

suffix=""
((DRY)) && suffix=" (dry run)"
say "linked=$n_link unchanged=$n_same pruned=$n_prune skipped=$n_skip descriptions=$n_desc warnings=$n_warn$suffix"

# --- local plugins (config/plugins/<name>/.claude-plugin) ------------------------
((PLUGINS)) || exit 0
command -v claude >/dev/null || {
    say "! claude not on PATH — plugin step skipped"
    exit 0
}

if ! claude plugin marketplace list | grep -q 'dotclaude'; then
    run claude plugin marketplace add "$ROOT/"
fi
installed=$(claude plugin list)
for manifest in "$CONFIG"/plugins/*/.claude-plugin/plugin.json; do
    [[ -f "$manifest" ]] || continue
    plugin="$(basename "$(dirname "$(dirname "$manifest")")")@dotclaude"
    # Claude Code runs plugins from a cached copy; reinstall so edits in config/plugins land
    if grep -q "$plugin" <<<"$installed"; then
        run claude plugin uninstall "$plugin" >/dev/null
    fi
    run claude plugin install "$plugin" >/dev/null
    say "~ plugin $plugin"
done
