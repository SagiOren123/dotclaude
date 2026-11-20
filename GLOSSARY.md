# dotclaude

A personal Claude Code toolkit: the skills, agents, rules, hooks and plugins installed into `~/.claude`, and the archived ones, removed but kept in git history.

## Language

### The toolkit

**Tool**:
Anything with one row in an `index.md`: a skill, agent, rule, hook, plugin or script.
_Avoid_: asset, item, extension

**Installed**:
A tool that sits in `config/`, which makes it active in every session.
_Avoid_: enabled, active

**Archived**:
A tool deleted from `config/` and kept only in git history, where it can be restored from.
_Avoid_: disabled, removed, shelved

### The software factory

**Software factory**:
The whole setup: the work pipeline that turns an idea into a shipped change, and the toolkit lifecycle that keeps its tools fit.
_Avoid_: factory (unqualified), system

**Work pipeline**:
The ordered stages a piece of work passes through, from the first idea to a shipped change, with the tools that serve each stage.
_Avoid_: pipeline (unqualified), workflow, flow

**Toolkit lifecycle**:
The path a tool itself takes: found upstream, vendored, trialled, installed, measured, archived.
_Avoid_: pipeline (unqualified)

**Stage**:
One part of the work pipeline. Each installed tool belongs to one stage, or to a lane that the flow map draws outside the stages.
_Avoid_: phase, step

**Handoff**:
What one stage or chain passes to the next (an approved plan, a ticked plan, a verified change). The `handoff` skill at stage 8 passes a whole session on instead.
_Avoid_: output, artifact

**Spec**:
What must be true when a change is done: acceptance criteria, each with one Verify command. Approved before any code; committed and unchanged means approved.

**Plan**:
The ordered tasks that build a spec, each naming the criteria it turns green and its skill, in phases that end at a checkpoint.

**Flow map**:
The single view of the work pipeline: the order you run its chains in, the handoffs between them, and the tools at each stage.
_Avoid_: pipeline doc, overview

**Specialist**:
A skill the model may invoke on its own at one stage, carrying knowledge, a harness or an output format the model lacks without it.
_Avoid_: expert, helper

**Chain**:
A skill only you can invoke that runs its steps in a fixed order and checks each one's result before the next, as `grill-with-docs` runs `grilling` then `domain-modeling`. Its steps are specialists, files in its folder, or shared scripts.
_Avoid_: flow, pipeline, workflow, combo

**On call**:
A tool used at a stage only when you or a chain call it: it takes no specialist slot.

**Graft**:
Named rules taken from an outside tool into an existing specialist, instead of adopting the whole tool.
