# Evolving an API without breaking callers

Two different questions, and they have different answers:

- **Source compatible** — code that compiled against the old version still compiles against the new one.
- **Binary compatible** — a class file compiled against the old version still *links and runs* against
  the new one, with no recompile.

A library must preserve both. An internal module recompiled from one source tree only needs the first —
which is exactly why "make it package-private" buys you so much freedom.

## Safe

- **Adding a method to a class.**
- **Adding a `default` method to an interface.** This is what `default` methods are *for*: `Collection`
  gained `stream()` and `removeIf()` without breaking a single implementer.
- **Adding an overload** — source-compatible, but see the ambiguity trap below.
- **Adding a field** (private).
- **Widening a return type?** No — see below. Widening a *parameter* type (`ArrayList` → `List`) is source-
  compatible but **not binary compatible**: the method's signature is part of its descriptor, so the old
  call site links to a method that no longer exists.
- **Adding an enum constant** — unless a `switch` over it is exhaustive with no `default`, in which case
  it is a compile error at every such site. (Which is the point of exhaustive switches, and a fine
  trade: you *want* to be told.)

## Breaking

- **Adding an abstract method to an interface.** Every implementer stops compiling. Use a `default`.
- **Removing or renaming anything public** — including a field, a constructor, or an enum constant.
- **Changing a parameter or return type.** Even `List` → `Collection` on a return breaks binary
  compatibility: the descriptor changed, and old call sites throw `NoSuchMethodError` at link time.
- **Adding a parameter.** Add an overload instead, and delegate.
- **Narrowing visibility**, or adding `final` to a public class or method.
- **Reordering enum constants**, if anything persisted their `ordinal()`. (Nothing should. Persist the
  name.)
- **Adding a component to a record** — it changes the canonical constructor's signature.

## The overload ambiguity trap

Adding an overload is source-compatible until it is not:

```java
// v1
void log(Object message) { }

// v2 — added, innocently
void log(String message) { }

log(null);      // v1: unambiguous. v2: still fine (String is more specific).
```

But this one does bite:

```java
void remove(int index);        // List
void remove(Object element);   // Collection

list.remove(1);                // removes index 1 — not the Integer 1
```

Overloads that differ only by types a caller might reasonably confuse (`int`/`Integer`, `long`/`Long`)
are a defect you inherit forever. Give them different names.

## Deprecate before you remove

```java
/**
 * @deprecated Use {@link #findById(long)}, which returns an Optional rather than null.
 *             Scheduled for removal in 3.0.
 */
@Deprecated(since = "2.4", forRemoval = true)
public Order get(long id) {
    return findById(id).orElse(null);
}
```

`forRemoval = true` upgrades the caller's warning from "there is a better way" to "this is going away",
and the Javadoc must name the replacement — a deprecation that does not say what to use instead just
generates noise that everyone learns to suppress.

Keep the deprecated method working through at least one full release.

## Do not let internals become API by accident

A public class in a package everyone imports *is* your API, whether you meant it or not — Hyrum's Law:
every observable behavior of your system will be depended on by somebody.

Defences, in order of strength:

1. **Package-private.** Free, and total, within a module you compile as one unit.
2. **An `internal` package by convention.** Weak — nothing enforces it — but it sets the expectation.
3. **The module system** (`module-info.java`). `exports com.example.api;` and nothing else. This is the
   only mechanism that actually *prevents* the import.

## Records and evolution

A record's canonical constructor signature is its API. Adding a component breaks every caller.

For a type that may need to grow, either keep it internal, or add an overloaded static factory that
supplies a default for the new component — and accept that the canonical constructor is a promise you
made on day one. This is a reason to think twice before making a record part of a *published library's*
surface, and no reason at all to avoid records inside an application.
