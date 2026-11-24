# code-comments

Default: no comment. Before writing one, move the fact into code or an ADR when that costs no more than the comment:

- Can be read from the code: write nothing.
- A constraint (ordering, race, edge case): its home on the invariant ladder in the `engineering-discipline` rule.
- A quirk hit in more than one place: an adapter whose name says it.
- A design decision: the project's ADR or decision log, if it keeps one.

Otherwise a comment is allowed only as one of these, at most one per logical block:

- **Contract**, at a public or non-obvious head: only what the name and signature don't show. Never restate a parameter. Use the language's doc syntax and its sections (`# Errors`, `# Safety`, `Raises:`).
- **Why**, anywhere: a reason the code can't show, stated as the current constraint, not past-facing ("preserve the existing behavior"). One line; two only when the second carries a new fact.
- **Workaround**: a shim, flag, or workaround you can't remove in this change needs one line naming its removal condition.
- **Tag:** `SAFETY:`, a `TODO:` that names the task, a lint directive with its reason, a license header.

Cut: step narration, labels, banners, end markers, history, notes about this change or session, and usage text that `--help` or a README already shows.

A claim comment (`do not remove`, `must run before X`): check it against the code.

- Confirmed, caused outside our control: keep.
- Confirmed, in our code: enforce it on the invariant ladder (type, test, or lint); cut the comment once that lands.
- Refuted: cut.
- Unverifiable from the code: keep, and flag it in the hand-back.

Cut a Cut-list or refuted comment at once; any other only once the code, test, or ADR that carries its fact exists. Outside a comment task, apply this rule only to code you change. When asked only to clean comments, change only comments, and list each move into code or an ADR as a proposal.
