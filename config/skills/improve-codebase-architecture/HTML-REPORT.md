# HTML Report Format

## Ownership

This file owns the report's complete presentation contract: visual direction, the exact `<style>` / `<script type="module">` scaffold to copy verbatim, and markup recipes.

- [SKILL.md](SKILL.md) owns where to save the file, what content each section must carry, grilling, and revision. Do not restate process here.

Save the finished report outside the repo — see [SKILL.md](SKILL.md) step 2.

## Design contract

The report is a dense soft-stone editorial brief: Problem and Solution first, then diagrams that confirm them. Not a dashboard, not a terminal page, not a slogan deck or an essay.

- Center `.page-main` independently of the fixed 18rem left rail. Below 1100px, place the rail in normal flow before the report. Do not add a right rail or repeat the legend in the hero.
- Use a neutral centered stone wash in both themes. Reserve red and green for semantic Before/After content.
- Use IBM Plex Sans for titles and prose; reserve IBM Plex Mono for eyebrows, labels, tags, chips, inline code, and CLI output. Keep prose to 48rem at `1rem / 1.75`.
- Candidate body order is fixed: **Files → Problem (with evidence when Reproduced) → Solution → Before / After → Wins**.
- **2–4 sentences** each for Problem and Solution (the complete picture — friction, where it bites, why it matters — not a slogan and not an essay); **≤6-word** Win bullets. Never force wrapping with `<br>`. Keep inline code and path chips together.
- Put filled uppercase recommendation tags **and** a dependency-category `.tag-dep` beneath sentence-case candidate titles.
- No introduction paragraph — hero is eyebrow + title + context chips only; straight into candidates.
- Use an inverted dark recommendation block (candidate title links to its card, one sentence why, not an essay) and theme-aware tokens for every inline SVG fill, stroke, and label.
- Keep the circular sun/moon toggle at the top right. Every control needs an accurate accessible name/state, a visible focus ring, and reduced-motion behavior.
- Do not add Tailwind, a React runtime, or any CDN CSS/JS beyond the fonts + Mermaid already in the scaffold — reports are persistent offline artifacts. Also ban bracketed strength labels, text-only theme controls, hard-coded light-only SVG colors, and terminal-paper chrome.

## Pre-ship checklist

Check the design contract above and these mechanical requirements:

1. `<style>` and `<script type="module">` copied from this scaffold **without trimming**
2. No `cdn.tailwindcss.com`; no invented layout via inline `style=` except `style="margin-top:0"` on `.chip-row` inside `.card-bd`
3. Page shell present: `#theme-toggle`, `.page` > `.side-chrome` (`.side-nav` + `.side-legend`) + `.page-main`
4. Every nav `data-nav` matches a section `id`; legend uses two `.legend-card` dropdowns with `aria-expanded` / `aria-controls`
5. Candidate tags sit under the title via `.tag-row` + `.tag tag-strong|tag-worth|tag-spec` + `.tag-dep` (optional `.tag-danger`); ADR conflicts use `.callout-amber`
6. Before/After uses `.ba` + `.panel-before` / `.panel-after`; Mermaid edge labels match parent panel background after paint; colored Mermaid nodes use IDs `A`/`B`/`C` (shallow) and `M` (deep) so `themedSource()` recolors them
7. Inline SVG fills/strokes/text use CSS variables (`var(--shallow-a)`, `var(--svg-ink)`, …) — no light-only hex on theme-sensitive nodes
8. `prefers-reduced-motion` respected (including `.legend-chevron`); theme toggle has `aria-label` and visible `:focus-visible` ring
9. Hero has no framing paragraph; `#reco` title is an `<a href="#cNN">` to the chosen candidate

## Scaffold

