---
name: improve-codebase-architecture
description: Scan a codebase for deepening opportunities, present them as a visual HTML report, then grill through whichever one you pick.
disable-model-invocation: true
---

# Improve Codebase Architecture

Surface architectural friction and propose **deepening opportunities** — refactors that turn shallow modules into deep ones. The aim is testability and AI-navigability.

This command is _informed_ by the project's domain model and built on a shared design vocabulary:

- Run the `/codebase-design` skill for the architecture vocabulary (**module**, **interface**, **depth**, **seam**, **adapter**, **leverage**, **locality**) and its principles (the deletion test, "the interface is the test surface", "one adapter = hypothetical seam, two = real"). Use these terms exactly in every suggestion — don't drift into "component," "service," "API," or "boundary."
- The domain language in `CONTEXT.md` gives names to good seams; ADRs in `docs/adr/` record decisions this command should not re-litigate.

## Review premises

Hold these while exploring and while writing — they are the difference between a deepening report and a tidy-up list:

1. **A candidate is a hypothesis about a missing or shallow module**, judged by the deletion test — not a list of long files or repeated line counts.
2. **Shared comments are not shared code.** Read every call site before claiming duplication; divergence decides whether an extraction would be deep or shallow.
3. **Line-count duplication is not a deepening signal.** Near-identical CLI preambles usually fail the deletion test (flag-spec DSL ≈ the case statements). Surface that trap as Speculative / rejected-on-purpose when it tempts, so it stays rejected.
4. **A reproduced defect outranks a clean extraction of working code.** If deepening fixes data loss or a real asymmetry, that candidate goes first.
5. **The interface is the test surface.** Say how tests improve through the new interface (Locality / Leverage / Tests) — not "easier to maintain."
6. **Verify before you write.** A false premise wastes the reader in the most expensive way: by sounding right.

[HTML-REPORT.md](HTML-REPORT.md) owns the complete presentation contract: visual direction, scaffold CSS/JS (copy verbatim), and semantic markup recipes. This file owns the **review process**: explore → write report content → grill → revise.

## Process

### 1. Explore

Read the project's domain glossary (`CONTEXT.md`) and any ADRs in the area you're touching first. Also open project convention docs the repo already ships (e.g. `learning.md`, contributor guides) — missing them is a review miss, not optional flavour.

Then use the Agent tool with `subagent_type=Explore` to walk the codebase. Don't follow rigid heuristics — explore organically and note where you experience friction:

- Where does understanding one concept require bouncing between many small modules?
- Where are modules **shallow** — interface nearly as complex as the implementation?
- Where have pure functions been extracted just for testability, but the real bugs hide in how they're called (no **locality**)?
- Where do tightly-coupled modules leak across their seams?
- Which parts of the codebase are untested, or hard to test through their current interface?

Apply the **deletion test** to anything you suspect is shallow: would deleting it concentrate complexity, or just move it? A "yes, concentrates" is the signal you want.

**Verify every claim before it goes in the report.** Before writing any factual assertion:

- **"X is untested"** — grep *every* file the test could live in, not the one named after the code. A cross-cutting test usually lives on the other side of the seam. Then run the suite and read the test names. Prefer "the corpus is too kind" over "no test exists" when round-trips exist but fixtures are benign.
- **"These N call sites do the same thing"** — read all N. Shared *comments* are not shared *code*; the surrounding logic is where they diverge, and divergence is what decides whether the extraction is deep or shallow. Downgrade or narrow the candidate when only a subset is identical.
- **"This is broken"** — reproduce it at the CLI, in a temp dir, and **paste the actual output into the card**. A reproduced bug is worth more than five inferred ones.
- **"This is pre-existing"** — check out the old version (`git show <ref>:<path>`) and run it. Do not rely on `git stash`, which can fail silently and leave you testing the new code twice.

A probe returning nothing is evidence about the probe, not about the codebase. "I looked and found nothing" is not "there is nothing" — write the latter only when the former was thorough.

### 2. Present candidates as an HTML report

Write a self-contained HTML file **outside the repo** — a review is not repo content and should never turn up in `git status`. It must also survive a reboot: a report records decisions, and (see step 4) reasoning that turned out wrong. Both are worth keeping.

Resolve the destination in this order:

