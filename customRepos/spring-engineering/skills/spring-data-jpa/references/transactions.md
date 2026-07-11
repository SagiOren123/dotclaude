# Transactions

Source: Spring Framework reference — Transaction Management
(docs.spring.io/spring-framework/reference/data-access/transaction.html).

## The boundary is the service method

```java
@Service
class OrderService {

    @Transactional(readOnly = true)
    public OrderDto findById(long id) {
        Order order = repository.findById(id).orElseThrow(() -> new OrderNotFoundException(id));
        return OrderDto.from(order);           // map INSIDE the transaction — session still open
    }

    @Transactional
    public OrderDto create(CreateOrderRequest request) {
        Order saved = repository.save(new Order(request.sku(), request.quantity()));
        return OrderDto.from(saved);
    }
}
```

- **Not on the controller** — the web layer should not own a database transaction; it would keep the
  session open across serialization.
- **Not on the repository** — Spring Data gives each repository call its own transaction, so putting
  the boundary there makes a multi-step service method run as several transactions, losing atomicity.
- **On the service**, where one business operation = one transaction.

## `readOnly = true` on read paths

It is not just documentation. It lets Hibernate skip dirty-checking (no snapshot, no flush) and lets
the driver/route hint a read replica. Every query-only service method gets it.

## Map to a DTO before the transaction ends

The transaction — and the Hibernate session — ends when the `@Transactional` method returns. A lazy
association touched after that throws `LazyInitializationException`. So the entity → DTO mapping must
happen *inside* the method, which is exactly why the service returns `OrderDto`, never `Order`.

## Propagation: default is `REQUIRED`

- `REQUIRED` (default) — join the caller's transaction, or start one. This is right almost always.
- `REQUIRES_NEW` — suspend the caller's transaction and run in a new one. Use only when the inner work
  must commit or roll back **independently** (e.g. writing an audit row that survives the outer
  rollback). It takes a second connection — do not sprinkle it.
- `NESTED`, `MANDATORY`, `SUPPORTS`, `NEVER` — rare; reach for one only with a specific reason.

## Two traps

**Self-invocation bypasses the proxy.** `@Transactional` works through a proxy around the bean. A method
calling another `@Transactional` method on `this` calls the raw object — the annotation on the inner
method does **nothing**.

```java
@Service
class OrderService {
    public void process(long id) {
        doWork(id);                 // internal call — the proxy is not involved
    }
    @Transactional
    void doWork(long id) { ... }    // NOT transactional when called from process()
}
```

Put `@Transactional` on the public entry point, or split the inner method into another bean.

**Rollback only on unchecked exceptions by default.** Spring rolls back on `RuntimeException` and
`Error`, **not** on checked exceptions. A method that throws a checked `IOException` commits the
transaction. If a checked exception must roll back, say so:
`@Transactional(rollbackFor = IOException.class)`.
