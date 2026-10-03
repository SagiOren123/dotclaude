# Static Performance Analysis — Reference

This file is a pattern catalogue.

The skill defines the evidence bar.
This file defines useful code shapes to investigate.

---

# 1. Complexity patterns

| Shape | Risk | Typical cost |
|---|---|---|
| nested input-sized loops | repeated pairwise work | O(n²) |
| loop containing full collection scan | multiplicative scanning | O(n²) |
| loop containing sort | repeated sorting | O(n log n) × N |
| recompute aggregate inside loop | repeated global work | O(n²) or worse |
| repeated filtering of same collection | redundant scans | O(n²) |
| repeated lookup using linear collection | growing search cost | O(n²) |

Do not flag these solely from syntax.

Establish the input relationship first.

---

# 2. N+1 patterns

Strong indicators:

```text
for item in items:
    query(item)
```

```text
for row in rows:
    fetch(row.id)
```

```text
for event in events:
    http.request(...)
```

Especially strong when:

- a batch API already exists
- an `IN` query already exists nearby
- a bulk endpoint exists
- the caller already has all required identifiers

Cost model:

```text
N items
×
remote operation
=
N round trips
```

---

# 3. Repeated computation

Look for:

```text
for item:
    calculateSameThing()
```

or:

```text
for event:
    rebuildAggregate()
```

or:

```text
for iteration:
    sort(allItems)
```

Report only when:

- inputs are unchanged or sufficiently overlapping
- the repeated work is material
- moving/reusing the computation is semantically valid

---

# 4. Data movement

Look for chains such as:

```text
large input
 → clone
 → transform
 → clone
 → serialize
 → deserialize
```

or:

```text
array
 → map
 → filter
 → map
 → reduce
```

Do not automatically classify functional chains as inefficient.

Look for evidence of:

- large collections
- repeated traversal
- large intermediate arrays
- hot execution
- unnecessary materialization

---

# 5. Parsing / serialization

Patterns:

```text
for item:
    JSON.parse(item.payload)
```

```text
serialize(data)
deserialize(data)
```

```text
JSON.stringify(fullObject)
→ extract small portion
```

```text
decode(payload)
→ convert
→ encode
→ send
```

Questions:

```text
Has this already been parsed?
Is the entire structure required?
Can the structured representation be passed directly?
How large is the payload?
How frequently does this execute?
```

---

# 6. Allocation / churn

Patterns:

```text
for item:
    new Object(...)
```

```text
for item:
    [...largeArray]
```

```text
for item:
    {...largeObject}
```

```text
items.map(...).filter(...).map(...)
```

Potential consequences:

```text
allocation rate
→ GC pressure
→ CPU
→ latency
```

Do not report small allocations without a credible frequency/size argument.

---

# 7. I/O

Look for:

```text
loop
  → filesystem
```

```text
loop
  → database
```

```text
loop
  → HTTP
```

```text
request
  → synchronous filesystem access
```

```text
request
  → sequential independent remote calls
```

Potential costs:

```text
latency
throughput
worker occupancy
event-loop blocking
connection utilization
```

---

# 8. Serialization boundaries

Pay special attention to:

```text
process ↔ process
thread ↔ thread
worker ↔ main thread
server ↔ client
service ↔ service
database ↔ application
```

Look for:

- copying
- structured cloning
- serialization
- compression/decompression
- unnecessary full-object transfer
- repeated conversion

The size of the transferred data is critical evidence.

---

# 9. Memory growth

Strong patterns:

```text
global collection += item
```

```text
queue.push(item)
```

with no visible bound/removal.

Also:

```text
cache.set(...)
```

without visible eviction where the key space grows with input.

Other candidates:

- accumulated logs
- retained event handlers
- pending promises/tasks
- retry queues
- buffered payloads

Distinguish intentional bounded caching from unbounded growth.

---

# 10. Backpressure

Look for:

```text
producer
  ↓
unbounded queue
  ↓
slower consumer
```

or:

```text
read everything
→ materialize everything
→ process later
```

Potential costs:

