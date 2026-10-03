# Inputs

## Uncontrolled by default

The DOM is perfectly good at holding a string. Let it, and read the values on submit:

```tsx
<form action={async (formData: FormData) => {
  const sku = formData.get('sku');       // no state, no onChange, no re-render per keystroke
}}>
  <input name="sku" defaultValue={order.sku} />
</form>
```

An uncontrolled input does not re-render the form on every keystroke, works with password managers and
autofill, and needs no code at all.

Note `defaultValue`, not `value` — `value` without `onChange` makes it read-only.

## Controlled, when you must react to every keystroke

```tsx
const [query, setQuery] = useState('');
<input value={query} onChange={e => setQuery(e.target.value)} />
{results.filter(r => r.includes(query))}          // the UI depends on the value as it is typed
```

Legitimate reasons: live filtering, a character counter, live validation, enabling a button as you type,
or a value that must be formatted as it is entered (a phone number, a card).

If none of those apply, you are paying a re-render per keystroke for nothing.

**Never let `value` be `undefined`:**

```tsx
<input value={user?.name} />              // undefined on the first render:
                                           // "changing an uncontrolled input to be controlled"
<input value={user?.name ?? ''} />        // right
```

## React Hook Form for large forms

Uncontrolled by design (it registers refs), so it does not re-render the form as you type — which is what
makes it fast on a form with fifty fields.

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<OrderForm>({
  resolver: zodResolver(OrderSchema),      // the same schema as the server
  mode: 'onTouched',                       // quiet until touched, live once it has failed
});

<form onSubmit={handleSubmit(onValid)}>
  <input {...register('sku')} aria-invalid={!!errors.sku} />
  {errors.sku && <p role="alert">{errors.sku.message}</p>}
</form>
```

The rule of thumb: a handful of fields, use an Action and `FormData`. Many fields, complex cross-field
rules, dynamic arrays, or a wizard — React Hook Form. Do not run both on the same form.

## Dynamic field lists

Keys matter here for the reason they always do — the array index moves when a row is removed:

```tsx
const { fields, append, remove } = useFieldArray({ control, name: 'items' });

{fields.map((field, i) => (
  <div key={field.id}>                         {/* field.id, NOT i */}
    <input {...register(`items.${i}.sku`)} />
    <button type="button" onClick={() => remove(i)}>Remove</button>
  </div>
))}
```

`field.id` is a stable identity that RHF generates for exactly this. Keying by `i` moves the DOM node —
and the half-typed value in it — onto the wrong row when a row above is deleted.

Also note `type="button"`: **a `<button>` inside a `<form>` submits it by default.** A "Remove" button
without an explicit type submits the form.

## Selects, checkboxes, files

```tsx
<select name="status" defaultValue={order.status}>       {/* not `selected` on the option */}
  <option value="open">Open</option>
</select>

<input type="checkbox" name="expedited" defaultChecked={order.expedited} />
{/* FormData omits an unchecked box entirely — it is absent, not "false" */}

<input type="file" name="avatar" />
{/* Always uncontrolled. React cannot set a file input's value — that would be a security hole. */}
```

The checkbox one bites in validation: `z.coerce.boolean()` on a missing key gives `false`, which is what
you want — but a hand-rolled `formData.get('expedited') === 'false'` never matches, because the key is
not there at all.

## Number inputs

```tsx
<input type="number" name="quantity" />
```

`FormData` gives you the string `"3"`. `type="number"` also permits `"1e5"` and an empty string, and on
some browsers a stray `-`. Coerce and validate — `z.coerce.number().int().positive()` — rather than
trusting the input type. The input type is a keyboard hint, not a guarantee.

## Debounce the expensive reaction, not the input

```tsx
const [query, setQuery] = useState('');            // updates instantly — the input stays responsive
const debounced = useDebouncedValue(query, 300);   // the search only reacts every 300ms

useQuery({ queryKey: ['search', debounced], queryFn: () => search(debounced) });
```

Debouncing the `setState` itself makes the input feel laggy, because the character you typed does not
appear until the timer fires. Keep the value immediate; debounce the *consequence*.
