#!/usr/bin/env bash
#
# setup.sh - install this .outopencode/ package into ~/.config/opencode/
#
# Copies AGENTS.md, opencode.json, agents/, skills/, and references/ into the
# opencode global config directory. Any file this would overwrite is backed
# up to NAME.bak first, so a re-run never silently discards local edits.
#
# references/ is intentionally NOT nested under agents/ or skills/ - opencode
# scans those directories for agent/skill definitions, and a plain reference
# doc dropped in there gets picked up and shown in the GUI as if it were an
# agent or command.

set -euo pipefail

readonly PROGNAME='outopencode-setup'
readonly VERSION='1.0.0'
readonly INVOKED_AS="${0##*/}"

readonly EX_USAGE=64
readonly EX_CANTCREAT=73

SRC_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
TARGET="${OPENCODE_CONFIG_DIR:-$HOME/.config/opencode}"
DRY_RUN=0
FORCE=0

usage() {
    cat <<EOF
Usage: $INVOKED_AS [OPTION]...

Install this opencode config package (AGENTS.md, opencode.json, agents/,
skills/, references/) into TARGET (default: \$HOME/.config/opencode, or
\$OPENCODE_CONFIG_DIR if set).

Options:
      --target DIR   install into DIR instead of the default
  -f, --force        overwrite existing files without writing a .bak copy
  -n, --dry-run       print what would happen, change nothing
  -h, --help          display this help and exit
  -V, --version       output version information and exit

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

# run <command...> — honor --dry-run for anything that touches the filesystem.
run() {
    if [[ $DRY_RUN == 1 ]]; then
        printf 'would run: %s\n' "$*" >&2
        return 0
    fi
    "$@"
}

# install_file <src> <dest> — backs up an existing dest to dest.bak unless
# --force was given, then copies src over it.
install_file() {
    local src=$1 dest=$2
    if [[ -e $dest && $FORCE == 0 ]]; then
        run cp -p -- "$dest" "$dest.bak"
        printf '%s: backed up %s -> %s\n' "$INVOKED_AS" "$dest" "$dest.bak" >&2
    fi
    run mkdir -p -- "$(dirname -- "$dest")"
    run cp -p -- "$src" "$dest"
}

# install_tree <src_dir> <dest_dir> — installs every file under src_dir,
# preserving its relative path under dest_dir, backing up conflicts per-file.
install_tree() {
    local src_dir=$1 dest_dir=$2 file rel
    while IFS= read -r -d '' file; do
        rel=${file#"$src_dir"/}
        install_file "$file" "$dest_dir/$rel"
    done < <(find "$src_dir" -type f -print0)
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

    run mkdir -p -- "$TARGET" || die "$EX_CANTCREAT" "cannot create $TARGET"

    install_file "$SRC_DIR/AGENTS.md" "$TARGET/AGENTS.md"
    install_file "$SRC_DIR/opencode.json" "$TARGET/opencode.json"
    install_tree "$SRC_DIR/agents" "$TARGET/agents"
    install_tree "$SRC_DIR/skills" "$TARGET/skills"
    install_tree "$SRC_DIR/references" "$TARGET/references"

    printf '%s: installed into %s\n' "$INVOKED_AS" "$TARGET" >&2
}

main "$@"
