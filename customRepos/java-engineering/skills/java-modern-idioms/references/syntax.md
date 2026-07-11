# Syntax that earns its keep

## `var` — local type inference

`var` is for locals only: not fields, not parameters, not return types.

The test is what the reader loses. When the right-hand side already names the type, repeating it is
noise:

```java
var orders = new ArrayList<Order>();                    // good — the type is right there
var entry = Map.entry(id, order);                       // good — nobody wants to write the type
for (var order : orders) { ... }                        // good
```

When the right-hand side does *not* name the type, `var` deletes the one thing the reader needed:

```java
var result = service.process(input);                    // bad — what is result?
var flag = config.get("retry");                         // bad — String? Boolean? Object?
Optional<Order> result = service.process(input);        // good
```

`var` with a diamond is a trap: `var list = new ArrayList<>()` infers `ArrayList<Object>`.

## Text blocks

For any string that contains a newline or a quote:

```java
String query = """
        SELECT o.id, o.total
        FROM orders o
        WHERE o.status = ?
        """;
```

The closing delimiter's indentation sets the left margin — move it right and the block re-indents with
it. `\` at end of line joins lines without a newline; `\s` keeps a trailing space that would otherwise
be stripped.

Text blocks are for readability, not for building strings. Interpolation does not exist in Java; use
`formatted`:

```java
String msg = """
        Order %d failed: %s
        """.formatted(id, reason);
```

Never assemble SQL this way with user input in it — the parameter placeholder stays a placeholder.

## Flexible constructor bodies (JEP 513, final in 25)

Statements are now allowed *before* `super(...)` or `this(...)`, as long as they do not read the
instance under construction. Validation no longer has to happen inside the `super` call:

```java
public class PositiveRange extends Range {
    public PositiveRange(int low, int high) {
        if (low < 0) {
            throw new IllegalArgumentException("low must be >= 0");   // was impossible before Java 25
        }
        super(low, high);
    }
}
```

Before this, the argument had to be validated inside the `super(...)` expression itself — typically via
a static helper — or after the superclass constructor had already run, which meant a partially
constructed object had already escaped to any overridable method the superclass called.

## Enhanced `instanceof`

```java
// then
if (obj instanceof Order) {
    Order order = (Order) obj;      // the cast the compiler already proved
    ...
}

// now
if (obj instanceof Order order) { ... }
```

## Module import declarations (JEP 511, final in 25)

`import module java.base;` pulls in every package the module exports. It is a convenience for scripts
and teaching code. In a production source file, explicit imports still tell the reader where a type
comes from — and an IDE writes them for you. Use it sparingly.

## Switch expressions and arrow labels

The arrow form does not fall through and yields a value:

```java
int days = switch (month) {
    case FEB -> isLeap ? 29 : 28;
    case APR, JUN, SEP, NOV -> 30;
    default -> 31;
};
```

Use `yield` when an arm needs a block:

```java
int days = switch (month) {
    case FEB -> {
        int base = 28;
        yield isLeap ? base + 1 : base;
    }
    default -> 31;
};
```

A colon-form `switch` still falls through, which is a bug source and the reason the arrow form is the
default here. (Over an enum or a sealed type, prefer exhaustiveness over `default` — see
`sealed-and-patterns.md`.)
