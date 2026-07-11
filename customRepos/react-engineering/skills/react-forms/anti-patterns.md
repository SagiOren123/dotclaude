# Anti-patterns: forms

## The hand-rolled submit state

```tsx
const [isLoading, setIsLoading] = useState(false);
const [error, setError] = useState<string | null>(null);

async function onSubmit(e) {
  e.preventDefault();
  setIsLoading(true);
  try {
    await save(values);
  } catch (err) {
    setError(String(err));
  } finally {
    setIsLoading(false);
  }
}
```

Reimplemented per form, and the double-click is unhandled — click twice quickly and you submit twice,
because `isLoading` has not re-rendered the button yet.

```tsx
const [state, formAction, isPending] = useActionState(save, { error: null });
```

React refuses to re-run an action that is already in flight, so the double-submit is gone too.

## Validation written twice

```tsx
interface FormValues { email?: string; }         // optional
const schema = z.object({ email: z.email() });   // required
```

The type and the rule disagree, and nothing catches it — the type is erased before the rule ever runs.
Write the schema and `z.infer` the type from it.

## Throwing a validation error

```tsx
async function action(prev: State, formData: FormData) {
  const parsed = Schema.parse(Object.fromEntries(formData));   // throws on invalid input
  ...
}
```

The user's typo takes them to an error boundary and destroys everything they typed. `safeParse`, and
**return** the errors so they get the form back with their input intact.

## Errors that are only visual

```tsx
{error && <p className="text-red-500">{error}</p>}
```

No `role="alert"`, so a screen reader never announces it. No `aria-describedby`, so it is not associated
with the input. No `aria-invalid`. And focus is still on the submit button, 400px below.

## `placeholder` as the label

```tsx
<input placeholder="Email" />
```

It disappears the moment they start typing, fails contrast requirements, is not read as the field's name,
and leaves the user unable to check what a field was once it is filled. Use a `<label>`.

## A button that submits when you did not mean it to

```tsx
<form>
  <button onClick={addItem}>Add another</button>     {/* submits the form */}
</form>
```

A `<button>` inside a `<form>` defaults to `type="submit"`. Every non-submit button needs
`type="button"`.

## `value` without `onChange`

```tsx
<input value={order.sku} />        // React: "provide onChange, or use defaultValue"
```

It is read-only, and the user's keystrokes vanish into nothing. If it should not change, that is
`readOnly`. If it is an initial value, that is `defaultValue`.

## `value={undefined}` on first render

```tsx
const [name, setName] = useState<string>();      // undefined
<input value={name} onChange={...} />            // uncontrolled -> controlled warning
```

`useState('')`.

## Index keys in a dynamic field list

```tsx
{fields.map((field, i) => <input key={i} {...register(`items.${i}.sku`)} />)}
```

Remove row 1 and every subsequent row's index shifts — so React reuses the DOM node, and the value the
user typed in row 2 is now displayed in row 1. `key={field.id}`.

## Controlling an input that has no reason to be controlled

```tsx
const [sku, setSku] = useState('');
const [qty, setQty] = useState('');
const [notes, setNotes] = useState('');
// ... eleven more, each re-rendering the whole form on every keystroke
```

Nothing reacts to these as they are typed. They are `<input name="sku" />`, read from `FormData` on
submit.

## Debouncing the input value itself

```tsx
const debouncedSetQuery = useMemo(() => debounce(setQuery, 300), []);
<input value={query} onChange={e => debouncedSetQuery(e.target.value)} />
```

The character the user typed does not appear for 300ms. The input feels broken. Keep the value immediate
and debounce the *search*, not the keystroke.

## Trusting client validation

```tsx
if (!isValid) return;      // and the server accepts whatever it is sent
await api.create(values);
```

Client validation is a courtesy to the user. Anyone can POST directly. The same schema must run on the
server — which is the entire reason to have one schema.
