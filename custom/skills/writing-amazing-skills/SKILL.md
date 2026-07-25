---
name: writing-amazing-skills
description: Write skills that keep you in control — Pocock voice and stance. For predictability without the control stance, see writing-great-skills.
disable-model-invocation: true
---

A skill is a **composable** lever. It wrangles **predictability** out of a stochastic agent — same _process_ every run, not the same output — without owning the process for you. Frameworks that swallow the workflow take your **control**; a real skill stays small, hackable, and yours.

**Bold terms** (stance *and* craft) are defined in [`GLOSSARY.md`](GLOSSARY.md) — load it for invocation, hierarchy, steering, and pruning. Voice patterns and worked examples live in [`VOICE.md`](VOICE.md) — load them when you are drafting or editing prose, not before.

## Stance

Write every skill as if the reader is a real engineer who will adapt it:

- **You stay in control.** The skill orchestrates; it does not replace judgment. Prefer thin **orchestrators** (user-invoked) that call thick **discipline** skills (model-invoked) over one mega-workflow that owns the session.
- **Decisions are the human's; facts are the agent's.** Look up what the environment can answer. Put each decision to the user and wait. Do not act on a plan until shared understanding is confirmed.
- **Shared language before volume.** One precise term beats twenty paraphrases. Name the **leading word**, define it once, mark what to _Avoid_, and reuse it — in the skill, in `CONTEXT.md`, in the codebase.
- **Tight loops over vibes.** Prefer a checkable **completion criterion**, a red/green signal, a tracer-bullet slice. Refuse to theorise when a loop should exist first.
- **Make it your own.** Skills are source you hack, not a black-box process. Keep them small enough to edit in one sitting.

## Voice

How the skill _sounds_ is part of how it steers. Matt's literacy is the positive target — write toward it.

1. **Front the job.** Open with one sentence that names what the skill _is_ ("TDD is the red → green loop", "This is the skill. Everything else is mechanical."). Identity already said there does not need restating in the **description**.
2. **Speak in leading words.** Prefer pretrained hooks the engineer already thinks with — _seam_, _tracer bullet_, _tight_, _deep module_, _grill_, _fog of war_. Define once; repeat the token, never the essay.
3. **Glossary discipline.** For each coined term: definition, then `_Avoid_: …` for the near-synonyms that would blur it. Rejected framings belong in one place, not scattered as negations.
4. **Thin where you orchestrate; thick where you discipline.** A user-invoked skill may be a handful of lines that name the next `/skill`. The reusable loop, anti-patterns, and completion bars live in the model-invoked skill it reaches.
5. **Checkable done.** End steps (or whole flat-reference skills) on criteria the agent can verify — pasted command output, every branch resolved, every seam confirmed — not "understanding reached."
6. **User checkpoints on irreversible calls.** Show ranked options, confirm seams, wait for shared understanding before building. Cheap pauses; expensive mistakes.
7. **Cite fundamentals.** When the skill encodes a practice, ground it in the primary idea (Feathers' seam, Ousterhout's depth, red-green) so the agent recruits the right prior — not a house jargon invented for its own sake.

Draft against [`VOICE.md`](VOICE.md) when the stance is clear but the sentences still feel generic.

## Done when

Reviewing or editing a skill against this reference is done when **every** Stance bullet, Voice rule, and craft term you reached in [`GLOSSARY.md`](GLOSSARY.md) has an explicit pass/fail note — not when the draft "feels tighter."
