# Hunt list

Walk the kinds in this order. Each entry: what to find, the fix, and the run that taught it.

## Kinds

1. **Dead pointer.** A skill, agent, file, or tool named but not installed or not present. Check each name against the installed set; an archived item counts as dead. Fix: repoint to the live owner, or drop the pointer.
2. **Duplicate meaning.** The same meaning stated twice, word for word in effect. Fix: keep the strongest home, delete the other. A near-duplicate carrying its own nuance is not a duplicate: static-performance's first run deleted whole sections and a ranking order this way.
3. **Hidden modal.** "should", "consider", "you can", "may" that hide whether a step is required. Fix: "must", a plain instruction, or delete it. Leave a modal that states real optionality.
4. **No-op.** A word or whole sentence the model already obeys by default: intensifiers (carefully, make sure, important, actively, OBEY), or a body line restating the description. Fix: delete the whole sentence; for a weak leading word, a stronger word.
5. **Bare prohibition.** A ban that names no target behaviour. Fix: rewrite as the positive, keeping its subject, condition, and threshold edge exactly: "not over 1k" is not "under 1k". Keep a ban that is a hard guardrail, and pair it with the positive. A thermo-nuclear run moved a 1k-line edge and dropped a condition here. A ban already paired with its positive ("don't X; do Y instead") is not bare: leave it. Leading with Y turns it into a standing duty; handoff's "reference artifacts instead of duplicating" read as "reference every artifact" after the swap.
6. **Scope drift in a list lead-in.** A rewritten lead-in ("these alone are not findings") changes how every item below it reads. Fix: re-read each item under the new lead-in before keeping it. clean-code's "alone" widened four hard bans; only the blind verifier caught it.
7. **Contradiction.** Two lines that send the same case to different outcomes. Fix by rewording only when one line is clearly the specific rule; otherwise list it for a decision.
8. **Unparseable sentence.** A line with no clear verb or two readings ("flag bags, boolean switches" as nouns or as a verb). Fix: the reading the surrounding section supports, flagged as a possible shift.

## Leave alone

- Quoted standards and sources (GNU, POSIX, man-pages, clig.dev, a book's wording).
- Keywords a file defines (`MUST`, `SHOULD`): fix lowercase stragglers to the defined form, never the definition's strength.
- Examples, test DSLs (`The status should equal`), and code.
- Defined terms of another skill's vocabulary (`leverage` in `codebase-design`).

## Listed only, never edited

- Moving, merging, or deleting a section or list.
- A missing row or pointer that would need new content.
- A change to a keyword definition's strength or a rank's threshold.
