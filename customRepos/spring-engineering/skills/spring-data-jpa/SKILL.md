---
name: spring-data-jpa
description: Write Spring Data JPA entities, repositories, and queries to a consistent standard — lazy associations by default, N+1 prevention with fetch joins and entity graphs, DTO projections instead of leaking entities, transaction boundaries on the service layer, and correct propagation. Use when asked to write or change a JPA entity, a repository, a query, a mapping, a database transaction, or when diagnosing N+1 selects, LazyInitializationException, or slow queries.
---

# Spring Data JPA

Produces a persistence layer that does not surprise you in production: associations are lazy, the
query you wrote is the query that runs, transactions wrap the service method, and entities never
escape to the web layer.

The rules are in `~/gitClones/dotclaude/customRepos/spring-engineering/CLAUDE.md`. This skill is how to apply them to persistence.

## Start here

1. **Every association is `LAZY`.** `@ManyToOne` defaults to `EAGER` — override it. `@OneToMany` is
   already lazy; keep it so. See `references/entity-mapping.md`.
2. **Fetch what a use case needs, explicitly.** A fetch join or an `@EntityGraph` on the query, not
   eager mapping on the entity. This is how you kill N+1 without loading the world everywhere else.
3. **`@Transactional` on the service method**, never the repository or controller. Reads are
   `readOnly = true`.
4. **Map to a DTO inside the transaction.** A lazy proxy that reaches Jackson throws or N+1s.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## References

| File | Covers |
|---|---|
| `references/entity-mapping.md` | Entity conventions, `equals`/`hashCode`, IDs, `@ManyToOne` fetch, enums, auditing |
| `references/n-plus-one.md` | How N+1 happens, fetch joins, `@EntityGraph`, DTO projections, `@BatchSize` |
| `references/transactions.md` | Boundary placement, `readOnly`, propagation, the self-invocation trap, rollback rules |

## The three most often broken

**`@ManyToOne` left `EAGER`.** It is the one association JPA fetches eagerly by default, and it silently
joins (or extra-selects) the parent on every load — including in queries that never touch it. Set
`fetch = FetchType.LAZY` on every `@ManyToOne` and `@OneToOne`. `references/entity-mapping.md`.

**N+1 from lazy iteration.** Load 100 orders, loop and touch `order.getCustomer()`, and Hibernate runs
1 + 100 selects. The lazy default is correct; the fix is to *fetch join* in the query that needs the
association, not to make the field eager. `references/n-plus-one.md`.

**Entity returned from the service.** The transaction closes at the service boundary; any lazy field
the controller or Jackson touches afterward throws `LazyInitializationException`, or triggers more
selects. Map to a DTO `record` while the session is open. `references/transactions.md`.

## Verify

```bash
# make Hibernate show the SQL it actually runs, then count it
# application-test.yml: spring.jpa.properties.hibernate.generate_statistics: true
./mvnw -q test
# fail the build when a query fan-outs: assert the statement count in a @DataJpaTest
# (see spring-testing) — a loop that N+1s shows up as 101 selects, not 2
```

Persistence is done when: no association is `EAGER`, every list-then-navigate path has a fetch join or
graph, transactions sit on the service, and no entity type appears in a controller signature.
