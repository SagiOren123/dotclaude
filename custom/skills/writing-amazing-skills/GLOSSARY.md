# Glossary — Writing Amazing Skills

The domain model for this skill. Two root virtues sit side by side: **Predictability** (the agent runs the same _process_ every time) and **Control** (the human still owns the work). Every term below is a lever on one or both. Disclosed reference for [`writing-amazing-skills`](SKILL.md).

Terms group by axis: **Root Virtues**, **Stance** (ideology), **Invocation**, **Information Hierarchy**, **Steering**, **Pruning**. Each **failure mode** lives beside the lever that cures it.

**Bold terms** in any definition are themselves defined here; find them by their heading.

## Control

The human remains the authority over goals, trade-offs, and when to ship. A skill is a lever in their hand, not a process that replaces them. **Cognitive load** is the price of that agency; spend it where judgment matters. The opposite failure is **process capture**.

_Avoid_: autonomy-first, agent-owned workflow, autopilot

## Predictability

The degree to which a skill makes the agent behave the same _way_ on every run — the same process, not the same output (a brainstorming skill should _predictably_ diverge; its tokens vary, its behaviour doesn't). The craft root virtue; **control** is its stance twin — cost and maintainability are symptoms of predictability, not rivals to it.

_Avoid_: consistency, reliability, robustness, output-determinism

## Stance

Why a skill exists for a real engineer — not only how it is structured.

### Composable

Small enough to hack, sharp enough to combine. A skill does one job well and chains with others via prose `/skill` calls — never by owning the entire lifecycle. Prefer an **orchestrator** plus a **discipline** skill over one mega-skill. Composability is the shape **control** takes in a skill set.

_Avoid_: framework, methodology pack, all-in-one

### Shared Language

One precise term, defined once, reused everywhere — skill body, description, project docs, code names. The cure for agent verbosity and misalignment. Built from **leading words** and glossary entries with explicit `_Avoid_` near-synonyms. Concision that compounds session after session.

_Avoid_: jargon dump, style guide (too vague), thesaurus

### Orchestrator

A usually **user-invoked** skill whose body is thin: it names the next discipline skills to run, the order, and the human checkpoints. It does not restate the discipline. Example shape: `grill-me` → run `/grilling`; `implement` → `/tdd` then `/code-review`.

_Avoid_: meta-skill, wrapper, facade

### Discipline

A usually **model-invoked** skill that holds the reusable practice — loops, anti-patterns, completion bars, vocabulary. Other skills reach it; the human can still type its name. Example shape: `grilling`, `tdd`, `codebase-design`.

_Avoid_: library, utility skill, helper

### Decision

A choice only the human can own — product trade-off, seam selection, mission, ranked hypothesis to pursue. The agent puts each decision to the user and waits. Distinct from a **fact**.

_Avoid_: preference (too soft), option

### Fact

Something the environment can answer — filesystem layout, test output, tracker state, cited primary source. The agent looks it up; asking the human for a fact is a failure of **legwork**.

_Avoid_: assumption, guess

### Process Capture

_Failure mode._ The skill set starts owning the human's workflow: mandatory chains, no escape hatches, decisions absorbed by the agent, "just trust the process." The ideology failure symmetric to craft failures like **sprawl**. Cure: split toward **composable** levers, restore **decision** checkpoints, delete steps that exist only to keep the agent in charge.

_Avoid_: over-process, ceremony, bureaucracy

## Invocation

How a skill is reached — and the two loads you pay for the choice.

### Model-Invoked

A skill that keeps its **description** field, so the agent can see it and fire it autonomously — and the human can still type its name. Pays permanent **context load**. Reachable by other skills. Pick only when the agent must reach it on its own, or another skill must; otherwise prefer **user-invoked**.

_Avoid_: ability, tool, capability

### User-Invoked

A skill with its **description** stripped — reachable only by the human typing its name. Zero **context load**; spends **cognitive load**. Nothing but the human can fire it — including other skills. Natural home for **orchestrators**.

_Avoid_: procedure, workflow, command

### Description

The skill's machine-readable trigger, and the one **context pointer** a **model-invoked** skill must keep loaded. Keep it → model-invoked; strip triggers for human-only summaries when user-invoked. Source of **context load**.

_Avoid_: frontmatter, summary

### Context Pointer

A reference in context that names out-of-context material and encodes when to reach it. Wording, not the target, decides reliability. Fix weak wording before inlining.

_Avoid_: link, reference, import

### Context Load

What a **model-invoked** skill costs every turn — its always-loaded **description**, in tokens and attention. Brake on splitting into more model-invoked skills.

_Avoid_: token cost, context bloat

### Cognitive Load

What a **user-invoked** skill costs the human — remembering it exists and when to reach for it. The price of **control**; not always a cost to minimise. Spend it where judgment matters.

_Avoid_: human index, burden, overhead

### Router Skill

A **user-invoked** skill that maps the others and when to reach for each — one thing to remember instead of many. It hints; it cannot fire user-invoked skills for you. Cure for piled-up **cognitive load**.

_Avoid_: dispatcher, menu, registry

### Confusable Boundary

_Failure mode._ Two **descriptions** match the same prompt, so which skill fires is a coin-flip. Cure: each description states what it owns and hands the neighbour its half. Distinct from **duplication** (one meaning twice inside one skill).

_Avoid_: overlap, collision, ambiguity

### Granularity

How finely you divide skills. Finer cuts spend **context load** or **cognitive load**. Split by **invocation** when a distinct **leading word** earns its own reach and the neighbour boundary is clear; by **sequence** when **post-completion steps** must be hidden. Prefer **composable** pairs over monoliths.

_Avoid_: chunking, modularity

## Information Hierarchy

### Information Hierarchy

Content ranked by how immediately the agent needs it:

- **Steps** — in-file, primary
- **Reference**, in-file — secondary
- **Reference**, disclosed — behind a **context pointer**

A skill with no steps may be a flat peer-set of reference — fine, not a smell. Keep the top legible; push down what you can.

_Avoid_: structure, organization, layout

### Steps

Ordered actions in `SKILL.md`. Every step ends on a **completion criterion**. Not every skill has steps.

_Avoid_: workflow, instructions, choreography

### Reference

Material consulted on demand — definitions, rules, examples. Secondary when steps exist; otherwise the whole content. Prime candidate for **progressive disclosure**.

_Avoid_: supporting material, docs, background

### External Reference

**Reference** outside the skill system — plain file, not invocable — that any skill can point at. Shared home when two **user-invoked** skills cannot call each other.

_Avoid_: doc, resource, knowledge base

### Progressive Disclosure

Moving **reference** down the ladder behind a **context pointer** so the top stays legible. Licensed by **branching**: disclose what only some paths need.

_Avoid_: lazy loading, chunking

### Co-location

Keep a concept's definition, rules, and caveats under one heading. Hierarchy ranks depth; co-location decides neighbours.

_Avoid_: grouping, clustering, cohesion

### Sprawl

_Failure mode._ Too long even when every line is live and unique. Cure: disclose reference; split by branch or sequence. Distinct from **sediment** and **duplication**.

_Avoid_: bloat, length, size, verbosity

## Steering

### Branch

A distinct way a skill can be invoked — different runs, different paths.

_Avoid_: path, case, fork

### Leading Word

A compact pretrained concept the agent thinks with (_seam_, _tight_, _grill_, _tracer bullet_). Repeat the token, never the essay. Serves **predictability** in execution and invocation, and builds **shared language**. Prefer existing words; coined words pay definition tokens.

_Avoid_: keyword, term, motif

### Tight

A feedback signal that is fast, deterministic, and sharp enough to steer — the loop goes **red** on the real symptom. Spend disproportionate effort building and tightening loops before theorising. A leading word that collapses "fast / deterministic / low-overhead / agent-runnable."

_Avoid_: quick check, sanity test (underspecified)

### Completion Criterion

The checkable condition that says a unit of work is done. Clarity resists **premature completion**; demand sets **legwork**. Strongest criteria are both checkable and exhaustive.

_Avoid_: done condition, exit condition, stopping rule

### Legwork

Within-step digging the agent does rather than offloading to the user. Raised by demanding criteria and strong leading words. Looking up **facts** is legwork; posing **decisions** is not.

_Avoid_: scope, effort, diligence, coverage

### Post-Completion Steps

Later **steps** visible now — they tug toward **premature completion**. Hide them only across a real context boundary.

_Avoid_: horizon, fog of war, lookahead

### Premature Completion

_Failure mode._ Ending the current step early because attention slips to being done. Sharpen the criterion first; hide later steps only if the bound is irreducibly fuzzy _and_ you observe the rush.

_Avoid_: premature closure, the rush, rushing, shortcutting

### Negation

_Failure mode._ Steering by prohibition summons the banned behaviour. Prompt the **positive**; keep hard guardrails only when you cannot phrase the target, and pair them with what to do instead.

_Avoid_: ironic rebound, don't-prompting, the pink elephant

## Pruning

### Single Source of Truth

Each meaning in exactly one authoritative place. **Duplication** is the violation.

_Avoid_: home, canonical location

### Duplication

_Failure mode._ One meaning, many homes. Costs maintenance and tokens; inflates rank on the ladder. Inverse of a **leading word**, which repeats a token on purpose.

_Avoid_: repetition, redundancy

### Relevance

Whether a line still bears on what the skill does. Distinct from **no-op** (which asks whether it changes behaviour).

_Avoid_: load-bearing, staleness, freshness

### Sediment

_Failure mode._ Stale layers kept because deletion feels risky. Default fate without a pruning discipline.

_Avoid_: accretion, bloat, cruft, rot

### No-Op

_Failure mode._ Pays load to restate the model's default. A weak leading word fails the same test — strengthen the word or delete the line. Settle disagreements by running the skill, not by debate.

_Avoid_: redundant instruction, restating the obvious, belaboring
