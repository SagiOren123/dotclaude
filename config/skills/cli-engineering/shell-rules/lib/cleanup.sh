# shellcheck shell=bash
# Temp files, locks, and trap-based cleanup. Source this, don't execute it.
# Requires log.sh and sysexits.sh.
#
# Call cleanup_init once, early, before creating anything that needs removing.

if [[ -n ${_CLI_CLEANUP_SH:-} ]]; then return 0; fi
_CLI_CLEANUP_SH=1

_cli_cleanup_paths=()

# cleanup_register <path> — remove this path on exit.
cleanup_register() {
    _cli_cleanup_paths+=("$1")
}

# cleanup_run — invoked by the trap. Removes registered paths, newest first.
cleanup_run() {
    local status=$? path i
    for ((i = ${#_cli_cleanup_paths[@]} - 1; i >= 0; i--)); do
        path=${_cli_cleanup_paths[i]}
        [[ -e $path ]] || continue
        rm -rf -- "$path" 2>/dev/null || log_warn "could not remove $path"
    done
    return "$status"
}

# cleanup_init — install the traps.
#
# bash DOES run the EXIT trap on SIGINT/SIGTERM/SIGHUP, so cleanup happens either
# way (only SIGKILL bypasses it, and nothing can catch that). The INT trap exists
# for the exit STATUS: without it, an interrupted script can carry on and exit 0.
# SIGTERM gives 143 either way; the TERM trap makes bash wait for the running child,
# so the lock and temp files are not removed while that child still uses them.
cleanup_init() {
    trap cleanup_run EXIT
    trap 'exit 130' INT  # 128 + SIGINT(2)
    trap 'exit 143' TERM # 128 + SIGTERM(15)
}

# make_tempdir <varname> [template] — create a temp dir, register it for cleanup,
# and assign its path to the named variable. Honors TMPDIR.
#
#   make_tempdir workdir
#   printf 'working in %s\n' "$workdir" >&2
#
# The path is assigned, never printed. A function that prints its result must be
# called as `d=$(make_tempdir)`, and command substitution runs it in a SUBSHELL —
# so cleanup_register would append to an array the parent never sees, and the EXIT
# trap would find nothing to remove. Assigning with `printf -v` keeps the
# registration in the caller's shell.
make_tempdir() {
    local __var=$1 template=${2:-${CLI_INVOKED_AS:-cli}.XXXXXXXXXX} dir
    dir=$(mktemp -d -t "$template") || die "$EX_CANTCREAT" 'could not create temp directory'
    cleanup_register "$dir"
    printf -v "${__var?}" '%s' "$dir"
}

# make_tempfile <varname> [template] — same, for a single file.
make_tempfile() {
    local __var=$1 template=${2:-${CLI_INVOKED_AS:-cli}.XXXXXXXXXX} file
    file=$(mktemp -t "$template") || die "$EX_CANTCREAT" 'could not create temp file'
    cleanup_register "$file"
    printf -v "${__var?}" '%s' "$file"
}

# acquire_lock <lockdir> — atomic mutual exclusion. Returns 1 if already held.
#
# Uses mkdir, which is atomic on every POSIX filesystem. A lock *file* created with
# `[[ -e ]] && touch` is not atomic: two processes can both pass the test.
#
# A stale lock left by a crashed process must be removed by hand. That is deliberate:
# auto-breaking a lock on a PID that no longer exists races with PID reuse.
acquire_lock() {
    local lockdir=$1
    if mkdir "$lockdir" 2>/dev/null; then
        cleanup_register "$lockdir"
        return 0
    fi
    return 1
}

# require_lock <lockdir> — acquire or exit EX_TEMPFAIL.
require_lock() {
    acquire_lock "$1" && return 0
    die "$EX_TEMPFAIL" "another instance is running (lock held: $1)"
}
