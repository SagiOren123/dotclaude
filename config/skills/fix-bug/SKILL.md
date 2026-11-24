---
name: fix-bug
description: "Fix a bug end to end: diagnose, fix test-first, verify, and keep its lesson."
disable-model-invocation: true
argument-hint: "[the symptom, or omit to use the conversation]"
---

# Fix bug

Three steps. Each starts only when the one before it is done.

## 1. Diagnose and fix

Call the Skill tool with "diagnosing-bugs" and run it through Phase 6.

*Done:* every Phase 6 box is ticked (the commit-message box only when the user wants a commit); the causal chain has no gap, or the user approved the gap; the regression test was seen red before the fix, or the missing seam is written down.

## 2. Verify

Call the Skill tool with "verify". The claim: the original repro no longer reproduces. Baseline: the Phase 1 loop on the tree before the fix, in a detached worktree (`git worktree add --detach <tmp dir> <ref>`) of the commit before the fix. While nothing is committed, use `HEAD` and copy in the uncommitted test files the loop runs, so the baseline fails on the bug and not on a missing file. Remove the worktree when done. Treatment: the fixed working tree.

*Done:* the verdict is VERIFIED. NOT VERIFIED goes back to step 1 with the output; INCONCLUSIVE stops and reports.

## 3. Lesson

Read [capture-lesson.md](capture-lesson.md) and follow it.

*Done:* one lesson held in its form, or one line saying why none qualifies.

## Report

The verdict, the causal chain in one line, the regression test and commits, and where the lesson went.
