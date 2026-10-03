# Wording reference

A glossary of precise, information-dense vocabulary — reach for it when a swap makes a claim more
measurable or specific. Applies to any writing (PRDs, todos, commit messages, code comments,
CLAUDE.md rules, prompts): filler, hedges, and vague quantifiers show up regardless of whether
the reader is human or an agent.

For established "leading word" vocabulary specifically (compact terms like "vertical slice" that
an agent already has pretrained associations for) when auditing a SKILL.md, see the
`writing-great-skills` skill's own glossary instead — that concept is already covered there in
more depth, scoped to skill-authoring, and isn't duplicated here.

## Precision vocabulary

### Filler & inflated phrases

- **utilize** → use — Latinate padding; adds no meaning over "use"
- **leverage** → use / apply — vague unless literally about mechanical or financial advantage
- **in order to** → to — "in order" adds nothing
- **for the purpose of** → to
- **at this point in time** → now / currently, or omit — three words doing one word's job
- **due to the fact that** → because
- **a large number of** → many, or the exact count if known
- **in the event that** → if
- **with regard to / with respect to** → about, or name the actual subject directly
- **take into consideration** → consider
- **has the ability to / is able to** → can
- **make use of** → use

### Weak verbs (need an object or adverb to mean anything)

- **get / got** → obtain, receive, fetch, retrieve — pick the one that's literally true
- **make** → build, create, produce, cause — pick the one that's literally true
- **do / does** → perform, execute, run, carry out
- **take** → remove, extract, capture, seize
- **give** → provide, grant, assign, deliver
- **go** → move, navigate, proceed, traverse

### Vague hedges & quantifiers (should become a measurable claim)

- **some / several / a few** → the exact count, or the condition that determines it
- **might / could** → the actual condition under which it happens, or "will" if it's certain
- **should** (as an instruction) → "must" if required, "can" if optional — "should" hides which
- **often / usually** → the actual frequency or the trigger condition
- **as needed / as appropriate** → name the condition that triggers it
- **etc.** → the concrete, complete list
- **good / bad / nice** → the specific measurable quality (fast, correct, secure, readable)

### Jargon that obscures instead of clarifying

- **solution** → name the actual thing (script, service, config, workaround)
- **functionality** → feature, behavior, capability
- **performant** → fast, low-latency, low-memory — name the actual metric
- **comprise** → consist of, contain
- **learnings** → findings, lessons, results
- **actionable** → useful, specific, "that you can act on"
- **robust** → name the actual property (retries on failure, validates input, idempotent)
- **desire / desired** → want, need

### Architecture & scale claims (common in tech PRDs)

- **scalable** → name the actual scaling dimension/mechanism ("horizontally scalable via
  stateless workers," "handles 10k concurrent connections")
- **highly available** → name the actual target ("99.9% uptime," "survives single-node failure")
- **fault-tolerant** → name the specific failure mode handled ("retries transient network
  errors," "keeps serving reads if the write path is down")
- **loosely coupled** → name the actual mechanism ("services communicate only via the message
  queue, no direct service-to-service calls")
- **real-time** → name the actual latency bound ("under 200ms end-to-end")
- **low-latency** → name the actual number ("p95 under 100ms")
- **seamless** → drop, or name the integration point that requires no manual step
- **enterprise-grade / production-ready / battle-tested** → name the actual property (has
  monitoring, has automated tests, load-tested to a stated number)
- **cloud-native** → name the actual property (containerized, stateless, horizontally scalable)
- **future-proof** → drop — an unfalsifiable claim about the future
- **flexible / extensible** → name the actual extension point
- **synchronize / sync** → name the actual mechanism (poll every N seconds, push via webhook,
  event-driven update)
- **optimized** → name the actual metric improved and by how much
- **at scale** → name the actual number or order of magnitude
- **secure** (as a bare claim) → name the actual property (encrypted at rest, tenant-isolated,
  rate-limited)
- **multi-tenant isolation** → name the actual isolation mechanism (separate schema per tenant,
  row-level security, separate namespace)
