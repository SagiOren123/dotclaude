# Anti-patterns

Each passes a two-row test. Each is a production incident at scale.

## `@ManyToOne` left EAGER

```java
@ManyToOne                          // defaults to EAGER
private Customer customer;
```

Every query that loads an `Order` now also loads its `Customer`, even a report that never reads the
customer. Multiply across associations and a single `findAll` drags half the schema into memory. Set
`fetch = FetchType.LAZY` on every `@ManyToOne` and `@OneToOne`.

## N+1 by lazy iteration

```java
orders.forEach(o -> total = total.add(o.getCustomer().discount()));   // 1 + N selects
```

Correct-looking loop, 101 queries for 100 orders. Fetch-join the association in the query
(`join fetch o.customer`) or add an `@EntityGraph`. Do not make the field eager.

## Returning the entity from a service

```java
@Transactional(readOnly = true)
public Order get(long id) { return repo.findById(id).orElseThrow(); }
```

The session closes on return. When the controller or Jackson touches a lazy field,
`LazyInitializationException` — or a fresh N+1 if an `OpenSessionInView` filter is masking it (turn
that off). Return a DTO mapped inside the method.

## `hashCode` on a generated id

```java
@Override public int hashCode() { return Objects.hash(id); }   // id is null until persisted
```

Add a transient entity to a `HashSet`, persist it, and its `hashCode` changes — the set can no longer
find it. Base `hashCode` on a constant or an immutable natural key; never on the generated `id`.

## `@Enumerated` default (ORDINAL)

```java
@Enumerated                         // defaults to ORDINAL — stores 0,1,2…
private OrderStatus status;
```

Insert a new constant anywhere but the end of the enum and every stored row now means a different
status. Always `@Enumerated(EnumType.STRING)`.

## `join fetch` a collection with `Pageable`

```java
@Query("select o from Order o join fetch o.items")
Page<Order> findAll(Pageable pageable);   // HHH000104: paging in memory
```

Hibernate cannot push `limit` into SQL alongside a collection fetch, so it loads the whole table and
paginates in memory. Page the root IDs first, then load collections for the page — or use `@BatchSize`.

## `@Transactional` via self-invocation

```java
public void process(long id) { doWork(id); }     // internal call
@Transactional void doWork(long id) { ... }       // annotation does nothing here
```

The proxy is bypassed on a same-bean call, so `doWork` runs with no transaction and no rollback. Move
the annotation to the entry point, or extract `doWork` into another bean.

## Checked exception that silently commits

```java
@Transactional
public void importFile(Path p) throws IOException {   // IOException does NOT roll back by default
    repo.save(parse(p));
    write(p);                                          // throws IOException after the save
}
```

The save commits even though the method threw. Spring rolls back on unchecked exceptions only. Add
`@Transactional(rollbackFor = IOException.class)`, or throw an unchecked exception.
