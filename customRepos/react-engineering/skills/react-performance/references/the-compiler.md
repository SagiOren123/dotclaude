# React Compiler

Source: React Compiler v1.0, October 2025 — stable, battle-tested at Meta, and shipping in production
apps. (The compiler has since been ported to Rust for a substantial speedup; the behaviour is the same.)

## What it does

It is a **build-time** tool. It reads your components, works out what actually depends on what, and
inserts memoization for you — at a finer grain than you can write by hand, because it can memoize
**conditionally** and **partially** within a component. `useMemo` can only memoize a whole expression
against a whole dependency array.

The result: you write plain, obvious React, and the output behaves as if it were carefully memoized.

## Turn it on

```bash
npm install --save-dev babel-plugin-react-compiler
```

**Vite:**

```ts
// vite.config.ts
export default defineConfig({
  plugins: [
    react({
      babel: { plugins: [['babel-plugin-react-compiler', {}]] },
    }),
  ],
});
```

Then the ESLint rule, which is how you find code the compiler cannot handle:

```bash
npm install --save-dev eslint-plugin-react-hooks@^6
```

v6 ships flat config by default and includes the compiler-powered rules. Its diagnostics are the compiler
telling you which components it had to skip and why — treat each one as a bug report about your code, not
about the compiler.

## Then delete the manual memoization

This is the step people skip, and it is where the value is.

```tsx
// Before
const filtered = useMemo(() => items.filter(i => i.active), [items]);
const handleClick = useCallback(() => setOpen(true), []);
export default memo(OrderRow);

// After
const filtered = items.filter(i => i.active);
const handleClick = () => setOpen(true);
export default OrderRow;
```

Every hand-written memo is a dependency array, and a dependency array is a thing to get wrong. A missing
dependency is a **stale closure** — a correctness bug — traded for a performance win that was usually
imaginary. Removing them makes the code shorter, more obvious, and *more* correct.

Keep a manual memo only where a profile shows a genuinely expensive computation and the compiler has
bailed out of that component. That is rare, and you will know because the lint rule told you.

## What it refuses to compile

The compiler only optimizes components it can **prove** are safe. When it cannot, it silently skips that
component — leaving it working, just unoptimized. The lint rule tells you where.

The usual causes are all violations of the rules of React, which is the useful part: the compiler is a
conformance checker with a performance reward.

**Mutating props or state:**

```tsx
function List({ items }) {
  items.sort((a, b) => a.price - b.price);   // mutates the caller's array — bails out
  return ...;
}
// Fix: [...items].sort(...)
```

**Mutating a value after it has been used in render:**

```tsx
const style = { color: 'red' };
const el = <div style={style} />;
style.color = 'blue';                        // bails out
```

**Calling hooks conditionally**, or breaking any other rule of hooks.

**Reading a ref during render:**

```tsx
function Component() {
  return <div>{ref.current}</div>;           // refs are not render-safe
}
```

The fix in every case is to obey the rule — which you wanted anyway. A bailout is not "the compiler is
too strict"; it is the compiler declining to preserve a bug.

## Adopting it in an existing codebase

Roll it out per-directory rather than all at once:

```ts
['babel-plugin-react-compiler', { sources: (filename) => filename.includes('src/components') }]
```

Then: fix the lint errors in that directory, confirm it behaves, remove the manual memos, move on. Do not
remove the memos *before* the compiler is on and verified for that code — you would be deleting the only
memoization it has.

## It does not do everything

The compiler removes the need to memoize. It does not:

- shrink your bundle;
- stop you rendering 10,000 rows;
- fix state that lives ten levels above where it is used;
- make a slow API fast;
- fix a context that re-renders half the app because it holds too much.

Those are in `diagnosing.md` and `loading.md`, and they are where the remaining wins actually live.
