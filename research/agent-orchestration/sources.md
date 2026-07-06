# Sources

All sources found via Firecrawl search (`firecrawl search --scrape`), consulted 2026-07-06.

## Claude Code — skill chaining / orchestration

1. [Claude Code Swarm Orchestration Skill — SKILL.md gist](https://gist.github.com/kieranklaassen/4f2aba89594a4aea4ad64d753984b2ea) — kieranklaassen. Complete reference for `TeammateTool` + `Task` system: teams, inboxes, task dependencies, 6 orchestration patterns.
2. [How to Build a Skill System in Claude Code: Chaining Skills Into Autonomous Pipelines](https://www.mindstudio.ai/blog/how-to-build-skill-system-claude-code-chaining-pipelines) — MindStudio blog. Pipeline design patterns (linear chain, fan-out/fan-in, conditional branch, feedback loop, nested agent call), state management, error handling.
3. [From Claude Code Skills to Adversarial Subagent Orchestrators to the Claude Agent SDK](https://pub.towardsai.net/from-claude-code-skills-to-adversarial-subagent-orchestrators-to-the-claude-agent-sdk-three-e1dedfd067b1) — Rick Hightower, Towards AI. "Three generations" of orchestration maturity (partial access, paywalled).
4. [From Subagents to Agent Teams: Claude Code's Multi-Agent Leap](https://alirezarezvani.medium.com/from-subagents-to-agent-teams-claude-codes-multi-agent-leap-and-what-i-actually-change-97edf83a4d5e) — Reza Rezvani, Medium. Subagents (isolated, report-back) vs. Agent Teams (peer-to-peer messaging) (partial access, paywalled).
5. [How I Built a Multi-Agent Orchestration System with Claude Code](https://www.reddit.com/r/ClaudeAI/comments/1l11fo2/how_i_built_a_multiagent_orchestration_system/) — r/ClaudeAI (not scraped, listed only).

## Cursor — skill chaining / orchestration

6. [Enhancing Software Engineering Workflow with Cursor Background Agents](https://blog.tomaszgil.me/enhancing-software-engineering-workflow-with-cursor-background-agents) — Tomasz Gil. Rules-first workflow, prompting checklist, background-agent → in-editor-agent → inline-edit review cascade.
7. [\[Guide\] A Simpler, More Autonomous AI Workflow for Cursor](https://forum.cursor.com/t/guide-a-simpler-more-autonomous-ai-workflow-for-cursor-new-update/70688) — kleosr, Cursor forum (Cursor Ambassador). The `project_config.md` + `workflow_state.md` two-file autonomous loop (Analyze → Blueprint → Construct → Validate).
8. [Building Autonomous Multi-Agent Systems with Cursor 2.0](https://medium.com/@abhishek97.edu/building-autonomous-multi-agent-systems-with-cursor-2-0-from-manual-to-fully-automated-04397c1831af) — Abhishek, Medium. Manual role-prompting vs. automated coordination via Background Agents API + n8n/Make.com/Zapier webhooks + PM-agent dispatcher pattern.
9. [Cursor Development Agency: AI Editor Rollout](https://www.ayautomate.com/agency/cursor-dev) — AY Automate (listed only, not read in depth).
10. [My Ultimate AI Coding Workflow (GitHub + Cursor Agents Setup)](https://www.youtube.com/watch?v=AggITrydtwk) — YouTube transcript (listed only, not read in depth).

## Claude Code — self-improvement

11. [How Claude remembers your project](https://code.claude.com/docs/en/memory) — **Official Anthropic Claude Code docs.** CLAUDE.md vs. auto memory, `.claude/rules/`, path-scoped rules, import syntax, subagent persistent memory. Primary source of truth.
12. [\[FEATURE\] Self-improving learning loop — autonomous skill creation from experience](https://github.com/anthropics/claude-code/issues/57830) — anthropics/claude-code GitHub issue (closed as not planned). Community ask modeled on Hermes Agent's 4-layer memory (episodic + procedural + user model + always-on context); useful as a gap marker between what auto memory already covers and what remains community-built.
13. [How to Build a Self-Learning Claude Code Skill with a Learnings.md File](https://www.mindstudio.ai/blog/self-learning-claude-code-skill-learnings-md) — MindStudio blog. Concrete `Learnings.md` read/write pattern, confidence-tagged entries, maintenance/archiving discipline.
14. [Self-Improving Skills in Claude Code](https://www.youtube.com/watch?v=-4nUCaMNBR8) — YouTube (listed only).
15. [Build Self-Improving Claude Code Skills. The Results Are Crazy.](https://www.youtube.com/watch?v=wQ0duoTeAAU) — YouTube (listed only).
16. [Self-improvement Loop: My favorite Claude Code Skill](https://www.reddit.com/r/ClaudeCode/comments/1r89084/selfimprovement_loop_my_favorite_claude_code_skill/) — r/ClaudeCode (not scraped, listed only).

## Cursor — self-improvement

17. [Beyond the Prompt: An Empirical Study of Cursor Rules](https://arxiv.org/html/2512.18925v2) — Jiang & Nam, UC Irvine, MSR '26 (arXiv:2512.18925). First large-scale empirical study of 401 open-source repos' `.cursor` rule files; taxonomy of 5 themes (Convention, Guideline, Project, Example, LLM Directive) across 20 codes. Academic primary source.
18. [Mastering Cursor Rules: The Ultimate Guide to .cursorrules and Memory Bank](https://dev.to/pockit_tools/mastering-cursor-rules-the-ultimate-guide-to-cursorrules-and-memory-bank-for-10x-developer-alm) — dev.to. `.cursorrules` anatomy + Memory Bank architecture (`.cursor/memory/` with `projectbrief.md`, `activeContext.md`, `progress.md`, etc.) and "Plan and Act" update ritual.
19. [How to Supercharge AI Coding with Cursor Rules and Memory Banks](https://www.lullabot.com/articles/supercharge-your-ai-coding-cursor-rules-and-memory-banks) — Lullabot (listed only, not read in depth).
20. [How I Turned Cursor Into a Self-Learning Agent Civilization](https://medium.com/@ariaxhan/how-i-turned-cursor-into-a-self-learning-agent-civilization-7a149e6f34e8) — Aria Han, Medium (listed only, not read in depth).
21. [How I improved code analysis and output using .cursorrules inspired in image generation AIs](https://forum.cursor.com/t/how-i-improved-code-analysis-and-output-using-cursorrules-inspired-in-image-generation-ais/39300) — Cursor forum (listed only, not read in depth).

## Existing catalog (this repo, for cross-reference)

- `config/skills/ai-agents/README.md` — full ai-agents skill category (~40 skills).
- `config/picks/skills/ai-agents.md` — current top-10 picks.
- `config/picks/skills/matt-pocock.md` — precedent for a cross-cutting (non-category) picks tracker.
