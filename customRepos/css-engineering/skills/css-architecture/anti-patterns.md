# Anti-patterns: architecture

## The specificity arms race

```css
.card h2                      { color: navy; }
.sidebar .card h2             { color: teal; }      /* someone needed to override */
#app .sidebar .card h2        { color: red; }       /* someone needed to override that */
#app .sidebar .card h2        { color: green !important; }   /* and now nobody can override anything */
```

Every step was locally reasonable. The result is a stylesheet where nobody can change a colour without
escalating, and `!important` is the only move left.

Layers make the fight structurally impossible: put the override in a later layer and a single class wins.

## `!important` as a first resort

```css
.btn { background: blue !important; }
```

It says "I could not work out why my rule was losing, so I opted out of the cascade." The next person
must now also opt out. Find the rule that was beating you — DevTools strikes it through — and fix the
layer or the selector.

## Unlayered styles

```css
@layer components {
  .card { color: red; }
}

.card { color: blue; }        /* not in a layer — silently beats every layer */
```

The most confusing bug in a layered codebase, because the rule looks identical to the one it is beating.
Everything goes in a layer.

## Declaring the layer order too late

```css
@layer components {
  .card { }
}

@layer reset, base, components;    /* too late — the order was already fixed by first use */
```

Layers are ordered by their **first appearance**. Using `@layer components { }` before the order line
registers `components` first, and your intended order is ignored. The order line goes at the very top.

## Nesting to four levels because it is now easy

```css
.card {
  & .header {
    & .nav {
      & a {
        &:hover { color: red; }    /* .card .header .nav a:hover — 0-4-1 */
      }
    }
  }
}
```

Native nesting is not a licence to write the selectors that made Sass codebases unmaintainable. It
compiles to exactly the same thing. Nest to *attach* (`&:hover`, `&--modifier`), not to *descend*.

## Names that describe the pixels

```css
.mt-20 { margin-top: 20px; }
.red-title { color: red; }
.sidebar-300 { width: 300px; }
```

The design changes; now `.red-title` is blue, `.mt-20` is 24px, and the sidebar is 280. You either lie in
the CSS or rename every call site in the HTML.

(Utility frameworks break this rule *by design* — but there the names are mechanical and generated, never
read as a claim about meaning. The failure mode is inventing your own half-utility vocabulary by hand.)

## An id in a selector

```css
#header .nav a { }        /* specificity 1-1-1 */
```

Nothing built from classes can override it, so every future override must also use the id — and now the
id is load-bearing and the component cannot be reused twice on a page. Ids are for JavaScript and
fragment links, not styling.

## The catch-all file

```
styles/
├── main.css
├── utils.css
├── misc.css          ← what is in here?
├── overrides.css     ← overriding what?
└── fixes.css         ← fixing what?
```

Three files whose names guarantee nobody will ever confidently delete anything from them. Everything
lands there, nothing leaves. One file per component, named for the component.

## Fighting a component library with wrapper selectors

```css
.my-app .ant-btn.ant-btn-primary { background: red; }
```

Matching a library's specificity by prefixing is a treadmill — their next release changes a selector and
your override dies silently. Import the library into a `vendor` layer and override it with a plain class.

## Duplicating a value instead of tokenizing it

```css
.card   { border-radius: 8px; }
.dialog { border-radius: 8px; }
.input  { border-radius: 8px; }      /* three places to change, and one will be missed */
```

`var(--radius-md)`. See `~/gitClones/dotclaude/customRepos/css-engineering/skills/css-design-tokens/`.
