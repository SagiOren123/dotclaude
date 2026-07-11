---
name: teach
description: Teach the user a concept, a diff, an idea, or a topic — either as a quick in-session explanation or as a tracked multi-session learning workspace. Use ONLY when the user explicitly asks to be taught or to have something explained ("explain this", "teach me X", "help me understand this diff", "what did I do this week"). Do NOT use this skill to explain your own work in the normal course of a task — narrating a change you just made is not teaching.
---

Only run when the user actually asked to be taught something. If they haven't named a topic, ask what they want to learn and how deep before doing anything else.

Two modes, one skill. Default to `quick` unless the user's phrasing says otherwise ("just explain", "quick rundown" → `quick`; "I want to really learn this", "teach me properly", "over a few sessions" → `deep`). If genuinely ambiguous, ask which they want in one line before doing anything else.

## `quick` mode (default)

A single in-session explanation. No workspace, no files written unless the user asks to save one.

**Four input shapes** — classify what's being asked for, then explain accordingly:

- **Concept** — repo-grounded when it touches the current project, fully external otherwise (interview prep counts).
- **Diff** — a change the user didn't write and wants to understand. Use **predict-then-reveal**: show the raw diff, ask the user what they think it does, and stop there — wait for their answer before explaining anything. The reveal then names exactly what their prediction missed or got right. Never explain the diff before they've committed to a prediction; that's the entire teaching mechanic.
- **Idea** — the user's own idea, taken as a fixed given, explained for implications and trade-offs. Never scope or rank it — that's a planning skill's job, not this one.
- **Recap** — "what did I do this week / today?" answered from recent git activity and project docs, meant to be absorbed in a minute before a meeting.

Keep it dense and skimmable: lead with the one-sentence core, then structure, then detail. Markdown in chat is the default output — offer to save it as a file only if the user asks to keep it. Skip HTML artifacts, destination-picking, and any other machinery that isn't the explanation itself; that complexity belongs to `deep` mode's workspace, not here.

A `quick`-mode explanation ends the turn without a forced check-in — most explanations don't need one. Add a single follow-up question only for diffs (the prediction step above) or when the user explicitly asks to be quizzed.

## `deep` mode (opt-in)

For a topic worth tracking across multiple sessions. Say "go further" or `/teach --deep <topic>` triggers it; the workspace lives at `.teach/` in the current project (or wherever the user directs it for a non-project topic).

Read `references/workspace.md` before creating or updating any workspace file — it defines the full file layout (`MISSION.md`, `reference/*.html`, `RESOURCES.md`, `learning-records/*.md`, `lessons/*.html`, `assets/*`, `NOTES.md`) and the philosophy behind it (knowledge vs. skills vs. wisdom, fluency vs. storage strength, zone of proximal development). Read `references/mission-format.md`, `references/learning-record-format.md`, and `references/resources-format.md` before writing the corresponding file for the first time.

The short version: every workspace has exactly one `MISSION.md` (the reason the user is learning this — interview them first if it's not clear), lessons are single self-contained HTML files the user will revisit, and learning records capture genuine demonstrated understanding — not mere coverage. Don't build any of this scaffolding for a `quick`-mode question; it only exists once the user has opted into `deep`.

## Choosing between them mid-conversation

If a `quick` explanation reveals the topic is bigger than a one-off — the user keeps asking follow-ups, or says something like "okay but I want this to actually stick" — offer to switch to `deep` rather than assuming. Don't silently start writing workspace files under a `quick` request.
