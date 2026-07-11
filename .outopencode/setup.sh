#!/usr/bin/env bash
#
# setup.sh - install this .outopencode/ package into ~/.config/opencode/
#
# Copies AGENTS.md, agents/, skills/, references/, and plugins/ into the opencode
# global config directory, and records everything it wrote in .outopencode-manifest.
# That manifest is what makes a re-run safe:
#
#   - a file the manifest says we installed, that you have not edited since, is
#     overwritten in place with no backup - it is ours, not yours
#   - a file we did not install, or one you edited after we installed it, is
#     copied into .outopencode-backup/<timestamp>/ before being replaced
#   - a file a previous version installed that this version no longer ships (a
#     renamed agent, a moved reference) is removed, so a rename cannot leave
#     both the old and the new name loadable at once
#
# Without the manifest an installer cannot tell its own output from your files,
# so a second run backs up its own first run and destroys the original backup.
#
# opencode.json is seeded only when the target does not already have one, and
# is never overwritten or pruned - your model, provider, and MCP settings live
# there.
#
# references/ is intentionally NOT nested under agents/ or skills/ - opencode
# scans those directories for agent/skill definitions, and a plain reference
# doc dropped in there gets picked up and shown in the GUI as if it were an
# agent or command.

set -euo pipefail

readonly PROGNAME='outopencode-setup'
readonly VERSION='2.0.0'
readonly INVOKED_AS="${0##*/}"

readonly EX_USAGE=64
readonly EX_UNAVAILABLE=69
readonly EX_CANTCREAT=73

readonly MANIFEST_NAME='.outopencode-manifest'
readonly BACKUP_ROOT_NAME='.outopencode-backup'

# Trees installed wholesale. opencode.json is handled separately (seed-only).
#
# plugins/ is the only tree that ships executable code: opencode auto-loads
# plugins/*.{ts,js} at startup, with no opencode.json entry. That is deliberate.
# seed_config() will not touch an existing opencode.json, so a config entry would
# never reach anyone who already has one - a flat file in this tree always does.
readonly -a SRC_TREES=(agents skills references plugins)

# Artifacts of installs predating the manifest (the css -> style and
# planner/reviewer -> plan++/review++ renames, and deep-dive references that
# used to sit under agents/ where opencode surfaced them as bogus agents).
#
# These names are not ours to claim: a user may have written their own
# agents/planner.md. So they are swept only on a pre-manifest target (no
# manifest = an install that predates it, or a first-time install), and the
# sweep always backs up first - even under --force, which otherwise skips
# backups. Once a manifest exists, prune() knows exactly what we installed and
# this list is not consulted again.
readonly -a LEGACY_PATHS=(
    agents/css.md
    agents/planner.md
    agents/reviewer.md
    agents/references/css-deep-dive.md
    agents/references/java-deep-dive.md
    agents/references/k8s-deep-dive.md
    agents/references/react-deep-dive.md
    agents/references/spring-deep-dive.md
    references/css-deep-dive.md
    references/java-deep-dive.md
    references/k8s-deep-dive.md
    references/react-deep-dive.md
    references/spring-deep-dive.md
)

SRC_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
TARGET="${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}"
DRY_RUN=0
FORCE=0

HASH_CMD=''
BACKUP_DIR=''
MANIFEST=''
HAD_MANIFEST=0
NEW_MANIFEST=''
WOULD=''

usage() {
    cat <<EOF
Usage: $INVOKED_AS [OPTION]...

Install this opencode config package (AGENTS.md, agents/, skills/, references/,
plugins/) into TARGET (default: \$HOME/.config/opencode, or \$OPENCODE_CONFIG_DIR
if set).

Tracks what it installs in TARGET/$MANIFEST_NAME, so a re-run overwrites its own
files in place, backs up anything it does not own, and removes files an earlier
version installed that this one no longer ships.

opencode.json is only written if TARGET has none; an existing one is left alone.

Options:
      --target DIR   install into DIR instead of the default
  -f, --force        overwrite without backing anything up (the legacy sweep
                     still backs up - it removes names we cannot prove are ours)
  -n, --dry-run      print what would happen, change nothing
  -h, --help         display this help and exit
  -V, --version      output version information and exit

Environment:
  OPENCODE_CONFIG_DIR   same as --target
EOF
}