```html
<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Architecture Review — {{repo}}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
<style>
    * { box-sizing: border-box; }
    html, body { margin: 0; }
    body {
      font-family: "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
      background: var(--page);
      color: var(--ink);
      -webkit-font-smoothing: antialiased;
      line-height: 1.5;
      transition: background 0.22s cubic-bezier(0.16, 1, 0.3, 1), color 0.22s cubic-bezier(0.16, 1, 0.3, 1);
    }
    body::before {
      content: "";
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 0;
      background:
        radial-gradient(900px 560px at 50% 0%, var(--wash), transparent 70%),
        radial-gradient(1100px 700px at 50% 35%, var(--wash-2), transparent 68%),
        radial-gradient(900px 520px at 50% 100%, var(--wash-3), transparent 65%);
    }
    header, main, #theme-toggle { position: relative; z-index: 1; }
    ::selection { background: var(--selection); }
    a { color: var(--link); }
    :focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }

    :root, html[data-theme="light"] {
      --page: #f5f5f4;
      --wash: rgba(255, 255, 255, 0.95);
      --wash-2: rgba(231, 229, 228, 0.75);
      --wash-3: rgba(214, 211, 209, 0.45);
      --ink: #1c1917;
      --muted: #78716c;
      --body: #44403c;
      --card: #ffffff;
      --border: #e7e5e4;
      --chip: #f5f5f4;
      --chip-border: #e7e5e4;
      --label: #a8a29e;
      --code-bg: #f5f5f4;
      --panel: #fafaf9;
      --panel-before: #fef2f2;
      --panel-before-border: #fecaca;
      --panel-after: #ecfdf5;
      --panel-after-border: #a7f3d0;
      --after-ink: #047857;
      --strong-bg: #059669;
      --strong-fg: #ffffff;
      --worth-bg: #f59e0b;
      --worth-fg: #ffffff;
      --spec-bg: #a8a29e;
      --spec-fg: #ffffff;
      --danger-bg: #dc2626;
      --danger-fg: #ffffff;
      --dep-bg: #f5f5f4;
      --dep-fg: #44403c;
      --dep-border: #d6d3d1;
      --callout-red-bg: #fef2f2;
      --callout-red-border: #fca5a5;
      --callout-red-title: #7f1d1d;
      --callout-red-text: #7f1d1d;
      --callout-amber-bg: #fffbeb;
      --callout-amber-border: #fcd34d;
      --callout-amber-title: #92400e;
      --callout-amber-text: #78350f;
      --cli-bg: #ffffff;
      --cli-border: #fecaca;
      --shallow-a: #fecaca;
      --shallow-b: #fee2e2;
      --shallow-stroke: #fca5a5;
      --deep-top: #bbf7d0;
      --deep-bot: #86efac;
      --deep-stroke: #059669;
      --caller-stroke: #6ee7b7;
      --neutral-fill: #f5f5f4;
      --neutral-stroke: #a8a29e;
      --svg-ink: #1c1917;
      --svg-muted: #78716c;
      --svg-danger: #7f1d1d;
      --reco-bg: #1c1917;
      --reco-ink: #e7e5e4;
      --reco-muted: #a8a29e;
      --reco-strong: #fafaf9;
      --svg-deep-ink: #14532d;
      --warn: #b91c1c;
      --reco-code-bg: #292524;
      --reco-code-ink: #fafaf9;
      --mermaid-edge-ink: #1c1917;
      --nav-bg: rgba(255, 255, 255, 0.88);
      --nav-active: #047857;
      --nav-border: #e7e5e4;
      --link: #047857;
      --selection: #d6d3d1;
      --focus: #059669;
      --toggle-shadow: 0 2px 10px rgba(28, 25, 23, 0.08);
      --toggle-shadow-hover: 0 4px 16px rgba(28, 25, 23, 0.12);
      --card-shadow: 0 1px 2px rgba(28, 25, 23, 0.04);
    }

    html[data-theme="dark"] {
      --page: #0c0a09;
      --wash: rgba(41, 37, 36, 0.85);
      --wash-2: rgba(28, 25, 23, 0.7);
      --wash-3: rgba(68, 64, 60, 0.28);
      --ink: #fafaf9;
      --muted: #a8a29e;
      --body: #d6d3d1;
      --card: #1c1917;
      --border: #292524;
      --chip: #292524;
      --chip-border: #44403c;
      --label: #78716c;
      --code-bg: #292524;
      --panel: #1c1917;
      --panel-before: #1c0a0a;
      --panel-before-border: #7f1d1d;
      --panel-after: #052e1c;
      --panel-after-border: #166534;
      --after-ink: #34d399;
      --strong-bg: #10b981;
      --strong-fg: #022c22;
      --worth-bg: #fbbf24;
      --worth-fg: #451a03;
      --spec-bg: #78716c;
      --spec-fg: #fafaf9;
      --danger-bg: #f87171;
      --danger-fg: #450a0a;
      --dep-bg: #292524;
      --dep-fg: #d6d3d1;
      --dep-border: #57534e;
      --callout-red-bg: #1c0a0a;
      --callout-red-border: #7f1d1d;
      --callout-red-title: #fecaca;
      --callout-red-text: #fca5a5;
      --callout-amber-bg: #1c1408;
      --callout-amber-border: #a16207;
      --callout-amber-title: #fcd34d;
      --callout-amber-text: #fbbf24;
      --cli-bg: #0c0a09;
      --cli-border: #7f1d1d;
      --shallow-a: #3f1d1d;
      --shallow-b: #291414;
      --shallow-stroke: #7f1d1d;
      --deep-top: #14532d;
      --deep-bot: #166534;
      --deep-stroke: #059669;
      --caller-stroke: #166534;
      --neutral-fill: #292524;
      --neutral-stroke: #78716c;
      --svg-ink: #fafaf9;
      --svg-muted: #a8a29e;
      --svg-danger: #fecaca;
      --reco-bg: #050505;
      --reco-ink: #e7e5e4;
      --reco-muted: #78716c;
      --reco-strong: #fafaf9;
      --svg-deep-ink: #34d399;
      --warn: #fca5a5;
      --reco-code-bg: #1c1917;
      --reco-code-ink: #fafaf9;
      --mermaid-edge-ink: #fafaf9;
      --nav-bg: rgba(12, 10, 9, 0.88);
      --nav-active: #34d399;
      --nav-border: #292524;
      --link: #34d399;
      --selection: #44403c;
      --focus: #34d399;
      --toggle-shadow: 0 2px 10px rgba(0, 0, 0, 0.4);
      --toggle-shadow-hover: 0 4px 18px rgba(0, 0, 0, 0.55);
      --card-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
    }

    .shell { max-width: 64rem; margin: 0 auto; padding-left: 1.5rem; padding-right: 1.5rem; }
    .hero { padding: 4.5rem 0 2.75rem; }
    .hero-eyebrow {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.7rem; letter-spacing: 0.2em; text-transform: uppercase;
      color: var(--label); margin: 0 0 0.85rem;
    }
    .hero-title {
      font-size: clamp(2.35rem, 5vw, 3.1rem); font-weight: 600; letter-spacing: -0.025em;
      margin: 0 0 1.15rem; line-height: 1.08; color: var(--ink);
    }
    .chip-row { margin-top: 1.65rem; display: flex; flex-wrap: wrap; gap: 0.45rem; }
    .side-chrome {
      position: fixed;
      left: max(0.75rem, calc(50% - 32rem - 18rem - 0.75rem));
      top: 5.5rem;
      z-index: 40;
      width: 18rem;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }
    .side-legend {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 0.55rem;
      width: 100%;
    }
    .legend-card {
      margin: 0;
      border: 1px solid var(--nav-border);
      border-radius: 0.75rem;
      background: var(--nav-bg);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      box-shadow: var(--card-shadow);
      overflow: hidden;
    }
    .legend-card-toggle {
      display: inline-flex; align-items: center; justify-content: space-between; gap: 0.5rem;
      width: 100%; padding: 0.65rem 0.85rem;
      border: 0; background: transparent; color: var(--ink);
      cursor: pointer;
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.7rem; letter-spacing: 0.12em; text-transform: uppercase;
    }
    .legend-card-toggle:hover { background: var(--chip); }
    .legend-card-toggle .legend-chevron {
      width: 0.85rem; height: 0.85rem; flex-shrink: 0;
      transition: transform 0.18s ease;
    }
    .legend-card[data-open="false"] .legend-chevron { transform: rotate(-90deg); }
    .legend-card[data-open="false"] .legend-card-body { display: none; }
    .legend-card-body {
      padding: 0 0.85rem 0.85rem;
      border-top: 1px solid var(--nav-border);
    }
    .legend-card-body .legend-items { margin-top: 0.65rem; }
    .legend-items {
      display: flex; flex-direction: column; gap: 0.4rem;
      margin: 0; padding: 0; list-style: none;
    }
    .legend-item {
      display: flex; align-items: center; gap: 0.5rem;
      font-size: 0.72rem; line-height: 1.2; color: var(--body);
      white-space: nowrap;
    }
    .legend-desc {
      white-space: nowrap; color: var(--muted);
    }
    .legend-swatch {
      flex-shrink: 0; width: 1.1rem; height: 1.1rem;
      border-radius: 0.25rem; border: 1px solid transparent;
    }
    .legend-swatch-shallow {
      border-color: var(--shallow-stroke);
      background: repeating-linear-gradient(
        45deg, var(--shallow-a), var(--shallow-a) 3px, var(--shallow-b) 3px, var(--shallow-b) 6px
      );
    }
    .legend-swatch-deep {
      border-color: var(--deep-stroke);
      background: linear-gradient(180deg, var(--deep-top), var(--deep-bot));
    }
    .legend-item strong {
      font-weight: 600; color: var(--ink);
    }
    .legend-tag {
      flex-shrink: 0;
      padding: 0.22rem 0.5rem;
      font-size: 0.58rem;
      letter-spacing: 0.04em;
    }
    .stack {
      padding: 0 0 min(70vh, 32rem);
      display: flex; flex-direction: column; gap: 2.75rem;
    }
    .stack > [id] { scroll-margin-top: 1.25rem; }
    .hero { scroll-margin-top: 1.25rem; }

    .mono {
      font-family: "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace;
      white-space: nowrap;
    }
    .prose {
      font-size: 1rem; line-height: 1.75; color: var(--body);
      max-width: 48rem;
    }
    .prose + .prose { margin-top: 1rem; }
    .code {
      font-family: "IBM Plex Mono", ui-monospace, monospace; font-size: 0.875em;
      background: var(--code-bg); color: var(--ink); padding: 0.12em 0.38em; border-radius: 0.25rem;
      white-space: nowrap;
    }
    .label {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.7rem; letter-spacing: 0.12em; text-transform: uppercase;
      color: var(--label); margin: 0 0 0.55rem;
    }
    .card {
      background: var(--card); border: 1px solid var(--border);
      border-radius: 1rem; box-shadow: var(--card-shadow); overflow: hidden;
    }
    .card-hd {
      padding: 2rem 2rem 1.5rem; border-bottom: 1px solid var(--border);
      display: flex; flex-direction: column; align-items: flex-start; gap: 0.85rem;
    }
    .card-bd { padding: 1.65rem 2rem 2.15rem; display: flex; flex-direction: column; gap: 1.65rem; }
    .cand-kicker {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.75rem; color: var(--label); margin: 0 0 0.55rem;
    }
    .cand-title {
      font-size: clamp(1.45rem, 2.5vw, 1.75rem); font-weight: 600; letter-spacing: -0.02em;
      margin: 0; line-height: 1.28; max-width: 48rem;
    }
    .tag-row {
      display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center;
      margin-top: 0.85rem;
    }
    .tag {
      display: inline-flex; align-items: center; padding: 0.4rem 0.85rem; border-radius: 9999px;
      font-size: 0.7rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase;
      white-space: nowrap; flex-shrink: 0;
    }
    .tag-strong { background: var(--strong-bg); color: var(--strong-fg); }
    .tag-worth  { background: var(--worth-bg); color: var(--worth-fg); }
    .tag-spec   { background: var(--spec-bg); color: var(--spec-fg); }
    .tag-danger { background: var(--danger-bg); color: var(--danger-fg); }
    .tag-dep {
      background: var(--dep-bg); color: var(--dep-fg); border: 1px solid var(--dep-border);
    }
    .chip {
      display: inline-block; padding: 0.25rem 0.55rem; background: var(--chip);
      border: 1px solid var(--chip-border); border-radius: 0.35rem;
      font-family: "IBM Plex Mono", ui-monospace, monospace; font-size: 0.8rem;
      white-space: nowrap;
    }
    .ctx {
      display: inline-block; padding: 0.3rem 0.55rem; background: var(--chip);
      border: 1px solid transparent; border-radius: 0.35rem;
      font-family: "IBM Plex Mono", ui-monospace, monospace; font-size: 0.75rem; color: var(--body);
    }
    .callout-red {
      margin-top: 1rem; border-radius: 0.75rem; border: 2px solid var(--callout-red-border);
      background: var(--callout-red-bg); padding: 1.15rem 1.25rem;
    }
    .callout-red h4 { margin: 0 0 0.5rem; font-size: 0.9rem; color: var(--callout-red-title); }
    .callout-red p { margin: 0; font-size: 0.9rem; line-height: 1.65; color: var(--callout-red-text); }
    .callout-red p + p { margin-top: 0.75rem; }
    .callout-amber {
      margin-top: 1rem; border-radius: 0.75rem; border: 2px solid var(--callout-amber-border);
      background: var(--callout-amber-bg); padding: 0.85rem 1.1rem;
    }
    .callout-amber p {
      margin: 0; font-size: 0.875rem; line-height: 1.55; color: var(--callout-amber-text);
    }
    .callout-amber strong { color: var(--callout-amber-title); font-weight: 600; }
    pre.cli {
      margin: 0.75rem 0 0; padding: 1rem 1.1rem; overflow-x: auto; border-radius: 0.5rem;
      border: 1px solid var(--cli-border); background: var(--cli-bg);
      font-family: "IBM Plex Mono", ui-monospace, monospace; font-size: 0.75rem;
      color: var(--ink); line-height: 1.55;
    }
    .ba { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; }
    .panel {
      border-radius: 0.75rem; border: 1px solid var(--border); background: var(--panel); padding: 1.15rem;
    }
    .panel-before { border-color: var(--panel-before-border); background: var(--panel-before); }
    .panel-after { border-color: var(--panel-after-border); background: var(--panel-after); }
    .panel-kicker {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.7rem; color: var(--label); margin: 0 0 1rem;
    }
    .panel-after .panel-kicker { color: var(--after-ink); }
    .panel-cap { margin: 0.85rem 0 0; font-size: 0.8rem; color: var(--muted); line-height: 1.55; }
    .panel-after .panel-cap { color: var(--body); }
    .mass {
      border-radius: 0.5rem; border: 1px solid var(--shallow-stroke); padding: 0.75rem;
    }
    .mass + .mass { margin-top: 0; }
    .mass-title {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.75rem; font-weight: 600; margin: 0;
    }
    .mass-meta {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.65rem; margin: 0.35rem 0 0; color: var(--body);
    }
    .mass-meta .warn { color: var(--warn); }
    .caller-grid { width: 100%; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.5rem; }
    .caller {
      border: 1px solid var(--caller-stroke); background: var(--card); border-radius: 0.35rem;
      padding: 0.5rem; text-align: center; font-family: "IBM Plex Mono", ui-monospace, monospace;
    }
    .caller-name { font-size: 0.65rem; display: block; }
    .caller-note { font-size: 0.6rem; color: var(--muted); }
    .flow-arrow { color: var(--after-ink); font-size: 1.25rem; line-height: 1; }
    .walk-lip {
      width: 100%; border: 2px solid var(--deep-stroke); background: var(--card);
      border-radius: 0.5rem; padding: 0.5rem; text-align: center;
    }
    .walk-core {
      width: 100%; border: 2px solid var(--deep-stroke); border-radius: 0.5rem;
      padding: 1rem; text-align: center;
    }
    .walk-core p {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.65rem; margin: 0; line-height: 1.6; color: var(--ink);
    }
    .diagram-col { display: flex; flex-direction: column; gap: 0.75rem; }
    .diagram-flow { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; }
    .diagram-svg { width: 100%; height: 11rem; }
    .shallow {
      background: repeating-linear-gradient(
        45deg, var(--shallow-a), var(--shallow-a) 6px, var(--shallow-b) 6px, var(--shallow-b) 12px
      );
    }
    .deep { background: linear-gradient(180deg, var(--deep-top), var(--deep-bot)); }
    .benefits {
      margin: 0; padding-left: 1.25rem; display: flex; flex-direction: column;
      gap: 0.75rem; color: var(--body); line-height: 1.75; max-width: 48rem;
    }
    .also { border-style: dashed; background: var(--panel); }
    .also-bd { padding: 2rem; }
    .also-title { font-size: 1.35rem; font-weight: 600; margin: 0 0 1rem; letter-spacing: -0.015em; }
    .reco {
      border-radius: 1rem; background: var(--reco-bg); color: var(--reco-ink); padding: 2.5rem 2rem;
    }
    .reco-eyebrow {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.7rem; letter-spacing: 0.2em; text-transform: uppercase;
      color: var(--reco-muted); margin: 0 0 0.85rem;
    }
    .reco-title {
      font-size: clamp(1.45rem, 2.5vw, 1.75rem); font-weight: 600; letter-spacing: -0.02em;
      margin: 0 0 1.35rem; color: var(--reco-strong); line-height: 1.25;
    }
    .reco-title a {
      color: inherit; text-decoration: underline; text-decoration-thickness: 1px;
      text-underline-offset: 0.2em;
    }
    .reco-title a:hover { opacity: 0.88; }
    .reco-body {
      max-width: 48rem; display: flex; flex-direction: column; gap: 1rem;
      line-height: 1.75; color: var(--reco-ink); font-size: 1rem;
    }
    .reco-body p { margin: 0; }
    .reco-body a { color: var(--after-ink); }
    .reco-body .mono { font-size: 0.9em; color: var(--reco-strong); }
    .reco-body strong { color: var(--reco-strong); }
    .reco-ask { color: var(--reco-muted); font-size: 0.875rem; }
    .reco .code {
      background: var(--reco-code-bg); color: var(--reco-code-ink);
    }

    .page {
      width: 100%;
      margin: 0;
      padding: 0;
    }
    .side-nav {
      width: 100%;
      padding: 0.85rem 0.9rem;
      border: 1px solid var(--nav-border);
      border-radius: 0.75rem;
      background: var(--nav-bg);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      display: flex; flex-direction: column; gap: 0.15rem;
      box-shadow: var(--card-shadow);
    }
    .page-main {
      max-width: 64rem;
      margin: 0 auto;
      padding: 0 1.5rem;
      min-width: 0;
    }
    .page-main .shell { max-width: none; margin: 0; padding-left: 0; padding-right: 0; }
    .side-nav-label {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.65rem; letter-spacing: 0.16em; text-transform: uppercase;
      color: var(--label); margin: 0 0 0.55rem; padding: 0 0.35rem;
    }
    .side-nav a {
      display: block; text-decoration: none; color: var(--muted);
      font-size: 0.8rem; line-height: 1.35; padding: 0.4rem 0.45rem;
      border-radius: 0.4rem; border-left: 2px solid transparent;
      transition: color 0.15s ease, background 0.15s ease, border-color 0.15s ease;
    }
    .side-nav a:hover { color: var(--ink); background: var(--chip); }
    .side-nav a.is-active {
      color: var(--nav-active); border-left-color: var(--nav-active);
      background: var(--chip); font-weight: 500;
    }
    .side-nav .nav-num {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.7rem; color: var(--label); margin-right: 0.35rem;
    }
    .side-nav a.is-active .nav-num { color: var(--nav-active); }

    #theme-toggle {
      position: fixed; top: 1.25rem; right: 1.5rem; z-index: 50;
      width: 2.75rem; height: 2.75rem; padding: 0; display: grid; place-items: center;
      border-radius: 50%; border: 1px solid var(--border); background: var(--card); color: var(--ink);
      cursor: pointer; box-shadow: var(--toggle-shadow);
      transition:
        background 0.2s cubic-bezier(0.16, 1, 0.3, 1),
        color 0.2s cubic-bezier(0.16, 1, 0.3, 1),
        border-color 0.2s cubic-bezier(0.16, 1, 0.3, 1),
        box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1),
        transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }
    #theme-toggle:hover { box-shadow: var(--toggle-shadow-hover); transform: translateY(-1px); }
    #theme-toggle:active { transform: translateY(0); }
    #theme-toggle svg { width: 1.15rem; height: 1.15rem; display: block; }

    .mermaid {
      display: flex;
      justify-content: center;
      align-items: center;
      width: 100%;
    }
    .mermaid svg {
      display: block;
      margin-left: auto;
      margin-right: auto;
      max-width: 100%;
      height: auto;
    }
    .panel-before .mermaid svg,
    .panel-after .mermaid svg,
    .panel .mermaid svg { background: transparent !important; }
    .mermaid .edgeLabel { color: var(--ink) !important; }
    .mermaid .edgeLabel rect { opacity: 1 !important; }
    .panel-before .mermaid .edgeLabel rect { fill: var(--panel-before) !important; }
    .panel-after .mermaid .edgeLabel rect { fill: var(--panel-after) !important; }
    .panel:not(.panel-before):not(.panel-after) .mermaid .edgeLabel rect { fill: var(--panel) !important; }
    .mermaid .edgeLabel span,
    .mermaid .edgeLabel foreignObject div { color: var(--ink) !important; }
    .panel-before .mermaid .edgeLabel span,
    .panel-before .mermaid .edgeLabel foreignObject div { background-color: var(--panel-before) !important; }
    .panel-after .mermaid .edgeLabel span,
    .panel-after .mermaid .edgeLabel foreignObject div { background-color: var(--panel-after) !important; }
    .panel:not(.panel-before):not(.panel-after) .mermaid .edgeLabel span,
    .panel:not(.panel-before):not(.panel-after) .mermaid .edgeLabel foreignObject div {
      background-color: var(--panel) !important;
    }
    html[data-theme="dark"] .mermaid .edgeLabel,
    html[data-theme="dark"] .mermaid .edgeLabel span,
    html[data-theme="dark"] .mermaid .edgeLabel foreignObject div { color: var(--mermaid-edge-ink) !important; }

    @media (max-width: 1100px) {
      .side-chrome {
        position: static;
        left: auto; top: auto;
        width: auto;
        margin: 1rem 1.25rem 0;
      }
      .side-nav {
        flex-direction: row; flex-wrap: wrap; gap: 0.25rem;
        box-shadow: none;
      }
      .page-main { padding: 0 1.25rem; }
      .side-nav-label { width: 100%; margin-bottom: 0.25rem; }
      .side-nav a { border-left: none; border-bottom: 2px solid transparent; }
      .side-nav a.is-active { border-left: none; border-bottom-color: var(--nav-active); }
    }
    @media (max-width: 800px) {
      .ba { grid-template-columns: 1fr; }
      .caller-grid { grid-template-columns: 1fr; }
      .shell { padding-left: 0; padding-right: 0; }
      .hero { padding-top: 3.5rem; }
      #theme-toggle { top: 0.85rem; right: 0.85rem; }
    }
    @media (prefers-reduced-motion: reduce) {
      body, #theme-toggle { transition: none; }
      #theme-toggle:hover { transform: none; }
      .legend-card-toggle .legend-chevron { transition: none; }
    }
  </style>
</head>
<body>
  <button type="button" id="theme-toggle" aria-label="Toggle theme"></button>

  <div class="page">
    <aside class="side-chrome" aria-label="Page controls">
      <nav class="side-nav" aria-label="On this page">
        <p class="side-nav-label">On this page</p>
        <a href="#top" data-nav="top"><span class="nav-num">↑</span>Overview</a>
        <a href="#c01" data-nav="c01"><span class="nav-num">01</span>Candidate title</a>
        <a href="#also" data-nav="also"><span class="nav-num">·</span>Also noted</a>
        <a href="#reco" data-nav="reco"><span class="nav-num">★</span>Recommendation</a>
      </nav>

      <div class="side-legend" aria-label="Legends">
        <div class="legend-card" data-legend="tags" data-open="true">
          <button type="button" class="legend-card-toggle" aria-expanded="true" aria-controls="legend-tags">
            <span>Tags</span>
            <svg class="legend-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
          </button>
          <div id="legend-tags" class="legend-card-body">
            <ul class="legend-items">
              <li class="legend-item"><span class="tag tag-strong legend-tag">Strong</span><span class="legend-desc">clear, high-leverage fix</span></li>
              <li class="legend-item"><span class="tag tag-worth legend-tag">Worth exploring</span><span class="legend-desc">needs judgment</span></li>
              <li class="legend-item"><span class="tag tag-spec legend-tag">Speculative</span><span class="legend-desc">hypothesis, not locked</span></li>
              <li class="legend-item"><span class="tag tag-danger legend-tag">Reproduced</span><span class="legend-desc">verified live</span></li>
              <li class="legend-item"><span class="tag tag-dep legend-tag">ports &amp; adapters</span><span class="legend-desc">dependency category</span></li>
            </ul>
          </div>
        </div>
        <div class="legend-card" data-legend="diagrams" data-open="true">
          <button type="button" class="legend-card-toggle" aria-expanded="true" aria-controls="legend-diagrams">
            <span>Diagrams</span>
            <svg class="legend-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
          </button>
          <div id="legend-diagrams" class="legend-card-body">
            <ul class="legend-items">
              <li class="legend-item"><span class="legend-swatch legend-swatch-shallow" aria-hidden="true"></span><span class="legend-desc"><strong>Hatched red</strong> — shallow</span></li>
              <li class="legend-item"><span class="legend-swatch legend-swatch-deep" aria-hidden="true"></span><span class="legend-desc"><strong>Solid green</strong> — deep module</span></li>
            </ul>
          </div>
        </div>
      </div>
    </aside>

    <div class="page-main">
      <header id="top" class="shell hero">
        <p class="hero-eyebrow">Architecture review · {{date}}</p>
        <h1 class="hero-title">{{repo}}</h1>
        <div class="chip-row"><span class="ctx">GLOSSARY.md</span><span class="ctx">no ADRs</span></div>
      </header>

      <main class="shell stack">
        <section id="c01" class="card">
          <div class="card-hd">
            <div>
              <p class="cand-kicker">Candidate 01</p>
              <h2 class="cand-title">…sentence-case title…</h2>
              <div class="tag-row">
                <span class="tag tag-strong">Strong</span>
                <span class="tag tag-dep">ports &amp; adapters</span>
                <span class="tag tag-danger">Reproduced</span>
              </div>
            </div>
          </div>
          <div class="card-bd">
            <div>
              <h3 class="label">Files</h3>
              <div class="chip-row" style="margin-top:0;"><span class="chip">path:lines</span></div>
            </div>
            <div>
              <h3 class="label">Problem</h3>
              <p class="prose">2–4 sentences: friction, where it bites, why it matters.</p>
              <div class="callout-red">
                <h4>⚠ Reproduced — …</h4>
                <pre class="cli">$ …actual pasted output…</pre>
              </div>
              <div class="callout-amber">
                <p><strong>contradicts ADR-0007</strong> — but worth reopening because…</p>
              </div>
            </div>
            <div><h3 class="label">Solution</h3><p class="prose">2–4 sentences: module, narrow interface, deletion-test pass.</p></div>
            <div>
              <h3 class="label">Before / After</h3>
              <div class="ba">
                <div class="panel panel-before"><p class="panel-kicker">BEFORE — …</p><div class="mermaid">graph TD …</div><p class="panel-cap">…</p></div>
                <div class="panel panel-after"><p class="panel-kicker">AFTER — …</p><div class="mermaid">graph TD …</div><p class="panel-cap">…</p></div>
              </div>
            </div>
            <div>
              <h3 class="label">Wins</h3>
              <ul class="benefits"><li>Tests hit one interface</li><li>Pricing stops leaking</li><li>Delete 4 shallow wrappers</li></ul>
            </div>
          </div>
        </section>

        <section id="also" class="card also">
          <div class="also-bd"><p class="hero-eyebrow">Also noted, not a candidate</p><h2 class="also-title">…</h2><ul class="benefits">…</ul></div>
        </section>

        <section id="reco" class="reco">
          <p class="reco-eyebrow">Top recommendation</p>
          <h2 class="reco-title"><a href="#c01">…candidate title…</a></h2>
          <div class="reco-body"><p>One sentence why (prefer reproduced defects).</p><p class="reco-ask">Which of these would you like to explore?</p></div>
        </section>
      </main>
    </div>
  </div>

<script type="module">
    import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs";

    const root = document.documentElement;
    const btn = document.getElementById("theme-toggle");
    const key = "architecture-review-theme-soft";

    function theme() {
      return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
    }

    /** Theme-aware fills: red ≈ callout, green ≈ deep mass / its border.
     *  Use `.+` (not a character-class with \\n) — literal newlines inside `/…/`
     *  are a SyntaxError and kill the whole module (theme toggle included). */
    function themedSource(src, dark) {
      if (!dark) {
        return src
          .replace(/style A fill:.+/g, "style A fill:#fecaca,color:#7f1d1d,stroke:#fca5a5")
          .replace(/style B fill:.+/g, "style B fill:#fecaca,color:#7f1d1d,stroke:#fca5a5")
          .replace(/style C fill:.+/g, "style C fill:#fecaca,color:#7f1d1d,stroke:#fca5a5")
          .replace(/style M fill:.+/g, "style M fill:#86efac,color:#14532d,stroke:#059669,stroke-width:3px");
      }
      return src
        .replace(/style A fill:.+/g, "style A fill:#7f1d1d,color:#eee,stroke:#fca5a5")
        .replace(/style B fill:.+/g, "style B fill:#7f1d1d,color:#eee,stroke:#fca5a5")
        .replace(/style C fill:.+/g, "style C fill:#7f1d1d,color:#eee,stroke:#fca5a5")
        .replace(/style M fill:.+/g, "style M fill:#14532d,color:#34d399,stroke:#059669,stroke-width:3px");
    }

    async function paintMermaid() {
      const dark = theme() === "dark";
      const nodes = [...document.querySelectorAll(".mermaid")];
      for (const [i, n] of nodes.entries()) {
        if (!n.dataset.src) n.dataset.src = n.textContent;
        n.removeAttribute("data-processed");
        n.removeAttribute("data-svg-id");
        n.textContent = themedSource(n.dataset.src, dark);
        n.id = "mmd-" + i;
      }
      mermaid.initialize({
        startOnLoad: false,
        theme: dark ? "dark" : "neutral",
        securityLevel: "loose",
        themeVariables: dark
          ? {
              darkMode: true,
              background: "transparent",
              primaryTextColor: "#eee",
              secondaryTextColor: "#eee",
              tertiaryTextColor: "#ddd",
              lineColor: "#a8a29e",
              textColor: "#eee",
              mainBkg: "#1c1917",
              nodeBorder: "#44403c",
              clusterBkg: "#1c1917",
              titleColor: "#eee",
              edgeLabelBackground: "transparent",
              fontFamily: "IBM Plex Sans, system-ui, sans-serif",
            }
          : {
              darkMode: false,
              background: "transparent",
              primaryTextColor: "#1c1917",
              edgeLabelBackground: "transparent",
              fontFamily: "IBM Plex Sans, system-ui, sans-serif",
            },
      });
      if (nodes.length) await mermaid.run({ nodes });

      /* Match edge-label chips to the panel tint behind the SVG (before=red, after=green). */
      for (const n of nodes) {
        const panel = n.closest(".panel");
        if (!panel) continue;
        const bg = getComputedStyle(panel).backgroundColor;
        n.querySelectorAll(".edgeLabel rect").forEach((r) => {
          r.setAttribute("fill", bg);
          r.style.fill = bg;
        });
        n.querySelectorAll(".edgeLabel span, .edgeLabel foreignObject div").forEach((el) => {
          el.style.backgroundColor = bg;
          el.style.color = getComputedStyle(root).getPropertyValue("--mermaid-edge-ink").trim() || (dark ? "#fafaf9" : "#1c1917");
        });
      }
    }

    const iconSun =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>';
    const iconMoon =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 14.5A8.5 8.5 0 1 1 9.5 3a7 7 0 0 0 11.5 11.5z"/></svg>';

    function syncBtn() {
      const dark = theme() === "dark";
      btn.innerHTML = dark ? iconSun : iconMoon;
      btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    }

    const saved = localStorage.getItem(key);
    if (saved === "dark" || saved === "light") root.setAttribute("data-theme", saved);
    syncBtn();

    btn.addEventListener("click", async () => {
      const next = theme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem(key, next);
      syncBtn();
      await paintMermaid();
    });

    document.querySelectorAll(".legend-card").forEach((card) => {
      const legendBtn = card.querySelector(".legend-card-toggle");
      const legendKey = "architecture-review-legend-" + card.dataset.legend;
      function setOpen(open) {
        card.dataset.open = open ? "true" : "false";
        legendBtn.setAttribute("aria-expanded", open ? "true" : "false");
        localStorage.setItem(legendKey, open ? "open" : "closed");
      }
      setOpen(localStorage.getItem(legendKey) !== "closed");
      legendBtn.addEventListener("click", () => setOpen(card.dataset.open !== "true"));
    });

    await paintMermaid();

    const navLinks = [...document.querySelectorAll(".side-nav a[data-nav]")];
    const sections = navLinks
      .map((a) => document.getElementById(a.dataset.nav))
      .filter(Boolean);

    function setActiveNav(id) {
      navLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.nav === id));
    }

    /* Click should light the target immediately — short trailing sections
       (#also, #reco) often cannot scroll their top past the spy line, so the
       scroll handler alone would never activate them. */
    navLinks.forEach((a) => {
      a.addEventListener("click", () => setActiveNav(a.dataset.nav));
    });

    /* Pick the last section whose top has crossed a line near the top of the
       viewport. Ratio-based IntersectionObserver skips tall sections (c01)
       because a short next section can claim a higher intersectionRatio first.
       Near document end, force the last nav target so #also / #reco are not
       skipped when the page cannot scroll their tops to the spy line. */
    function activeFromScroll() {
      const viewBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      if (viewBottom >= docHeight - 8) {
        setActiveNav(sections[sections.length - 1]?.id ?? "top");
        return;
      }
      const line = window.scrollY + Math.min(140, window.innerHeight * 0.22);
      let current = sections[0]?.id ?? "top";
      for (const s of sections) {
        const top = s.getBoundingClientRect().top + window.scrollY;
        if (top <= line) current = s.id;
        else break;
      }
      setActiveNav(current);
    }

    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          activeFromScroll();
          ticking = false;
        });
      },
      { passive: true }
    );
    activeFromScroll();
  </script>
</body>
</html>
```

