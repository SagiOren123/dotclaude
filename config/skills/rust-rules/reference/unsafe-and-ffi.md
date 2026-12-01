# Unsafe and FFI

Sources: the Rustonomicon, the Reference (`behavior-considered-undefined`, `items/external-blocks`, `type-layout`), the Cargo book (`build-scripts`). The Reference wins where they disagree.

## Encapsulation

- **Sound** means no safe caller can cause undefined behaviour, whatever it passes, not only for the inputs today's callers pass.
- An invariant the `unsafe` code relies on (a length, a non-null pointer, an initialised range) lives in a private field of a type in one small module: privacy is the only boundary that holds.
- Wrap each raw `extern` fn in a safe fn that checks its preconditions, and export only the wrapper. A foreign resource gets a wrapper type whose `Drop` frees it.
- Never trust caller-supplied generic code: a user's `Ord`, `Hash`, or closure may be wrong, and the module must stay sound anyway.
- A marker trait that unsafe code trusts (layout, no padding) is an `unsafe trait`, each impl with a `// SAFETY:` comment.

## Panic and leak safety

- Unsafe code that calls caller code (`clone`, `Ord::cmp`, a closure) while its state is transiently invalid stays sound if that call panics or a `?` returns early: set `len` after the loop, or hold a drop guard that restores the invariant.
- `mem::forget` is safe, so a destructor may never run. Soundness never depends on `Drop`; make the state safe up front (a draining `Vec` sets its length to 0 first).

## The C boundary

- Every type that crosses is `#[repr(C)]` (or `#[repr(transparent)]` over a C type). `repr(Rust)` layout is unspecified: never transmute or reinterpret it.
- A C enum arrives as an integer: model it as `c_int` plus `const`s, or a `#[repr(transparent)]` newtype. A Rust enum receiving an out-of-range value is undefined behaviour.
- A panic that reaches an `extern "C"` fn aborts the process, even when the caller wrapped the call in `catch_unwind`. Wrap the body in `std::panic::catch_unwind` inside the exported fn and return an error code; use `"C-unwind"` only when unwinding must cross.
- An opaque C struct is `#[repr(C)] pub struct Foo { _data: (), _marker: PhantomData<(*mut u8, PhantomPinned)> }`, used only behind pointers. A nullable C fn pointer from C is `Option<unsafe extern "C" fn(..)>`; a safe `extern "C" fn` only for a Rust fn you pass to C.
- Strings: `c"…"` literals for constants (`&'static CStr`), `CString` to build one, `CStr::from_ptr` to borrow one. Bound any reference made from a raw pointer by the wrapper fn's signature; an unbounded lifetime outlives the data.
- Free memory with the allocator that made it: C memory with the C library's free fn; a `CString::into_raw` / `Box::into_raw` pointer only by its `from_raw`, inside a Rust fn you export for C to call.
- In `unsafe extern "C" { … }`, mark an item `safe fn` only when the C function is sound for every argument value.
- Prefer `bindgen` / `cbindgen` over hand-written declarations for a real header.
- Build bundled C with the `cc` crate in `build.rs`. Print `cargo::rerun-if-changed=` for each input (without one, any change in the package reruns the script), write only under `OUT_DIR`, and read the target from `CARGO_CFG_TARGET_*`: `cfg!` in a build script describes the host.
- `build.rs` that emits `cargo::rustc-cfg=X` also emits `cargo::rustc-check-cfg=cfg(X)`, or `unexpected_cfgs` fails the Gate. Each `env::var` it reads gets `cargo::rerun-if-env-changed=VAR`; one that embeds a git hash prints `rerun-if-changed` for `.git/HEAD`, `.git/refs`, and `.git/packed-refs`, and falls back when `.git` is absent (a published crate). It overwrites its own outputs (Cargo never cleans `OUT_DIR`) and sets a cfg from `CARGO_CFG_TARGET_*` or a probe of `$RUSTC`, never from the build machine's devices or hardware.

## Memory and layout

- Never create a reference to uninitialised or unaligned data: `MaybeUninit<T>`, `&raw const` / `&raw mut` for a field pointer, `ptr::read_unaligned` for a packed field.
- `&T` to `&mut T` by transmute or cast is always undefined behaviour: shared mutation goes through `UnsafeCell` (or `Cell`, `RefCell`, `Mutex`).
- Never hold `&T` / `&mut T` over a C object's bytes across a call that lets C read or write them: the reference asserts aliasing and initialisation C does not respect. Keep the raw pointer (in a `FooRef<'a>` handle) and reach fields through `&raw` / `ptr::read`; if C writes concurrently, use atomics or `read_volatile` per C's contract.
- Read bytes as a struct through `zerocopy` or `bytemuck` derives, which check size, alignment, and that every bit pattern is valid; never `transmute` or a pointer cast. Untrusted bytes go through `bytemuck::try_from_bytes`/`try_cast_slice`: `cast_slice` panics on a length or alignment mismatch.
- An owning raw pointer is `NonNull<T>` plus `PhantomData<T>`; `unsafe impl Send/Sync` carries the `where T: Send` (or `Sync`) bounds the owned `T` would need, and a `// SAFETY:` comment. Implement `Send`/`Sync` for a foreign handle only where the C library documents that thread-safety; a raw-pointer field already makes the wrapper `!Send + !Sync`. A handle with no raw pointer that must stay on its thread gets a `PhantomData<*const ()>` field for the same effect; `PhantomData<Cell<()>>` gives `Send + !Sync`. Invariance over `T` that keeps `Send`/`Sync`: `PhantomData<fn(T) -> T>`.
- A self-reference into an owned buffer is an index or range, never a pointer or reference: an index survives the owner moving and the buffer reallocating, and needs no `Pin`.

## Test

Run the tests under Miri: `cargo +nightly miri test`. It catches undefined behaviour ordinary tests pass (aliasing, uninitialised reads, out-of-bounds pointer arithmetic). By default it does not run foreign C code: test the Rust side of the boundary with a Rust fake, and mark tests that reach C `#[cfg_attr(miri, ignore)]`. Tests that touch files or the environment need `MIRIFLAGS=-Zmiri-disable-isolation`; always add `-Zmiri-strict-provenance`; add `-Zmiri-many-seeds` for threaded code.

Before Miri, and for code that calls C, which Miri can't run: `cargo +nightly careful test` (a nightly from the last 3 months; the first run needs the `rust-src` component and offers to install it). It rebuilds std with debug assertions and is much faster than Miri; it catches a misaligned or null `ptr::read`/`write` and a `mem::zeroed` the type forbids, and misses much of what Miri finds. Code can test `cfg(careful)`, declared like `cfg(loom)` in [Concurrency](concurrency.md).

For the real C side, also run the tests under AddressSanitizer, with the bundled C built `-fsanitize=address`: `RUSTFLAGS=-Zsanitizer=address RUSTDOCFLAGS=-Zsanitizer=address cargo +nightly test -Zbuild-std --target <host triple>` (Unstable Book, `compiler-flags/sanitizer`). It catches the use-after-free, double free, and out-of-bounds access across the boundary that Miri cannot reach.
