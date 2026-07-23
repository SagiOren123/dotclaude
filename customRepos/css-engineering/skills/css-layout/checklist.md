# Checklist: layout

Run before calling the layout done.

## Tool choice

- [ ] Two-dimensional layouts use grid; single-axis distribution uses flex
- [ ] No float is used for layout (only for wrapping text around an image)
- [ ] No `position: absolute` is doing a grid's job
- [ ] Gutters use `gap` — no negative margins, no `nth-child` margin resets, no clearfix
- [ ] Nested content that must align across siblings uses `subgrid`

## Responsiveness

- [ ] No component stylesheet contains a media query about the viewport — components use `@container`
- [ ] Every query container is on a wrapper (a container cannot query itself)
- [ ] `container-type: inline-size` unless both axes are genuinely needed
- [ ] Component type that should scale with its box uses `cqi`, not `vw`
- [ ] The page holds up at every width from 320px to 2560px, resized continuously — not just at the breakpoints

## Sizing

- [ ] Sizes are expressed as constraints (`clamp`, `min`, `max`, `minmax`, `fit-content`) rather than a stack of breakpoints
- [ ] Every `auto-fit`/`auto-fill` track uses `minmax(min(Xpx, 100%), 1fr)` so it cannot overflow a narrow viewport
- [ ] Grid and flex items that can hold long content have `min-width: 0` (or `minmax(0, 1fr)`)
- [ ] `overflow-wrap: break-word` on prose that may contain long URLs
- [ ] No fixed `height` on anything containing text — `min-height` instead
- [ ] Full-height regions use `dvh`, not `vh`

## Internationalization

- [ ] All spacing, sizing, and positioning uses logical properties (`inline`/`block`, `start`/`end`)
- [ ] `text-align: start`, not `left`
- [ ] The page mirrors correctly with `dir="rtl"` on `<html>`

## Media

- [ ] `img { max-inline-size: 100%; block-size: auto; }` is in the reset (`css-architecture/assets/reset.css` has it)
- [ ] Images filling a fixed box use `object-fit: cover`
- [ ] Media has `aspect-ratio` (or `width`/`height` attributes) so nothing shifts as it loads
- [ ] No horizontal scrollbar at any width
