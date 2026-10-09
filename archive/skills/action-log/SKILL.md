---
name: action-log
description: Append-only action log for a long task; audit and resume from it. Trial.
disable-model-invocation: true
---

# Action log

1. **Open the log** at the task's start: one file the task owns (for example `<job dir>/actions.log`).
2. **Append, never edit.** After each action that changes state (a file written, a command with side effects, a decision), append one line: time, action, target, result.
3. **Correct by appending.** A wrong entry gets a new line that names and supersedes it.
4. **Resume from the log.** After a context reset, read the log before acting, and continue from its last line.

Done when every state-changing action of the task has its line.