```text
memory growth
latency amplification
GC pressure
OOM
```

Strongest when producer and consumer rates are visibly independent.

---

# 11. Concurrency

Look for:

```text
independent operation A
await A
await B
```

when B does not depend on A.

Also:

```text
lock
  → expensive computation
```

and:

```text
worker pool
  → blocking operation
```

Do not report sequential awaits merely because parallel execution exists.

Establish independence and execution frequency.

---

# 12. Retry amplification

Patterns:

```text
request
→ retry
→ retry
→ retry
```

or:

```text
N items
×
M retries
×
remote operation
```

Look for:

- no bounded retry count
- exponential or multiplicative amplification
- retries inside already multiplicative loops

This can become P0 when resource growth or load amplification is unbounded.

---

# 13. Database patterns

Investigate:

- query inside loops
- repeated identical queries
- fetching unused columns
- loading huge collections only to discard most rows
- repeated aggregation
- pagination implemented through repeated full scans
- application-side joins over large datasets when a repository-supported database join exists

Do not invent indexes.

An index recommendation belongs in `Measure next` unless the query shape and repository evidence make the requirement obvious.

---

# 14. Network patterns

Investigate:

```text
N requests for N objects
```

```text
large payload
→ client receives entire object
→ uses 2 fields
```

```text
sequential independent requests
```

```text
repeated request for identical resource
```

Only report when request frequency, payload size, or dependency structure makes the cost credible.

---

# 15. UI / rendering patterns

Relevant surfaces:

```text
render
per-frame
per-event
scroll
resize
animation
interaction
```

Investigate:

- full-tree work on frequent events
- repeated layout/measurement
- large collection transforms during render
- repeated serialization
- per-frame allocations
- unbounded event handlers
- expensive work triggered by high-frequency events

Framework-specific advice should be delegated to framework-specific performance skills.

---

# 16. CLI / batch patterns

Investigate:

- loading entire large input when streaming is possible
- repeated parsing
- repeated filesystem scans
- O(n²) transformations
- unnecessary intermediate files
- serial processing of independent records
- unbounded result accumulation

CLI startup-only work is normally not a finding unless startup latency is explicitly relevant.

---

# 17. Useful equations

Use simple models when possible.

### Repeated work

```text
total cost ≈ executions × cost per execution
```

### N+1

```text
cost ≈ N × remote latency
```

### Nested work

```text
cost ≈ N × M
```

### Repeated sorting

```text
cost ≈ K × N log N
```

### Allocation

```text
allocation rate ≈ frequency × bytes allocated per execution
```

### Data transfer

```text
transfer cost ≈ payload size × frequency
```

### Retry amplification

```text
work ≈ base work × retry multiplier
```

These are reasoning tools, not measured performance numbers.

---

# 18. Anti-patterns

Never report solely because:

```text
"Map is faster than Array."
```

```text
"This could be memoized."
```

```text
"This creates an object."
```

```text
"This function is called a lot."
```

```text
"This uses async/await."
```

```text
"This uses recursion."
```

```text
"This is O(n)."
```

```text
"There is a cache missing."
```

```text
"This library is faster."
```

```text
"This abstraction adds overhead."
```

Each requires workload-specific evidence.

---

# 19. Preferred language

Prefer:

```text
"The handler performs one database query per input record."
```

over:

```text
"This is inefficient."
```

Prefer:

```text
"The operation scans the same N-element collection for each of N
records, producing O(N²) work."
```

over:

```text
"This is slow."
```

Prefer:

```text
"Static analysis establishes the repeated serialization but cannot
establish whether it dominates request latency; measure allocation
and CPU time before changing it."
```

over:

```text
"Serialization should be optimized."
```

---

# 20. Evidence hierarchy

When several candidates exist, prioritize:

1. Unbounded resource growth
2. Blocking shared execution resources
3. Multiplicative remote work
4. Clearly superlinear algorithms
5. Large unnecessary data movement
6. Repeated expensive computation
7. Material allocation / parsing churn
8. Everything else

Do not manufacture lower-level findings merely to fill the report.