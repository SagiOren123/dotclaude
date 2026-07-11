# Containment and paint cost

## `content-visibility: auto` — skip what nobody can see

The largest single win available on a long page, and it is one declaration.

```css
.section {
  content-visibility: auto;
  contain-intrinsic-size: auto 500px;     /* the assumed size while it is not rendered */
}
```

The browser **does not render** — no layout, no paint — any element that is offscreen. It renders it when
it approaches the viewport. On a page of a hundred sections, initial rendering work drops by roughly the
fraction that is offscreen, which is most of it.

**`contain-intrinsic-size` is mandatory.** Without it, an unrendered element has a height of 0, so the
scrollbar is wrong and jumps around as you scroll and things get rendered. The `auto` keyword tells the
browser to *remember* the real size once it has rendered the element once, and use that thereafter — which
makes the scrollbar settle.

Two caveats worth knowing before you apply it everywhere:

- **Ctrl+F does not find text in skipped content** in some browsers, and neither will some assistive
  tooling. Do not put it on content whose findability matters.
- It is for **long pages of independent sections**. On a short page it does nothing.

## `contain` — promise what cannot escape

```css
.widget { contain: layout paint; }
```

Each value is a promise you make to the browser, which it uses to skip work:

| Value | Promise |
|---|---|
| `layout` | Nothing inside affects the layout outside, and vice versa. The browser can lay it out independently. |
| `paint` | Nothing inside paints outside the box. It can skip painting the whole subtree when the box is offscreen. |
| `size` | The element's size does **not** depend on its contents. **Dangerous** — you must give it a size, or it collapses to zero. |
| `style` | Counters and quotes inside do not escape. |
| `strict` | `layout paint size style` — all of them. |
| `content` | `layout paint style` — all except `size`. The safe one. |

`contain: content` is the reasonable default for a self-contained widget. `contain: size` is the one that
will collapse your component to nothing if you use it without an explicit size, which is why
`content-visibility` pairs with `contain-intrinsic-size`.

A container query (`container-type: inline-size`) applies layout containment for you — so components that
are query containers are already getting most of this benefit.

## Paint cost

Some properties are simply expensive to rasterize, and the cost scales with **area**:

```css
box-shadow: 0 0 100px 50px rgb(0 0 0 / 0.5);   /* a huge blur radius, over a large area */
filter: blur(20px);                             /* expensive, especially animated */
backdrop-filter: blur(20px);                    /* the most expensive thing in this list */
border-radius: 50%;  /* + overflow: hidden */   /* forces a clip on every paint */
```

None of them are forbidden — they are how modern interfaces look. But:

- **Never animate a blur.** Every frame re-rasterizes it. Cross-fade between two states, or animate
  `opacity` on a pre-blurred layer.
- `backdrop-filter` over a large, frequently-repainting area (a sticky header over scrolling content) is a
  reliable way to lose frames on a mid-range device. Test it there, not on your laptop.
- A big soft shadow on a *scrolling* list repaints constantly. Consider a cheaper shadow, or containment.

## `:has()` cost

`:has()` is fast in modern engines but not free — the browser must re-evaluate it when the subtree
changes. The cost comes from **scope**, not from `:has()` itself:

```css
body:has(.some-class) { }        /* re-evaluated on ANY change anywhere in the document */
.card:has(> img) { }             /* re-evaluated only within a card, and only on a direct child */
```

Keep the subject narrow and the argument shallow. Prefer `>` over a descendant combinator inside `:has()`.

## Selectors are not your problem

Modern engines match selectors right-to-left, extremely fast, and selector matching is a vanishingly small
part of a typical page's cost. `.a .b .c .d` is not what is making your page slow.

Keep selectors flat for **maintainability** — specificity, reusability, being able to override things —
which are excellent reasons. But do not spend time golfing selectors for speed while a 400KB render-
blocking stylesheet sits in the critical path. Optimize in the order in the SKILL, and measure.
