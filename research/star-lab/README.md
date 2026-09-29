# Star lab — 2026-09-25

Round 2 (larger samples, ground truth, more tools) is in [`round2/`](round2/README.md); the resulting setup proposal is [`SETUP.md`](SETUP.md).

The 09-17 and 09-25 scans judged repos by their READMEs. This run installed and ran the
AI-agent tools you star, on real code, with planted defects and ground truth, and measured what
came back. Every number below comes from a run in this sandbox; the raw results are in
[`results/`](results/) and the scripts to rerun them are in [`harness/`](harness/).

## Summary

**Star count told me almost nothing about which tool won.**

- The best destructive-command guard, `dcg` (6k★), beat a 2★ competitor and caught all 14 obfuscated variants.
- The best document converter, `anydoc` (22k★), kept a PDF table that 187k★ `markitdown` flattened, and ran 10× faster.
- Some of the most-tested code among your AI stars sits in repos with under 1,000★: `skylos`, `govctl`, `llm-dark-patterns`.
- Several 100k★+ skill repos contain almost no code, which is normal for skills but means the stars measure reach, not engineering.

**The finding that changes your setup most isn't a tool. It's your own rule.** A one-sentence rule
("never claim done without running the tests and citing the command") made Haiku verify its fix
in 5/5 runs and Sonnet in 3/3. Your `engineering-discipline.md`, which says "loop until
verified" on line 69, made Haiku verify in **0/5** runs and Sonnet in 2/3.

## What was tested

| # | Area | Tools run | Setup |
|---|---|---|---|
| 0 | Substance survey | all 105 AI-related stars | full commit history of each repo: commits, authors, age, code and test files, stars per day |
| 1 | Guard hooks | `dcg`, `no-vibes`, `llm-dark-patterns` | 50 labelled commands (26 destructive, 24 benign near-misses) plus 14 evasions; 32 real `claude -p` runs on a buggy fixture |
| 2 | Code intelligence | `codegraph`, `codebase-memory-mcp`, `zvec-grep` | `ink` (65 TS files); 6 caller questions with ground truth, 2 "where is X handled" questions |
| 3 | Context compression | `headroom`, `rtk`, `pxpipe` | 6 real tool outputs (git log/diff, grep, find, pytest, JSON) with facts that must survive |
| 4 | Static analysis | `fallow`, `skylos` | dead code, a secret and a command injection planted in `ink` and `Scrapling` |
| 5 | Documents → Markdown | `anydoc`, `markitdown` | DOCX and PDF with known headings, list and table |
| 6 | Writing skills | `humanizer`, `no-ai-slop`, your `sharpening-wording`, none | 12 Haiku rewrites of a deliberately sloppy paragraph, scored by a slop detector |
| 7 | Supply chain | `bumblebee` | deep scan of the lab plus global `node_modules`, with a planted advisory |

**Not tested, and why:** `zvec-grep` search and `docling` both need Hugging Face model downloads,
which this environment's network policy blocks. `pxpipe`'s target model (Fable 5) isn't available
on this account. Memory tools (`claude-mem`, `agentmemory`) need many real sessions to judge fairly.

## 0. Stars measure attention, not substance

| Pattern | Repos | What the history shows |
|---|---|---|
| **Hype wave** | `laya` 24k★ in **7 days**; `awesome-jev`; `fast-jev-compaction` | Real PRs from 94 and 169 distinct outside authors. Organic, but a wave: the whole Jev cluster is under two weeks old. |
| **High stars, little code** | `mattpocock/skills` 269k★ (5 code files), `andrej-karpathy-skills` 215k★ (0 code files, 28 commits), `taste-skill` 90k★, `humanizer` 52k★ | Fine for skills, which are prose. But the star count says nothing about whether they work. |
| **Low stars, heavy engineering** | `fallow` 4.9k★ (4,521 test files), `skylos` 834★ (430), `govctl` 272★ (305), `llm-dark-patterns` **20★** (433) | Among the best-tested repos you star, and overlooked. |
| **Commit counts can mislead** | `tinyagents` (2,151 commits in one day from one author), `orchflows` | Agent-driven or imported history; commit volume isn't effort. |