## Layout & markup rules

Use only the scaffold classes below. The only permitted inline style is `style="margin-top:0"` on `.chip-row` inside `.card-bd`.

### Page shell

- `#theme-toggle`: top-right control (script injects the icon).
- `.page`: full-width wrapper.
- `.side-chrome`: left rail containing `.side-nav` and `.side-legend`.
- `.side-nav`: links to Overview, every candidate, Also noted, and Recommendation; each target must have a stable `id` and each link a matching `data-nav`.
- `.side-legend`: two independent `.legend-card` dropdowns, `Tags` and `Diagrams`; preserve `aria-expanded`, `aria-controls`, and localStorage state.
- `.page-main`: report column; `.hero` and `.stack` sit inside it. `.stack` keeps large bottom padding so short trailing sections (`#also`, `#reco`) can scroll to the nav spy line.

Hero children: `.hero-eyebrow` (include date) → `.hero-title` → `.chip-row` of `.ctx` chips. **No `.hero-lead` / intro paragraph.** Do not put the legend in the hero markup.

### Candidate card

```html
<section id="c01" class="card">
  <div class="card-hd">
    <div>
      <p class="cand-kicker">Candidate 01</p>
      <h2 class="cand-title">Sentence-case title</h2>
      <div class="tag-row">
        <span class="tag tag-strong">Strong</span>
        <span class="tag tag-dep">ports &amp; adapters</span>
        <span class="tag tag-danger">Reproduced</span>
      </div>
    </div>
  </div>
  <div class="card-bd">
    <div><h3 class="label">Files</h3>…</div>
    <div><h3 class="label">Problem</h3>…<!-- optional callout-red / callout-amber --></div>
    <div><h3 class="label">Solution</h3>…</div>
    <div><h3 class="label">Before / After</h3>…</div>
    <div><h3 class="label">Wins</h3>…</div>
  </div>
</section>
```

