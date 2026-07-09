# shellcheck shell=bash
# shellcheck disable=SC2034  # these constants are this library's public surface; consumers use them
# sysexits.h exit codes. Source this, don't execute it.
# Transcribed from /usr/include/sysexits.h — see cli-standards-reference/references/exit-codes.md

if [[ -n ${_CLI_SYSEXITS_SH:-} ]]; then return 0; fi
_CLI_SYSEXITS_SH=1

readonly EX_OK=0           # successful termination
readonly EX_USAGE=64       # command line usage error
readonly EX_DATAERR=65     # input data was incorrect
readonly EX_NOINPUT=66     # input file did not exist or was unreadable
readonly EX_NOUSER=67      # specified user did not exist
readonly EX_NOHOST=68      # specified host did not exist
readonly EX_UNAVAILABLE=69 # a required service or program is unavailable
readonly EX_SOFTWARE=70    # internal software error — the bug is yours
readonly EX_OSERR=71       # system error, e.g. fork failed
readonly EX_OSFILE=72      # a system file did not exist or could not be opened
readonly EX_CANTCREAT=73   # a user-specified output file could not be created
readonly EX_IOERR=74       # an I/O error occurred
readonly EX_TEMPFAIL=75    # temporary failure; the caller may retry
readonly EX_PROTOCOL=76    # remote system returned something invalid
readonly EX_NOPERM=77      # permission denied — not a filesystem problem
readonly EX_CONFIG=78      # something was unconfigured or misconfigured
