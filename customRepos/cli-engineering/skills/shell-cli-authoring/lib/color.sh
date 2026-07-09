# shellcheck shell=bash
# shellcheck disable=SC2034  # C_* are this library's public surface; consumers use them
# Color support. Source this, don't execute it.
#
# Disables color when any of clig.dev's four conditions holds:
#   1. the target stream is not a TTY
#   2. NO_COLOR is set to a non-empty value   (https://no-color.org/)
#   3. TERM is "dumb"
#   4. the user passed --no-color            (set CLI_NO_COLOR=1)

if [[ -n ${_CLI_COLOR_SH:-} ]]; then return 0; fi
_CLI_COLOR_SH=1

: "${CLI_NO_COLOR:=0}" # a --no-color flag handler sets this to 1

# color_supported <fd> — true if color should be emitted on that file descriptor.
# Messages go to stderr (fd 2); data goes to stdout (fd 1). Check the one you write to.
color_supported() {
    local fd=${1:-2}
    [[ $CLI_NO_COLOR == 1 ]] && return 1
    [[ -n ${NO_COLOR:-} ]] && return 1
    [[ ${TERM:-} == dumb ]] && return 1
    [[ -t $fd ]]
}

# color_init [fd] — define C_* variables, empty when color is disabled.
# Call once at startup, after parsing --no-color.
color_init() {
    local fd=${1:-2}
    if color_supported "$fd"; then
        C_RESET=$'\033[0m'
        C_BOLD=$'\033[1m'
        C_DIM=$'\033[2m'
        C_RED=$'\033[31m'
        C_GREEN=$'\033[32m'
        C_YELLOW=$'\033[33m'
        C_BLUE=$'\033[34m'
        C_CYAN=$'\033[36m'
    else
        C_RESET='' C_BOLD='' C_DIM='' C_RED='' C_GREEN='' C_YELLOW='' C_BLUE='' C_CYAN=''
    fi
}