Keep that section order. Do not put Before / After above Problem / Solution.

- `.tag-strong`: strong recommendation.
- `.tag-worth`: worth exploring.
- `.tag-spec`: speculative, or a deliberately rejected line-count trap — include only when that trap genuinely tempts (see SKILL.md); never invent a ceremony card.
- `.tag-danger`: reproduced defect; optional on Strong cards.
- `.tag-dep`: required dependency category — one of `in-process`, `local-substitutable`, `ports & adapters`, `mock`.

Body copy: Problem / Solution each carry 2–4 sentences — use one `<p class="prose">` (or two at an idea boundary) to give the complete picture without drifting into an essay. Label Wins (not Benefits): `<ul class="benefits"><li>…</li></ul>` with ≤6 words per item, glossary terms only. Inline identifiers: `<span class="code">`. Section eyebrows: `<h3 class="label">`. Diagrams confirm the prose; if a diagram needs a paragraph to land, redraw the diagram.

### Evidence callouts

Only on `Reproduced` cards. Heading + pasted CLI; skip setup/interpretation paragraphs.

```html
<div class="callout-red">
  <h4>⚠ Reproduced — …</h4>
  <pre class="cli">$ actual pasted terminal output</pre>
</div>
```

### ADR callouts

One line when a candidate conflicts with an ADR worth reopening:

