---
name: receipts
description: Audit a named corpus so every claim shows its receipts — backed by a re-checkable referent, and stated in exactly one place.
disable-model-invocation: true
argument-hint: [path-or-glob]
---

# Receipts

A body of writing accumulates assertions faster than it accumulates the evidence for them. Each was
true when written; the artifact never recorded against *what*, so when the world moves nothing can
tell that the claim went stale. This audit walks one corpus and makes every assertion show its
receipts.

## Vocabulary

- **Claim** — a sentence asserting something checkable about the world outside itself: a comment
  describing what code does, a bullet naming a flag, a line pinning a version. Distinct from an
  *instruction* (telling a reader what to do) and *framing* (orienting prose). Only claims are
  auditable, so classifying the line comes first. An instruction that asserts something checkable —
  a command that must run, a path that must exist — carries a claim inside it, and is audited as one.
- **Referent** — what the claim describes, and what it can be re-checked against: adjacent code, a
  file in the tree, a runnable command, an external URL.
- **Receipt** — a re-checkable pointer to the referent, carried next to the claim. A fact verified
  once and cited nowhere is indistinguishable from a guess.

A receipt is a concrete notation, not a gesture at one. One form per referent kind, used verbatim so
one corpus ends up with one notation:

| Referent | Receipt |
|---|---|
| Code in the tree | `path/to/file.ts:42`, or a line range |
| A whole file | a relative markdown link |
| Behaviour you can run | the command, fenced, as run |
| External source | the URL, plus `as of YYYY-MM-DD` |
| A standard or vendor prose | the URL with its section anchor |
| Elsewhere in this corpus | the step's name, or `file.md:42` across files |

[reference.md](reference.md) holds the per-class verification traps — the specific ways each cost
class fools an auditor. Read it before discharging step 3.

## Procedure

### 1. Fix the target

Resolve the argument to one target — a directory, a single file, or a glob. With no argument, ask
for one rather than guessing a default. Enumerate with `git ls-files -- <target>`, falling back to
`find` outside a repo. Exclude generated and vendored trees (lockfiles, `node_modules`, build
output): nobody wrote those lines to assert anything, so a wrong one is a bug in the generator, and
the fix never lands in this corpus.

State the count out loud. Past roughly 40 files — the point where full file contents plus a
per-claim ledger stop fitting a single context at typical source-file size — say so and settle the
plan before reading. Two ways down: narrow the target, or, **where subagents are available to you**,
run step 2 as per-file subagents that return ledger rows only. Where they are not, narrowing is the
only option — take it rather than reading on and hoping. A ledger that outgrows the context degrades
into the representative sample step 2 exists to forbid.

**Done when:** the file list exists, its count is stated, and any narrowing is agreed.

### 2. Build the ledger

Read every enumerated file. The claim surface is prose that *asserts* — docs, comments, config
pins, skill/rule text, READMEs — not executable code that *is* the referent. Walk that surface;
classify each asserting line as claim, instruction, or framing. For every claim, record an entry
(fill `echo` as you go when a later row restates an earlier one):

| Field | |
|---|---|
| `file:line` | where it lives |
| claim | the assertion, in its own words |
| referent | what would settle it |
| cost class | cheap / volatile / expensive-stable (step 3) |
| echo | another ledger entry already carrying this meaning, if any |

The ledger lives in the run, not on disk. A standing `CLAIMS.md` beside the source would be exactly
the duplication step 4 exists to catch.

**Done when:** every file from step 1 is accounted for — read, and either yielding claims or
explicitly yielding none. Every file, not a representative sample.

### 3. Discharge every entry

| Cost class | What it looks like | Action |
|---|---|---|
| **Cheap** | adjacent code, a file in the tree, a command that runs locally | **Verify** — read it, run it, compare, judge |
| **Volatile** | version number, flag name, API signature, default value, deprecation, "latest", "as of" | **Verify** — fetch the source even when it's remote; these are the claims that rot |
| **Expensive-stable** | vendor prose, design rationale, a standard's intent | **Attest** — confirm a receipt exists; flag it if not |

Verify in cost order, stopping at the first rung that settles the claim: the corpus's own tests →
type-check or build → the narrowest direct command → reading the referent → fetching it remotely.

Every entry ends on exactly one verdict:

| Verdict | Meaning |
|---|---|
| `verified-true` | re-derived from the referent, and it holds |
| `verified-false` | re-derived, and it does not hold |
| `attested` | a receipt exists and points somewhere real; the claim itself was not re-derived — attested is not verified-true |
| `unbacked` | the referent exists, but no receipt carries the reader to it |
| `unreachable` | the referent itself could not be found — file deleted, command gone, URL dead, or no network to check a remote one |

`unreachable` is the honest verdict when no verification path exists; never round it up to
`verified-true` or down to `unbacked`. Where a verdict is genuinely ambiguous, flag it for the user
rather than picking.

**Done when:** every ledger entry carries one verdict.

### 4. Read duplication off the ledger

Entries sharing an `echo` are one meaning living in several places. Resolve each to a single
canonical home; the other sites become a link or a deletion. Where copies have diverged, say which
one the verdicts in step 3 support.

**Done when:** every multi-location meaning has one named canonical home.

### 5. Report, then stop

Group findings by severity, each with `file:line` and the concrete fix — add a receipt in the
notation above, correct the claim, or delete the restatement and point at the canonical place.

| | |
|---|---|
| **CRITICAL** | `verified-false` — a reader acting on this is misled today |
| **HIGH** | `unreachable`; or volatile and `unbacked` — no way to notice when it turns false |
| **MEDIUM** | cheap or expensive-stable and `unbacked`; or duplication whose copies have diverged |
| **LOW** | duplication whose copies still agree |

Two overrides settle what the table leaves open. Anything a reader executes verbatim — a command,
path, flag, version, or setup step — lands at CRITICAL when it is `verified-false` **or**
`unreachable`, whatever its cost class. Framing a reader cannot act on never rises above LOW.

Close the report with the audit's own receipts — what was checked and how, and what was left
unchecked and why. An audit that names no evidence is the thing it audits.

**STOP for approval.** Apply nothing before the user picks.

### 6. Apply and re-verify

Apply the accepted fixes. Then run whatever the target itself verifies with — discover its tests,
lint, type-check, or hooks from the tree rather than assuming a command — and report what passed.

## Anti-patterns

- **`unbacked` read as a verdict on the claim.** It is a verdict on the *receipt*. An unbacked claim
  is usually true and merely uncited; say that, rather than implying doubt the evidence doesn't
  support.
- **Skipping the classification.** Auditing framing as claim manufactures findings; filing a claim as
  framing hides them. The line's kind is decided before its truth.
- **A sample wearing the language of a sweep.** Step 2 governs the reading; this governs the wording.
  "Reviewed the directory" over nine of forty files is itself an unbacked claim.
- **A receipt pointing at a restatement.** A citation into the corpus's own duplication settles
  nothing; the receipt must reach the referent.
- **Fixing while auditing.** Corrections applied before step 5 leave the user approving a diff they
  never saw proposed.
