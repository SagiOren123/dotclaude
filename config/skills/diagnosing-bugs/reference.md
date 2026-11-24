# Diagnosing bugs: full rule set

The rules behind the phases in `SKILL.md`, plus clues, phantom bugs, production incidents and postmortems. The loop, minimising, ranked hypotheses, tagged instrumentation, the regression test and the sibling sweep are in `SKILL.md`.

Distilled from Agans, *Debugging: The 9 Indispensable Rules*; Kernighan & Pike, *The Practice of Programming*; Thomas & Hunt, *The Pragmatic Programmer* (20th anniv. ed.); Nygard, *Release It!* (2nd ed.); Beyer et al., *Site Reliability Engineering*. Page-cited evidence: assay `research/2026-10-07-programming-books/digests/`.

## The Nine Rules

Agans's rules, each with the phase it serves.

1. **Understand the system** (before Phase 1)
   - Read the docs for the part you are debugging. The function you assume you understand is the one that bites you.
   - Look details up; memory is not a source.

2. **Make it fail** (Phases 1–2)
   - Start from a known state and write the steps down.
   - Stimulate the failure: automate or amplify the real conditions. Simulating the failure mechanism itself tests your theory, not the bug.
   - Intermittent bug: log every run and compare bad runs with good ones until one sequence always goes with the failure.

3. **Quit thinking and look** (Phases 3–4)
   - Keep looking until the failure you can see has a limited number of possible causes.
   - A guess only focuses the search. Confirm it by seeing the failure before fixing.
   - After adding instrumentation, make it fail again.

4. **Divide and conquer** (Phases 2 and 4)
   - The only rule that actually finds the problem.
   - Know which side of the bug you are on; start from the bad end.
   - Fix known bugs and noise first; leave aesthetics.

5. **Change one thing at a time** (Phases 4–5)
   - A change that did not fix the problem comes out at once.
   - Compare with a good one: diff a good log against a bad one from the same machine.
   - Bisect versions until the failure goes away, then confirm the next version fails.

6. **Keep an audit trail**
   - Write down what you did, in what order, and what happened. Every time.

7. **Check the plug**
   - Distrust assumptions most when they sit at the heart of an unexplainable problem.
   - Are you running the code you think you are? Does the tool work?
   - Make each probe print in every case, saying whether the event occurred or not.

8. **Get a fresh view**
   - Report symptoms, not theories; a theory drags the helper into the same rut.

9. **If you didn't fix it, it ain't fixed** (Phases 5–6)
   - Take the fix out; confirm it is broken. Put the fix back; confirm it is fixed.
   - A bug never just goes away. If it cannot be reproduced, ship instrumentation to catch it in the field.
   - Fix the cause, then the process that let it in.

## Clues

1. Examine the most recent change first. In a production incident, check recent changes and consider reverting them.
2. Read the error message, then the code, before typing. Without understanding you change the wrong thing.
3. Each test case aims at a definitive outcome that confirms or denies one hypothesis. Write trivial programs to test hypotheses.
4. Prove the bad value is really there before chasing it. Suspect your own code before the compiler, library or OS.
5. Coincidence is not cause. A message that is always the last line before a crash may have only a temporal connection to it.
6. Drill through at least two layers of abstraction below where the problem shows. The absence of traffic can be the clue.
7. Under overload, exhausted CPU, memory, threads and caches each look like the root cause.
8. A change that makes the symptom disappear without an explanation is reverted. Rely only on documented behaviour, or record the assumption.

## Phantom Bugs

Before deep work, confirm the bug is real:
1. The build is fresh.
2. The binary that runs is the one you built.
3. The test checks what it claims.
4. A reported bug matches the code it was seen on: compare the report's date with the last release, the main tip and the branch, so you know whether it applies to released, merged-but-unreleased, or in-flight code.

Non-deterministic behaviour means the code uses information that changes each run, such as the time, a random value or uninitialized memory.

## Production Incidents

1. Restore service first; investigation comes second.
2. Collect evidence by pre-built script (thread dumps, snapshots), so collecting does not prolong the outage.
3. Record what witnesses saw separately from what they think.
4. Diff the current configuration against the pre-incident one.
5. Cascades: find the trigger before restarting wedged servers, and canary the restart.
6. Recovery needs far less load than the failure point: drop traffic, let servers heal, then ramp up.

## Postmortem

Write one when a bug reached users, lost data, needed manual intervention, or was found by a person rather than monitoring.

1. Contents: what happened, impact, mitigation, all contributing root causes, follow-up actions.
2. Blameless: assume people acted well on the information they had; ask why that information was incomplete or wrong. Still name concretely what to improve.
3. A postmortem is reviewed, or it does not count. The review asks whether the root cause is deep enough.
4. After a surprising bug, ask: why did the tests miss it, is the same bug elsewhere, why did the fix take long, which assumption was wrong.
5. Study successful changes and near misses too.

## Reporting a Bug Upstream

1. Check it is real and new: reproduce on the latest version.
2. Send a minimal, self-contained repro with versions: the report you would want to receive.

## Review Checklist

Before calling a bug fixed, verify:
- Is the bug real: fresh build, the binary you built, a test that checks what it claims?
- Was the cause seen, not guessed?
- Was one thing changed at a time, with every non-fix backed out?
- Does the failure return when the fix comes out, and go away when it goes back in?
- Is the audit trail written down?
- If it reached users, is a postmortem scheduled?

If any answer is no, the bug is not fixed.
