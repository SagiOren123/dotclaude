# Overlays: popover, dialog, anchor positioning

Between them, these three delete most of a tooltip/dropdown/modal library: the top layer removes the
z-index and clipping problems, `popover` gives you light dismiss and focus handling, and anchor
positioning does the collision detection that Floating UI was doing in JavaScript.

## The top layer

`<dialog showModal>` and any `popover` element render in the **top layer** — a browser-managed layer above
everything on the page. Consequences:

- **z-index is irrelevant.** Nothing on the page can cover it, whatever anyone set.
- **`overflow: hidden` on an ancestor cannot clip it.** This is the bug that has plagued dropdowns inside
  scrolling containers forever, and it is simply gone.
- It sits above every stacking context, so the `transform` on some ancestor that used to trap your fixed
  positioning no longer can.

## `popover` — dropdowns, menus, tooltips

```html
<button popovertarget="menu">Open menu</button>

<div id="menu" popover>
  <a href="/profile">Profile</a>
  <a href="/settings">Settings</a>
</div>
```

No JavaScript. You get, for free:

- **Light dismiss** — clicking outside closes it.
- **Escape** closes it.
- **Focus management** — focus moves in, and returns to the trigger on close.
- The top layer.

`popover="auto"` (the default) light-dismisses and closes other auto popovers. `popover="manual"` does
neither — for a toast, which should not close because the user clicked elsewhere.

Style the open state and the backdrop:

```css
[popover] {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-2);

  &:popover-open { /* open state */ }
  &::backdrop { background: rgb(0 0 0 / 0.4); }
}
```

## `<dialog>` — modals

```html
<dialog id="confirm">
  <form method="dialog">
    <h2>Delete this order?</h2>
    <button value="cancel">Cancel</button>
    <button value="confirm">Delete</button>
  </form>
</dialog>
```

```js
document.getElementById('confirm').showModal();
```

`showModal()` gives you a **focus trap**, Escape-to-close, inertness of the rest of the page (background
content is unreachable by keyboard *and* by screen reader), and the `::backdrop`. Every one of those is
something a hand-built modal gets wrong.

`method="dialog"` on the form closes the dialog on submit, and `dialog.returnValue` is the button's
`value`. `show()` (non-modal) does none of the trapping — use `showModal()` for anything that demands a
decision.

## Anchor positioning

Tether an element to another, anywhere in the DOM, with the browser handling the collision cases.

```css
.trigger {
  anchor-name: --menu-trigger;
}

.menu {
  position: absolute;
  position-anchor: --menu-trigger;
  position-area: block-end span-inline-end;    /* below, aligned to the start edge */
  margin-block-start: var(--space-2);
}
```

`position-area` is the easy API: think of a 3×3 grid centered on the anchor, and name the cell.
`block-end center`, `inline-start`, `block-start span-inline-end` — all readable, all logical (so they
mirror in RTL).

**The flip is the part that used to need JavaScript.** When the menu would overflow the viewport, try
somewhere else:

```css
.menu {
  position-try-fallbacks: flip-block, flip-inline;
}
```

If it does not fit below, put it above. If it still does not fit, flip it horizontally too. This is
exactly what a positioning library computed on every scroll and resize — and here it is declarative, and
the browser does it at the right moment.

For finer control, anchor a specific edge:

```css
.tooltip {
  position: absolute;
  position-anchor: --btn;
  inset-block-end: anchor(block-start);     /* my bottom edge = the anchor's top edge */
  justify-self: anchor-center;
}
```

## Putting them together

The complete dropdown — top layer, light dismiss, keyboard, collision handling, entry animation — with no
JavaScript at all:

```html
<button popovertarget="menu" style="anchor-name: --menu-btn">Options</button>
<div id="menu" popover>…</div>
```

```css
#menu {
  position-anchor: --menu-btn;
  position-area: block-end span-inline-end;
  position-try-fallbacks: flip-block;
  margin-block-start: var(--space-2);

  opacity: 0;
  transform: translateY(-0.5rem);
  transition: opacity 150ms, transform 150ms, display 150ms allow-discrete;

  &:popover-open {
    opacity: 1;
    transform: translateY(0);

    @starting-style {
      opacity: 0;
      transform: translateY(-0.5rem);
    }
  }
}
```

That is the whole component. It used to be a dependency.

## Accessibility still applies

The browser gives you focus and dismiss behaviour, not semantics:

- A menu button needs `aria-expanded`, and a menu needs the right role.
- A tooltip's content must be reachable — `aria-describedby` on the trigger.
- An icon-only trigger needs an accessible name.
- A popover's *content* must still be keyboard-navigable.
