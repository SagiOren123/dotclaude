# Validation

## One schema, both jobs

Validation rules and TypeScript types describe the same thing. Written separately, they drift — and the
drift is silent, because the type is erased at runtime and the runtime check is invisible to the type
checker.

```tsx
// Two sources of truth. One will be wrong within a month.
interface OrderForm {
  sku: string;
  quantity: number;
  email?: string;          // the type says optional...
}

if (!values.email) throw new Error('Email required');    // ...the runtime says required
```

Write the schema, and *derive* the type from it:

```tsx
import { z } from 'zod';

export const OrderSchema = z.object({
  sku: z.string().min(1, 'SKU is required'),
  quantity: z.coerce.number().int().positive('Quantity must be at least 1'),
  email: z.email('Enter a valid email'),
});

export type OrderForm = z.infer<typeof OrderSchema>;    // the type IS the schema
```

Change the rule and the type changes with it. There is no second place to update, which means there is no
second place to forget.

`z.coerce.number()` matters for forms specifically: `FormData` values are always **strings**, so a plain
`z.number()` fails on `"3"`.

## Validate at the boundary, on both sides

```tsx
const result = OrderSchema.safeParse(Object.fromEntries(formData));

if (!result.success) {
  return { errors: z.flattenError(result.error).fieldErrors };   // field -> messages
}
await api.createOrder(result.data);        // result.data is fully typed and validated
```

`safeParse` returns a result rather than throwing, which is what you want in an Action — a validation
failure is a value to return, not an exception to escalate to an error boundary.

Client validation is a **convenience**, not a control. It gives fast feedback and saves a round trip. It
protects nothing: the request can be sent by anything. **The same schema runs on the server**, which is
the whole reason a shared schema is worth the effort.

## When to validate

| Moment | Validate? |
|---|---|
| On every keystroke | No. Erroring at the second character of an email is hostile. |
| On blur | Yes, for the field just left — the natural moment. |
| On submit | Yes, everything. This is the one that must never be skipped. |
| After a failed submit, on change | Yes — once a field is *known* wrong, live feedback is what the user wants. |

React Hook Form's `mode: 'onTouched'` implements exactly this: quiet until you have engaged with a field,
live once it has failed.

## Errors have to be announced

A red border is invisible to a screen reader, and to a colour-blind user it is a grey border.

```tsx
function Field({ name, label, error }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && <p id={errorId} role="alert">{error}</p>}
    </div>
  );
}
```

Four things doing four jobs:

- `htmlFor`/`id` — the label names the input (a `placeholder` does not).
- `aria-invalid` — the input announces itself as erroneous.
- `aria-describedby` — the message is read *as part of* the input, when focus lands on it.
- `role="alert"` — the message is announced the moment it appears, without waiting for focus.

## Move focus to the first error

Submitting a long form and having nothing visibly happen — because the error is above the fold and focus
stayed on the button — is a failure of the form, not the user.

```tsx
useEffect(() => {
  if (!state.errors) return;
  const first = Object.keys(state.errors)[0];
  document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
}, [state]);
```

Or render a summary at the top of the form, focus *that*, and link each entry to its field. For a long
form, the summary is better — it tells the user how many things are wrong before they start fixing them.

## Error text

Say what to do, not what is wrong:

- "Invalid input" — useless.
- "Email is invalid" — better.
- "Enter an email like name@example.com" — actionable.

And never blame: "You entered an invalid email" is worse than "Enter a valid email".