```html
<div class="callout-amber">
  <p><strong>contradicts ADR-0007</strong> — but worth reopening because…</p>
</div>
```

### Before / After (required per candidate)

```html
<div class="ba">
  <div class="panel panel-before">
    <p class="panel-kicker">BEFORE — …</p>
    <!-- diagram -->
    <p class="panel-cap">…caption…</p>
  </div>
  <div class="panel panel-after">
    <p class="panel-kicker">AFTER — …</p>
    <!-- diagram -->
    <p class="panel-cap">…caption…</p>
  </div>
</div>
```

- **Before / temptation** → always `.panel-before`
- **After / leave-it** → always `.panel-after`
- Captions → `.panel-cap` under the diagram, not inside it

### Diagram patterns (mix across candidates)

**1. Mermaid** (seam / module graphs):

**Node-ID convention (required).** `themedSource()` recolors nodes by their ID letter, not by the `style` you write, so the ID decides the theme-aware color:

- **Shallow nodes → `A`, `B`, `C`** (repainted red in both themes)
- **Deep module → `M`** (repainted green)
- **Any other ID → neutral** (no theme-aware repaint — never give it a hardcoded shallow/deep `style`, it won't recolor on toggle)

Give shallow nodes IDs `A`/`B`/`C` and the single deep module ID `M`. Do not style a deep module on `C` (it will paint red) or use ad-hoc IDs like `P`/`L`/`S` for colored nodes (they stay light-only in dark mode). Use neutral IDs (`Y`, `D`, `R`, …) only for uncolored nodes.

```html
<div class="mermaid">
graph TD
  A[writer] -->|"edge label"| M[deep module]
  M --> D[(artifact)]
  style A fill:#fecaca,color:#7f1d1d,stroke:#fca5a5
  style M fill:#86efac,color:#14532d,stroke:#059669,stroke-width:3px
</div>
```

**2. Stacked shallow mass** (duplicated knowledge):

```html
<div class="diagram-col">
  <div class="mass shallow">
    <p class="mass-title">module_name</p>
    <p class="mass-meta">shared bits · <span class="warn">divergence</span></p>
  </div>
</div>
```

**3. Deep core stack** (narrow interface over mass):

```html
<div class="diagram-flow">
  <div class="caller-grid">…<div class="caller">…</div>…</div>
  <div class="flow-arrow" aria-hidden="true">↓</div>
  <div class="walk-lip"><p class="mass-title">interface()</p></div>
  <div class="walk-core deep"><p>implementation detail lines</p></div>
</div>
```

**4. Inline SVG** (rejection / leave-it diagrams):

```html
<svg class="diagram-svg" viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
  <rect fill="var(--shallow-a)" stroke="var(--shallow-stroke)" …/>
  <text fill="var(--svg-ink)" …/>
</svg>
```

### Also noted & recommendation

Also-noted: title + short bullets only. Recommendation: linked candidate title, one why-sentence, ask — no essay.

```html
<section id="also" class="card also">
  <div class="also-bd">
    <p class="hero-eyebrow">Also noted, not a candidate</p>
    <h2 class="also-title">…</h2>
    <ul class="benefits">…</ul>
  </div>
</section>

<section id="reco" class="reco">
  <p class="reco-eyebrow">Top recommendation</p>
  <h2 class="reco-title"><a href="#c01">…candidate title…</a></h2>
  <div class="reco-body">
    <p>One sentence why (prefer reproduced defects).</p>
    <p class="reco-ask">Which of these would you like to explore?</p>
  </div>
</section>
```

In `.reco-body`, code spans use `<span class="code">`.

## Tone

Plain English, concise — architectural nouns and verbs come straight from the `codebase-design` skill. Concision is not an excuse to drift.

**Use exactly:** module, interface, implementation, depth, deep, shallow, seam, adapter, leverage, locality.

**Never substitute:** component, service, unit (for module) · API, signature (for interface) · boundary (for seam) · layer, wrapper (for module, when you mean module).

**Phrasings that fit:**

- "Order intake module is shallow — interface nearly matches the implementation."
- "Pricing leaks across the seam."
- "Deepen: one interface, one place to test."
- "Two adapters justify the seam: HTTP in prod, in-memory in tests."

**Wins** are ≤6-word glossary gains: *"bugs concentrate here"*, *"one interface, N callers"*, *"tests hit one seam"*. Don't write *"easier to maintain"* or *"cleaner code"*.

No hedging, no throat-clearing, no "it's worth noting that…". If a sentence could be a bullet, make it a bullet. If a bullet could be cut, cut it.

## Mermaid & diagrams (scaffold behavior)

- Store source in `data-src` on first paint; re-run `paintMermaid()` on theme toggle
- `themedSource()` rewrites `style A|B|C` (shallow) and `style M` (deep) **by node ID** — only those four IDs are theme-aware. Give colored nodes those IDs; see the node-ID convention above.
- Light fills: shallow nodes `#fecaca` / `#7f1d1d`; deep module `#86efac` / `#14532d`
- Dark fills: shallow `#7f1d1d`; deep `#14532d` — see `themedSource()` in the scaffold script
- `edgeLabelBackground: transparent`; after render, set edge-label rect/span background to the parent `.panel` computed `backgroundColor`
- Inline SVG: `var(--shallow-a)`, `var(--svg-ink)`, `var(--neutral-fill)`, etc.
