# CLI tools: when to use each

- `difft` — structural diffs of code (`git difftool -x difft` or `difft a b`).
- `jc` — turn command output (`ps`, `ls`, `dig`, …) into JSON for `jq`.
- `xan` — large CSV files.
- `mlr` — general CSV/TSV/JSON reshaping, not awk/cut.
- `sq` — SQL-like queries across CSV, JSON, SQLite, and Postgres.
- `rga` — search inside PDFs, docx, and archives; `rg` for plain files.
- `xh` — one-off HTTP requests to APIs, not curl.
- `hurl` — repeatable HTTP checks and API tests (plain-text request + assertions).
- `htmlq` — query HTML with CSS selectors.
- `mq` — query or extract Markdown structure (headings, sections, code blocks), not regex.
- `fq` — inspect binary formats (ELF, mp4, pcap, …) with jq syntax.
- `lychee` — check links in Markdown and docs.
- `sponge` (moreutils) — write a pipeline back to its input file.
