---
name: deepen
description: Make a task deeper, not bigger, then rewrite the prompt to ask for that.
disable-model-invocation: true
argument-hint: "[the task or prompt, or omit to use the last request]"
---

<!-- Source: pstack (https://github.com/cursor/plugins/tree/main/pstack) skills/sharpen @ de8ee15, rewritten; untested here. -->

I want a deeper version of this task, not a bigger one. Before rewriting it, answer four questions:

1. What would a top professional in this field do here that I am not asking for?
2. What is the rawest material they would start from, instead of what has already been digested for me?
3. Which specific methods and tools would they use?
4. What, other than you or me, would show the result is right?

Then rewrite my prompt to ask for exactly that. Leave the choices that are mine to make open, and name them.
