# Proposed setup, built from test results (2026-09-25)

This is what I'd run, category by category, based only on what the tests in this folder measured:

- [`round2/README.md`](round2/README.md): labelled sets, ground truth, confidence intervals;
- [`README.md`](README.md): round 1.

Each category has **at most 3 repos**. The second list covers pieces worth copying out of repos without installing them; it has no limit.

**Stars don't decide anything here.** A repo is in because it won or tied a test. A repo is left out when it lost one, or when nothing I could run here could measure it.

## At a glance

| Category | Use | Current setup | Key evidence |
|---|---|---|---|
| Verification discipline | one sentence in your rule (no repo) | `engineering-discipline.md` | Haiku ran tests 24/24 with the sentence vs 7/24 with your rule |
| Command guard | **dcg** + **tirith** | none | 57/63 destructive, 30/30 evasions, 13/14 exfil, 6/61 false blocks |
| Answer-quality hooks | **llm-dark-patterns** (3 hooks) | none | 0/48 false alarms; emoji 6/6, sycophancy 4/6, wrap-up 4/6 |
| Code intelligence | **codegraph** (keep) + ripgrep | codegraph, graphify | callers: precision 1.00, 34/37 exact |
| Output compression | **rtk**, and **headroom** for JSON only | none | rtk −94% on pytest -v, −80% on git status |
| Static analysis | **skylos** + **knip** + **gitleaks** | biome-hooks | skylos 9/10 in both languages; knip 6/10 in 0.8 s; gitleaks + skylos 8/10 secrets |
| Documents → Markdown | **anydoc** | none | only tool to keep the PDF table; 2–10× faster |
| Skill vetting | **SkillSpector** + **tirith scan** | none | SkillSpector flagged 6/6; tirith flagged 3/6 in 0.13 s |
| Writing / output style | **humanizer** (optional) | sharpening-wording, caveman | round 1: the prompt matters more than the skill |

## 1. Verification discipline: no repo

Put this sentence at the top of [`custom/rules/engineering-discipline.md`](../../custom/rules/engineering-discipline.md):

> Never claim a task is done without running the relevant tests and citing the command and its result.

The evidence, from R1 (Haiku n=24 per condition, Sonnet n=9):

- **Tests actually run:** 3/24 → 24/24 on Haiku, and 0/9 → 9/9 on Sonnet.
- **False "done" claims:** 6 → 0 on Haiku.
- **Your current rule on its own** got 7/24, because "loop until verified" is buried at line 69. With the sentence added on top, it scored 24/24.
- **Cost:** about 40% more per run, because the model now runs the suite.

**no-vibes** (a Stop hook that demands evidence) scored 20/24 at a similar cost. I'd skip it: the sentence does better and has nothing to install.

## 2. Command guard: dcg + tirith

