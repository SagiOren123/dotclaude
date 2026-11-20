# prompt plugin

A library of proven prompts. Each skill is one prompt, run as `/prompt:<name> [input]`. With no input, the prompt applies to the conversation. Type `/prompt:` to see them all, each with its "when to use" line.

It is served by the local `dotclaude` marketplace; see [../README.md](../README.md).

## Edit or add a prompt

1. Edit `skills/<name>/SKILL.md`. To add a prompt, copy an existing skill folder and rename it.
   - The folder name and `name:` must match. They become `<name>` in `/prompt:<name>`.
   - `description:` is the "when to use" line shown in the `/` menu.
   - `$ARGUMENTS` is where your input goes.
   - The `<!-- Source: … -->` comment records where the prompt came from and whether it was tested.
   - Keep `disable-model-invocation: true`, so a prompt runs only when you type it and costs no context otherwise.
2. Run `./sync.sh` from the repo root. It reinstalls the plugin, because Claude Code runs a cached copy.
3. Start a new session, or run `/reload-plugins`.

To remove a prompt, delete its folder, then do steps 2 and 3.

## Turn off or remove

| Goal | Command |
|---|---|
| Check | `claude plugin details prompt` |
| Turn off, keep installed | `claude plugin disable prompt@dotclaude`. Running `./sync.sh` reinstalls it, which may turn it back on |
| Turn back on | `claude plugin enable prompt@dotclaude` |
| Remove for good | Follow "Remove a plugin" in [../README.md](../README.md) |
