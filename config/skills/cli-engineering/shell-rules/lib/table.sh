# shellcheck shell=bash
# Tabular output. Source this, don't execute it. Requires require.sh.
#
# Tables are DATA, so they go to stdout.
#
# clig.dev: "Have machine-readable output where it does not impact usability."
# A human table is aligned; a machine table is one record per line with a stable
# separator. Alignment must never be the only thing separating fields, or `awk -F'\t'`
# breaks the moment a value contains spaces.

if [[ -n ${_CLI_TABLE_SH:-} ]]; then return 0; fi
_CLI_TABLE_SH=1

: "${CLI_PLAIN:=0}" # --plain sets this: emit raw tab-separated records

# print_table — read tab-separated rows on stdin, write an aligned table to stdout.
#
# With --plain (CLI_PLAIN=1), or when stdout is not a TTY, rows pass through
# unaligned and tab-separated so `cut -f2` and `awk -F'\t'` work.
#
# Usage:
#   printf 'NAME\tSIZE\n%s\t%s\n' foo 12 | print_table
print_table() {
    if [[ $CLI_PLAIN == 1 ]] || [[ ! -t 1 ]]; then
        cat
        return 0
    fi

    if have_command column; then
        column -t -s "$(printf '\t')"
        return 0
    fi

    # Fallback: two-pass alignment with awk. No external table tool required.
    # Tracks maxnf explicitly rather than using length(array), which is a gawk
    # extension and is not portable to mawk or busybox awk.
    awk -F'\t' '
        { for (i = 1; i <= NF; i++) { if (length($i) > w[i]) w[i] = length($i) }
          if (NF > maxnf) maxnf = NF
          rows[NR] = $0; n = NR }
        END {
            for (r = 1; r <= n; r++) {
                split(rows[r], f, "\t")
                line = ""
                for (i = 1; i <= maxnf; i++) {
                    if (i > 1) line = line "  "
                    pad = w[i] - length(f[i])
                    line = line f[i]
                    while (pad-- > 0) line = line " "
                }
                sub(/ +$/, "", line)
                print line
            }
        }'
}
