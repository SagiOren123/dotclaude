---
name: writing-amazing-skills
description: Reference for writing skills that keep the human in control — Matt Pocock voice, literacy, and ideology fused with the predictability craft of writing-great-skills.
disable-model-invocation: true
---

A skill is a **composable** lever. It wrangles **predictability** out of a stochastic agent — same _process_ every run, not the same output — without owning the process for you. Frameworks that swallow the workflow take your **control**; a real skill stays small, hackable, and yours.

**Bold terms** are defined in [`GLOSSARY.md`](GLOSSARY.md). Voice patterns and worked examples live in [`VOICE.md`](VOICE.md) — load them when you are drafting or editing prose, not before.

## Stance

Write every skill as if the reader is a real engineer who will adapt it:

- **You stay in control.** The skill orchestrates; it does not replace judgment. Prefer thin **orchestrators** (user-invoked) that call thick **discipline** skills (model-invoked) over one mega-workflow that owns the session.
- **Decisions are the human's; facts are the agent's.** Look up what the environment can answer. Put each decision to the user and wait. Do not act on a plan until shared understanding is confirmed.
- **Shared language before volume.** One precise term beats twenty paraphrases. Name the **leading word**, define it once, mark what to _Avoid_, and reuse it — in the skill, in `CONTEXT.md`, in the codebase.
- **Tight loops over vibes.** Prefer a checkable **completion criterion**, a red/green signal, a tracer-bullet slice. Refuse to theorise when a loop should exist first.
- **Make it your own.** Skills are source you hack, not a black-box process. Keep them small enough to edit in one sitting.

## Voice

How the skill _sounds_ is part of how it steers. Matt's literacy is the positive target — write toward it; do not write a parody checklist of "don't sound like X."

1. **Front the job.** Open with one sentence that names what the skill _is_ ("TDD is the red → green loop", "This is the skill. Everything else is mechanical."). Identity already said there does not need restating in the **description**.
2. **Speak in leading words.** Prefer pretrained hooks the engineer already thinks with — _seam_, _tracer bullet_, _tight_, _deep module_, _grill_, _fog of war_. Define once; repeat the token, never the essay.
3. **Glossary discipline.** For each coined term: definition, then `_Avoid_: …` for the near-synonyms that would blur it. Rejected framings belong in one place, not scattered as negations.
4. **Thin where you orchestrate; thick where you discipline.** A user-invoked skill may be a handful of lines that name the next `/skill`. The reusable loop, anti-patterns, and completion bars live in the model-invoked skill it reaches.
5. **Checkable done.** End steps (or whole flat-reference skills) on criteria the agent can verify — pasted command output, every branch resolved, every seam confirmed — not "understanding reached."
6. **User checkpoints on irreversible calls.** Show ranked options, confirm seams, wait for shared understanding before building. Cheap pauses; expensive mistakes.
7. **Cite fundamentals.** When the skill encodes a practice, ground it in the primary idea (Feathers' seam, Ousterhout's depth, red-green) so the agent recruits the right prior — not a house jargon invented for its own sake.

Draft against [`VOICE.md`](VOICE.md) when the stance is clear but the sentences still feel generic.

## Invocation

Two choices, trading different costs:

- A **model-invoked** skill keeps a **description**, so the agent can fire it autonomously _and_ other skills can reach it. It contributes to **context load**. Mechanics: omit `disable-model-invocation`; write a model-facing description with rich trigger phrasing ("Use when the user wants…, mentions…").
- A **user-invoked** skill strips the description from the agent's reach: only you, typing its name, can invoke it — and no other skill can. Zero context load; you pay **cognitive load** as the index. Mechanics: `disable-model-invocation: true`; human-facing one-line summary, trigger lists stripped.

Pick model-invocation only when the agent must reach the skill on its own, or another skill must. If it only ever fires by hand, make it user-invoked.

User-invoked skills may invoke model-invoked skills; they never invoke another user-invoked skill — that keeps **control** on the human's keyboard. When user-invoked skills multiply past what you remember, cure the pile with a **router skill**.

## Writing the description

A model-invoked **description** does two jobs — state what the skill is, and list the **branches** that should trigger it. Every word increases **context load**:

- **Front-load the skill's leading word** — that is where invocation earns its keep.
- **One trigger per branch.** Synonyms that rename one branch are **duplication** — collapse them.
- **Cut identity already in the body.** Triggers plus any "when another skill needs…" reach clause.
- **Name the neighbour.** Where a sibling could match the same prompt, state your half and hand theirs over — an unstated **confusable boundary** makes firing a coin-flip.

## Information hierarchy

A skill is built from **steps** and **reference**, mixed freely. Rank by how immediately the agent needs the material:

1. **In-skill step** — ordered action in `SKILL.md`. Each ends on a **completion criterion**: checkable, and where it matters exhaustive. Vague criteria invite **premature completion**.
2. **In-skill reference** — definitions, rules, facts consulted on demand. A flat peer-set (every rule of a review) is fine — this skill's stance and voice sections are that shape.
3. **External reference** — pushed behind a **context pointer** (`GLOSSARY.md`, `VOICE.md`, or a file outside the skill). Pointer _wording_, not the target, decides whether the agent reaches it.

**Progressive disclosure** moves reference down the ladder so the top stays legible. **Branching** is the disclosure test: inline what every path needs; pointer what only some paths need. **Co-location** keeps a concept's definition, rules, and caveats under one heading.

## When to split

**Granularity** spends load — split only when the cut earns it:

- **By invocation** — a distinct leading word that should fire on its own, or another skill must reach it, _and_ you can state the boundary against neighbours.
- **By sequence** — later **post-completion steps** tug the agent into **premature completion**; hiding them (real context boundary) restores **legwork** on the current step.

Prefer a small composable pair (orchestrator + discipline) over one sprawling owner of the whole flow.

## Pruning

- One **single source of truth** per meaning.
- Every line still **relevant** to what the skill does?
- Hunt **no-ops** sentence by sentence; failing sentences die whole, they are not rewritten softer.
- Be aggressive — sediment is the default fate of an unpruned skill.

## Leading words

A **leading word** is a compact concept already in the model's pretraining that the agent thinks with while running the skill. It serves **predictability** twice: execution (same behaviour when the word appears) and invocation (shared language in prompts, docs, and code fires the skill more reliably).

Collapse restatements into one token. Examples from this lineage:

- "fast, deterministic, low-overhead feedback" → _tight_
- "a failing signal you believe in" → _red_
- "interview until every branch is resolved" → _grill_
- "a lot of behaviour behind a small interface" → _deep_

Assume every draft is carrying sentences a leading word would retire — go find them. Full craft definitions: [`GLOSSARY.md`](GLOSSARY.md).

## Failure modes

Diagnose with these; fix with the matching lever:

- **Premature completion** — rush to done. Sharpen the completion criterion first; only then split to hide post-completion steps.
- **Duplication** — one meaning in many places. Collapse to a single source of truth (or one leading word).
- **Sediment** — stale layers kept because deletion feels risky. Prune on relevance.
- **Sprawl** — alive and unique, but too long. Disclose reference; split by branch or sequence.
- **No-op** — pays load to restate the default. Stronger word, or delete.
- **Negation** — bans summon the elephant. Prompt the **positive**; keep prohibitions only as hard guardrails, paired with what to do instead.
- **Process capture** — the skill (or a chain of them) starts owning the human's workflow. Split toward composable levers; return decisions to the user; delete steps that exist only to keep the agent "in charge."
