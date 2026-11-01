# Hunt list

Walk the kinds in this order. Each entry: what to find, the fix, and the run that taught it.

## Kinds

1. **Dead pointer.** A skill, agent, file, or tool named but not installed or not present. Check each name against the installed set; an archived item counts as dead. Fix: repoint to the live owner, or drop the pointer.
2. **Duplicate meaning.** The same meaning stated twice, word for word in effect. Fix: keep the strongest home, delete the other. A near-duplicate carrying its own nuance is not a duplicate: static-performance's first run deleted whole sections and a ranking order this way. Before deleting a copy, confirm the other home gives the same instruction, not a related one: ts-rules' `types` bullet "list `["node"]`" was cut as a copy of SKILL's "Cannot find name 'process' means…" diagnosis, and only the blind verifier caught that the proactive step was gone.
3. **Hidden modal.** "should", "consider", "you can", "may" that hide whether a step is required. Fix: "must", a plain instruction, or delete it. Leave a modal that states real optionality.
4. **No-op.** A word or whole sentence the model already obeys by default: intensifiers (carefully, make sure, important, actively, OBEY), or a body line restating the description. Fix: delete the whole sentence; for a weak leading word, a stronger word. Not in an agent definition: its body is the agent's whole prompt and it never sees its own `description`, so a line restating it may be the body's only statement of the agent's role. sniff-detective lost its "waste already in the tree" line this way. A fact the model already knows is not a no-op when it is the only place the document covers that case: ts-rules lost its `this`-callback bullet as "textbook", which the run rated minor and the blind verifier rated material.
5. **Bare prohibition.** A ban that names no target behaviour. Fix: rewrite as the positive, keeping its subject, condition, and threshold edge exactly: "not over 1k" is not "under 1k". Keep a ban that is a hard guardrail, and pair it with the positive. A thermo-nuclear run moved a 1k-line edge and dropped a condition here. A ban already paired with its positive ("don't X; do Y instead") is not bare: leave it. Leading with Y turns it into a standing duty; handoff's "reference artifacts instead of duplicating" read as "reference every artifact" after the swap. Take the positive from the target itself, and keep every alternative the ban allowed: shell-rules' stale-lock ban took "removed by hand" from lib/cleanup.sh, a new rule for the skill; py-rules' "the fix is not to declare `Any`" became "declare `object`", dropping the precise type.
6. **Scope drift in a list lead-in.** A rewritten lead-in ("these alone are not findings") changes how every item below it reads. Fix: re-read each item under the new lead-in before keeping it. clean-code's "alone" widened four hard bans; only the blind verifier caught it. The same holds for a step's object: "grep the diff" → "grep the code under review" widened rust-rules' and py-rules' Review to files the change never touched.
7. **Contradiction.** Two lines that send the same case to different outcomes. Fix by rewording only when one line is clearly the specific rule; otherwise list it for a decision. Before keeping the fix, re-read the definition of every slot or term it fills: resolving sniff-detective's escape hatch against its Done-when put "none" under "What's up", whose own definition makes a found bug the top fix; only the blind verifier caught it. When the fix moves items into a stricter group, check each item against its own rule: py-rules' Review split put `sys.version_info` and `typing_extensions` under "must be gone", though the rule bans them only as old-version shims.
8. **Unparseable sentence.** A line with no clear verb or two readings ("flag bags, boolean switches" as nouns or as a verb). Fix: the reading the surrounding section supports, flagged as a possible shift. This includes a pronoun in a clause the fix appends: sniff-detective's "files it ships beside" left "it" pointing at the duplication. The same goes for a phrase a deletion strips of its antecedent: shell-rules' "Reset the disposition" after the SIGINT sentence moved.

## Leave alone

- Quoted standards and sources (GNU, POSIX, man-pages, clig.dev, a book's wording).
- Keywords a file defines (`MUST`, `SHOULD`): fix lowercase stragglers to the defined form, never the definition's strength.
- Examples, test DSLs (`The status should equal`), and code.
- Defined terms of another skill's vocabulary (`leverage` in `codebase-design`).

## Listed only, never edited

- Moving, merging, or deleting a section or list.
- A missing row or pointer that would need new content.
- A change to a keyword definition's strength or a rank's threshold.