1. **A path the user passed as an argument.** `/improve-codebase-architecture ~/notes/review.html` writes exactly there. If the argument names a directory, write `<dir>/<repo>-architecture-review-<timestamp>.html` inside it.
2. **Otherwise a persistent per-user directory**, created if absent:
   - Linux/BSD: `${XDG_DATA_HOME:-$HOME/.local/share}/architecture-reviews/`
   - macOS: `$HOME/Library/Application Support/architecture-reviews/`
   - Windows: `%LOCALAPPDATA%\architecture-reviews\`

   Filename `<repo>-architecture-review-<YYYYMMDD-HHMMSS>.html`, so each run is a fresh file and reruns on one repo sort together.

Do **not** write to `$TMPDIR` or `/tmp`. They are cleared on reboot, and a report the user wanted to keep or share is then gone with no warning.

Open it — `xdg-open <path>` on Linux, `open <path>` on macOS, `start <path>` on Windows — and tell them the absolute path. (Skip open when the user says there is no display; still print the path.)

Build the HTML from [HTML-REPORT.md](HTML-REPORT.md): follow its design contract, copy `<style>` and `<script type="module">` verbatim, and use its markup recipes and pre-ship checklist. Do not invent classes or layout chrome here.

**Content each candidate must carry** (markup shape lives in HTML-REPORT.md):

- **Files** — path chips with line ranges where it helps
- **Problem** — full paragraphs; concrete friction, not a slogan. Reproduced defects include pasted CLI output in the evidence callout.
- **Solution** — full paragraphs; name the module and the narrow interface (or argue the deletion-test rejection)
- **Benefits** — Locality / Leverage / Tests as real sentences
- **Before / After** — side-by-side panels; mix diagram styles across candidates (Mermaid, stacked mass, deep core, inline SVG)
- **Recommendation strength** — tag the card `Strong`, `Worth exploring`, or `Speculative`; add `Reproduced` when a defect was verified live

Also include, when relevant:

- An **Also noted, not a candidate** card for deletion-test failures / out-of-scope flags
- At least one Speculative card when the obvious line-count extraction is a trap — reject it on the page so it stays rejected

End with a **Top recommendation** essay: which candidate first, why (prefer reproduced defects), and a suggested order when candidates chain. Close by asking which candidate to explore.

**Use CONTEXT.md vocabulary for the domain, and the `/codebase-design` vocabulary for the architecture.** If `CONTEXT.md` defines "Order," talk about "the Order intake module" — not "the FooBarHandler," and not "the Order service." If CONTEXT.md / ADRs are absent, say so in header chips; invent no parallel glossary.

**ADR conflicts**: if a candidate contradicts an existing ADR, only surface it when the friction is real enough to warrant revisiting the ADR. Mark it clearly in the card. Don't list every theoretical refactor an ADR forbids.

Do NOT propose interfaces yet. After the file is written, ask the user: "Which of these would you like to explore?"

### 3. Grilling loop

Once the user picks a candidate, run the `/grilling` skill to walk the design tree with them — constraints, dependencies, the shape of the deepened module, what sits behind the seam, what tests survive.

Side effects happen inline as decisions crystallize — run the `/domain-modeling` skill to keep the domain model current as you go:

- **Naming a deepened module after a concept not in `CONTEXT.md`?** Add the term to `CONTEXT.md`. Create the file lazily if it doesn't exist.
- **Sharpening a fuzzy term during the conversation?** Update `CONTEXT.md` right there.
- **User rejects the candidate with a load-bearing reason?** Offer an ADR, framed as: _"Want me to record this as an ADR so future architecture reviews don't re-suggest it?"_ Only offer when the reason would actually be needed by a future explorer to avoid re-suggesting the same thing — skip ephemeral reasons ("not worth it right now") and self-evident ones.
- **Want to explore alternative interfaces for the deepened module?** Run the `/codebase-design` skill and use its design-it-twice parallel sub-agent pattern.

### 4. Revise the report once the work lands

The report is written *before* the work, so implementation is the first real test of its claims. When a candidate ships, go back and update the file in place — same path, so the link the user kept still resolves.

- **Correct anything the code disproved.** Strike the wrong claim through, leave it visible, and put the correction beside it. Do not silently delete it: *how* a plausible claim turned out wrong is usually more useful than the claim ever was, and quietly editing it out teaches the next reader nothing.
- **Record what shipped** when it differs from what was proposed — a narrowed scope, a rejected candidate, a different order — and why.
- **Note what the review missed**, including anything a second reviewer or the implementation surfaced that this report never mentioned. A review that only lists its hits is marketing.
- **Add a short postmortem** if the wrong claims share a shape. They usually do, and naming the shape is the part that transfers to the next review.

An architecture review is a hypothesis. A saved report that was never reconciled with what actually happened is worse than no report, because it carries the authority of a document and the accuracy of a guess.
