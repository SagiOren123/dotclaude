# CLI tools: when to use each

- `jc` — turn command output (`ps`, `ls`, `dig`, …) into JSON for `jq`.
- `mlr` — general CSV/TSV/JSON reshaping, not awk/cut.
- `duckdb` — SQL over large CSV, Parquet, or JSON files (`duckdb -json -c "select … from 'f.csv'"`).
- `rga` — search inside PDFs, docx, and archives; `rg` for plain files.
- `hurl` — repeatable HTTP checks and API tests (plain-text request + assertions).
- `htmlq` — query HTML with CSS selectors.
- `lychee` — check links in Markdown and docs.
- `actionlint` — lint GitHub Actions workflows after editing one (`actionlint .github/workflows/x.yml`).
- `sponge` (moreutils) — write a pipeline back to its input file.
