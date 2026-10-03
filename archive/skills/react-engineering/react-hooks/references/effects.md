# Effects

## What an effect is for

`useEffect` **synchronizes React with a system outside React**. That is the whole definition, and it is
the test to apply before writing one: *name the outside system*. A WebSocket. `window`. A `<canvas>`. A
non-React chart library. An `IntersectionObserver`.

If the answer is "there isn't one — I'm computing a value" or "I'm responding to a click", the effect is
wrong, and it will cost you an extra render, a stale frame, or an infinite loop.

```tsx
// A real effect: React state <-> a browser API.
useEffect(() => {
  const controller = new AbortController();
  window.addEventListener('resize', onResize, { signal: controller.signal });
  return () => controller.abort();        // cleanup
}, []);
```

(`AbortController` as the cleanup for listeners is worth knowing — one `abort()` removes every listener
registered with that signal.)

## The lifecycle is a synchronization, not a mount

An effect does not "run on mount". It runs **whenever its dependencies change**, and cleans up before
each re-run and on unmount. Thinking in terms of *start syncing / stop syncing* rather than
*mount / unmount* is what makes the dependency array obvious:

```tsx
useEffect(() => {
  const connection = createConnection(serverUrl, roomId);
  connection.connect();
  return () => connection.disconnect();     // stop syncing to the OLD room...
}, [serverUrl, roomId]);                    // ...whenever either changes, then sync to the new one
```

Change `roomId` and React disconnects the old room and connects the new one. You did not write that
transition; you described the synchronized state, and the cleanup made it correct.

## Cleanup is half the API

Every subscription, listener, timer, and observer returns a cleanup. Without one:

- the effect re-runs and now you have **two** subscriptions;
- the component unmounts and the subscription keeps firing, into a component that no longer exists;
- in development, StrictMode mounts, unmounts, and remounts each component — so a missing cleanup shows
  up **immediately** as a doubled listener or two connections.

That double-invoke is not a bug to work around. It is a test: an effect that survives it is an effect
that cleans up properly. Never "fix" it with a `didMount` ref.

```tsx
useEffect(() => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);          // without this, one interval per render, forever
}, []);
```

## The dependency array is not a configuration

It is a **declaration of what the effect reads**. The lint rule computes the truth; you do not get a
vote. Removing a dependency to stop a loop does not stop the loop — it freezes the effect on the first
render's values (a stale closure) and leaves the real cause in place.

The real causes, in order of frequency:

**An object or function recreated every render.**

```tsx
const options = { roomId };                       // new object identity, every render
useEffect(() => connect(options), [options]);     // so the effect re-runs every render
```

Move it inside the effect, so it is not a dependency at all:

```tsx
useEffect(() => {
  const options = { roomId };
  connect(options);
}, [roomId]);                                     // depends on a primitive: stable
```

**An effect that sets the state it depends on.**

```tsx
useEffect(() => { setCount(count + 1); }, [count]);   // a loop, by construction
```

**A function prop from a parent that is a new closure each render.** With the compiler on, the parent's
function is already stabilized. Without it, move the function inside the effect, or lift it out of the
component.

## `useEffectEvent` — non-reactive logic inside a reactive effect (React 19.2, stable)

The genuinely hard case: an effect must *read* a value but must not *re-run* when it changes.

```tsx
useEffect(() => {
  const connection = connect(roomId);
  connection.on('message', () => showNotification(message, theme));   // reads theme
  return () => connection.disconnect();
}, [roomId, theme]);        // reconnects the socket when the user flips to dark mode. Absurd.
```

Removing `theme` from the array is the old, wrong answer: the notification then shows the theme from
whichever render first connected. `useEffectEvent` extracts the non-reactive part — it always sees the
latest props and state, and it is **not** a dependency:

```tsx
const onMessage = useEffectEvent(() => {
  showNotification(message, theme);          // always the current theme
});

useEffect(() => {
  const connection = connect(roomId);
  connection.on('message', onMessage);
  return () => connection.disconnect();
}, [roomId]);                                // only the room is reactive. Correct.
```

Effect Events are only callable from inside effects, and never passed to another component.

## Things that are not effects

**Resetting state when a prop changes** — use a `key`, and let React remount the component:

```tsx
<Profile key={userId} userId={userId} />     // new userId => fresh state, no effect required
```

**Reacting to a user event** — put it in the handler. This effect fires on every unrelated `cart`
change and runs a render late:

```tsx
useEffect(() => { if (cart.length > 0) track('cart_updated', cart); }, [cart]);
```

```tsx
function addToCart(item) {
  setCart([...cart, item]);
  track('item_added', item);        // it happened because they clicked. Say so here.
}
```

**Fetching data** — a caching library. A bare fetch-in-effect has no cache, no dedupe, no retry, and a
race: type fast enough and an older response lands after a newer one, and the UI shows stale results.
If you must, abort:

```tsx
useEffect(() => {
  const controller = new AbortController();
  fetch(url, { signal: controller.signal }).then(/* ... */);
  return () => controller.abort();     // the race, fixed
}, [url]);
```

## `useLayoutEffect`, rarely

It runs synchronously *before* the browser paints, blocking it. That is what you want only when you
must measure the DOM and adjust before the user sees a flash — a tooltip that must not render offscreen.
Everything else is `useEffect`.
