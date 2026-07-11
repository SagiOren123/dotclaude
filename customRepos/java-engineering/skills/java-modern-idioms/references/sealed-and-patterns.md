# Sealed types and pattern matching

Source: JEP 409 (Sealed Classes, final in 17); JEP 440/441 (Record Patterns, Pattern Matching for
`switch`, final in 21).

Together these give you the one thing an `if`/`else if` chain over `instanceof` can never give you:
**the compiler enforces that you handled every case.**

## Seal the alternatives

```java
public sealed interface Shape permits Circle, Rectangle, Triangle {}

public record Circle(double radius) implements Shape {}
public record Rectangle(double width, double height) implements Shape {}
public record Triangle(double base, double height) implements Shape {}
```

`permits` lists the only types allowed to implement `Shape`. It can be omitted when every permitted
type sits in the same file. Each permitted type must be `final` (a record is), `sealed` itself, or
explicitly `non-sealed` (which reopens it — a deliberate escape hatch, rarely what you want).

## Switch over it exhaustively

```java
double area = switch (shape) {
    case Circle c        -> Math.PI * c.radius() * c.radius();
    case Rectangle r     -> r.width() * r.height();
    case Triangle t      -> t.base() * t.height() / 2;
};
```

No `default`. The switch compiles *because* the compiler can see the three permitted types and check
that all three are covered. Add `case Square` to `permits` and this switch stops compiling — with an
error pointing at exactly the code that must change.

That is the entire value proposition, and a `default` arm throws it away:

```java
// Broken: compiles forever, silently mishandles every variant added after today.
double area = switch (shape) {
    case Circle c    -> Math.PI * c.radius() * c.radius();
    case Rectangle r -> r.width() * r.height();
    default          -> 0;              // Triangle silently becomes 0
};
```

If you genuinely want a catch-all, match the base type — the intent is then visible and greppable:

```java
    case Shape s -> throw new IllegalStateException("unhandled shape: " + s);
```

## Deconstruct with record patterns

A record pattern binds the components directly, so the accessor calls disappear:

```java
double area = switch (shape) {
    case Circle(double r)                -> Math.PI * r * r;
    case Rectangle(double w, double h)   -> w * h;
    case Triangle(double b, double h)    -> b * h / 2;
};
```

They nest, which is where they start to pay for themselves:

```java
sealed interface Payment permits Card, Transfer {}
record Card(Issuer issuer, String last4) implements Payment {}
record Issuer(String name, String country) {}

String describe(Payment p) {
    return switch (p) {
        case Card(Issuer(String name, String country), String last4)
                -> "%s (%s) ending %s".formatted(name, country, last4);
        case Transfer t -> "transfer to " + t.iban();
    };
}
```

## Guards refine a case

`when` adds a condition to a pattern. Order matters: the first matching case wins, so the guarded case
goes *before* the unguarded one it refines.

```java
String describe(Shape shape) {
    return switch (shape) {
        case Circle c when c.radius() > 100 -> "a big circle";
        case Circle c                       -> "a circle";
        case Rectangle(double w, double h) when w == h -> "a square";
        case Rectangle r                    -> "a rectangle";
        case Triangle t                     -> "a triangle";
    };
}
```

A guarded case never counts toward exhaustiveness — the compiler cannot prove `radius() > 100` covers
anything. That is why every guarded case needs an unguarded partner.

## `null` in a switch

A pattern `switch` throws `NullPointerException` on a null selector, exactly like the old one — unless
you say otherwise:

```java
switch (shape) {
    case null           -> "nothing";
    case Circle c       -> "a circle";
    ...
}
```

Handle `null` explicitly, or let it throw. Do not route it into a `default`.

## `instanceof` patterns outside a switch

For a single test, the pattern form removes the cast and scopes the binding:

```java
if (obj instanceof Order order && order.total().signum() > 0) {
    process(order);          // `order` is in scope, already typed
}
```

The binding's scope follows the flow: after `if (!(obj instanceof Order order)) return;`, `order` is
in scope for the *rest of the method* — which makes the early-return guard read well.

## When a sealed hierarchy is the wrong tool

- **The set is open by design.** A plugin interface that third parties implement cannot be sealed.
- **The behavior belongs on the type.** If every branch of the switch is "ask the variant to do the
  thing", make it an interface method and let polymorphism dispatch. Sealed + switch wins when the
  *operation* is the thing that varies and the types are fixed; an interface method wins when the
  *types* vary and the operations are fixed.
