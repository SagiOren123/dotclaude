# Forms

Part of the React deep dive. Siblings: `components.md`, `hooks.md`, `state-and-data.md`, `performance.md`.

**Uncontrolled by default.** Let the DOM hold the value, read it from `FormData` on submit. Reach for
controlled only when you must react to every keystroke — live validation, a filtered list, a character
counter.

**Handle submit through one owned mechanism** — not a scattered `onSubmit` + `isLoading` + `try/catch` +
`setError` that bugs the pending flag on the error path or double-submits on a double-click.

**On React 18.x, that mechanism is your form/data library.** A `useMutation` (TanStack Query) or React
Hook Form's `handleSubmit` gives you the pending flag, the error, and cache invalidation in one place:

```tsx
const { mutate, isPending, error } = useMutation({ mutationFn: submitOrder });
// <form onSubmit={handleSubmit(v => mutate(v))}><button disabled={isPending}>Save</button>{error && <p role="alert">…</p>}</form>
```

**On React 19+, prefer Actions.** `<form action>`, `useActionState`, `useOptimistic`, `useFormStatus`
are **core features, not framework features** — the action is any async function, no server framework
required:

```tsx
const [state, formAction, isPending] = useActionState(submitOrder, { error: null });
// <form action={formAction}><button disabled={isPending}>Save</button>{state.error && <p role="alert">…</p>}</form>
```

`useFormStatus` reads `pending` in a nested submit button with no prop drilling:
`const { pending } = useFormStatus();`. `useOptimistic` gives instant feedback before the action
resolves: `const [optimistic, addOptimistic] = useOptimistic(messages, (s, m) => [...s, m]);`. On 18.x,
optimistic feedback comes from the query cache (`onMutate` in TanStack Query).

**One schema owns validation.** Write rules once in Zod, `z.infer` the TypeScript type from it, validate
with the same schema client-side and server-side. Three independent places (Zod rule, TS interface,
server check) drift silently — the type claims one thing while the runtime enforces another.

**Errors must be announced, not just colored.** `aria-invalid`, `aria-describedby` pointing at the
message, `role="alert"` on the message, and move focus to the first invalid field on submit. A red
border communicates nothing to a screen reader; a keyboard user who submits with an error and sees focus
stay put has no idea anything happened.

**Complex forms (multi-step, dynamic field arrays, cross-field validation)**: use React Hook Form or
TanStack Form. Hand-rolled state management for a form past trivial complexity is a maintenance trap.

Verify: `grep -rn "onSubmit" src` (on 19+, each: could this be an Action?); `grep -rn
"isLoading\|isSubmitting" src` (each: your mutation/`useActionState` already gives you this); `grep -rn
-B3 "role=\"alert\"" src | grep -c "aria-describedby"` (every error needs both).
