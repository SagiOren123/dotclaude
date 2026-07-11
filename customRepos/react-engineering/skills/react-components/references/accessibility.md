# Accessibility

The whole discipline compresses to one habit: **use the element that already means what you mean.** The
browser then gives you focus, keyboard, role, and state for free — and every one of those is something
you would otherwise have to build and get right.

## The div-with-onClick

```tsx
<div onClick={handleClick}>Delete</div>
```

Four separate defects. It is not focusable (no tab order). It does not fire on Enter or Space. It
announces as plain text to a screen reader, with no role. And it cannot be disabled.

```tsx
<button onClick={handleClick}>Delete</button>
```

One element. All four fixed, plus `:focus-visible`, plus form submission, plus `disabled`.

If you truly must use a `div` — you almost never must — you owe it `role="button"`, `tabIndex={0}`, and
an `onKeyDown` handling both Enter and Space. That is the trade you are making, and it is a bad one.

## The elements that carry meaning

| Instead of | Use |
|---|---|
| `<div onClick>` | `<button>` |
| `<div>` that navigates | `<a href>` — links go places, buttons do things |
| `<div class="heading">` | `<h1>`–`<h6>`, in order, without skipping levels |
| A `<div>` list | `<ul>` / `<ol>` / `<li>` |
| A `<div>` grid of data | `<table>` with `<th scope>` |
| A custom disclosure | `<details>` / `<summary>` |
| A hand-built modal | `<dialog>` — it does focus trapping and Escape for you |
| `<div class="nav">` | `<nav>`, `<main>`, `<header>`, `<aside>` |

## Every input has a label

```tsx
<input placeholder="Email" />          // a placeholder is not a label: it vanishes on focus,
                                        // fails contrast, and is not read as a name
```

```tsx
<label htmlFor={id}>Email</label>
<input id={id} name="email" />
```

`useId()` generates the id — do not hand-roll one, and never hardcode it (the component may render twice
on a page).

Wrapping also works and needs no id: `<label>Email <input name="email" /></label>`.

## Errors must be announced, not just coloured

```tsx
<input
  id={id}
  aria-invalid={!!error}
  aria-describedby={error ? errorId : undefined}
/>
{error && <p id={errorId} role="alert">{error}</p>}
```

`role="alert"` makes a screen reader announce it when it appears. Colour alone communicates nothing to
someone who cannot see it — pair it with text and an icon.

## Focus

- Never remove the focus ring without replacing it. `outline: none` with no `:focus-visible` style makes
  the app unusable by keyboard.
- After an action that removes the focused element (deleting a row, closing a dialog), move focus
  somewhere sensible — otherwise it falls back to `<body>` and the user is lost.
- A modal traps focus inside itself and restores it on close. `<dialog>` does this natively.
- Do not use positive `tabIndex` values. `tabIndex={0}` (focusable, in DOM order) and `tabIndex={-1}`
  (focusable only in code) are the only two you need.

## Images and icons

```tsx
<img src={url} alt="Sales rose 12% in June" />     // describe the meaning, not the picture
<img src={decorative} alt="" />                    // decorative: empty alt hides it from the reader
<Icon aria-hidden="true" />                        // an icon beside a text label adds nothing
```

An icon-only button needs an accessible name:

```tsx
<button aria-label="Delete order"><TrashIcon aria-hidden="true" /></button>
```

## ARIA is a last resort

The first rule of ARIA is not to use ARIA — a native element beats a `role` every time. When you do
need it (a custom combobox, tabs), remember:

- **`aria-label` overrides the visible text** for screen-reader users. If they disagree, someone using
  voice control says the visible word and nothing happens.
- **A `role` is a promise about keyboard behaviour** that you now have to implement. `role="tab"` means
  arrow keys move between tabs — the role does not do that for you.
- `aria-hidden` on a focusable element is the worst of both worlds: reachable by tab, invisible to the
  reader.

## Motion and colour

Respect the user's setting:

```css
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
```

And never encode information in colour alone — a red border and a green border are the same border to a
significant fraction of your users.

## Check it

```bash
pnpm eslint --plugin jsx-a11y      # catches the static mistakes: missing alt, label, invalid ARIA
```

Then do the two manual passes that a linter cannot: **tab through the page** and use only the keyboard,
and turn on a screen reader for the primary flow. Nearly everything wrong turns up in the first minute.
