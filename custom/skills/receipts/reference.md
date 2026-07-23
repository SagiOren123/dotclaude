# Verification traps

Each cost class fools an auditor in its own way. These are the failures that produce a confident
wrong verdict — worse than no audit, because the verdict carries authority the check never earned.

## Every class

**A search that finds nothing has graded your search, not the corpus.** "I grepped and found
nothing" is not "it isn't there." Vary the term, the case, and the file set before a negative result
becomes a verdict; `unreachable` describes your search until the search was thorough.

**Read the referent, not a summary of it.** A README describing a function is another claim, not the
function. Follow to the thing itself, or the audit just laundered one uncited assertion into another.

**Verify the claim as written, not the claim you'd have written.** A near-miss — the flag exists but
takes a value, the path exists but under a different root — is `verified-false`. Charitable reading
is how stale claims survive audits.

## Cheap

**"The code does X."** Read the whole path, including the caller. A function that does X only when
reached through a branch nothing reaches is a claim about dead code, and the comment is misleading
even though the body matches.

**"This command works."** Run it, in a scratch directory, and read the exit code — not just the
absence of an error message. Commands that print usage and exit 0 pass a careless eye.

**"File Y exists."** Confirm the path resolves from the repo root the reader will actually be at.
Relative paths that hold from the doc's own directory and break from anywhere else are the common case.

**Comments claiming intent, not behaviour.** "We do this because the API rate-limits" is two claims —
the behaviour (cheap) and the reason (expensive-stable). Split them; auditors routinely verify the
first and silently pass the second.

## Volatile

**"Latest", "currently", "as of".** These are already stale-by-design. Every one needs a date and a
source, and a bare "latest" is `unbacked` even when the fact underneath happens to be right.

**Version numbers.** Check the source of truth for that ecosystem — the registry, the release page,
the tag list — not a blog post or another doc that copied it. A version verified against a
restatement is a receipt pointing at a restatement.

**Flag and API names.** Confirm against the installed version's own help output or the versioned
docs, not the tip-of-tree docs, when the corpus pins a version. A flag that exists upstream and not
in the pinned release is `verified-false` for this corpus.

**Defaults.** The most quietly rotting claim in any corpus: defaults change between minor versions
and nothing in the prose moves. Never carry a default forward on memory.

**No network.** Do not fall back to what you remember when a fetch fails — recalled facts are
exactly the uncited guesses this skill exists to surface. Take the verdict from the table in
`SKILL.md`.

## Expensive-stable

**Attesting is checking the receipt, not the claim.** Confirm the pointer resolves and lands on
material about this subject. A URL that 404s or redirects to a marketing index is `unreachable`,
however sound the sentence it was attached to.

**Rationale with no receipt.** Design reasoning that cites nothing — no ADR, no issue, no
discussion — is `unbacked` even when it reads as obviously true. Obviousness is not provenance, and
the next reader has no way to reopen it.

**A standard's intent.** Cite the section, not the document. "Per RFC 9110" with no anchor gives the
reader a whole spec to search and settles nothing. Check the standard is still current while you are
there — RFC 7231 reads as authoritative in any doc that quotes it, and has been obsolete since 2022.

## Duplication

**Shared wording is not shared meaning.** Two paragraphs with the same words may be scoped to
different things; read both in context before collapsing them into one `echo`.

**Divergence has a direction.** When copies disagree, the verdicts decide which is canonical — not
which is longer, newer, or better written.