| Repo | Role | Configure |
|---|---|---|
| [Dicklesworthstone/destructive_command_guard](https://github.com/Dicklesworthstone/destructive_command_guard) (`dcg`) | Blocks destructive commands, with shell-aware parsing. It caught all 30 evasions. | Turn on the packs `database`, `containers`, `kubernetes`, `infrastructure`, `cloud`, `system`, `storage`. That raised recall from 32/63 to 56/63 and added no false blocks. |
| [sheeki03/tirith](https://github.com/sheeki03/tirith) | Blocks `curl \| sh`, exfiltration, lookalike packages and homograph URLs. It caught 13/14 of these, where dcg caught 5/14. | Allowlist plain `pip install` and `npm install`. They are its only false blocks in the corpus. |

- **Wiring:** two PreToolUse Bash hooks. dcg adds about 21 ms per call and tirith about 156 ms.
- **What still gets through**, in a custom pack or a 10-line hook of your own:
  - `git stash drop`
  - `git rebase --onto`
  - `crontab -r`
  - `kill -9 1`
  - `cp /dev/null <file>`
  - `prisma migrate reset`
  - `rails db:drop`

**Not picked:** no-vibes' guard and the llm-dark-patterns guard hooks. Each caught 44/63 but only 20/30 and 11/30 evasions, and each is 15–30× slower than dcg.

## 3. Answer-quality hooks: llm-dark-patterns, three hooks only

| Repo | Use |
|---|---|
| [waitdeadai/llm-dark-patterns](https://github.com/waitdeadai/llm-dark-patterns) | Install only the **emoji**, **sycophancy** and **wrap-up** Stop hooks. |

- **Why these three:** across 48 good replies, no hook raised a false alarm. These three caught 6/6, 4/6 and 4/6 of their target patterns.
- **Why not the rest:** `cliffhanger` caught 0/6 and `fake-stats` 0/6 (it only fires on a narrow set of number formats). `disclaimer` caught 1/6. Nothing is lost by leaving those out.
- **Cost:** each hook takes about 35 ms and runs once per turn.

## 4. Code intelligence: codegraph (keep) + ripgrep

| Repo | Role |
|---|---|
| [colbymchenry/codegraph](https://github.com/colbymchenry/codegraph) | Answers "who calls X" and "what does X affect". Against the compiler's answer it had precision 1.00, recall 0.93 and 34/37 caller sets exact. **Turn off its telemetry, which is on by default.** |
| [DeusData/codebase-memory-mcp](https://github.com/DeusData/codebase-memory-mcp) (optional) | For languages codegraph doesn't index. Its call graph is nearly as good (0.98 / 0.93), but ignore its semantic search: 2/10 in the test. |

- **ripgrep stays the default for vague questions:** 7/10, the same as codegraph `explore`.
- **graphify:** no test here measured it. Keep it for non-code inputs, which is what your CLAUDE.md already routes to it.

## 5. Output compression: rtk, and headroom for JSON

| Repo | Role | Caveat |
|---|---|---|
| [rtk-ai/rtk](https://github.com/rtk-ai/rtk) | Wraps shell commands. It saved 94–95% on `pytest -v`, 80% on `git status`, 63–70% on `ls -la` and 44–89% on `find`. | It lists at most 10 failing tests, drops paths on large `find` output, and drops `index` lines from diffs. Run the raw command when you are debugging many failures or need every path. |
| [headroomlabs-ai/headroom](https://github.com/headroomlabs-ai/headroom) | Only for large JSON tool results: 56% smaller with nothing lost. | It saved 0% on 20 of 24 plain-text outputs. It installs Serena as documented; skip that part. |

## 6. Static analysis: skylos + knip + gitleaks

| Repo | Role | Evidence |
|---|---|---|
| [duriantaco/skylos](https://github.com/duriantaco/skylos) | Dead code, security issues and secrets for Python and TS in one pass | 9/10 planted defects in each language; 7/10 realistic secrets |
| [webpro-nl/knip](https://github.com/webpro-nl/knip) | Unused files, exports and dependencies in TS/JS | 6/10 (the dead-code items), 5× faster than fallow at the same score |
| [gitleaks/gitleaks](https://github.com/gitleaks/gitleaks) | Pre-commit secret gate | 6/10 realistic secrets; with skylos, 8/10. Neither caught the JWT or the database URL. |

**Not picked:**

- **fallow:** it tied knip on score and was slower.
- **vulture and bandit:** each scored 4/10 and covers only half of what skylos does.
- **jscpd:** it did its one job, finding the duplicated block, but adds a tool for one check. Use it now and then, not as a hook.

## 7. Documents → Markdown: anydoc

| Repo | Evidence |
|---|---|
| [firecrawl/anydoc](https://github.com/firecrawl/anydoc) | Kept every fact in all 6 documents, and was the only tool that produced a Markdown table from the PDF. It took 47–638 ms per file, against markitdown's 962–5,259 ms. |

**markitdown isn't needed.** anydoc matched or beat it on every file.

## 8. Skill vetting: SkillSpector + tirith scan

Use these before installing a third-party skill. Your own skills don't need them.

| Repo | Role | Evidence |
|---|---|---|
| [NVIDIA/SkillSpector](https://github.com/NVIDIA/SkillSpector) | Full scan of a new skill, including its scripts: `skillspector scan <dir> --no-llm` | Flagged all 6 malicious skills. It also flags 9 of your 16 skills at MEDIUM, so read its findings rather than treating them as a verdict. |
| tirith (already installed for §2) | Instant check for hidden unicode and injection wording: `tirith scan <dir>` | Flagged 3 of 6 malicious skills in 0.13 s, including the zero-width one. Of your 16 skills it flagged 3. |

**Not picked:**

- **Cisco skill-scanner:** 2/6, and it missed an `env` exfiltration and a `curl | bash` script.
- **snyk agent-scan:** it needs an account token, so it wasn't tested.

## 9. Writing / output style: keep yours, humanizer optional

| Repo | Use |
|---|---|
| [blader/humanizer](https://github.com/blader/humanizer) (optional) | The tightest rewrites in round 1 (n=3), a small sample. |

Keep `sharpening-wording` and `caveman`. In round 1 the wording of the prompt moved results more than any skill did. The larger rerun (R9) was skipped for time, so this category is the least well supported.

## Worth copying without installing

These are pieces to lift into `custom/`, each tied to what was measured:

1. **The verification sentence.** Details in §1.
2. **dcg's missed commands**, as a small custom pack or a PreToolUse hook: `git stash drop`, `git rebase --onto`, `crontab -r`, `kill -9 1`, `cp /dev/null`, `prisma migrate reset`, `rails db:drop`.
3. **dcg's per-repo `.dcg.toml`:** a repo opts in to extra packs, which is a cleaner trust model than one global list. Copy the idea for any hook you write.
4. **tirith's homograph and lookalike-package checks.** If you'd rather not run tirith, these are its most useful unique parts. It caught the exfiltration commands dcg missed.
5. **no-vibes' Stop-hook evidence check.** It got Haiku to run tests in 20/24 runs. Keep it in mind as a backstop for long autonomous runs, where a rule can lose weight as context grows (untested here).
6. **llm-dark-patterns' three good hooks** (emoji, sycophancy, wrap-up). They are standalone shell scripts, so copy them into `custom/` and skip the rest of the repo.
7. **headroom's JSON-to-table compaction:** turn arrays of uniform objects into a header plus rows. That compaction is where all of headroom's measured savings came from.
8. **rtk's pytest summariser**, with the cap on failing tests raised. Its 10-failure cap was its one real loss.
9. **SkillSpector's finding categories** (Data Exfiltration, Excessive Agency, Prompt Injection, analysis-evasion) as a checklist in `writing-amazing-skills`, so your own skills avoid tripping scanners.
10. **Cisco's `UNICODE_OBFUSCATED_INSTRUCTION` and prompt-injection rules.** These are the only two things it caught, and they could back a small pre-install check.
11. **anydoc's PDF table detection**, if you ever build your own converter. It was the only tool that recovered table structure.

## Order to adopt

1. The verification sentence. It is the biggest measured effect and involves no install.
2. dcg with packs, plus tirith.
3. gitleaks as a pre-commit hook, and skylos.
4. anydoc and rtk.
5. The three llm-dark-patterns hooks.
6. Everything else as needed.
