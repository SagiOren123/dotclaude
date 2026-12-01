# Gate

- `-x` follows `source`d files, and `-P SCRIPTDIR` resolves a `# shellcheck source=lib/log.sh` directive from the script's directory. Without `-x` the directive is ignored; without `-P`, linting from elsewhere gives SC1091 plus SC2034 for every constant the unread file would have used.
- The three `-o` checks enforce `[[ ]]` over `[ ]`, `-n`/`-z` over a bare `[[ $x ]]`, and `command -v` over `which`.
- Suppress at the narrowest scope with a reason after the code: `# shellcheck disable=SC2034  # these constants are this library's public surface`. A directive covers the next command, so above a function or an `if` block it covers the whole block: put it above the one line that needs it. At the top of the file, before any command, it covers the file. A suppressed SC2086 says why splitting is intended.
- Run `shfmt` after ShellCheck, so ShellCheck's line numbers in a review stay valid. Bare `shfmt -d` uses tabs unless an `.editorconfig` says otherwise.
