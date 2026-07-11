# Checklist: components

Run before calling the code done.

## Purity

- [ ] Render reads props and state and returns JSX — no fetching, no mutation, no DOM access, no `Math.random()`
- [ ] No prop or state object is mutated (sort and map on copies)
- [ ] No component is defined inside another component
- [ ] Stable ids come from `useId()`, not from a counter or a random value

## Props

- [ ] Mutually exclusive options are a union (`variant`), not independent booleans
- [ ] Props that only make sense together are a discriminated union
- [ ] A component wrapping a native element extends `React.ComponentProps<'x'>`
- [ ] No `React.FC`; no `any`
- [ ] State initialized from a prop is either derived, or the component is reset with a `key`

## Lists

- [ ] Every `key` is a stable id from the data — never the array index
- [ ] Keys are unique among siblings

## Refs

- [ ] `ref` is passed as a plain prop; no new `forwardRef`
- [ ] Refs are used only for focus, measurement, scrolling, or non-React widgets — never to change rendered output

## Composition

- [ ] A component with five-plus configuration props has been re-cut around `children` and slots
- [ ] Shared implicit state uses context (a compound component), not `cloneElement`
- [ ] Context consumers throw a named error when used outside their provider

## Inputs and errors

- [ ] Every input is controlled or uncontrolled, and never switches (no `value={undefined}`)
- [ ] Each independently-failing region has an error boundary — not just the app root
- [ ] Every async boundary has both a loading and an error state

## Accessibility

- [ ] Every interactive element is a real `<button>` or `<a>`, not a `div` with `onClick`
- [ ] Every input has a real `<label>` (a placeholder is not a label)
- [ ] Errors carry `aria-invalid`, `aria-describedby`, and `role="alert"`
- [ ] Icon-only buttons have an `aria-label`; decorative icons are `aria-hidden`
- [ ] Headings run in order; landmarks (`main`, `nav`, `header`) are used
- [ ] Focus is visible, and moves sensibly after an element is removed
- [ ] The primary flow is operable with the keyboard alone
- [ ] `dangerouslySetInnerHTML` is either absent or sanitized
