# shellcheck shell=bash
# Interactive prompts. Source this, don't execute it. Requires log.sh and sysexits.sh.
#
# clig.dev: only prompt if stdin is a TTY; if --no-input is passed, don't prompt,
# and fail with instructions instead. Never *require* a prompt.
#
# bash's `read -p` writes the prompt to stderr, so stdout stays clean for data.

if [[ -n ${_CLI_PROMPT_SH:-} ]]; then return 0; fi
_CLI_PROMPT_SH=1

: "${CLI_NO_INPUT:=0}"   # --no-input sets this
: "${CLI_ASSUME_YES:=0}" # --force / --yes sets this

# is_interactive — true when we may prompt: stdin is a TTY and --no-input was not passed.
is_interactive() {
    [[ $CLI_NO_INPUT == 1 ]] && return 1
    [[ -t 0 ]]
}

# ask_yes_no <question> [default] — default is "no" unless given as "yes".
# Returns 0 for yes, 1 for no. Exits EX_USAGE when it cannot prompt (no TTY, or --no-input) and --force was not given.
ask_yes_no() {
    local question=$1 default=${2:-no} reply hint

    [[ $CLI_ASSUME_YES == 1 ]] && return 0

    if ! is_interactive; then
        usage_error "cannot prompt (no TTY or --no-input); pass --force to answer yes to: $question"
    fi

    if [[ $default == yes ]]; then hint='[Y/n]'; else hint='[y/N]'; fi

    while true; do
        read -r -p "$question $hint " reply || return 1 # EOF counts as no
        case "${reply,,}" in
            '')
                [[ $default == yes ]]
                return
                ;; # empty answer takes the default
            y | yes) return 0 ;;
            n | no) return 1 ;;
            *) printf 'Please answer y or n.\n' >&2 ;;
        esac
    done
}

# confirm_destructive <name> — for severe, irreversible actions.
# clig.dev: require the user to type the name of the thing being destroyed.
confirm_destructive() {
    local name=$1 reply

    [[ $CLI_ASSUME_YES == 1 ]] && return 0

    if ! is_interactive; then
        usage_error "refusing to destroy '$name' without confirmation; pass --force"
    fi

    printf 'This will permanently destroy: %s\n' "$name" >&2
    read -r -p "Type the name to confirm: " reply || return 1
    [[ $reply == "$name" ]] && return 0

    log_error 'confirmation did not match; aborting'
    return 1
}

# read_secret <varname> [prompt] — read a secret without echoing it.
# Secrets must never come from argv or the environment. This reads from the TTY,
# or from stdin when piped.
read_secret() {
    local __var=$1 prompt=${2:-Password: }
    if [[ -t 0 ]]; then
        read -r -s -p "$prompt" "${__var?}" || return 1
        printf '\n' >&2
    else
        IFS= read -r "${__var?}" || return 1
    fi
}