die() {
    local code=$1
    shift
    printf '%s: error: %s\n' "$INVOKED_AS" "$*" >&2
    exit "$code"
}

note() { printf '%s: %s\n' "$INVOKED_AS" "$*" >&2; }

# run <command...> - honor --dry-run for anything that touches the filesystem.
run() {
    if [[ $DRY_RUN == 1 ]]; then
        return 0
    fi
    "$@"
}

hash_file() { $HASH_CMD -- "$1" | cut -d' ' -f1; }

# manifest_hash <relpath> - the hash we recorded for relpath last install, if any.
manifest_hash() {
    [[ -f $MANIFEST ]] || return 0
    awk -F'\t' -v p="$1" '$2 == p { print $1; exit }' "$MANIFEST"
}

# back_up <relpath> - preserve TARGET/relpath under the timestamped backup dir.
back_up() {
    local rel=$1 dest="$TARGET/$1" backup
    backup="$BACKUP_DIR/$rel"
    run mkdir -p -- "$(dirname -- "$backup")"
    run cp -p -- "$dest" "$backup"
    note "${WOULD}backed up $rel -> $BACKUP_ROOT_NAME/${BACKUP_DIR##*/}/$rel"
}

# install_file <relpath> - copy the packaged file over TARGET/relpath, backing
# the destination up first unless we installed it and it is untouched.
install_file() {
    local rel=$1 src="$SRC_DIR/$1" dest="$TARGET/$1" src_hash recorded current

    src_hash=$(hash_file "$src")

    if [[ -e $dest ]]; then
        current=$(hash_file "$dest")
        # Already exactly what we ship: nothing to do, and nothing to back up.
        if [[ $current == "$src_hash" ]]; then
            printf '%s\t%s\n' "$src_hash" "$rel" >>"$NEW_MANIFEST"
            return 0
        fi
        recorded=$(manifest_hash "$rel")
        # Ours and unmodified since we wrote it -> overwrite silently.
        # Anything else (a file we never installed, or one the user edited) is
        # preserved before being replaced.
        if [[ $FORCE == 0 && $current != "$recorded" ]]; then
            back_up "$rel"
        fi
    fi

    run mkdir -p -- "$(dirname -- "$dest")"
    run cp -p -- "$src" "$dest"
    printf '%s\t%s\n' "$src_hash" "$rel" >>"$NEW_MANIFEST"
}

# remove_stale <relpath> <reason> - drop a file this version no longer ships,
# keeping a backup of it first if the user had changed it.
remove_stale() {
    local rel=$1 reason=$2 dest="$TARGET/$1" recorded current

    [[ -e $dest ]] || return 0

    if [[ $FORCE == 0 ]]; then
        current=$(hash_file "$dest")
        recorded=$(manifest_hash "$rel")
        [[ $current == "$recorded" ]] || back_up "$rel"
    fi

    run rm -f -- "$dest"
    note "${WOULD}removed $rel ($reason)"
}

# sweep_legacy - shed the pre-manifest artifacts, but only from a target that
# has no manifest, and never without a backup. We cannot prove any of these
# files is ours (we no longer ship them, so there is no hash to compare), so
# the user always gets a copy back.
sweep_legacy() {
    local rel dest

    [[ $HAD_MANIFEST == 0 ]] || return 0

    for rel in "${LEGACY_PATHS[@]}"; do
        dest="$TARGET/$rel"
        [[ -e $dest ]] || continue
        back_up "$rel"
        run rm -f -- "$dest"
        note "${WOULD}removed $rel (superseded by an earlier rename; a copy is in the backup)"
    done
}

