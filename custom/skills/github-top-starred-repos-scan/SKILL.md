---
name: github-top-starred-repos-scan
description: Sweep GitHub by stars and topics, then judge every hit against what you already star, clone and wrote by hand. (Neighbour: `repo-scan` audits your own tree for vendored code.)
disable-model-invocation: true
---

# GitHub Top-Starred Repos Scan

A scan is a **net**, not a search. Declare what it catches, read every row it lands, judge each against what the human already runs. The cross-reference is the value; without it this is a list of popular repos, which is noise.

## 1. Set the net

**Checkpoint.** Recommend a floor (minimum stars) and a topic list, say roughly how many repos that lands, and wait. A floor with no topics drowns in language cores and interview prep; topics with no floor return nothing.

AFK: top 1,000 by stars, no topic filter, and say that is what you did.

## 2. Read the stars

Try `gh` or `api.github.com/users/<user>/starred` first. A 403 naming repository scope means the session is sandboxed — fall back to `WebFetch` on `github.com/<user>?tab=stars`.

That page paginates by **cursor**. `&page=2` silently re-renders page 1, which reads as duplicate stars rather than an error: follow each next link's `after=` value, and stop when it flips to `before=`.

Read `REPOS.md` as well — cloned but unstarred is the highest-confidence category in the run.

**Done when** the count matches the profile's own number.

## 3. Cast the net

One query per topic, `topic:<t> stars:>=<floor>`. Search caps at **1,000 results, silently** — run each query at `perPage: 1` first, split any total over 1,000 by star range, then page at 100.

Large results get written to a file; **small ones come back inline and are never written anywhere**. Merging from the results directory alone drops them without a word. Reconcile the merged total against the per-query totals, and add the inline pages by hand.

**Done when** the merged count reconciles.

## 4. Read every row

Dump the unstarred rows to one line each and read all of them. Keyword-filtering returns what you already knew to look for.

**Done when** you can name three things you would not have searched for.

## 5. Profile, then pick

Build the profile from the stars and from the human's own repo — the hand-written skills especially, since each one names a problem they have.

**Checkpoint.** State the profile as ranked themes before picking anything. AFK: proceed, labelled as inferred.

**Star rank is a locator, not a ranking.** Counts in the agent-tooling band run wildly out of line with age and scope. Say so in the output.

**Done when** every pick names what the human already has.

## 6. Write the lists

Three files, plus the raw rows as TSV with `starred` and `pass` columns so the next run diffs:

- **Tools** — software to install. Head-to-heads first: each thing they already run, beside its competitors, with a verdict.
- **Collections** — skill packs, rule sets, configs, awesome-lists. Content to harvest, not software to run.
- **Already starred** — every hit that was already theirs.

Each opens on a summary and closes on a verdict.

**Done when** every recommendation is unstarred, and every tool they own appears in a comparison rather than as a recommendation.

## 7. Ship

Commits are reversible; **pushes and PRs are not**. Name the branch and ask.

---

**Blast radius:** the push in step 7. Steps 1–6 write only under `research/`.

**Escape hatch:** if the starred list will not reconcile, stop and say so. An uncross-referenced list of popular repos is the failure this skill exists to prevent.

**On spec, not transcript:** the three-file split in step 6 and the three-things bar in step 4. Revisit those first.
