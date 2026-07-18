# Class design

## Minimize what you promise

Every `public` member is a commitment you cannot walk back without breaking someone. Start at the
narrowest visibility that compiles and widen only when a real caller needs it.

| Modifier | Means |
|---|---|
| `private` | The default for everything. |
| package-private (no modifier) | Visible to collaborators in the same package. Excellent for a class's helpers — and for the things a test in the same package needs to see. |
| `protected` | Part of your *subclassing* contract, forever. Almost always a mistake. |
| `public` | Part of your API, forever. |

A field is `private` — always. A `public` field cannot be validated, cannot be made lazy, cannot be
logged, and cannot be removed.

## Immutable by default

```java
public final class Money {
    private final BigDecimal amount;
    private final Currency currency;

    private Money(BigDecimal amount, Currency currency) {
        this.amount = Objects.requireNonNull(amount);
        this.currency = Objects.requireNonNull(currency);
    }

    public static Money of(BigDecimal amount, Currency currency) {
        return new Money(amount, currency);
    }

    public Money plus(Money other) {
        requireSameCurrency(other);
        return new Money(amount.add(other.amount), currency);   // a new value, not a mutation
    }
}
```

An immutable object is thread-safe with no effort, safe to cache, safe to share, and safe as a map key.
It cannot be observed half-constructed and it has no invalid intermediate state.

The recipe: `final` class, `final` private fields, no setters, all state at construction, defensive
copies of any mutable component in and out, and every "change" returning a new instance.

Most of the time in modern Java, the recipe is one word: **make it a `record`** (see
`../~/gitClones/dotclaude/customRepos/java-engineering/skills/java-modern-idioms/references/records.md`). Write the class by hand only when you need hidden
state, a non-component-based `equals`, or lazy computation.

## Static factories over constructors

```java
public static Money zero(Currency currency)  { ... }
public static Money of(BigDecimal amount, Currency currency) { ... }
public static Optional<Money> parse(String text) { ... }
```

Four things a constructor cannot do:

1. **Have a name.** `Range.atLeast(3)` versus `new Range(3, Integer.MAX_VALUE)`.
2. **Not create an object.** Return a cached instance, an interned one, or `Optional.empty()`.
3. **Return a subtype.** `List.of()` returns a different implementation for 0, 1, 2, and n elements —
   callers neither know nor care.
4. **Coexist with a same-shaped sibling.** Two constructors both taking `(String, String)` cannot exist;
   `fromJson` and `fromXml` can.

## Builders, when the parameter list gets long

A telescoping set of constructors — `(a)`, `(a, b)`, `(a, b, c)` — becomes unreadable at the call site:
`new Order(1, "SKU", 3, null, null, true)` tells the reader nothing about what those nulls are.

```java
Order order = Order.builder()
        .sku("SKU-1")
        .quantity(3)
        .expedited(true)
        .build();                 // build() validates: required fields present, invariants hold
```

Validate in `build()`, not in each setter — that is the only point where the object is complete enough
to check. And a builder is worth it at roughly four-plus optional parameters; below that it is
ceremony, and a static factory or a record is clearer.

## Composition over inheritance

Inheritance couples you to a superclass's *implementation*, not just its interface. The classic failure:

```java
public class CountingList<E> extends ArrayList<E> {
    private int added;

    @Override
    public boolean add(E e) { added++; return super.add(e); }

    @Override
    public boolean addAll(Collection<? extends E> c) {
        added += c.size();
        return super.addAll(c);           // ArrayList.addAll calls add() internally: every element counted twice
    }
}
```

The bug is invisible in this file. It lives in `ArrayList`'s undocumented decision to implement `addAll`
in terms of `add` — a decision it can change in any release.

Compose instead: hold the list, delegate, and count once. You are then coupled only to `List`'s public
contract, which is a promise, rather than to `ArrayList`'s internals, which are not.

Design for inheritance deliberately or forbid it: make the class `final`, or document precisely which
methods call which (that is what `@implSpec` is for). A class that is neither is a trap for whoever
extends it.

## Keep interfaces small

An interface with one method is a lambda. An interface with fifteen is a burden on every implementer,
and it means fifteen methods your fakes must stub.

Split by *client*: if callers use methods 1–3 and never 4–15, that is two interfaces. Prefer several
narrow interfaces over one broad one — an implementer can always implement both.

`default` methods let you add a method to an interface without breaking implementers. That makes them a
tool for *evolution* (see `evolution.md`), not a licence to pile on convenience methods.

## Accept the most general type, return the most specific

```java
void process(Collection<Order> orders)         // accept: works for List, Set, anything
List<Order> findAll()                          // return: callers get ordering and indexing
```

Accepting a broad type serves your callers. Returning a specific one serves them too — but only commit
to what you are prepared to keep promising. `List` is a fine promise; `ArrayList` is one you will regret.
