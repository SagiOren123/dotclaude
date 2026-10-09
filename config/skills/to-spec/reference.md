# To-spec: full rule set

How to fill each section of the spec template in `SKILL.md`: scope, users and stakeholders, stories, success and failure, quality scenarios, ambiguity, and acceptance tests. Slicing the spec into tickets lives in `to-tickets`.

Distilled from Cockburn, *Writing Effective Use Cases*; Cohn, *User Stories Applied*; Jacobson, Spence & Kerr, *Use-Case 2.0*; Bass, Clements & Kazman, *Software Architecture in Practice* (4th ed.). Page-cited evidence: assay `research/2026-10-07-programming-books/digests/`.

## Working Order Rules

1. Work breadth first, low precision first: users and goals, then the main success path, then the failure list, then failure handling. Check each stage against the conversation before starting the next.
2. Get the goal list right before detailing any story; it is the last view of the whole system on one page.
3. Write too little rather than too much. The first draft carries most of the value; rewording stops paying fast.
4. Detail grows with distance. A spec read by a team that can ask questions stays lean; a spec handed to a fresh agent or another team, or covering safety or money, gets more detail.

## Scope Rules

### Design Scope
1. Name the system under design, not "the system". Say what is inside it and what is outside.
2. Keep an in/out list. Any topic someone might doubt goes on the list with an explicit in or out. Two readers often hold opposite assumptions without knowing it.
3. Check scope first and last.

### Out of Scope
1. Each out-of-scope item names the topic and why it is out.
2. A topic that is in doubt and unresolved goes to Open Questions, not to Out of Scope.

## Users and Stakeholders Rules

### Roles
1. Name roles, not "the user". One generic user is a simplification that misses stories.
2. Brainstorm roles, merge overlapping ones, and keep only the roles that can make or break the feature.
3. A role is one kind of person, not a company. System roles only when another system starts a goal.
4. Missing a role costs most: it leaves out a whole section of the requirements. Include time and other non-human triggers.

### Who Speaks for the User
1. A real user beats a proxy. When none is in the conversation, name the proxy and their bias.
2. Common proxy biases: a manager overweights supervision features; a salesperson's top story is the one that cost the last sale; a domain expert knows rules but not workflow; the buyer is not the user; a developer is never the user.
3. One customer voice decides order and conflicts, even when there are many stakeholders.

### Stakeholder Interests
1. The system protects the interests of stakeholders who are not present to defend them.
2. Usually three to five: the primary actor, the owner, a regulator or auditor, whoever must recover from failure.
3. Every system action furthers or protects some stakeholder's interest; every interest is protected on every exit.
4. Logging, bookkeeping and recovery are the most often missed duties. Each usually serves a stakeholder nobody named.

## Story Rules

### Goal Level
1. Write at user-goal level: one person, one sitting, a goal after which they could go to lunch.
2. A story below that level is a step. Raise it by asking "why is the actor doing this?" until the real goal appears.
3. Start from each role's goals, not from a list of features or attributes. Asking how and why someone will use a feature often shows it is not needed.

### Phrasing
1. One role, one user, active voice: "A job seeker can remove her own resumes", not "Job seekers can remove resumes".
2. The value is to a user or a purchaser. A need only developers value is rewritten as its user benefit (a connection pool becomes "fifty users can work on a five-user database license").
3. Intent, not interface. Write what the actor wants and what data passes, not clicks and screens. Test: imagine a completely different interface and keep only what survives.
4. Each step names who acts. "Verify" or "establish" a condition, never "check" it; the failing branch goes to the extensions.
5. No "if" in the main path. The main success scenario is one clean path; branches are extensions.

### Size and Shape
1. A main success scenario has three to nine steps. More than that means UI detail or steps at too low a level.
2. A story is closed: it ends with a goal the user feels they reached. "Manage the ads" never ends; "delete an expired ad" does.
3. A story missing domain knowledge goes to Open Questions. Splitting and sizing stories belong to `to-tickets`.

## Success and Failure Rules

