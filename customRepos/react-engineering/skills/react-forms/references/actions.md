# Actions

## The state you no longer write

Every form used to grow the same four pieces of state and the same submit handler:

```tsx
const [isLoading, setIsLoading] = useState(false);
const [error, setError] = useState<string | null>(null);

async function onSubmit(e: React.FormEvent) {
  e.preventDefault();
  setIsLoading(true);
  setError(null);
  try {
    await createOrder(values);
  } catch (err) {
    setError(String(err));
  } finally {
    setIsLoading(false);      // and the bug is always here, or in the double-click you did not block
  }
}
```

`useActionState` is that, correctly, in one line:

```tsx
'use client';
import { useActionState } from 'react';

type State = { error: string | null };

async function createOrder(prev: State, formData: FormData): Promise<State> {
  const result = OrderSchema.safeParse(Object.fromEntries(formData));
  if (!result.success) {
    return { error: 'Check the highlighted fields' };     // returned, not thrown
  }
  await api.createOrder(result.data);
  return { error: null };
}

export function NewOrderForm() {
  const [state, formAction, isPending] = useActionState(createOrder, { error: null });

  return (
    <form action={formAction}>
      <label htmlFor="sku">SKU</label>
      <input id="sku" name="sku" required />

      {state.error && <p role="alert">{state.error}</p>}

      <button disabled={isPending}>{isPending ? 'Saving…' : 'Save'}</button>
    </form>
  );
}
```

The action's signature is `(previousState, formData) => nextState`. React tracks `isPending` across the
async call, and — the part that quietly fixes a real bug — **it will not run the action again while one
is in flight**, so the classic double-click double-submit is handled.

## Return errors, throw exceptions

The distinction is worth being deliberate about:

- **Return** an error for anything the user can fix — a failed validation, a taken username. They get the
  form back, with their input intact and a message.
- **Throw** for something they cannot — the server is down, they are not authorized. That reaches the
  nearest error boundary.

A thrown validation error means the user loses what they typed to an error screen. That is almost never
what you want.

## `useFormStatus` for a nested submit button

A shared `<SubmitButton>` should not need the pending state passed down to it:

```tsx
'use client';
import { useFormStatus } from 'react-dom';

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();          // reads the <form> above it in the tree
  return <button disabled={pending}>{pending ? 'Saving…' : children}</button>;
}
```

The catch that everyone hits once: it reads the status of a form **above it in the tree**, so it must be
in a *child component* of the `<form>`. Called in the same component that renders the `<form>`, it always
returns `pending: false`.

## `useOptimistic` for instant feedback

Show the result before the request finishes; React reverts automatically if it fails.

```tsx
'use client';
import { useOptimistic } from 'react';

export function TodoList({ todos, addTodo }: Props) {
  const [optimisticTodos, addOptimistic] = useOptimistic(
    todos,
    (state, newTodo: Todo) => [...state, { ...newTodo, pending: true }]
  );

  async function action(formData: FormData) {
    const title = String(formData.get('title'));
    addOptimistic({ id: crypto.randomUUID(), title });   // appears immediately
    await addTodo(title);                                 // if this throws, React drops the optimistic one
  }

  return (
    <>
      <ul>
        {optimisticTodos.map(t => (
          <li key={t.id} style={{ opacity: t.pending ? 0.5 : 1 }}>{t.title}</li>
        ))}
      </ul>
      <form action={action}>
        <input name="title" required />
        <SubmitButton>Add</SubmitButton>
      </form>
    </>
  );
}
```

There is **no rollback code**. That is the whole point — the rollback is where hand-written optimistic UI
always broke. React discards the optimistic state when the action settles and re-renders from the real
value.

Marking the optimistic item (`opacity`, a spinner) is worth doing: it tells the user this is not yet
confirmed.

## Resetting the form

A form submitted via an Action **resets automatically on success** when it is uncontrolled — the DOM does
it. If you need to reset explicitly:

```tsx
async function action(formData: FormData) {
  await save(formData);
  formRef.current?.reset();
}
```

## Progressive enhancement

`<form action={fn}>` is a real `<form>`. It has a submit button, it responds to Enter, it works with a
password manager, and it can be submitted before JavaScript has finished loading. An `onClick` on a
`<div>` that calls `fetch` has none of those properties, and every form built that way has quietly broken
keyboard submission.
