# Command Line Interface Guidelines (clig.dev)

Source: [clig.dev](https://clig.dev/)

Where POSIX and GNU define syntax, clig.dev defines behavior. Everything below is normative guidance from the guidelines, condensed.

## The basics

- Return zero on success, non-zero on failure, so scripts can branch on it.
- Send primary output — including machine-readable output — to **stdout**.
- Send log messages, errors, and progress indicators to **stderr**.

The split is what makes `cmd > out.txt` show you errors while capturing data, and what makes `cmd | jq` work.

## Help

- Show extensive help on `-h`, `--help`, or a `help` subcommand.
- Display concise help by default when the program is run with no arguments and arguments are required. Concise help = description, one or two examples, flag list, pointer to `--help`.
- **Lead with examples.** "Users tend to use examples over other forms of documentation, so show them first in the help page, particularly the common complex uses."
- Put the most common flags and commands first.
- Format for a terminal, but don't emit escape codes when piped.
- "If the user did something wrong and you can guess what they meant, suggest it."
- Provide a support path for feedback and issues.

## Output

- "Human-readable output is paramount." Machine-readable second.
- Detect a TTY with `isatty()` (in bash: `[[ -t 1 ]]`) to decide whether output is interactive.
- Display output on success, but keep it brief.
- Provide `-q`/`--quiet` to suppress non-essential output.
- **"If you change state, tell the user."** A silent `rm -rf` is hostile.
- Page long TTY output through `less -FIRX` or `$PAGER`.

### Machine-readable output

- `--plain` — tabular text, one record per line, for `grep` and `awk`.
- `--json` — JSON, for `jq` and web services.
- "Whatever software you're building, people will use it in ways you didn't anticipate."

### Color

Disable color when **any** of these holds:

1. stdout or stderr is not a TTY
2. `NO_COLOR` is set to a non-empty value ([no-color.org](https://no-color.org/))
3. `TERM` is `dumb`
4. the user passed `--no-color`

Also consider a program-specific `MYAPP_NO_COLOR`. Don't animate when stdout isn't interactive — it turns CI logs into Christmas trees.

## Errors

- Catch errors and rewrite them for humans: what went wrong, and what to do about it.
- Signal-to-noise matters. Group similar errors; put the important information at the end, where the eye lands.
- Use red sparingly and intentionally.
- Write debug tracebacks to a file, not the terminal.
- Make it effortless to submit a bug report — pre-populate an issue URL.

## Arguments and flags

**"Prefer flags to args."** Flags are self-describing and extensible; positional arguments are neither. Multiple positional arguments are acceptable only for simple actions over multiple files.

**Have full-length versions of all flags.** Only use single-letter flags for commonly used ones — the single-letter namespace is tiny and shared with every other tool the user knows.

### Standard flag names

Use these spellings when the semantics match, and don't reuse them for anything else.

| Flag | Meaning |
|---|---|
| `-a`, `--all` | All items |
| `-d`, `--debug` | Show debug output |
| `-f`, `--force` | Force the operation |
| `-h`, `--help` | Help — and *only* help |
| `-n`, `--dry-run` | Describe changes without making them |
| `--no-input` | Disable all prompts |
| `-o`, `--output` | Output file |
| `-p`, `--port` | Port number |
| `-q`, `--quiet` | Less output |
| `-u`, `--user` | User name |
| `-v` | "This can often mean either verbose or version." Use `-d` for verbose and `-v` for version, or no `-v` at all |
| `--version` | Version information |
| `--json` | JSON output |
| `--plain` | Plain tabular text |

### Rules

- Make the default the right thing for most users.
- Prompt for input if not passed — but **never *require* a prompt**.
- If input or output is a file, support `-` for stdin/stdout.
- If a flag takes an optional value, allow a special word like `none`.
- **Do not read secrets directly from flags.** They leak into `ps` and shell history. Use `--password-file`, or read from stdin.
- Make flags order-independent where possible.

### Confirming destructive actions

| Severity | Example | Requirement |
|---|---|---|
| Mild | Deleting a file | Confirmation optional |
| Moderate | Deleting a directory, deleting a remote resource | Usually confirm |
| Severe | Complex or irreversible deletion | Require typing the name of the thing, or `--confirm=name` |

## Interactivity

- **Only prompt if stdin is a TTY.** In bash: `[[ -t 0 ]]`.
- If `--no-input` is passed, don't prompt — fail with instructions instead.
- Never echo a password as it's typed.
- Let the user escape. Ctrl-C must work. If you wrap another program, say how to exit it.

## Robustness

- Validate input early; fail before anything irreversible happens.
- **Responsive beats fast**: print something within 100ms. Show progress for long operations.
- Make things time out, with configurable and sane defaults.
- Make operations recoverable and re-runnable after transient failure.

## Configuration precedence

Highest wins:

1. Flags
2. Environment variables of the running shell
3. Project-level configuration (e.g. `.env`)
4. User-level configuration
5. System-wide configuration

## Environment variables

Use them for behavior that *varies with the context in which a command is run*.

- Names contain only uppercase letters, digits, and underscores, and must not start with a digit.
- Aim for single-line values.
- Avoid commandeering widely-used names.

Respect these when relevant: `NO_COLOR`, `FORCE_COLOR`, `DEBUG`, `EDITOR`, `HTTP_PROXY` / `HTTPS_PROXY` / `NO_PROXY`, `SHELL`, `TERM`, `TMPDIR`, `HOME`, `PAGER`, `LINES`, `COLUMNS`.

**Do not read secrets from environment variables.** They leak into child processes, crash reports, and `/proc`. Use credential files, pipes, sockets, or a secret service.

Follow the [XDG Base Directory Specification](https://specifications.freedesktop.org/basedir-spec/latest/) for config locations — `$XDG_CONFIG_HOME`, defaulting to `~/.config`.

## Signals

- On SIGINT, exit as soon as possible.
- Say something immediately, then clean up — with a timeout, so a hang isn't the user's problem.
- If the user hits Ctrl-C *during* a long clean-up, skip the clean-up.
