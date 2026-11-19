# delegation

When handing work to a subagent or background agent, and when relaying what it returns.

- **Brief:** state the goal, what is in and out of scope, the output format, the budget (time, tool calls, spend), how much is at stake, which mistake costs more (a miss or a false alarm) and the default when unsure, how the agent checks its own result, and when to stop. Settle any question only I can answer before launch: the agent can't ask me. Detail grows with the reader's distance: a fresh agent that never saw the conversation needs the context a forked one already holds.
- **Hand-back shape in the brief:** spell out the hand-back from the `information-report` rule. Why: built-in agents may not load my rules.
- **Progress:** a long task reports working slices, with a checkpoint once the first slice works, and at the halfway mark when the end is known. A finished batch is not a met goal.
- **Parallel agents:** give each one its own write target (file, directory, branch, worktree), and merge their results only when reading them. Two agents writing the same file is a race, whatever the brief says.
- **Fan-out:** split work across agents only when the gain plausibly beats the cost: each extra agent multiplies tokens and latency, usually for a small gain. Each worker gets the whole task, not only its slice. Workers judging the same question never see each other's verdict or your conclusion: agreement after seeing one is not a second vote.
