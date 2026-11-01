# Unsafe and FFI

Read before writing an `unsafe` block, an `unsafe fn`, or anything that crosses into C. Sources: the Rustonomicon, the Reference (`behavior-considered-undefined`, `items/external-blocks`, `type-layout`), the Cargo book (`build-scripts`). The Reference wins where they disagree.

## Encapsulation

- **Sound** means no safe caller can cause undefined behaviour, whatever it passes. Every safe fn the module exposes meets that bar for every input, not only the inputs today's callers pass.
- An invariant the `unsafe` code relies on (a length, a non-null pointer, an initialised range) lives in a private field of a type in the same small module. Privacy is the only boundary that holds: any code that can write the field can break the invariant.
- Wrap each raw `extern` fn in a safe Rust fn that checks its preconditions; export only the wrapper. A foreign resource gets a wrapper type whose `Drop` frees it.
- Trust specific dependencies if you must, never caller-supplied generic code: a user's `Ord`, `Hash`, or closure may be wrong, and the module stays sound anyway.

## Panic and leak safety

- Unsafe code that calls caller code (`clone`, `Ord::cmp`, a closure) while its state is transiently invalid stays sound if that call panics: set `len` after the loop, or hold a drop guard that restores the invariant.
- `mem::forget` is safe, so a destructor may never run. Soundness never depends on `Drop` running; set state to safe up front (e.g. a draining `Vec` sets its length to 0 first).

## The C boundary

- Every type that crosses is `#[repr(C)]` (or `#[repr(transparent)]` over a C type). `repr(Rust)` layout is unspecified: never transmute or reinterpret it.
- Spell the ABI: `extern "C"`, never a bare `extern` (deprecated; it warns).
- A C enum arrives as an integer: model it as `c_int` plus `const`s, or a `#[repr(transparent)]` newtype. A Rust enum receiving an out-of-range value is undefined behaviour.
- A panic that reaches an `extern "C"` fn aborts the process, even when the caller wrapped the call in `catch_unwind`. Wrap the body in `std::panic::catch_unwind` inside the exported fn and return an error code; use `"C-unwind"` only when unwinding must cross.
- An opaque C struct is `#[repr(C)] pub struct Foo { _data: (), _marker: PhantomData<(*mut u8, PhantomPinned)> }`, used only behind pointers. A nullable C fn pointer received from C is `Option<unsafe extern "C" fn(..)>`; a safe `extern "C" fn` only for a Rust fn you pass to C.
- Strings: `c"…"` literals for constants (type `&'static CStr`), `CString` to build one, `CStr::from_ptr` to borrow one. Bound any reference made from a raw pointer by the wrapper fn's signature; an unbounded lifetime outlives the data.
- In `unsafe extern "C" { … }`, mark an item `safe fn` only when the C function is sound for every argument value.
- Prefer `bindgen` / `cbindgen` over hand-written declarations for a real header.
- Build bundled C with the `cc` crate in `build.rs`. Print `cargo::rerun-if-changed=` for each input (without one, any change in the package reruns the script), write only under `OUT_DIR`, and read the target from `CARGO_CFG_TARGET_*` variables: `cfg!` in a build script describes the host.

## Memory and layout

- Never create a reference to uninitialised or unaligned data: use `MaybeUninit<T>`, `&raw const` / `&raw mut` for a field pointer, `ptr::read_unaligned` for a packed field.
- `&T` to `&mut T` by transmute or cast is always undefined behaviour.
- An owning raw pointer is `NonNull<T>` plus `PhantomData<T>`; `unsafe impl Send/Sync` carries the same `where T: Send` (or `Sync`) bounds the owned `T` would need, and a `// SAFETY:` comment.

## Test

Run the tests under Miri: `cargo +nightly miri test`. It catches undefined behaviour that passes ordinary tests (aliasing, uninitialised reads, out-of-bounds pointer arithmetic). It does not run foreign C code by default, so test the Rust side of the boundary with a Rust fake.
