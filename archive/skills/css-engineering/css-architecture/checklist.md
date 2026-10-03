# Checklist: architecture

Run before calling the stylesheet done.

## The cascade

- [ ] A single `@layer` order line sits at the very top of the entry stylesheet, before any layer is populated
- [ ] Every rule is inside a layer (an unlayered rule beats all of them)
- [ ] Third-party CSS is imported into an early layer, and overridden with plain classes
- [ ] No `!important` outside a utility class, a deliberate override of an inline style you do not control, or an accessibility floor that honours a user preference (the `prefers-reduced-motion` reset)
- [ ] No id selector is used for styling
- [ ] Resets and base defaults use `:where()` so any class overrides them effortlessly

## Selectors

- [ ] Every component selector is a single class (specificity 0-1-0)
- [ ] No selector is coupled to DOM structure (`.card > div > h2`)
- [ ] Nesting is at most two levels, and is used to attach (`&:hover`, `&--modifier`), not to descend
- [ ] `:has()` is scoped to a component, not applied to `body` or a huge subtree

## Naming

- [ ] No class name describes appearance or a pixel value (`.blue-btn`, `.mt-20`, `.sidebar-300`)
- [ ] Every name would survive a redesign
- [ ] One methodology is in use, not three

## Files

- [ ] One file per component, named for the component
- [ ] No `misc.css`, `overrides.css`, or `fixes.css`
- [ ] Tokens live in one file, on `:root`, in a `tokens` layer
- [ ] Every workaround carries a comment saying why it exists

## Sanity

- [ ] DevTools shows, for any element, which layer each winning rule came from
- [ ] Nothing repeats a raw colour, spacing, radius, or duration value that should be a token
