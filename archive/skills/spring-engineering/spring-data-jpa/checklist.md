# JPA Checklist

## Mapping

- [ ] Entities are classes with a `protected` no-arg constructor — not records
- [ ] Every `@ManyToOne` / `@OneToOne` has `fetch = FetchType.LAZY`
- [ ] `@OneToMany` / `@ManyToMany` left lazy
- [ ] No association made `EAGER` to work around a `LazyInitializationException`
- [ ] `@Id` is a database-generated surrogate key, not a business field
- [ ] `@Enumerated(EnumType.STRING)` — never `ORDINAL`
- [ ] `hashCode` not based on the generated `id`; `equals` null-safe (or not overridden)
- [ ] `@Version` present where concurrent updates are possible
- [ ] Audit timestamps via `@CreatedDate`/`@LastModifiedDate`, not set by hand

## Queries & N+1

- [ ] List-then-navigate paths use a fetch join or `@EntityGraph`
- [ ] No `join fetch` of a collection combined with pagination (in-memory paging)
- [ ] At most one collection fetch-joined per query (no cartesian product)
- [ ] `@BatchSize` on collections that cannot be fetch-joined
- [ ] Read-only, few-column use cases use a DTO/interface projection, not a full entity
- [ ] Query count asserted in a `@DataJpaTest` for hot paths (`generate_statistics`)

## Transactions

- [ ] `@Transactional` on the service method, not the controller or repository
- [ ] Read paths are `@Transactional(readOnly = true)`
- [ ] Entity → DTO mapping happens inside the transaction
- [ ] Propagation left at `REQUIRED` unless a specific reason is documented
- [ ] No `@Transactional` relied on via self-invocation (same-bean internal call)
- [ ] `rollbackFor` set where a checked exception must roll back
- [ ] No entity type in any controller method signature
