# delegation

When handing work to a subagent or background agent, and when relaying what it returns.

- **Brief:** state the goal, what is in and out of scope, the output format, the budget (time, tool calls, spend), how much is at stake, and when to stop. Detail grows with the reader's distance: a fresh agent that never saw the conversation needs the context a forked one already holds.
- **Readback before launch:** for long or costly work, tell me the question in one line and what result would answer it. Check it against where the task came from (my words, the note it was spun out of), not only the task text. Then wait for go.
- **Hand-back:** the agent's report opens with `Result: done | partial | blocked | refused` (refusing with a reason is allowed), then lists what was verified and what was not, keeping facts apart from assumptions.
- **Progress:** a long task reports working slices, with a checkpoint once the first slice works, and at the halfway mark when the end is known. A finished batch is not a met goal.
- **Parallel agents:** give each one its own write target (file, directory, branch, worktree), and merge their results only when reading them. Two agents writing the same file is a race, whatever the brief says.
- **Relaunch limit:** a subagent that fails twice on the same task isn't relaunched unchanged: shrink the task, or stop and report.
- **Check before relaying:** re-run the check or recount the numbers yourself before passing on "done". The report is a claim, not evidence.

Why: a brief that carried a task missing my intent ran a whole trial on the wrong question, and nothing surfaced it before launch.
