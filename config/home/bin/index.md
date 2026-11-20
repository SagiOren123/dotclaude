# ~/.claude/bin

Own scripts, linked from dotclaude `config/home/bin/`. Run each with `--help` for usage.

| Script | Use for | Source |
|---|---|---|
| `mdtable` | Add a row or append to a cell in a Markdown pipe table | own (from assay `bin/mdtable`) |
| `spec-state` | Read the current branch's spec stage and next plan box, and check `spec/<slug>/` against its format (the spec, build and ship-check chains call it). Tests: `spec-state.bats` | own |