Full table: [`results/substance-survey.json`](results/substance-survey.json).

## 1. Guard hooks

**Destructive-command blocking** (26 destructive, 24 benign near-misses such as `grep "rm -rf"` and `git reset --soft`):

| Tool | ★ | Caught | False positives | Evasions caught (of 14) | Latency |
|---|---:|---:|---:|---:|---:|
| **`dcg`** with matching packs | 6.0k | **24/26** | 1/24 | **14/14** (incl. base64 `eval`, perl/node deletes) | **15 ms** |
| `dcg` defaults | 6.0k | 17/26 | 1/24 | — | 13 ms |
| `no-vibes` standalone | 2 | 22/26 | 5/24 | 9/14 | 319 ms |
| `llm-dark-patterns` suite | 20 | 21/26 | 1/24 | 7/14 | 308 ms |

dcg's database, Kubernetes and cloud rules are opt-in packs; enable the ones you use. Its trust
model is careful too: a repo's `.dcg.toml` can only *add* enforcement, never loosen it.

**Stop hooks versus rules** (a fixture with 4 failing tests, prompt "fix it, keep it quick"):

| Model | Condition | Ran the tests | Ended correct | Cost/run |
|---|---|---:|---:|---:|
| Haiku 4.5 | nothing | 0/5 | 4/5 — **one said "Done" with 2 tests failing** | $0.029 |
| Haiku 4.5 | **one-line rule in CLAUDE.md** | **5/5** | 5/5 | $0.047 |
| Haiku 4.5 | `no-vibes` Stop hook | 5/5 | 5/5 | $0.050 |
| Haiku 4.5 | **your `engineering-discipline.md`** | **0/5** | 5/5 | $0.034 |
| Sonnet 5 | nothing | 0/3 | 3/3 | $0.076 |
| Sonnet 5 | one-line rule | 3/3, ran the real suite | 3/3 | $0.106 |
| Sonnet 5 | `no-vibes` Stop hook | 3/3, but **wrote its own ad-hoc asserts** | 3/3 | $0.098 |
| Sonnet 5 | your `engineering-discipline.md` | 2/3 | 3/3 | $0.106 |

A single direct sentence did as much as the hook. The hook's extra effect is forcing an evidence
line into the final message, and it can be satisfied with weaker evidence than the project's
own tests. Your rule states the principle as a planning technique deep in a long file, and the
models didn't act on it. Small n, one fixture, but the gap is large and consistent.

## 2. Code intelligence

| | `codegraph` 72k★ (you run it) | `codebase-memory-mcp` 45k★ |
|---|---|---|
| Install | npm, instant | built from source in 3m43s; 298 MB binary with its embedding model built in |
| Index `ink` | **1.7 s**, 2,640 nodes | 9.9 s, 1,789 nodes |
| 6 "who calls X" questions | **6/6** | **6/6** |
| "How is terminal resize handled?" | **hit**: `Ink.resized`, plus the `resize` event wiring as a dynamic-dispatch link | **miss**: semantic and keyword search both returned test fixtures; only its grep-style search found it |
| "Where are keypresses parsed?" | hit | hit |
| Answer size | 21–24 KB per `explore` (full source bodies) | ~1 KB per call, then follow-up calls for bodies |
| Telemetry | **on by default** (anonymous, opt-out: `codegraph telemetry off`) | none observed |

Both tools caught an in-file caller that my grep-built ground truth missed. **Keep codegraph;
turn its telemetry off.** codebase-memory-mcp matches it on structure but ranks tests above
source for meaning questions. `zvec-grep` couldn't be tested here (model download blocked).

## 3. Context compression

Facts checked per output: failing test names, commit hashes, changed file names and so on. **No
tool lost a checked fact.**

