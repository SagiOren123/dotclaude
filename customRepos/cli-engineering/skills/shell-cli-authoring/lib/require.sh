# shellcheck shell=bash
# Dependency and privilege guards. Source this, don't execute it.
# Requires log.sh and sysexits.sh.

if [[ -n ${_CLI_REQUIRE_SH:-} ]]; then return 0; fi
_CLI_REQUIRE_SH=1

# have_command <name> — true if the command exists. Never prints, never exits.
# Use this to degrade gracefully when an optional tool is missing.
have_command() {
    command -v "$1" >/dev/null 2>&1
}

# require_command <name> [hint] — exit EX_UNAVAILABLE if the command is missing.
require_command() {
    local cmd=$1 hint=${2-}
    have_command "$cmd" && return 0
    if [[ -n $hint ]]; then
        die "$EX_UNAVAILABLE" "'$cmd' is required but not installed. $hint"
    fi
    die "$EX_UNAVAILABLE" "'$cmd' is required but not installed"
}

# require_commands <name>... — check several at once, reporting all that are missing.
# Better than failing on the first: the user installs everything in one pass.
require_commands() {
    local cmd missing=()
    for cmd in "$@"; do
        have_command "$cmd" || missing+=("$cmd")
    done
    [[ ${#missing[@]} -eq 0 ]] && return 0
    die "$EX_UNAVAILABLE" "missing required commands: ${missing[*]}"
}

# require_root — exit EX_NOPERM unless running as uid 0.
require_root() {
    [[ ${EUID:-$(id -u)} -eq 0 ]] && return 0
    die "$EX_NOPERM" "must be run as root (try: sudo $CLI_INVOKED_AS)"
}

# require_file <path> — exit EX_NOINPUT if the file is missing or unreadable.
require_file() {
    [[ -r $1 ]] && return 0
    die "$EX_NOINPUT" "cannot read file: $1"
}