# prune - remove everything the last install wrote that this one does not.
prune() {
    local rel

    [[ -f $MANIFEST ]] || return 0

    while IFS=$'\t' read -r _ rel; do
        [[ -n $rel ]] || continue
        # Still shipped? Then install_file has already refreshed it.
        if ! grep -qxF -- "$rel" "$NEW_MANIFEST.paths"; then
            remove_stale "$rel" 'no longer shipped'
        fi
    done <"$MANIFEST"
}

# prune_empty_dirs - a removed agent or reference can leave its directory behind.
prune_empty_dirs() {
    local tree
    for tree in "${SRC_TREES[@]}"; do
        [[ -d "$TARGET/$tree" ]] || continue
        run find "$TARGET/$tree" -mindepth 1 -type d -empty -delete
    done
}

# seed_config - write opencode.json only when the target has none. An existing
# one holds the user's model/provider/MCP settings and is never touched.
seed_config() {
    if [[ -e "$TARGET/opencode.json" ]]; then
        note "kept existing opencode.json (not overwritten)"
        return 0
    fi
    run cp -p -- "$SRC_DIR/opencode.json" "$TARGET/opencode.json"
    note "${WOULD}seeded opencode.json"
}

main() {
    while [[ $# -gt 0 ]]; do
        case "$1" in
            --target)
                [[ $# -ge 2 ]] || die "$EX_USAGE" 'option --target requires an argument'
                TARGET=$2
                shift 2
                ;;
            --target=*)
                TARGET=${1#*=}
                shift
                ;;
            -f | --force)
                FORCE=1
                shift
                ;;
            -n | --dry-run)
                DRY_RUN=1
                shift
                ;;
            -h | --help)
                usage
                exit 0
                ;;
            -V | --version)
                printf '%s %s\n' "$PROGNAME" "$VERSION"
                exit 0
                ;;
            --)
                shift
                break
                ;;
            -*) die "$EX_USAGE" "unknown option: $1" ;;
            *) die "$EX_USAGE" "unexpected argument: $1" ;;
        esac
    done
    [[ $# -eq 0 ]] || die "$EX_USAGE" "unexpected argument: $1"

    if command -v sha256sum >/dev/null 2>&1; then
        HASH_CMD='sha256sum'
    elif command -v shasum >/dev/null 2>&1; then
        HASH_CMD='shasum -a 256'
    else
        die "$EX_UNAVAILABLE" 'neither sha256sum nor shasum found; cannot verify file ownership'
    fi

    if [[ $DRY_RUN == 1 ]]; then
        WOULD='would have '
    fi

    MANIFEST="$TARGET/$MANIFEST_NAME"
    if [[ -f $MANIFEST ]]; then
        HAD_MANIFEST=1
    fi
    BACKUP_DIR="$TARGET/$BACKUP_ROOT_NAME/$(date +%Y%m%d-%H%M%S)"

    NEW_MANIFEST=$(mktemp) || die "$EX_CANTCREAT" 'cannot create temp manifest'
    trap 'rm -f -- "$NEW_MANIFEST" "$NEW_MANIFEST.paths"' EXIT

    run mkdir -p -- "$TARGET" || die "$EX_CANTCREAT" "cannot create $TARGET"

    local tree file rel
    install_file 'AGENTS.md'
    for tree in "${SRC_TREES[@]}"; do
        while IFS= read -r -d '' file; do
            rel=${file#"$SRC_DIR"/}
            install_file "$rel"
        done < <(find "$SRC_DIR/$tree" -type f -print0)
    done

    cut -f2 "$NEW_MANIFEST" >"$NEW_MANIFEST.paths"

    prune
    sweep_legacy
    prune_empty_dirs

    seed_config

    run cp -- "$NEW_MANIFEST" "$MANIFEST"

    note "${WOULD}installed $(wc -l <"$NEW_MANIFEST" | tr -d ' ') files into $TARGET"
    if [[ $DRY_RUN == 1 ]]; then
        note '(dry run: nothing was changed)'
    fi
}

main "$@"
