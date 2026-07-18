---
name: react-forms
description: Build React forms to a consistent standard — Actions with useActionState for pending and error state, useFormStatus for nested submit buttons, useOptimistic for instant feedback, schema validation with Zod as the single source of truth for both types and rules, uncontrolled inputs by default, and accessible error announcement. Use when asked to build or fix a form, add validation, handle a submit, show pending or error state, add optimistic UI, wire up React Hook Form, or make form errors accessible.
---

# React Forms

Produces forms whose state you did not hand-roll: pending, error, and success come from the Action, the
validation rules and the TypeScript types come from one schema, and every error is announced rather than
merely coloured.

The rules are in `~/gitClones/dotclaude/customRepos/react-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Uncontrolled by default.** Let the DOM hold the value and read it from `FormData` on submit. Reach
   for a controlled input when you must react to *every keystroke* — live validation, a filtered list, a
   counter. `references/inputs.md`.
2. **Submit with an Action.** `<form action={fn}>` — plus `useActionState` for pending and error state.
   This replaces the `onSubmit` + `isLoading` + `try`/`catch` + `setError` quartet that every form used
   to reimplement. `references/actions.md`.
3. **One schema owns validation.** Write the rules once in Zod, infer the TypeScript type from it, and
   validate with the same schema on both sides of the wire. `references/validation.md`.
4. **Announce the errors.** `aria-invalid`, `aria-describedby`, `role="alert"`, and focus the first
   invalid field. A red border communicates nothing to a screen reader.
   `references/validation.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## Actions work in a plain client app

`<form action>`, `useActionState`, `useOptimistic`, and `useFormStatus` are **React 19 features, not
framework features**. The action is any async function. You do not need a server framework to use them,
and they are strictly better than the state triad they replace.

```tsx
const [state, formAction, isPending] = useActionState(submitOrder, { error: null });
```

## References

| File | Covers |
|---|---|
| `references/actions.md` | `<form action>`, `useActionState`, `useFormStatus`, `useOptimistic`, resetting |
| `references/validation.md` | Zod as one source of truth, when to validate, error display, accessibility |
| `references/inputs.md` | Controlled vs uncontrolled, React Hook Form, files, selects, dynamic field lists |

## The three most often broken

**The hand-rolled submit state.** `isLoading`, `error`, `isSuccess`, a `try`/`catch`, and a `finally` —
reimplemented per form, each with its own bug (usually: the pending flag is not reset on the error path,
or a double-click submits twice). `useActionState` returns all three, correctly, and disables the button
for you. `references/actions.md`.

**Validation written twice.** The Zod schema says the email is required; the TypeScript interface says
`email: string`; the server has its own check. Three places, and they drift — the type says one thing
while the runtime enforces another. Write the schema, then `z.infer` the type from it.
`references/validation.md`.

**Errors that only exist visually.** A red border and a message rendered next to the field, with no
`aria-describedby`, no `aria-invalid`, and no focus move. A keyboard user submits, nothing appears to
happen, and the error is 200px above where their focus sits.
`references/validation.md`.

## Verify

```bash
pnpm lint && pnpm tsc --noEmit

grep -rn "onSubmit" src --include=*.tsx                          # each: could this be an Action?
grep -rn "isLoading\|isSubmitting" src --include=*.tsx           # each: useActionState gives you this
grep -rn "interface.*Form\|type.*FormValues" src --include=*.ts* # each: infer it from the schema instead

# Every error message must be wired to its input:
grep -rn -B3 "role=\"alert\"\|{error" src --include=*.tsx | grep -c "aria-describedby"
```

A form is done when: submit state comes from the Action, one schema produces both the types and the
validation, every field has a label, every error is announced and focusable, and the form still works if
the user double-clicks submit.
