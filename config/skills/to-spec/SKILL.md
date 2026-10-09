---
name: to-spec
description: "Turn the current conversation into a spec and publish it to the project issue tracker: no interview, just synthesis of what you've already discussed."
disable-model-invocation: true
---

This skill takes the current conversation context and codebase understanding and produces a spec. Do NOT interview the user; just synthesize what you already know.

The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`.

Before step 3, read [reference.md](reference.md): how to fill each template section, and the checklist to run before publishing.

## Process

1. Explore the repo to understand the current state of the codebase, if you haven't already. Use the project's domain glossary vocabulary throughout the spec, and respect any ADRs in the area you're touching.

2. Sketch out the seams at which you're going to test the feature. Existing seams should be preferred to new ones. Use the highest seam possible. If new seams are needed, propose them at the highest point you can. The fewer seams across the codebase, the better - the ideal number is one.

Check with the user that these seams match their expectations.

3. Lint for ambiguity: list every vague word in the conversation ("fast", "robust", "simple", "etc.", "and so on") and settle each from what was said. A quality word becomes a scenario in Quality Scenarios. A word you cannot settle, and every policy decision (what the system should do when a business rule is unclear), goes to Open Questions for the user.

4. Write the spec using the template below, then publish it to the project issue tracker. Apply the `ready-for-agent` triage label - no need for additional triage. If Open Questions is non-empty, skip the label instead and tell the user to settle those questions first (for example with `/grilling`).

<spec-template>

## Problem Statement

The problem that the user is facing, from the user's perspective.

## Users and Stakeholders

The end user, and who speaks for them when they are not in the conversation. Each other stakeholder and the interest the system must protect for them.

## Solution

The solution to the problem, from the user's perspective.

## User Stories

A LONG, numbered list of user stories. Each user story should be in the format of:

1. As an <actor>, I want a <feature>, so that <benefit>

<user-story-example>
1. As a mobile bank customer, I want to see balance on my accounts, so that I can make better informed decisions about my spending
</user-story-example>

This list of user stories should be extremely extensive and cover all aspects of the feature.

## Success and Failure

- Success end condition: what is true when the feature worked.
- Failure end condition: what the system still guarantees when it did not (nothing half-written, the user told, a retry possible).
- Extensions: for each user story with a failure path, the ways it can fail or branch (invalid input, a dependency down, a timeout, a duplicate request), each with the expected behaviour. List failures before deciding how to handle them.
- Unstated behaviour: what the system does in the cases nobody mentioned (empty input, concurrent edits, very large input).

## Quality Scenarios

Each quality word as a measurable scenario: source, stimulus, environment, artifact, response, response measure. Example: "100 concurrent users (source, stimulus) on a normal day (environment) see search results (response) from the search service (artifact) within 300 ms at p95 (measure)." The user signs off on the number; a test checks it.

## Implementation Decisions

A list of implementation decisions that were made. This can include:

- The modules that will be built/modified
- The interfaces of those modules that will be modified
- Technical clarifications from the developer
- Architectural decisions
- Schema changes
- API contracts
- Specific interactions

Do NOT include specific file paths or code snippets. They may end up being outdated very quickly.

Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), inline it within the relevant decision and note briefly that it came from a prototype. Trim to the decision-rich parts, not a working demo, just the important bits.

## Testing Decisions

A list of testing decisions that were made. Include:

- A description of what makes a good test (only test external behavior, not implementation details)
- Which modules will be tested
- Prior art for the tests (i.e. similar types of tests in the codebase)

## Open Questions

Policy decisions and vague words the conversation did not settle, each with the options and a recommended answer.

## Out of Scope

A description of the things that are out of scope for this spec.

## Further Notes

Any further notes about the feature.

</spec-template>
