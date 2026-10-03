---
name: evidence
description: "An answer matters and you need to know which parts to trust."
disable-model-invocation: true
argument-hint: "[input, or omit to use the conversation]"
---

<!-- Source: mirrors the failure-evidence rule; untested as a prompt. -->

I need to know which parts to trust. Tag every claim: **verified** (name the evidence: the file, the command output, the doc), **inferred**, or **guessed**. Don't round a guess up. $ARGUMENTS