### Two Exits
1. Every story ends in success or failure. Write both end conditions.
2. Success test: every stakeholder, reading the success condition, agrees their interest was served.
3. Failure test: every stakeholder, reading the failure guarantee, agrees their interest was protected (nothing half-written, the user told, the action retryable).
4. Write the failure guarantee before the main path; it often reveals a missing step, such as a log entry or a progress marker.

### Preconditions
1. A precondition is something the system guarantees is already true, never a hope.
2. A usually-true condition is not a precondition; the empty or missing case is handled as normal behaviour.
3. An extension that names a failure of a precondition means one of the two is wrong.

### Failure List
1. List every failure before handling any. Writers who handle each failure as they name it run out of energy and never finish the list.
2. Brainstorm from: bad input or requests from the primary actor; failed validations; a secondary system not answering or failing; the actor doing nothing (timeouts); bad stored data; performance failures.
3. Then reduce: keep failures the system can detect; keep internal failures that reach the outside world; keep any condition that needs action to protect a stakeholder. When in doubt, keep it.
4. How the system reacts to bad internal data is part of the requirements.
5. A caller sees only whether a sub-goal succeeded or failed; many low-level failures roll up into one condition at the caller's level.

### Failure Handling
1. Failure handling is where the business rules hide. Each recovery step forces a policy question nobody raised.
2. Every policy question the conversation did not settle goes to Open Questions with options and a recommendation; it is never decided silently in the spec.
3. A validation discovered in a failure branch belongs in the main path.

## Quality Scenario Rules

1. A quality word ("fast", "secure", "easy", "robust") is meaningless until it names its stimulus. Every system is modifiable for some changes and not for others.
2. Write each one as six parts: source, stimulus, environment, artifact, response, response measure.
3. Environment matters: the fifth failure differs from the first; a change after code freeze differs from one before.
4. The response measure is the test. Replace "never" and adjectives with a rate: "New screens appear within two seconds in 95% of cases".
5. Measure end to end where the user is. "A repeat customer finds a book and completes an order in under 90 seconds" beats a fast query behind a confusing screen.
6. Start from a general scenario for the quality (sources, stimuli, responses) and tailor it; stakeholders adapt a template far more easily than they invent one.
7. Cover the quality nobody mentioned (security, availability, recovery): settle it from the conversation, record its owner if someone else owns it, or put it in Open Questions.
8. Name the tradeoff. Almost every quality costs performance; portability and isolation add indirection.
9. The user signs off on each number; a test checks it in every iteration.

## Ambiguity Rules

1. Settle each vague word with a concrete example and a value: "loyal customer" becomes "three or more past orders"; "exceeds" becomes "by one cent or more".
2. Watch and/or grouping ("address and business phone or mobile phone"), "should", "prominently", "etc.", "and so on".
3. Silence is ambiguous too: a missing requirement and an unwritten one look the same. Unstated behaviour (empty input, concurrent edits, huge input) gets an explicit line.
4. A user's proposed solution is not the requirement. Write the need behind it.
5. Keep the solution, UI and technology out of the requirement until the conversation has decided them; then they go to Implementation Decisions, not the stories.

## Acceptance Test Rules

1. Acceptance criteria record the customer's assumptions, written before code: "What am I assuming about how this works?" and "What can go wrong?"
2. One test for the main path, and at least one per extension, with concrete values and the expected end state from the success or failure condition.
3. Stop adding tests when one no longer clarifies intent; low-level cases belong to unit tests.
4. Include negative and permission cases (a non-administrator cannot delete) and state across time (a price edit does not change placed orders).
5. The acceptance checks come from someone other than the implementer; an author tests what was built, not what was wanted.
6. Talking through the tests often simplifies the design or exposes a missing story; record both.

## Review Checklist

Before publishing the spec, verify:
- Is the system under design named, with an in/out list?
- Is each role named, with who speaks for the end user?
- Does each stakeholder have an interest that every exit protects?
- Is every story at user-goal level, one role, intent not interface?
- Does every story have a success condition, a failure guarantee and a complete failure list?
- Is every quality word a six-part scenario with a measure the user signs?
- Is every vague word settled with a value, or listed in Open Questions?
- Does every extension have at least one acceptance test?
- Is every unsettled policy question in Open Questions, not decided silently?

If any answer is no, fix the spec or move the gap to Open Questions.