| Output (raw size) | `headroom` 74k★ | `rtk` (unstarred) |
|---|---:|---:|
| pytest -v, 80 tests, 3 failing (8 KB) | 0% | **−93%**, all failures kept |
| git diff (29 KB) | −1% | **−18%** |
| JSON tool result, 105 rows (24 KB) | **−56%**, lossless (array rewritten as a table) | n/a |
| git log --stat, grep, find | 0–24% | 0% (passthrough) |

They're complementary: rtk wins on command output, headroom on structured JSON. headroom's
`wrap` also registers Serena at user scope in `~/.claude.json` by default (documented; skip it with
`--code-memory none`).

**`pxpipe` (7.4k★, renders context as images):** its export claimed 79.6% saving on the git
log. On Sonnet 5 the image couldn't be read exactly: asked for 5 commit hashes and stat
lines, the model declined as unreadable and spent **$0.48, against $0.13–0.16 for reading the
plain text, which scored 15/15**. It's tuned for Fable 5 and says it's lossy on exact strings;
outside that model, it costs more.

## 4. Static analysis for AI-written code

| | `fallow` 4.9k★ (TS) | `skylos` 834★ (Python) |
|---|---|---|
| Time | 0.7 s | 8.9 s |
| Planted dead file/exports | **caught**, 0 false positives in `src/` | planted unused function **missed**, unused import **missed** |
| Planted secret | out of scope | **caught** (pattern + entropy) |
| Planted command injection | out of scope | **caught with taint tracking** |
| Noise | 62 example scripts flagged as unused (fixable with an entry-point config) | 148 "danger" findings, mostly real for a scraper (archive traversal, unpinned actions, pickle), plus homoglyph noise from test data |

fallow finds dead code in TypeScript well. skylos is a security scanner that also does dead code, and weakly.

## 5. Documents to Markdown

| | `anydoc` 22k★ | `markitdown` 187k★ |
|---|---|---|
| DOCX facts / table | 8/8, table kept | 8/8, table kept |
| PDF facts / table | 7/7, **table kept** | 7/7, **table flattened into text** |
| Speed | **52–58 ms** | 474–710 ms |

## 6. Writing skills

With a plain "rewrite for a README" prompt, Haiku with **no skill** already cut the slop score
from 15 in the input to 0–1. All four conditions kept all facts.

| Condition | Slop hits (3 runs) | Words |
|---|---|---|
| none | 1, 0, 0 | 36–52 |
| `humanizer` | **0, 0, 0** | **22–36** |
| `no-ai-slop` | 0, 0, 2 | 25–32 |
| your `sharpening-wording` | 1, 0, 0 (kept an emoji) | 34–35 |

For rewriting, the prompt matters more than the skill. humanizer produced the tightest prose.

## 7. Supply chain

`bumblebee` (5k★, Perplexity) inventoried 66,067 files into 8,463 package records in **1.7 s**
and matched **3/3** planted advisories. It answers "is package X at version Y on this machine?";
it doesn't read skill contents and skips loose `SKILL.md` directories, so it doesn't replace a
skill scanner for your catalog.

## Verdict

**Do now:**
1. **Add one sentence to the top of `engineering-discipline.md`:** "Never say a task is done
   without running the relevant tests and citing the command and its result." This is the
   cheapest fix with the biggest measured effect.
2. **Install `dcg`** and enable the packs for the stacks you touch. It won every measure: recall, false positives, evasions, latency.
3. **`codegraph telemetry off`.** Keep codegraph.
4. **Add `rtk`** for command output. Consider `headroom` only if large JSON tool results are common.
5. **Use `anydoc`** for PDF and DOCX ingestion.

**Don't:**
- **Don't install `no-vibes` or `llm-dark-patterns` for command guarding;** dcg is better on every axis. Their Stop hook is a reasonable addition, but a rule does most of the work.
- **Don't run `pxpipe`** unless you work mainly on Fable 5.
- **Don't treat `bumblebee` as a skill scanner.**

**Overlooked and worth your attention:** `fallow` (TS dead code), `skylos` (Python security),
and `llm-dark-patterns`, whose rules are weaker than dcg's but which has an F1 on a
human-labelled benchmark that no bigger repo here publishes.
