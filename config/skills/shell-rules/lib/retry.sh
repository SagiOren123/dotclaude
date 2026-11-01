# shellcheck shell=bash
# Retries and downloads. Source this, don't execute it.
# Requires log.sh, require.sh, and sysexits.sh.

if [[ -n ${_CLI_RETRY_SH:-} ]]; then return 0; fi
_CLI_RETRY_SH=1

# retry <attempts> <delay-seconds> <command> [args...]
#
# Retries on any non-zero exit. Backs off exponentially from <delay>.
# Returns the command's last exit status.
#
# clig.dev: "Make it recoverable" — transient failures should be re-runnable.
# Only retry things that are idempotent. Retrying a POST is a bug.
retry() {
    local attempts=$1 delay=$2
    shift 2
    local attempt=1 status=0

    while true; do
        # The status must be captured in the `else` branch. Writing
        #     if "$@"; then return 0; fi
        #     status=$?
        # captures the status of the *if statement* — which is 0 whenever no else
        # branch runs — so every failure would be reported as success.
        if "$@"; then
            return 0
        else
            status=$?
        fi

        if ((attempt >= attempts)); then
            log_error "command failed after $attempts attempts: $*"
            return "$status"
        fi

        log_warn "attempt $attempt/$attempts failed (exit $status); retrying in ${delay}s"
        sleep "$delay"
        # Assignment form, not (( attempt++, delay *= 2 )): an arithmetic command whose
        # value is 0 returns exit status 1, which kills the caller under `set -e`
        # whenever delay is 0.
        attempt=$((attempt + 1))
        delay=$((delay * 2))
    done
}

# download <url> <dest> — fetch a URL using whichever downloader exists.
#
# Degrades gracefully: prefers curl, falls back to wget, fails loudly if neither.
# Writes to a temp file and moves it into place, so an interrupted download never
# leaves a truncated file at <dest>.
download() {
    local url=$1 dest=$2 tmp

    tmp="$(mktemp -- "${dest}.XXXXXX")" || die "$EX_CANTCREAT" "cannot create temp file next to $dest"

    if have_command curl; then
        if ! curl --fail --silent --show-error --location --output "$tmp" -- "$url"; then
            rm -f -- "$tmp"
            return "$EX_UNAVAILABLE"
        fi
    elif have_command wget; then
        if ! wget --quiet --output-document="$tmp" -- "$url"; then
            rm -f -- "$tmp"
            return "$EX_UNAVAILABLE"
        fi
    else
        rm -f -- "$tmp"
        die "$EX_UNAVAILABLE" 'neither curl nor wget is installed'
    fi

    mv -f -- "$tmp" "$dest"
}
