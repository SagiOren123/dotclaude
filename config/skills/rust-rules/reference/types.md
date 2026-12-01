# Types

From [Types](../SKILL.md#types), for designing or reviewing a type.

- A protocol whose steps must run in order is a typestate: one type per state, each method only on the state where it is valid, each transition taking `self`. Data that exists only in one state lives in that state's type, never in an `Option` unwrapped later; a fallible transition hands back the old state (`Result<S<Next>, (E, S<Prev>)>`). A builder's `build()` exists only once every required field is set, each value held in its state type. A two-state request/response needs none of this.
- A guard, handle, key, or single-use token derives neither `Clone` nor `Copy`: moving it is the guarantee. Moving it proves the step ran at most once, not that it ran: a step that must come after it lives on the later typestate. Its only constructor sits in its own small module, since privacy is per module.
- With a `Drop` impl and `close(self)`, keep the resource in an `Option` field (or `ManuallyDrop`) for `close` to `take()`: E0509 forbids moving fields out of a `Drop` type.
- A computation every field must feed (a rollup, a hash, a serializer) destructures without `..`, so a new field is a compile error.
- Derived `Ord` on an enum follows declaration order: when logic depends on it (`max()` = worst), pin it with a test.
- Back-pointers in an `Rc`/`Arc` graph are `Weak`: a strong cycle is never freed.
- Never hold a `RefCell` `borrow_mut` across a call that may borrow the same cell, or a `borrow` across one that may `borrow_mut` it: it panics. End the borrow (close its scope, or copy the value out) before the call.
- A closure parameter takes the weakest bound: `FnOnce` if called once, `FnMut` if called repeatedly, `Fn` only when called through `&`.
- A compile-time check is `const { assert!(..) }` or a `const` item. A `const fn` called at runtime asserts at runtime, and a check on a generic parameter fires only at `cargo build`/`test`, never `cargo check`.
- File descriptors are `std::os::fd::OwnedFd`/`BorrowedFd<'_>`, never a raw `i32`.
- Derived units (`m/s`, `N·m`): `uom`.
- `trybuild` tests: `TRYBUILD=overwrite cargo test` writes the `.stderr` files; review their diff.
