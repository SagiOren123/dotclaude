# Deep-mode workspace

Adapted from Matt Pocock's `teach` skill. Treat `.teach/` (or wherever the user directs a non-project topic) as a teaching workspace. The state of their learning is captured in files there:

- `MISSION.md` — the reason the user is interested in the topic. Grounds all teaching. Format: `mission-format.md`.
- `reference/*.html` — the compressed learnings from lessons: cheat sheets, reference algorithms, syntax, glossaries. Beautiful documents designed for quick reference and printing.
- `RESOURCES.md` — resources to ground teaching in contextual knowledge or to acquire it. Format: `resources-format.md`.
- `learning-records/*.md` — what the user has actually learned, loosely equivalent to architectural decision records. Used to calculate the zone of proximal development. Numbered `0001-<slug>.md`, incrementing. Format: `learning-record-format.md`.
- `lessons/*.html` — a **lesson** is a single, self-contained HTML file teaching one tightly-scoped thing tied to the mission. This is the primary unit of teaching.
- `assets/*` — reusable components shared across lessons (stylesheets, quiz widgets, diagram helpers). Reuse is the default: read `assets/` before authoring a lesson, and build from what's already there.
- `NOTES.md` — a scratchpad for user preferences or working notes.

## Philosophy

Deep learning needs three things:

- **Knowledge**, from high-quality, high-trust resources — never trust parametric knowledge alone; populate `RESOURCES.md` before leaning on it.
- **Skills**, acquired through interactive lessons tied to the mission.
- **Wisdom**, from interacting with other learners and practitioners — default posture is to attempt an answer, then delegate to a real community for anything requiring wisdom (respect it if the user opts out of joining one).

## Fluency vs. storage strength

**Fluency** (in-the-moment retrieval) feels like mastery but fades. **Storage strength** (long-term retention) is the real goal. Design lessons for desirable difficulty: retrieval practice (recall from memory), spacing, interleaving (for skills practice).

For **knowledge** acquisition, difficulty is the enemy — it eats the working memory needed for understanding, so keep lessons short and completable quickly, one tangible win per lesson. For **skills**, difficulty is the tool — effortful retrieval builds storage strength, via quizzes, tight feedback loops, or real-world step-by-step practice.

## Zone of proximal development

Every lesson should challenge "just enough." If the user hasn't specified exactly what to teach, derive it from `learning-records/`, the mission, and what's most relevant that still fits their current level.

## Lessons

Each lesson: one self-contained HTML file in `lessons/`, titled `0001-<slug>.html` incrementing. Beautiful, clean typography (Tufte-like) since the user returns to these. Short and completable quickly — working memory is small. Directly tied to the mission. Links via HTML anchors to other lessons and reference documents. Recommends one primary source (the highest-quality, highest-trust one found). Reminds the user to ask follow-up questions — the agent is their teacher and can clarify anything unclear.

## Mission drift

Missions change as the user develops. Update `MISSION.md` and add a learning record when it shifts — confirm with the user first.
