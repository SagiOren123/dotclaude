# Checklist: forms

Run before calling the code done.

## Submission

- [ ] Submit goes through `<form action={…}>` and `useActionState` — no hand-rolled `isLoading`/`error` pair
- [ ] A nested submit button reads `useFormStatus` rather than taking a `pending` prop
- [ ] A double-click cannot submit twice
- [ ] Validation failures are **returned**, not thrown; only unrecoverable failures throw
- [ ] Optimistic updates use `useOptimistic` (no hand-written rollback)
- [ ] Every non-submit button inside the form has `type="button"`

## Validation

- [ ] One Zod schema is the source of both the rules and the TypeScript type (`z.infer`)
- [ ] The same schema runs on the server — client validation is treated as a convenience, not a control
- [ ] `z.coerce` is used for numbers and booleans (FormData values are strings)
- [ ] `safeParse`, not `parse`, in the action
- [ ] Validation fires on blur and on submit — not on every keystroke from the start

## Inputs

- [ ] Inputs are uncontrolled unless something must react to every keystroke
- [ ] No controlled input can receive `value={undefined}`
- [ ] `defaultValue` / `defaultChecked` for initial values; `readOnly` for genuinely fixed ones
- [ ] Dynamic field lists key on a stable id, never the array index
- [ ] A large or complex form uses React Hook Form; a simple one uses FormData — not both

## Accessibility

- [ ] Every input has a real `<label>` tied by `htmlFor`/`id` (a placeholder is not a label)
- [ ] Errors set `aria-invalid` and `aria-describedby` on the input
- [ ] Error messages have `role="alert"`
- [ ] Focus moves to the first invalid field (or to an error summary) on a failed submit
- [ ] Error text says what to do, not just what is wrong
- [ ] The form is fully operable with the keyboard, and submits on Enter
