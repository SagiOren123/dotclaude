# shellcheck shell=bash
# Logging. Source this, don't execute it. Requires color.sh and sysexits.sh.
#
# Every function here writes to stderr. stdout is reserved for data.
# Set CLI_VERBOSE=1 for log_debug, CLI_QUIET=1 to suppress log_info.

if [[ -n ${_CLI_LOG_SH:-} ]]; then return 0; fi
_CLI_LOG_SH=1

: "${CLI_VERBOSE:=0}" # --verbose sets this
: "${CLI_QUIET:=0}"   # --quiet sets this

# The name the user typed — for usage and error messages.
# NOT for --version, which must print a constant canonical name (GNU Coding Standards).
: "${CLI_INVOKED_AS:=${0##*/}}"

log_debug() {
    [[ $CLI_VERBOSE == 1 ]] || return 0
    printf '%s%s: debug:%s %s\n' "${C_DIM-}" "$CLI_INVOKED_AS" "${C_RESET-}" "$*" >&2
}

log_info() {
    [[ $CLI_QUIET == 1 ]] && return 0
    printf '%s: %s\n' "$CLI_INVOKED_AS" "$*" >&2
}

log_warn() {
    printf '%s%s: warning:%s %s\n' "${C_YELLOW-}" "$CLI_INVOKED_AS" "${C_RESET-}" "$*" >&2
}

log_error() {
    printf '%s%s: error:%s %s\n' "${C_RED-}" "$CLI_INVOKED_AS" "${C_RESET-}" "$*" >&2
}

# die <exit-code> <message...> — report and exit. Never returns.
die() {
    local code=$1
    shift
    log_error "$*"
    exit "$code"
}

# usage_error <message...> — report a usage error, point at --help, exit EX_USAGE.
# Never returns. GNU coreutils' shape; the full usage would bury the message.
usage_error() {
    log_error "$*"
    printf "Try '%s --help' for more information.\n" "$CLI_INVOKED_AS" >&2
    exit "$EX_USAGE"
}
