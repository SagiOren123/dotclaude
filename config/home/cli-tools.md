# CLI tools: when to use each

- `gron` — flatten JSON to greppable `path = value` lines; find where a key lives before writing the `jq` filter (`gron f.json | rg key`, `gron -u` back to JSON).
- `jc` — turn command output (`ps`, `ls`, `dig`, …) into JSON for `jq`.
- `mlr` — general CSV/TSV/JSON reshaping, not awk/cut.
- `duckdb` — SQL over large CSV, Parquet, or JSON files (`duckdb -json -c "select … from 'f.csv'"`).
- `rga` — search inside PDFs, docx, and archives; `rg` for plain files.
- `hurl` — repeatable HTTP checks and API tests (plain-text request + assertions).
- `htmlq` — query HTML with CSS selectors.
- `lychee` — check links in Markdown and docs.
- `actionlint` — lint GitHub Actions workflows after editing one (`actionlint .github/workflows/x.yml`).
- `sponge` (moreutils) — write a pipeline back to its input file.
- `strace` — see which files and config a program really opens (`strace -f -e trace=file cmd`).
- `lsof` — which process holds a port or file (`lsof -i :8080`, `lsof path`).
- `hexyl` — raw bytes of a file, for encoding, BOM, or line-ending trouble (`hexyl -n 256 f`).
