# HTML Report Format

The architectural review is a **self-contained editorial document**, not a dashboard. Save it outside the repo — see [SKILL.md](SKILL.md) step 2 (never a temp dir).

**Design source of truth:** the polished soft editorial look in `scripts-review-architecture-review-20260716-173309.html` — Plex Sans body, sentence-case titles, soft rounded cards (`1rem`), filled pills, stone light + soft dark via a **circular sun/moon theme toggle**, subtle red/green page wash, red-tinted **before** panels and green-tinted **after** panels. Keep the **editorial craft**: hero framing, multi-paragraph Problem/Solution, Locality/Leverage/Tests Benefits, pasted CLI evidence, mixed diagrams, dark Top recommendation essay.

**Do not use Tailwind.** Soft stone CSS variables + semantic classes below. No React/DC runtime. No sharp all-mono “terminal paper” chrome, no sticky TOC requirement, no bracketed `[ STRONG ]` labels, no `[ Dark ]` / `[ Light ]` text toggle.

## Pre-ship checklist

1. Soft light/dark CSS variables + **circular sun/moon** theme toggle that re-inits Mermaid — **no** `cdn.tailwindcss.com`
2. Filled rounded-full pills: `Strong` / `Worth exploring` / `Speculative` (not bracketed)
3. Hero framing (`.shell.hero`) + context chips; sentence-case candidate titles (`.cand-title`)
4. Multi-paragraph Problem/Solution + Locality/Leverage/Tests Benefits
5. Body = Plex Sans; mono only for labels, chips, code, CLI transcripts
6. Before/After: `.panel-before` (red tint) / `.panel-after` (green tint); Mermaid edge labels match panel background
7. Inline SVG diagrams use theme tokens (`var(--shallow-a)`, `var(--svg-ink)`, etc.), not hard-coded light-only hex
8. `prefers-reduced-motion` respected; theme toggle has `aria-label` and visible `:focus-visible` ring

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
        radial-gradient(1200px 600px at 12% -10%, var(--wash), transparent 60%),
        radial-gradient(900px 500px at 100% 0%, var(--wash-2), transparent 55%);
    }
    header, main, #theme-toggle { position: relative; z-index: 1; }
    ::selection { background: var(--selection); }
    a { color: var(--link); }
    :focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }

    :root, html[data-theme="light"] {
      --page: #f5f5f4;
      --wash: rgba(254, 242, 242, 0.55);
      --wash-2: rgba(236, 253, 245, 0.45);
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
      --callout-red-bg: #fef2f2;
      --callout-red-border: #fca5a5;
      --callout-red-title: #7f1d1d;
      --callout-red-text: #7f1d1d;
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
      --link: #047857;
      --selection: #d6d3d1;
      --focus: #059669;
      --toggle-shadow: 0 2px 10px rgba(28, 25, 23, 0.08);
      --toggle-shadow-hover: 0 4px 16px rgba(28, 25, 23, 0.12);
      --card-shadow: 0 1px 2px rgba(28, 25, 23, 0.04);
    }

    html[data-theme="dark"] {
      --page: #0c0a09;
      --wash: rgba(127, 29, 29, 0.18);
      --wash-2: rgba(5, 46, 28, 0.22);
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
      --callout-red-bg: #1c0a0a;
      --callout-red-border: #7f1d1d;
      --callout-red-title: #fecaca;
      --callout-red-text: #fca5a5;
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
    .hero-lead { font-size: 1.125rem; line-height: 1.7; color: var(--muted); max-width: 42rem; margin: 0; }
    .hero-lead strong { color: var(--ink); font-weight: 500; }
    .chip-row { margin-top: 1.65rem; display: flex; flex-wrap: wrap; gap: 0.45rem; }
    .legend { margin: 1.65rem 0 0; font-size: 0.875rem; color: var(--muted); max-width: 42rem; line-height: 1.65; }
    .stack { padding: 0 0 6.5rem; display: flex; flex-direction: column; gap: 2.75rem; }

    .mono { font-family: "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace; }
    .prose { font-size: 1rem; line-height: 1.7; color: var(--body); max-width: 65ch; }
    .prose + .prose, .prose p + p { margin-top: 0.85rem; }
    .code {
      font-family: "IBM Plex Mono", ui-monospace, monospace; font-size: 0.875em;
      background: var(--code-bg); padding: 0.12em 0.38em; border-radius: 0.25rem;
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
      display: flex; align-items: flex-start; justify-content: space-between; gap: 1.5rem; flex-wrap: wrap;
    }
    .card-bd { padding: 1.65rem 2rem 2.15rem; display: flex; flex-direction: column; gap: 1.65rem; }
    .cand-kicker {
      font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-size: 0.75rem; color: var(--label); margin: 0 0 0.55rem;
    }
    .cand-title {
      font-size: clamp(1.45rem, 2.5vw, 1.75rem); font-weight: 600; letter-spacing: -0.02em;
      margin: 0; line-height: 1.22; max-width: 36rem;
    }
    .pill-row { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: flex-start; }
    .pill {
      display: inline-flex; align-items: center; padding: 0.4rem 0.85rem; border-radius: 9999px;
      font-size: 0.7rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase;
      white-space: nowrap; flex-shrink: 0;
    }
    .pill-strong { background: var(--strong-bg); color: var(--strong-fg); }
    .pill-worth  { background: var(--worth-bg); color: var(--worth-fg); }
    .pill-spec   { background: var(--spec-bg); color: var(--spec-fg); }
    .pill-danger { background: var(--danger-bg); color: var(--danger-fg); }
    .chip {
      display: inline-block; padding: 0.25rem 0.55rem; background: var(--chip);
      border: 1px solid var(--chip-border); border-radius: 0.35rem;
      font-family: "IBM Plex Mono", ui-monospace, monospace; font-size: 0.8rem;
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
    .mass-meta .warn { color: #b91c1c; }
    html[data-theme="dark"] .mass-meta .warn { color: #fca5a5; }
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
      gap: 0.6rem; color: var(--body); line-height: 1.65; max-width: 65ch;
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
    .reco-body {
      max-width: 42rem; display: flex; flex-direction: column; gap: 1rem;
      line-height: 1.7; color: var(--reco-ink);
    }
    .reco-body p { margin: 0; }
    .reco-body .mono { font-size: 0.9em; color: var(--reco-strong); }
    .reco-body strong { color: var(--reco-strong); }
    .reco-ask { color: var(--reco-muted); font-size: 0.875rem; }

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
    html[data-theme="dark"] .mermaid .edgeLabel foreignObject div { color: #eee !important; }

    @media (max-width: 800px) {
      .ba { grid-template-columns: 1fr; }
      .caller-grid { grid-template-columns: 1fr; }
      .shell { padding-left: 1.25rem; padding-right: 1.25rem; }
      .hero { padding-top: 3.5rem; }
      #theme-toggle { top: 0.85rem; right: 0.85rem; }
    }
    @media (prefers-reduced-motion: reduce) {
      body, #theme-toggle { transition: none; }
      #theme-toggle:hover { transform: none; }
    }
  </style>
</head>
<body>
  <button type="button" id="theme-toggle" aria-label="Toggle theme"></button>

  <header class="shell hero">
    <p class="hero-eyebrow">Architecture review</p>
    <h1 class="hero-title">{{repo}}</h1>
    <p class="hero-lead">…framing paragraph…</p>
    <div class="chip-row">
      <span class="ctx">…</span>
    </div>
    <p class="legend">Legend: hatched red mass = shallow; solid green mass = deep module.</p>
  </header>

  <main class="shell stack">
    <section id="c01" class="card">
      <div class="card-hd">
        <div>
          <p class="cand-kicker">Candidate 01</p>
          <h2 class="cand-title">…sentence-case title…</h2>
        </div>
        <div class="pill-row">
          <span class="pill pill-strong">Strong</span>
        </div>
      </div>
      <div class="card-bd">
        <div>
          <h3 class="label">Files</h3>
          <div class="chip-row" style="margin-top:0;">
            <span class="chip">path:lines</span>
          </div>
        </div>
        <div>
          <h3 class="label">Problem</h3>
          <p class="prose">…</p>
          <div class="callout-red">
            <h4>⚠ Reproduced …</h4>
            <p>…</p>
            <pre class="cli">$ …</pre>
          </div>
        </div>
        <div>
          <h3 class="label">Solution</h3>
          <p class="prose">…</p>
        </div>
        <div>
          <h3 class="label">Before / After</h3>
          <div class="ba">
            <div class="panel panel-before">
              <p class="panel-kicker">BEFORE — …</p>
              <div class="mermaid">graph TD …</div>
              <p class="panel-cap">…caption…</p>
            </div>
            <div class="panel panel-after">
              <p class="panel-kicker">AFTER — …</p>
              <div class="mermaid">graph TD …</div>
              <p class="panel-cap">…caption…</p>
            </div>
          </div>
        </div>
        <div>
          <h3 class="label">Benefits</h3>
          <ul class="benefits">
            <li><strong>Locality:</strong> …</li>
            <li><strong>Leverage:</strong> …</li>
            <li><strong>Tests:</strong> …</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="card also">
      <div class="also-bd">
        <p class="hero-eyebrow" style="margin-bottom:0.75rem;">Also noted, not a candidate</p>
        <h2 class="also-title">…</h2>
        <ul class="benefits">…</ul>
      </div>
    </section>

    <section id="reco" class="reco">
      <p class="reco-eyebrow">Top recommendation</p>
      <h2 class="reco-title">…</h2>
      <div class="reco-body">
        <p>…</p>
        <p class="reco-ask">Which of these would you like to explore?</p>
      </div>
    </section>
  </main>

<script type="module">
    import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs";

    const root = document.documentElement;
    const btn = document.getElementById("theme-toggle");
    const key = "architecture-review-theme-soft";

    function theme() {
      return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
    }

    /** Theme-aware fills: red ≈ callout, green ≈ deep mass / its border. */
    function themedSource(src, dark) {
      if (!dark) {
        return src
          .replace(/style A fill:[^\n]+/g, "style A fill:#fecaca,color:#7f1d1d,stroke:#fca5a5")
          .replace(/style B fill:[^\n]+/g, "style B fill:#fecaca,color:#7f1d1d,stroke:#fca5a5")
          .replace(/style C fill:[^\n]+/g, "style C fill:#fecaca,color:#7f1d1d,stroke:#fca5a5")
          .replace(/style M fill:[^\n]+/g, "style M fill:#86efac,color:#14532d,stroke:#059669,stroke-width:3px");
      }
      return src
        .replace(/style A fill:[^\n]+/g, "style A fill:#7f1d1d,color:#eee,stroke:#fca5a5")
        .replace(/style B fill:[^\n]+/g, "style B fill:#7f1d1d,color:#eee,stroke:#fca5a5")
        .replace(/style C fill:[^\n]+/g, "style C fill:#7f1d1d,color:#eee,stroke:#fca5a5")
        .replace(/style M fill:[^\n]+/g, "style M fill:#14532d,color:#eee,stroke:#059669,stroke-width:3px");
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
          if (dark) el.style.color = "#eee";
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
    await paintMermaid();

    btn.addEventListener("click", async () => {
      const next = theme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem(key, next);
      syncBtn();
      await paintMermaid();
    });
  </script>
</body>
</html>
```

## Layout & markup rules

Use the scaffold classes. **Do not** add Tailwind, inline `max-width`/`padding` on header/main, or bracketed strength labels. The only permitted inline style is `style="margin-top:0"` on `.chip-row` inside `.card-bd`.

### Page shell

| Region | Markup |
|---|---|
| Theme toggle | `<button type="button" id="theme-toggle" aria-label="Toggle theme"></button>` |
| Hero | `<header class="shell hero">` |
| Main stack | `<main class="shell stack">` |

Hero children: `.hero-eyebrow` (uppercase mono kicker) → `.hero-title` (repo name, sentence case) → `.hero-lead` (framing paragraph; `<strong>` for depth/seams/locality/leverage) → `.chip-row` of `.ctx` chips (missing CONTEXT.md, test counts, etc.) → `.legend` (hatched red / solid green key).

### Candidate card

```
<section class="card">
  <div class="card-hd">
    <div>
      <p class="cand-kicker">Candidate 01</p>
      <h2 class="cand-title">Sentence-case title</h2>
    </div>
    <div class="pill-row">…pills…</div>
  </div>
  <div class="card-bd">
    <div><h3 class="label">Files</h3>…</div>
    <div><h3 class="label">Problem</h3>…</div>
    …
  </div>
</section>
```

| Pill class | When |
|---|---|
| `.pill-strong` | Strong recommendation |
| `.pill-worth` | Worth exploring |
| `.pill-spec` | Speculative / rejected trap |
| `.pill-danger` | Reproduced data loss (optional second pill on Strong cards) |

Body copy: `.prose` paragraphs. Inline identifiers: `<span class="code">`. Section eyebrows: `<h3 class="label">`.

### Evidence callouts

```html
<div class="callout-red">
  <h4>⚠ Reproduced data loss — …</h4>
  <p>…setup…</p>
  <pre class="cli">$ actual pasted terminal output</pre>
  <p>…interpretation if needed…</p>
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

- **Before / temptation** → always `.panel-before` (red tint)
- **After / leave-it** → always `.panel-after` (green tint; kicker color via `--after-ink`)
- Captions → `.panel-cap` under the diagram, not inside it

### Diagram patterns (mix across candidates)

**1. Mermaid** (seam / module graphs):

```html
<div class="mermaid">
graph TD
  A[writer] -->|"edge label"| F[(artifact)]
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

```html
<section class="card also">
  <div class="also-bd">
    <p class="hero-eyebrow" style="margin-bottom:0.75rem;">Also noted, not a candidate</p>
    <h2 class="also-title">…</h2>
    <ul class="benefits">…</ul>
  </div>
</section>

<section id="reco" class="reco">
  <p class="reco-eyebrow">Top recommendation</p>
  <h2 class="reco-title">…</h2>
  <div class="reco-body">
    <p>…essay…</p>
    <p class="reco-ask">Which of these would you like to explore?</p>
  </div>
</section>
```

In `.reco-body`, code spans use `<span class="mono">`; emphasis on order uses `<strong>`.

## Mermaid & diagrams

- Store source in `data-src` on first paint; re-run `paintMermaid()` on theme toggle
- Light fills: shallow nodes `#fecaca` / `#7f1d1d`; deep module `#86efac` / `#14532d`
- Dark fills: shallow `#7f1d1d`; deep `#14532d` — see `themedSource()` in scaffold script
- `edgeLabelBackground: transparent`; after render, set edge-label rect/span background to the parent `.panel` computed `backgroundColor` so labels like `echo ===== $f =====` blend into the panel tint
- Inline SVG: use `var(--shallow-a)`, `var(--svg-ink)`, `var(--neutral-fill)`, etc. — never light-only hex on elements that must read in dark mode

## Content premises

Unchanged: deletion test; comments ≠ code; line-count ≠ depth; reproduce + paste CLI; Benefits = Locality / Leverage / Tests; chrome without density fails.

## Tone

Glossary: **module**, **interface**, **implementation**, **depth**, **deep**, **shallow**, **seam**, **adapter**, **leverage**, **locality**.

## Revision

SKILL.md step 4 revises in place. Strike wrong claims; correction callout beside them.
