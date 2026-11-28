# YorkU Navigator: UI design brief

Status: recommended design, one direction. Author: design lead pass, 2026-11-28.
Scope: web/ (Next.js App Router, plain CSS variables, inline SVG, no new dependencies, no network fonts).
Replaces the generic red-hero plus cards look with a "wayfinding" identity: courses are stops, prerequisites are routes.

Sources looked at: specs/05, 01, 06, state.md, current globals.css and ReqView.tsx. uoftindex.com course page was fetched (WebFetch returns text only).
Observed on uoftindex: breadcrumb, identity block, action row, description then requirements, student-sourced grades labelled "not official", methodology and "Report an issue" links, footer disclaimer and version string, casual peer tone. NOT observable: the /courses directory (shows "Loading courses"), the interactive prerequisite tree, collapsed term data, dark mode, tray and palette behaviour. Our design takes the quality bar (density, honest labelling, trust cues) only. Nothing of its layout, colour, copy or mascot is reused.

Contents
1. Principles, brand, wordmark and logo
2. Design tokens (CSS)
3. Component specs
4. Page specs
5. Graph spec
6. Copywriting
7. Accessibility checklist
8. Implementation plan and cheap "wow" details

---

## 1. Principles, brand, logo

### 1.1 Design principles

1. **Unknown is a first-class state, never zero.** Every field the catalogue lacks (terms, sections, instructors, ratings, grades) renders as an explicit "Not in our data" block with a dashed outline. We never print 0, "None", "N/A" or an empty cell for something we do not know. "None" is only used when the catalogue positively says there are none (for example no exclusions listed).
2. **Show the route, not the list.** Prerequisites are paths. Wherever a requirement, a graph or a hero appears, use the same metro-line visual grammar: stops (courses), a line (the path), forks (OR), joins (AND). One visual idea everywhere.
3. **Interpretation status is the trust language.** Interpreted (solid), Partly (half-filled, dashed edge), Not interpreted (hollow, hatched). Always shape plus text plus colour, never colour alone. The original calendar wording is always one click away.
4. **Calm, dense, confident.** Warm paper surfaces, ink-blue type, one vermilion accent used sparingly for "you are here", focus-adjacent highlights and primary calls to action. No gradients on content, no decorative shadows, hairlines instead of boxes inside boxes.
5. **Codes are the identity.** Course codes are set in a mono stack with tabular numerals and are the loudest element on any row. Titles second, credits third.
6. **Honest provenance is visible, not buried.** Freshness date, source link and Report button sit in the course header zone and footer of every data page, in small but readable type.
7. **Motion explains, never decorates.** Only CSS-only transitions of 120 to 240 ms (line draws, stop pulses, sheet slide). All disabled under prefers-reduced-motion. Nothing animates on scroll.

### 1.2 Name, tagline, brand idea

- Name: **YorkU Navigator**. Short form in tight spaces (tab title, tray): "Navigator".
- Tagline (primary): **Find your route through the courses.**
- Tagline (secondary, for meta description): **An unofficial, student-built guide to York University courses, requirements and prerequisite paths.**
- Brand idea: *wayfinding*. A course catalogue is a transit map nobody drew for you. Navigator draws it. Vocabulary used in UI copy sparingly: route, stop, junction, "starts here", "leads to". Do not over-theme: buttons still say "Search", "Compare", "Report".
- Not affiliated: the mark uses no York University shape, lion, "Y" glyph or red/white pairing. The footer disclaimer always accompanies the logo on the About page.

### 1.3 Wordmark and logo mark

Mark: a rounded square in ink blue containing a metro-style route that leaves a small origin stop, bends at 45 degrees, and ends at a vermilion destination stop with a white ring. It reads as "a path through courses" and as a stylised map pin/compass bearing at 16 px.

Wordmark: "YorkU" in weight 500, "Navigator" in weight 750, tracking -0.02em, the whole word in `--ink` (light) or `--text` (dark). The two weights create rhythm without a custom font.

Inline SVG (mark only, 32 x 32). Uses CSS variables so it themes automatically. Paste into `web/src/components/Logo.tsx` as a server component.

```html
<svg class="logo-mark" viewBox="0 0 32 32" width="28" height="28" role="img" aria-label="YorkU Navigator" xmlns="http://www.w3.org/2000/svg">
  <rect width="32" height="32" rx="9" fill="var(--logo-bg)"/>
  <!-- route line: origin, bend, destination -->
  <path d="M8 23.5 H14.5 L19.5 11.5 H24" fill="none" stroke="var(--logo-line)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- origin stop -->
  <circle cx="8" cy="23.5" r="3" fill="var(--logo-bg)" stroke="var(--logo-line)" stroke-width="2.2"/>
  <!-- destination stop with ring -->
  <circle cx="24" cy="11.5" r="4.6" fill="var(--logo-line)"/>
  <circle cx="24" cy="11.5" r="3" fill="var(--logo-dest)"/>
</svg>
```

Logo tokens: light `--logo-bg:#12395C; --logo-line:#FFFFFF; --logo-dest:#E4572E;` dark `--logo-bg:#7CC0F2; --logo-line:#08233A; --logo-dest:#C2410C;` (dark: line is dark ink on light-blue tile; destination stays warm). Contrast of white line on #12395C is 11.9:1; dark line #08233A on #7CC0F2 is 8.1:1.

Lockup (header): mark 28 px, gap 10 px, wordmark 18 px/1 (`font-size:1.125rem`). On <= 380 px hide "YorkU " and show only "Navigator" next to the mark? No: keep full name, it fits (about 150 px wide). Hide the tagline everywhere in header.

```html
<a class="brand" href="/" aria-label="YorkU Navigator, home">
  <!-- mark svg -->
  <span class="brand-word"><span class="brand-a">YorkU</span> <span class="brand-b">Navigator</span></span>
</a>
```

```css
.brand{display:inline-flex;align-items:center;gap:10px;color:var(--text);text-decoration:none;border-radius:var(--r-sm)}
.brand-word{font-size:1.125rem;letter-spacing:-.02em;line-height:1}
.brand-a{font-weight:500}
.brand-b{font-weight:750}
.brand:hover .logo-mark circle:last-child{transform:scale(1.15);transform-origin:24px 11.5px}
.logo-mark circle{transition:transform var(--dur-2) var(--ease-out)}
```

Favicon: `web/src/app/icon.svg` = same mark with hard-coded light colours (`#12395C`, `#fff`, `#E4572E`). Remove favicon.ico after verifying. `apple-icon.png` optional later.

---

## 2. Design tokens

Paste block into `web/src/app/globals.css` replacing the existing variables. Theme model unchanged: `:root` is light, `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {...} }` plus `:root[data-theme="dark"]`. Keep the existing no-flash script. Declare `color-scheme` per theme.

### 2.1 Palette rationale

"Harbour ink and signal vermilion on paper." Warm off-white paper (not pure white page) with white cards; deep ink-blue as the brand/primary (navigation, primary buttons, links); a single vermilion "waypoint" accent (a red-orange that nods to red without being York red or a pure white/red pairing); teal for Interpreted, amber for Partly, violet-slate for Not interpreted (deliberately not red, so "not interpreted" reads as neutral information, not an error). Dark theme is a deep blue-black (not grey) with lighter tints of the same hues.

### 2.2 Colour tokens

```css
:root{
  color-scheme: light;

  /* surfaces (layered: page < raised < sunken/hover) */
  --bg:#F6F4EF;            /* page paper */
  --surface:#FFFFFF;       /* cards, header, inputs */
  --surface-2:#EFECE4;     /* sunken: table heads, chips, lane A */
  --surface-3:#E6E2D7;     /* pressed, lane B, skeleton base */
  --overlay:rgb(14 24 33 / 48%);

  /* text */
  --text:#14202B;          /* 15.0:1 on bg, 16.5:1 on surface */
  --text-2:#475462;        /* 7.0:1 on bg, 6.6:1 on surface-2 */
  --text-3:#5F6C7A;        /* 4.9:1 on bg, 5.4:1 on surface (minimum for tertiary text, 12px+ only) */
  --ink:#12395C;           /* brand ink, headings accent, primary button bg: 10.8:1 on bg */
  --link:#0F4C81;          /* 7.3:1 on soft blue, > 8:1 on bg */

  /* borders */
  --border:#DAD5C8;        /* hairlines (decorative) */
  --border-strong:#8A8372; /* input and control outlines: 3.4:1 on bg (meets 3:1 non-text) */

  /* brand and accent */
  --brand:#12395C;
  --brand-hover:#0D2D4A;
  --brand-soft:#E1EAF3;    /* ink on this: 9.8:1 */
  --on-brand:#FFFFFF;      /* 11.9:1 on brand */
  --accent:#B8391A;        /* vermilion; text and UI on bg 5.3:1, on surface 5.8:1 */
  --accent-bright:#E4572E; /* decorative only (logo, route dots, underline); never for text */
  --accent-soft:#FBE7E0;
  --on-accent:#FFFFFF;     /* 5.8:1 on accent */

  /* semantic */
  --ok:#0B5E47;      --ok-soft:#DDF1E8;     /* 6.6:1 */
  --warn:#7A4B00;    --warn-soft:#FBEBC8;   /* 6.3:1 */
  --info:#0F4C81;    --info-soft:#DCEAF7;   /* 7.2:1 */

  /* interpretation status (text on soft, plus line colour for graphs) */
  --st-ok:#0B5E47;   --st-ok-soft:#DDF1E8;   --st-ok-line:#14916F;   /* Interpreted */
  --st-part:#7A4B00; --st-part-soft:#FBEBC8; --st-part-line:#B7791F; /* Partly */
  --st-none:#4B3F86; --st-none-soft:#E9E5F7; --st-none-line:#7B6BC4; /* Not interpreted: 7.2:1 */

  /* focus */
  --focus:#0B57D0;   /* 5.8:1 on bg */
  --focus-ring:0 0 0 2px var(--bg),0 0 0 4px var(--focus);

  /* graph */
  --lane-a:#F1EEE6; --lane-b:#EAE6DB;           /* alternating level lanes */
  --edge:#8A8372;                                /* edge stroke, 3.4:1 */
  --edge-hi:#12395C;                             /* highlighted edge */
  --node-bg:#FFFFFF; --node-stroke:#12395C;
  --subj-s:65%; --subj-l:32%;                    /* subject hue: hsl(H s l), min 3.47:1 on bg across all hues */
  --logo-bg:#12395C; --logo-line:#FFFFFF; --logo-dest:#E4572E;
}

/* DARK */
:root[data-theme="dark"]{ /* duplicate the same block inside @media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){...} } */
  color-scheme: dark;
  --bg:#0C141B;  --surface:#121C25;  --surface-2:#19252F;  --surface-3:#22313D;
  --overlay:rgb(2 6 10 / 66%);
  --text:#E8EEF2;   /* 15.9:1 on bg, 14.7:1 on surface */
  --text-2:#A9B7C3; /* 9.1:1 on bg, 7.6:1 on surface-2 */
  --text-3:#8D9CAA; /* 6.1:1 on surface */
  --ink:#7CC0F2;    /* 9.4:1 on bg */
  --link:#8EC5F5;
  --border:#25343F; --border-strong:#5A6B7A; /* 3.4:1 on bg */
  --brand:#7CC0F2; --brand-hover:#A4D4F7; --brand-soft:#12283A; --on-brand:#08233A; /* 8.1:1 */
  --accent:#FF8F6B; /* 8.3:1 on bg, 7.7:1 on surface */
  --accent-bright:#FF8F6B; --accent-soft:#33190F; --on-accent:#2A0D03; /* 8.1:1 */
  --ok:#6FE0B4;   --ok-soft:#0F2A22;     /* 9.5:1 */
  --warn:#F5C556; --warn-soft:#33270A;   /* 9.1:1 */
  --info:#8EC5F5; --info-soft:#10263B;   /* 8.4:1 */
  --st-ok:#6FE0B4;   --st-ok-soft:#0F2A22;   --st-ok-line:#3FBF93;
  --st-part:#F5C556; --st-part-soft:#33270A; --st-part-line:#D9A53A;
  --st-none:#BDB0F5; --st-none-soft:#252046; --st-none-line:#9486E0; /* 7.8:1 */
  --focus:#8AB4F8;  /* 8.8:1 on bg */
  --lane-a:#101A22; --lane-b:#0E1820;
  --edge:#5A6B7A; --edge-hi:#7CC0F2;
  --node-bg:#121C25; --node-stroke:#7CC0F2;
  --subj-s:70%; --subj-l:68%;   /* min 4.77:1 on bg across all hues */
  --logo-bg:#7CC0F2; --logo-line:#08233A; --logo-dest:#C2410C;
}
```

All ratios above were computed with the WCAG relative-luminance formula on the exact hex pairs. Text pairs are >= 4.9:1 everywhere (>= 6.1:1 in dark); button label pairs 5.8:1 to 11.9:1; control borders 3.4:1 (>= 3:1); focus ring 5.8:1 light, 8.8:1 dark. Not used for text: `--accent-bright`, `--border`, `--*-line`.

Do-not rules: never put `--text-3` below 12 px or on `--surface-3`; never use `--accent` for body text (it is allowed for short labels 14 px+ semi-bold, e.g. "You are here"); never signal status with colour alone.

### 2.3 Subject hue strategy (graphs, dots, legend)

Each subject code gets a stable hue from a golden-angle spread over its index in the sorted list of subject codes present in the catalogue (stable, independent of the filter):

```ts
// web/src/lib/subjectHue.ts
export const subjectHue = (idx: number) => Math.round((idx * 137.508) % 360);
export const subjectFill = (h: number) => `hsl(${h} var(--subj-s) var(--subj-l))`;
```

- Light: `hsl(H 65% 32%)` (worst-case contrast on bg is 3.47:1 at hue 60; all other hues are higher).
- Dark: `hsl(H 70% 68%)` (worst case 4.77:1 on bg).
- Tinted node backgrounds: `hsl(H 60% 94%)` light, `hsl(H 35% 16%)` dark, text always `--text`.
- Because 40+ subjects cannot be told apart by hue alone, hue is a grouping aid only. Subject is always also in text (the code), the legend lists only subjects present, and hovering a dot highlights all dots of that subject. Colour is never the only carrier.
- Faculty fallback: if more than 14 distinct subjects are drawn, dots collapse to 12 hues by `idx % 12` and the legend says "Colours repeat; hover or read the code".

### 2.4 Typography

System stacks only. No webfont download. Distinctiveness comes from weight, tracking, tabular numerals and the mono code style.

```css
:root{
  --font-sans: ui-sans-serif, "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, "SF Pro Text", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-display: ui-sans-serif, "Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, "SF Pro Display", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: ui-monospace, "Cascadia Code", "SF Mono", "JetBrains Mono", Menlo, Consolas, "Liberation Mono", monospace;

  /* scale (rem, base 16) : size / line-height / weight / tracking */
  --fs-xs:.75rem;    /* 12 / 1.4  / 500 / +.01em  captions, badges */
  --fs-sm:.875rem;   /* 14 / 1.5  / 400 / 0       meta, table */
  --fs-base:1rem;    /* 16 / 1.6  / 400 / 0       body */
  --fs-lg:1.125rem;  /* 18 / 1.5  / 500 / -.005em lead, row title */
  --fs-xl:1.375rem;  /* 22 / 1.3  / 650 / -.015em h3 */
  --fs-2xl:1.75rem;  /* 28 / 1.2  / 700 / -.02em  h2 */
  --fs-3xl:clamp(2rem,1.4rem + 2.4vw,2.75rem);   /* h1 page title, 1.12 */
  --fs-hero:clamp(2.25rem,1.3rem + 4vw,4rem);    /* home only, 1.04, weight 750, -.03em */
}
body{font-family:var(--font-sans);font-size:var(--fs-base);line-height:1.6;color:var(--text);background:var(--bg);font-feature-settings:"ss01","cv11";-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
h1,h2,h3{font-family:var(--font-display);text-wrap:balance;color:var(--text)}
.code,.mono{font-family:var(--font-mono);font-variant-numeric:tabular-nums;letter-spacing:0;font-weight:600;font-size:.94em}
.eyebrow{font-size:var(--fs-xs);font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--text-2)}
p{text-wrap:pretty;max-width:68ch}
```

Course code display rule: mono, weight 600, with the subject and number split by a thin space in the heading ("EECS 1012", but URL slug unchanged). In dense rows the code is `--ink`.

### 2.5 Spacing, radii, elevation, motion, focus

```css
:root{
  /* spacing: 4-based */
  --s-1:4px; --s-2:8px; --s-3:12px; --s-4:16px; --s-5:20px; --s-6:24px; --s-8:32px; --s-10:40px; --s-12:48px; --s-16:64px; --s-20:80px;
  --gutter:16px;            /* phone side gutter; 24px >=720; 32px >=1100 */
  --maxw:1200px;            /* page */
  --maxw-read:760px;        /* text-led pages */

  /* radii */
  --r-xs:4px; --r-sm:8px; --r-md:12px; --r-lg:18px; --r-pill:999px;

  /* elevation: hairline first, shadow only for floating layers */
  --e-0:none;
  --e-1:0 1px 0 rgb(20 32 43 / 4%);                                        /* cards: used with 1px border */
  --e-2:0 2px 8px rgb(20 32 43 / 8%),0 1px 2px rgb(20 32 43 / 6%);          /* sticky header on scroll, tray */
  --e-3:0 16px 48px rgb(20 32 43 / 18%),0 2px 8px rgb(20 32 43 / 10%);      /* palette, sheet */
  /* dark overrides: --e-1:none; --e-2:0 2px 10px rgb(0 0 0 / 45%); --e-3:0 20px 60px rgb(0 0 0 / 60%),0 0 0 1px var(--border); */

  /* motion */
  --dur-1:120ms; --dur-2:180ms; --dur-3:240ms; --dur-draw:700ms;
  --ease-out:cubic-bezier(.2,.7,.2,1);
  --ease-in-out:cubic-bezier(.65,0,.35,1);
}
@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}
}

/* focus: one ring everywhere */
:focus{outline:none}
:focus-visible{outline:2px solid var(--focus);outline-offset:2px;border-radius:var(--r-xs)}
.on-brand :focus-visible{outline-color:var(--on-brand)}
```

Breakpoints (min-width): `--bp-sm:560px; --bp-md:760px; --bp-lg:1100px`. Mobile-first CSS; write `@media (min-width:760px)` and `(min-width:1100px)`.

---

## 3. Component specs

Class names are recommendations; keep existing ones where they already exist to limit churn.

### 3.1 Header

Sticky, 56 px tall (phone) / 64 px (>= 760). `background:color-mix(in srgb,var(--surface) 88%,transparent); backdrop-filter:saturate(1.4) blur(10px)` with fallback `var(--surface)`. 1 px bottom border `--border`. After scroll > 8 px add `--e-2` (tiny JS or `animation-timeline:scroll()` progressive enhancement; plain border is acceptable fallback).

Desktop (>= 1100): `[mark Wordmark]  Explore  Chart  Subjects  Compare  Methodology    [ Search courses...  Ctrl K ]  [Report]  [theme]`
- Nav links 15 px/500, padding 8x12, radius `--r-sm`. Active link: `--ink` text plus a 2 px vermilion bar under the text (`box-shadow: inset 0 -2px 0 var(--accent-bright)`), `aria-current="page"`.
- Search button is a faux input (a `<button>` that opens the palette): 280 px wide (flex 0 1 320px), height 38, `--surface-2` fill, 1 px `--border-strong`, radius `--r-pill`, magnifier icon 16 px, placeholder text `--text-3`... use `--text-2` for AA, trailing `<kbd>` pill "Ctrl K" (mono 11 px, `--surface`, border `--border`). On macOS show "⌘ K" via `navigator.platform` after mount.
- Report: ghost button with flag icon. Theme toggle: 38 px square ghost icon button (sun/moon), `aria-label="Theme: system. Switch to light"` rotating through system, light, dark, and `title`.

Tablet (760 to 1099): nav links collapse into a "Explore" menu button? No: keep Explore, Chart, Subjects as links; move Compare, Methodology, Report into the footer plus the menu below. Search button shrinks to icon plus "Search" (no kbd).

Phone (< 760): row = `[mark] Navigator`(wordmark drops "YorkU" visually: `.brand-a{display:none}` under 420 px, keeping aria-label) ... `[search icon button 44x44] [menu button 44x44]`. The menu button opens a full-width dropdown panel using `<details class="menu">` (no JS):

```html
<details class="menu"><summary aria-label="Menu">...</summary>
  <nav aria-label="Main"> <a>Explore</a> ... </nav>
</details>
```
Panel: absolute under header, full width, `--surface`, padding 8 var(--gutter) 16, links are 48 px tall rows with a 1 px divider, last row has Report and theme toggle side by side. Close on link click using a tiny `onClick` that removes `open`, and on Escape. Compare link shows a count badge when the tray has items.

Skip link: first focusable, `position:absolute; left:16px; top:-48px` becomes `top:8px` on focus, `--brand` bg, `--on-brand` text, radius `--r-sm`, padding 10x14.

### 3.2 Search button and command palette (Ctrl or Cmd + K)

Palette: modal `<dialog>` is acceptable, but keep the existing combobox. Visual spec:
- Backdrop `--overlay`, fade 120 ms. Panel: width `min(640px, 100vw - 32px)`, top 12vh (phone: top 8px, full width minus 16, max-height 100dvh - 16), radius `--r-lg`, `--surface`, `--e-3`, 1 px `--border`.
- Input row: height 56, magnifier icon, 18 px text, no border, a 1 px divider under it, trailing "Esc" kbd (phone: a 44 px close button).
- Results list `role="listbox"`, max-height 55vh, scroll. Row: 52 px min, grid `[code mono 96px] [title ellipsis] [credits chip right]`; second line (12 px `--text-2`) shows subject name and faculty. Matching text segments are wrapped in `<mark>` styled `background:var(--accent-soft); color:inherit; border-radius:3px; font-weight:700`.
- Active row: `--brand-soft` background and a 3 px left bar `--accent-bright`; `aria-selected="true"`. Hover mirrors active.
- Empty query: show "Jump to" group (Browse all courses, Course chart, Subjects, Compare) and "Recent" (last 5 opened course codes from localStorage; absent if none, no placeholder).
- No results: "No course matches 'xyz'. Try a code like EECS 1012 or a word from the title." plus a "Search the full directory" row linking to `/courses?q=`.
- Footer bar (28 px, `--surface-2`, 12 px `--text-2`): `↑↓ move   Enter open   Esc close`. Hide on phone.
- Loading: three skeleton rows after 150 ms delay (never flash).

### 3.3 Buttons

Base `.btn`: height 40 (phone: 44), padding 0 16, radius `--r-sm`, 15 px/600, gap 8, inline-flex centred, `transition: background var(--dur-1), border-color var(--dur-1), transform var(--dur-1)`. `:active{transform:translateY(1px)}`. `:disabled` / `aria-disabled`: opacity .5, no pointer events, never the only cue (label explains).

| Variant | Background | Text | Border | Hover | Use |
|---|---|---|---|---|---|
| `.btn-primary` | `--brand` | `--on-brand` | none | `--brand-hover` | one per view: Search, Apply, Compare |
| `.btn-secondary` | `--surface` | `--ink` | 1 px `--border-strong` | `--surface-2` | Add to compare, Reset |
| `.btn-ghost` | transparent | `--text-2` -> `--text` | none | `--surface-2` | header icon buttons, Report |
| `.btn-accent` | `--accent` | `--on-accent` | none | darken 6% | rare: "Open the route map" on home only |
There is no destructive variant (nothing destructive exists). "Clear" and "Remove from compare" are ghost buttons with an x icon.

Sizes: `.btn-sm` 32 px high (desktop only, 13 px); `.btn-icon` 40 x 40 (phone 44 x 44). Link-style buttons use `--link` with underline offset 3 px, thickness 1 px, 2 px on hover.

### 3.4 Inputs, selects, checkboxes

- Field wrapper: label above, 13 px/600 `--text`; hint below in 13 px `--text-2`; error text 13 px `--accent` with an alert icon (never colour only).
- Text input / select: height 44, padding 0 12, radius `--r-sm`, `--surface`, 1 px `--border-strong`, 16 px text (prevents iOS zoom). Hover border `--text-2`. Focus: border `--focus` plus the focus ring (box-shadow `0 0 0 3px color-mix(in srgb, var(--focus) 28%, transparent)`).
- Select: native `<select>` with `appearance:none` and an inline SVG chevron background-image (use `mask` or two data-URI variants via `color-scheme`; or `appearance:auto` with `accent-color:var(--brand)` if simpler).
- Checkbox and radio: native with `accent-color:var(--brand)`, size 20, 44 px hit area through label padding.
- Search field on pages: has a leading icon and a trailing clear button (ghost, 32 px) when non-empty.

### 3.5 Chips and badges

Base `.chip`: inline-flex, height 24, padding 0 8, radius `--r-pill`, 12 px/600, `--surface-2` bg, `--text-2` text, 1 px transparent border. Variants:
- `.chip-code` mono, `--brand-soft` bg, `--ink` text (cross-list codes, equivalents).
- `.chip-credits` "3.0 credits" `--surface-2`.
- `.chip-level` "1000-level".
- `.chip-grade` (grade rule leaf): "min grade C" `--info-soft` bg, `--info` text, leading "≥" glyph.
- `.chip-perm` (permission): "Permission of department" `--warn-soft`/`--warn`, leading key icon.
- `.chip-gpa`: "GPA 5.0" `--info-soft`.
- `.chip-unknown`: dashed 1 px `--border-strong`, transparent bg, `--text-2`, italic-free.
- Filter chips (active filters): height 32, `--brand-soft`, `--ink`, trailing x button 20 px.

**Interpretation status badges (core visual language).** Height 24, padding 0 10 0 8, radius pill, 12 px/650, with a 12 px shape icon at left, text always visible:

| Status | Label | Icon (12x12 SVG) | Fill / text | Border | Edge in graphs |
|---|---|---|---|---|---|
| `interpreted` | Interpreted | solid circle `●` | `--st-ok-soft` / `--st-ok` | 1 px solid `--st-ok-line` | solid line |
| `partial` | Partly interpreted | half circle (left half filled) `◐` | `--st-part-soft` / `--st-part` | 1 px dashed `--st-part-line` | dashed 6 4 |
| `unparsed` | Not interpreted | hollow circle with hatching `○` | `--st-none-soft` / `--st-none` | 1 px dotted `--st-none-line` | dotted 2 4 |

Icons (currentColor): solid `<circle cx="6" cy="6" r="5"/>`; half `<circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 1.8a4.2 4.2 0 0 0 0 8.4z"/>`; hollow `<circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2"/>`. Each badge gets `title` and is a button/`<a>` into the methodology anchor `#interpretation` (opens a popover on desktop with "What this means": Interpreted = we turned the calendar sentence into a rule we can check; Partly = some of it understood; Not interpreted = shown as written). Hatched background for `unparsed` blocks: `background-image:repeating-linear-gradient(135deg,transparent 0 6px,color-mix(in srgb,var(--st-none) 10%,transparent) 6px 7px)`.

Status is also stamped on the requirements block as a 3 px left border: solid `--st-ok-line` / dashed `--st-part-line` / dotted `--st-none-line` (use `border-left:3px dashed` etc.).

### 3.6 Course row (directory) and course card (home, subject, leads-to)

**Row** (directory, >= 760): a `<li>` in a bordered list, not separate cards. Height ~88, padding 16 20, bottom hairline. Grid:

```
[ EECS 1012          ]  [ Computational Thinking: Introduction to Computer Science ]   [ 3.0 ]  [ ◐ Partly ]  [ + ]
[ Lassonde · EECS    ]  [ first line of description, 1 line ellipsis, --text-2 ]
```
- Col 1 (112 px): code mono 16/600 `--ink`; under it faculty short name 12 px `--text-2`.
- Col 2 (1fr): title 17/600 `--text`, link covers the row via `::after{inset:0}` (whole-row click, inner "+" button sits above with `position:relative; z-index:1`). Description snippet 14 `--text-2`, `-webkit-line-clamp:1`.
- Col 3: credits as `3.0` in mono with 12 px "cr" caption.
- Col 4: status badge (hidden below 1100 except the icon; icon keeps `aria-label`).
- Col 5: compare toggle `+` / check icon button 40 px (`aria-pressed`, label "Add EECS 1012 to compare").
- Hover: background `--surface-2`, and a 3 px accent-bright bar grows in from left (`transform:scaleY` 180 ms). Focus-visible: ring inside the row (`outline-offset:-2px`).
- List container: `--surface`, 1 px `--border`, radius `--r-md`, overflow hidden.

**Phone row** (< 760): stacked, padding 14 16: line 1 `CODE` left, credits and compare button right; line 2 title (two lines max); line 3 status badge plus faculty chip (wrap). Min touch target 44.

**Card** (home faculty/subject tiles, leads-to grid): `--surface`, 1 px `--border`, radius `--r-md`, padding 16. Code (mono) on top, title (2 lines clamp), footer with credits chip and status icon. Hover: border `--ink`, translateY(-1px), `--e-2`.

### 3.7 Filter panel (desktop sidebar vs mobile sheet)

Desktop (>= 1100): sticky left column 264 px, `top:80px`, max-height `calc(100dvh - 96px)`, own scroll. No card background; sections separated by hairlines. Sections are `<details open>`: Faculty (checkbox list with counts in `--text-3` mono), Subject (searchable select), Level (1000 to 4000 as 4 toggle pills), Credits (3.0, 6.0, other), Interpretation (Interpreted, Partly, Not), Sort (select). Apply is instant for checkboxes via `<form method="get">` with small JS `onChange -> form.requestSubmit()`; the no-JS fallback is a visible "Apply" button, hidden when JS is on. Footer of the sidebar: "Reset filters" ghost button and result count.

Tablet and phone (< 1100): sidebar becomes a bottom sheet, opened by a "Filters" button (with count badge) in a sticky toolbar under the header. Implement with a native `<dialog>` `showModal()` (small client component): 
```css
.sheet{inset:auto 0 0 0;margin:0;width:100%;max-width:none;max-height:88dvh;border-radius:var(--r-lg) var(--r-lg) 0 0;border:0;background:var(--surface);box-shadow:var(--e-3);padding:0;animation:sheet-up var(--dur-3) var(--ease-out)}
.sheet::backdrop{background:var(--overlay)}
@keyframes sheet-up{from{transform:translateY(24px);opacity:0}}
```
Sheet layout: grab-handle bar (36 x 4, `--border-strong`, decorative), title "Filters" with close button, scrollable body, sticky footer with `Reset` (secondary) and `Show 1,284 courses` (primary, 48 px high). Closing via backdrop click, Esc, close button; focus returns to the Filters button. Active filter chips row sits under the toolbar on all sizes (horizontal scroll, `scrollbar-width:none` on phone, each removable).

Toolbar (all sizes), 56 px, sticky at `top:56/64px`: `[search field flex 1] [Filters (2)] [Sort ▾ (desktop only; in sheet on phone)]`.

### 3.8 Pagination

30 per page. Compact: `‹ Prev   1 … 4 [5] 6 … 43   Next ›` desktop; phone shows `‹ Prev  Page 5 of 43  Next ›` (no number strip). Current page: `--brand` bg, `--on-brand`, `aria-current="page"`. Buttons 40 x 40, radius `--r-sm`, secondary style. Disabled prev/next rendered as `<span aria-disabled="true">` not removed. Above the list: "Showing 121 to 150 of 1,284 courses" 14 px `--text-2`, `aria-live="polite"` on the count. On page change, scroll to list top and move focus to the list heading (`tabindex="-1"`).

### 3.9 Breadcrumb

`<nav aria-label="Breadcrumb"><ol>`, 13 px `--text-2`, separators are a 10 px chevron SVG (`aria-hidden`), last item `aria-current="page"` `--text`. Phone: only the previous crumb as a back link "‹ Courses" (CSS hides middle items under 560 px). Placed above the h1 with 16 px bottom margin on every page except home.

### 3.10 Requirement tree block (readable, with AND / OR)

The signature component. Render the parsed tree as a *route*, vertically, not as nested bullets.

Visual grammar:
- A vertical 2 px rail (`--border-strong`) runs down the left of each group; every leaf is a "stop": a 10 px circle node sitting on the rail (fill `--surface`, 2 px stroke `--ink`), 24 px left padding for text.
- **AND group** ("All of these"): stops on one continuous rail, a small label pill at the top "ALL OF" (eyebrow style, `--surface-2`). Between stops nothing is drawn, the rail simply continues.
- **OR group** ("One of these"): the rail forks. Header pill "ONE OF" in `--accent` text on `--accent-soft`. Options are drawn as parallel lanes: each option indented with a short horizontal 12 px elbow connector (`::before` border-left + border-bottom, radius 0 0 0 8px) from the group rail; between options a quiet "or" word, 12 px `--text-2`, left aligned on the rail. A closing bracket is not drawn.
- **Nested groups** indent 20 px, same rules, depth capped visually at 4 (deeper uses 12 px indent).
- **N-of group** ("At least 2 of"): same as OR with pill text "AT LEAST 2 OF".
- Leaf types:
  - *Course*: `.chip-code` link (mono) followed by title (14 px `--text-2`, truncates). Hover underlines code.
  - *Grade chip*: after a course, `≥ C` or "min grade B+" `.chip-grade`.
  - *Permission*: `.chip-perm` "Permission of the department" with key icon.
  - *Equivalent*: "or equivalent" as `.chip-code` dashed with "≈" prefix text "Equivalent: <text>" (text kept verbatim).
  - *GPA*: `.chip-gpa` "Minimum GPA 5.0".
  - *Credits phrase*: "At least 24 credits" / "6 credits from EECS 3000-level" as plain text with a 14 px credit icon, plus `.chip-unknown` "rule not checked" if we cannot enforce it.
  - *Unknown / uninterpreted text*: the calendar sentence verbatim in a quote block: hatched background (see 3.5), 3 px dotted left border `--st-none-line`, small chip "Not interpreted", text 15 px. Never hide it.
- Dashed language: a leaf whose match is loose (mentioned but uncertain) uses a hollow dashed stop and dashed code chip border, with `title="Mentioned, not confirmed as a rule"`.
- Heading row: `Prerequisites` h2, status badge right, and a ghost button "Show original text" (a `<details>` under the tree containing the verbatim calendar string, with source link).
- Phone: identical, left padding reduced to 20; chips wrap; code chips never truncate.

```css
.req{--rail:var(--border-strong);position:relative;padding-left:24px}
.req::before{content:"";position:absolute;left:4px;top:8px;bottom:8px;border-left:2px solid var(--rail)}
.req-stop{position:relative;padding:6px 0}
.req-stop::before{content:"";position:absolute;left:-24px;top:14px;width:10px;height:10px;border-radius:50%;background:var(--surface);border:2px solid var(--ink)}
.req-stop.is-loose::before{border-style:dashed}
.req-or>.req-opt{position:relative;margin:6px 0 6px 12px;padding-left:16px}
.req-or>.req-opt::before{content:"";position:absolute;left:-12px;top:0;height:20px;width:12px;border-left:2px solid var(--rail);border-bottom:2px solid var(--rail);border-radius:0 0 0 8px}
.req-group-label{display:inline-flex;font-size:var(--fs-xs);font-weight:650;letter-spacing:.08em;text-transform:uppercase;padding:2px 8px;border-radius:var(--r-pill);background:var(--surface-2);color:var(--text-2)}
.req-or>.req-group-label{background:var(--accent-soft);color:var(--accent)}
.req-quote{background-image:repeating-linear-gradient(135deg,transparent 0 6px,color-mix(in srgb,var(--st-none) 10%,transparent) 6px 7px);border-left:3px dotted var(--st-none-line);padding:8px 12px;border-radius:0 var(--r-sm) var(--r-sm) 0}
```

Empty requirements: only when the catalogue positively has no prerequisite text: "No prerequisites listed in the calendar." with a check icon. If the field is missing: unknown block (3.15).

### 3.11 Provenance block

A compact panel at the bottom of the course page (and a one-line version in the header zone): `--surface-2`, radius `--r-md`, padding 16, 13 px text, definition list in two columns:
```
Source        York Undergraduate Calendar (course entry) ↗     [link to source page if URL known]
Catalogue     2025-26 edition?  -> only show what we know: "Catalogue data refreshed 27 Nov 2026"
Interpreted   by Navigator's rule reader, version 0.3 · Interpreted (solid)
Original text [Show original text] (details)
Something wrong?  [Report a problem with this course]   -> /report?course=SLUG
```
Header-zone one-liner: `Catalogue data refreshed 27 Nov 2026 · Unofficial · Check the York calendar before you enrol` with the Report link. Date is always absolute, never "2 days ago".

### 3.12 Compare tray

Fixed bottom bar, appears only when >= 1 course is selected. Height 64 (phone: 72 with safe-area padding `padding-bottom:env(safe-area-inset-bottom)`), `--surface`, top border `--border`, `--e-2`, radius `--r-lg` top corners on phone; on desktop it floats: `left:50%; transform:translateX(-50%); bottom:16px; width:min(720px,100% - 32px); border-radius:var(--r-lg); border:1px solid var(--border)`.
Content: `[Compare · 3/4]` label, then up to 4 slots as removable code chips (mono, x button 24 px; empty slots drawn as dashed 1 px pills "Add course" in `--text-3`... must be AA: use `--text-2`), then `Compare` primary button (disabled until 2, `aria-disabled` plus helper "Add one more"). Slide-up on first add (`--dur-3`). `role="region" aria-label="Compare tray"`; changes announced via `aria-live="polite"` text "EECS 1012 added. 2 of 4 selected." Body gets `padding-bottom:88px` while tray is visible so content is never covered. On 5th add attempt: inline notice in the tray "You can compare up to four courses" (no toast).

### 3.13 Skeletons (loading)

`.skel{background:linear-gradient(90deg,var(--surface-2) 0,var(--surface-3) 40%,var(--surface-2) 80%);background-size:200% 100%;animation:shimmer 1.4s linear infinite;border-radius:var(--r-xs);color:transparent}` ; reduced motion: static `--surface-2`. Provide: row skeleton (code 80x16, title 60% x 16, desc 90% x 12), course header skeleton, tree skeleton (three stop dots on a rail), graph skeleton (empty lanes with five pulsing dots). Use `loading.tsx` per route; `aria-busy="true"` on the region, visually hidden "Loading courses".

### 3.14 Toasts

None. All feedback is inline (tray notice, `aria-live` text, button label swaps to "Copied link" for 2 s). If one is ever needed: bottom-left, 320 px, `role="status"`, 4 s, not for errors.

### 3.15 Unknown block (offerings, instructors, ratings, grades)

Reusable `<UnknownBlock title="Offerings" >`: 1 px dashed `--border-strong`, radius `--r-md`, padding 16, `--surface` bg, icon (dashed circle with a small question mark, 20 px, `--text-2`), title 15/650, body 14 `--text-2`: what is missing and where to look, and a link "Check the official timetable ↗" if the URL is known, plus "Tell us if you can help fill this in" to /report. Never colour-coded as an error.

### 3.16 Empty and error states

Centered column, max 440 px, 48 px vertical padding. A 96 x 64 SVG (a dashed route that ends at a hollow stop, `--border-strong`, with one `--accent-bright` dot), h2 18/650, body 14 `--text-2`, one primary/secondary action. Variants and copy in section 6.

### 3.17 Footer

`--surface-2`... use `--bg` with a top border and a final 40 px band of the route motif: a 1 px dashed `--border-strong` line across the page with three 8 px stops at 8%, 52%, 91% and one `--accent-bright` stop (decorative, `aria-hidden`).
Desktop 4 columns: brand + disclaimer; Explore (Courses, Chart, Subjects, Compare); About (About, Methodology, Report a problem); Legal (Privacy, Terms, Disclaimer). Bottom row: "Catalogue data refreshed <date> · v<version>" left, theme toggle right. Phone: single column, accordion-free, links in 2-column grid. Disclaimer text in 13 px `--text-2`, max 60ch.

---

## 4. Page specs

Common frame: `.page{max-width:var(--maxw);margin:0 auto;padding:0 var(--gutter)}`, gutter 16 / 24 (>= 760) / 32 (>= 1100). Text-led pages use `--maxw-read`. Page top padding 24 (phone) / 40.

### 4.1 Home `/`

Signature moment: **the route-map hero**. Light paper background with a very faint 24 px dot-grid (`radial-gradient(circle, var(--border) 1px, transparent 1.5px) 0 0/24px 24px`, 60% opacity), no red block. Headline on the left, an illustrated metro line on the right (desktop) or beneath (phone).

Desktop >= 1100 wireframe (above the fold, 1200 x ~720):
```
[ mark Navigator   Explore Chart Subjects Compare Methodology     [Search Ctrl K] [Report] [◐] ]
-----------------------------------------------------------------------------------------------
  UNOFFICIAL · STUDENT-BUILT · ALL FACULTIES

  Find your route                      .  .  .  .  .  .  .  .  .  .  .  .  .  .  .
  through the courses.                 [ route map SVG: 5 stops on a line bending up-right ]
                                       EECS 1012 --o-- EECS 1019 --o--+-- EECS 2011 --o-- EECS 3101 --(●)
  Search York course codes,                                              \-- MATH 1300 -/
  requirements and prerequisite paths.                                   Example route (illustrative)

  [ 🔍  Try "EECS 2011" or "calculus"        Ctrl K ] [Search]
  Popular: EECS 1012 · ADMS 1000 · PSYC 1010 · MATH 1013

-----------------------------------------------------------------------------------------------
  [ 7,412 courses ] [ 34 faculties/units? -> real counts ] [ 63% rules interpreted ] [ refreshed 27 Nov 2026 ]
  (four stat tiles, mono numerals, hairline separated, not cards)

  Browse by faculty            (tiles with faculty name, course count, interpreted % mini bar)
  Three ways in:  [Course directory]  [Prerequisite route map]  [Course chart]
  How honest is this data?  short band linking to methodology
```
Order: hero (headline h1 `--fs-hero`, subcopy 18 px `--text-2` max 46ch, big search, popular codes as chip-code links, route map), stats strip, "Three ways in" (3 large link tiles with tiny SVG pictograms: list, route, constellation dots), faculty grid (cards with coverage mini-bar, see 4.9 bar spec), honesty band, footer. Popular codes: derive from data (highest "leads to" counts) rather than hard-code, fall back to none.

Hero search: a real `<form action="/courses">` with input (height 56, radius pill, 18 px, leading icon, 2 px `--ink` border, `--e-2`) and a primary Search button inside the pill on desktop (below on phone). Pressing Ctrl K anywhere opens the palette. Autofocus is NOT set on phones (keyboard would cover hero); set on desktop.

Route-map hero SVG (decorative, `aria-hidden="true"`, with an adjacent visible caption "An example route, for illustration"). Codes shown must be real codes from the catalogue: generate server-side by picking one real chain (a course with a 3-deep prerequisite chain) at build/request time; static fallback below. Geometry, viewBox `0 0 560 300`:

```html
<svg viewBox="0 0 560 300" class="hero-route" aria-hidden="true">
  <!-- soft tracks (other routes) -->
  <path d="M20 250 H140 L190 200 H300" class="r-ghost"/>
  <path d="M20 90 H120 L170 140 H300 L350 90 H540" class="r-ghost"/>
  <!-- main route, draws in -->
  <path id="main" d="M30 220 H150 L210 160 H330 L380 110 H520" class="r-main" pathLength="100"/>
  <!-- OR fork (alt) -->
  <path d="M330 160 L380 210 H470 L520 110" class="r-alt"/>
  <!-- stops -->
  <g class="r-stop"><circle cx="30" cy="220" r="9"/><circle cx="150" cy="220" r="9"/><circle cx="210" cy="160" r="9"/><circle cx="330" cy="160" r="9"/></g>
  <circle cx="380" cy="110" r="9" class="r-stop-alt"/>
  <g class="r-dest"><circle cx="520" cy="110" r="16"/><circle cx="520" cy="110" r="9"/></g>
  <!-- labels (mono 13/600) -->
  <g class="r-label"><text x="30" y="250" text-anchor="middle">EECS 1012</text><text x="150" y="250" text-anchor="middle">EECS 1019</text><text x="210" y="138" text-anchor="middle">EECS 2011</text><text x="330" y="138" text-anchor="middle">EECS 3101</text><text x="520" y="86" text-anchor="middle">EECS 4101</text></g>
</svg>
```
```css
.r-ghost{fill:none;stroke:var(--border);stroke-width:6;stroke-linecap:round;stroke-linejoin:round}
.r-main{fill:none;stroke:var(--ink);stroke-width:8;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:100;stroke-dashoffset:100;animation:draw var(--dur-draw) var(--ease-out) .2s forwards}
.r-alt{fill:none;stroke:var(--ink);stroke-width:5;stroke-dasharray:2 9;stroke-linecap:round;opacity:.7}
.r-stop circle,.r-stop-alt{fill:var(--surface);stroke:var(--ink);stroke-width:4}
.r-dest circle:first-child{fill:var(--accent-soft)} .r-dest circle:last-child{fill:var(--accent-bright);stroke:var(--surface);stroke-width:3}
.r-label text{font-family:var(--font-mono);font-weight:600;font-size:13px;fill:var(--text)}
@keyframes draw{to{stroke-dashoffset:0}}
@media (prefers-reduced-motion:reduce){.r-main{animation:none;stroke-dashoffset:0}}
```
Stops fade in sequentially via `animation-delay` 0.2 s steps (opacity 0 to 1, 240 ms). Pulse ring on destination (`r` 16 to 22, opacity .35 to 0, 2.4 s infinite, off under reduced motion). The hero route text labels are course codes and are an illustration of a real chain: no claim about the course being required for anything beyond the stated chain; caption says "Example route".

Tablet: two-column hero collapses to one column, route SVG below the search, full width, height 220. Phone (360): headline 36 px, route SVG rotated layout: use `viewBox 0 0 320 200` variant with 4 stops and labels 11 px; the stats strip becomes 2 x 2 grid; faculty tiles one column; "Three ways in" as stacked rows with chevron.

Home dark theme: dot-grid uses `--border`; ink route lines become `--ink` (light blue); destination stays warm. Both verified by tokens.

### 4.2 Course directory `/courses`

Desktop (>= 1100): sidebar 264 + list. Max width 1200.
```
Home › Courses
Courses                                              [ Sort: Code A to Z ▾ ]
1,284 courses · Showing 1 to 30 · Interpretation: all
[ Search code or title ................... ] active filters: [Lassonde x] [3.0 cr x]  Reset
+-----------+  +---------------------------------------------------------------+
| FILTERS   |  | EECS 1012   Computational Thinking ...        3.0 ◐ Partly  [+]|
| Faculty   |  | EECS 1019   Discrete Mathematics ...          3.0 ● Interp.  [+]|
| Subject   |  | ... 30 rows ...                                                  |
| Level     |  +---------------------------------------------------------------+
| Credits   |      ‹ Prev  1 2 3 … 43  Next ›
| Interp.   |
+-----------+
```
Above the fold: title, count, search, 7 to 8 rows. Tablet: no sidebar; toolbar with Filters sheet; list full width. Phone: toolbar `[search] [Filters (2)]` sticky, chips row, stacked rows, pagination compact.
States: loading (rows skeleton x 8), no results (empty state with the active filters listed and a "Clear filters" button), error (retry link), database not loaded (4.13).
Result count uses `aria-live`. The list is `<ul>`; sort and filter state live in the URL.

### 4.3 Course page `/courses/[slug]`

Signature moment: a **"route strip"** under the title: a slim horizontal 56 px SVG/CSS strip showing up to 2 direct prerequisites -> this course -> up to 2 courses it leads to, as stops on a line, each a link, with "Open full route map" at the end. Built in HTML+CSS (flex, pseudo-element line), not SVG. If the prerequisite rule is not interpreted the left stop is a dashed hollow stop labelled "Prerequisites: see below".

Desktop wireframe:
```
Home › Courses › EECS
EECS 1012                                   [+ Compare] [Route map] [Calendar ↗] [Share]
Computational Thinking: Introduction to Computer Science
[3.0 credits] [1000-level] [Lassonde] [● Interpreted]
Catalogue data refreshed 27 Nov 2026 · Unofficial · Report a problem

  (prev stops) EECS 1000 ──o── [ EECS 1012 ] ──o── EECS 2011   Open full route map →     <- route strip

+---------------------------------------------+   +-----------------------------+
| Description                                 |   | At a glance (sticky)        |
| paragraph(s), 68ch                          |   | Credits      3.0            |
|                                             |   | Faculty      Lassonde       |
| Requirements          [◐ Partly interpreted]|   | Subject      EECS           |
|  Prerequisites                              |   | Level        1000           |
|   ┃ ALL OF                                  |   | Cross-listed EECS/ENG 1012  |
|   ● EECS 1000   ≥ C                         |   | Variants     X / Z          |
|   ├ ONE OF                                  |   |-----------------------------|
|   │  ● MATH 1013 ... or ● MATH 1300         |   | Offered      Not in our data|
|   ● Permission of the department            |   | Instructors  Not in our data|
|  Corequisites / Exclusions (list)           |   | Ratings      Not in our data|
|                                             |   +-----------------------------+
| Leads to (12)  grid of course cards, 6 + more|
| Exclusions / Cross-lists / Variants         |
| Offerings: unknown block                    |
| Provenance block                            |
+---------------------------------------------+
```
Content order (all sizes): breadcrumb, header (code, title, chips, freshness line), action row, route strip, description, requirements (tree), leads to, exclusions, cross-lists, variants, offerings-unknown block, provenance and report. Right rail (>= 1100, 300 px, sticky top 88) holds "At a glance" facts and the unknown stack. Below 1100 the rail moves *after* the description as a two-column facts grid, and the unknown stack stays at the end.
Above the fold desktop: header, route strip, start of description and requirements. Phone above the fold: breadcrumb back link, code, title, chips, action row (Compare primary full-width, Route map secondary), then description.
Action row on phone: horizontally 2 columns: `[+ Compare]` `[Route map]`, with Share and Calendar in an overflow `<details>` "More".
H1: code in mono 14/600 `--ink` as eyebrow above, title as h1 (`--fs-3xl`). Page `<title>`: "EECS 1012: Computational Thinking | YorkU Navigator".
Leads to: a responsive grid of cards (min 220 px), 6 shown, "Show all 12" `<details>`; header text "Courses that list EECS 1012 in their requirements" because the data says "mentioned", plus caveat for dashed ones: dashed-border card = "mentioned loosely, rule not fully interpreted".
Exclusions: "You cannot take EECS 1012 for credit if you have credit for:" chips of codes (mono). Cross-lists: "Also listed as" chips. Variants (e.g. suffix versions): "Related versions" chips.
Not found course: 404 page (4.12).

### 4.4 Prerequisite tree page `/tree/courses/[slug]`

Header: breadcrumb, h1 "Route map: EECS 3101", subline "Prerequisites to the left, courses it opens to the right." Controls bar (sticky under header, 48 px): Depth segmented control `1 | 2 | 3` (radio group), "Show only interpreted routes" switch, legend toggle, "Open course page" link.

Desktop wireframe:
```
Home › Courses › EECS 3101 › Route map
Route map: EECS 3101
[Depth 1 2 3]  [ ] Only solid edges      Legend ▾                     [Course page]
+------------------------------------------------------------------------------+
| 1000 lane |  EECS 1019  ○──┐                                               |
| 2000 lane |  EECS 2011  ○──┼──▶ [ EECS 3101 ] ──▶ ○ EECS 4101               |
| 3000 lane |  MATH 1090  ○──┘            (●)       ○ EECS 4201  + 8 more      |
| 4000 lane |                                                                    |
+------------------------------------------------------------------------------+
Text version of this map   (always visible heading; table/list of every node and edge)
  Prerequisites of EECS 3101 ... (requirement tree component)
  Courses that list EECS 3101: ... list
```
See section 5 for the graph spec. Above fold desktop: header, controls, most of the graph (min-height 440, grows with nodes, max 70vh before it scrolls internally). Tablet: same, scroll container with horizontal overflow. Phone: simplified list-first mode (section 5.6).

### 4.5 Course chart `/chart`

Header: h1 "Course chart", subline "Each dot is a course. Rows are levels, colour is subject. Up to 300 courses per drawing." Required filter state: if no faculty, subject or level filter is applied, show a friendly selector panel instead of a graph (4.5a).
Controls: Faculty select, Subject multi-select (combobox with chips), Level checkboxes (1000 to 4000), "Only courses with interpreted rules" switch, "Show prerequisite links on hover/focus" (default on).
Layout (desktop): controls on a 280 px left column, chart fills the rest. Tablet/phone: controls collapse into the same bottom-sheet pattern; chart scrolls horizontally with a sticky level-label column.
Wireframe:
```
Course chart
[Faculty ▾][Subjects ▾][Levels □1 □2 □3 □4]  [Draw]    242 of 300 courses drawn
+---------------------------------------------------------------+
| 4000 | · ·  · ·  ·· ·  · ·   ·                                |
| 3000 | ·· · ·· ·  · ○ ·· ·  · ·                               |
| 2000 | ·  ·· ○ · ·· ·  ·· ·                                   |
| 1000 | ·  ·  · ··  ·                                          |
+---------------------------------------------------------------+
Legend: ● EECS ● MATH ● PHYS  (only subjects shown)   ○ outlined = rule not fully interpreted
Table version of this chart (details, open by default for screen readers? collapsed) 
```
If more than 300 match: banner `--info-soft`: "Showing the first 300 of 1,284 matching courses. Narrow by subject or level to see all." with Subject suggestions.
4.5a Empty selector state: three suggestion tiles "Pick a faculty", "Pick a subject", "Pick a level" and a quick-start list "Try: EECS (all levels)".

### 4.6 Subjects index `/subjects` and subject page `/subjects/[code]`

Index: h1 "Subjects", subline "By faculty. Each code groups courses that share a prefix." Sticky alphabetical jump bar (A to Z letters as anchor links, hidden if fewer than 20 subjects); sections per faculty (h2 with course count, mini interpretation bar, 2 px `--ink` rule above). Subject entries: tight 3-column grid (>= 1100), 2 (>= 560), 1 (phone) of rows: `CODE` mono chip + subject name + count right. Whole row link, hover `--surface-2`.
Subject page: header with big mono code watermark? No: eyebrow = faculty, h1 = subject name, chips = "N courses", "Levels 1000 to 4000", interpretation bar, actions `[Browse in directory] [Open chart for EECS]`. Then a level-grouped list: h2 "1000-level (23)" with course rows (same row component, compact variant without description). A small "Subject at a glance" strip: how many courses by level as four tiny proportional bars (decorative with text numbers). Empty subject (no courses): empty state.

### 4.7 Compare `/compare`

Desktop wireframe:
```
Home › Compare
Compare courses                              [+ Add a course (opens palette)]
+-------------+--------------+--------------+--------------+
|             | EECS 1012  x | EECS 1019  x | MATH 1013  x |   <- sticky column headers (code, title, links)
+-------------+--------------+--------------+--------------+
| Credits     | 3.0          | 3.0          | 3.0          |
| Level       | 1000         | 1000         | 1000         |
| Faculty     | Lassonde     | Lassonde     | Science      |
| Requirements| ◐ tree (compact) | ● ...    | ● ...        |
| Exclusions  | ...          |
| Leads to    | 12 courses   |
| Offered     | Not in our data (dashed cell) ...
+-------------+--------------+--------------+--------------+
```
- `<table>` with `<th scope="col">` per course and `<th scope="row">` per attribute. Sticky header row and sticky first column. Equal column widths (min 220 px). No "best" highlighting (no field is better). Rows where all courses have no data are hidden except the unknown rows, which show once as a full-width dashed cell "Terms, instructors, ratings and grades are not in our data."
- Differences toggle: "Highlight differences" switch tints differing cells `--brand-soft` (neutral "different", not "better"). Default off.
- Phone: the table scrolls horizontally inside a region (`role="region" aria-label="Comparison table" tabindex="0"`), first column sticky at 96 px wide, columns 200 px; a hint "Swipe to see more" for 3 s (reduced-motion safe, static). Fewer than 2 courses: empty state "Pick at least two courses" with a palette button and 4 suggestion links. Tray hidden on this page (the page is the tray).

### 4.8 Search palette
Specified in 3.2. Available on every page.

### 4.9 Methodology `/methodology`

Text-led, `--maxw-read` for prose, full width for the coverage section. Order: h1 "How YorkU Navigator works", short "In one minute" summary card (3 bullets), "Where the data comes from", "How we read requirements", "The three interpretation labels" (a 3-row table with the badge, plain meaning, what you should do), "What we don't have" (list: terms, sections, instructors, ratings, grades, each with dashed icon), "Coverage by faculty" (anchor `#coverage`), "Report a mistake".
Coverage bars (per faculty): row = faculty name (left, 200 px), stacked bar 12 px high radius pill, segments in order Interpreted (`--st-ok-line` solid), Partly (`--st-part-line` with diagonal hatch pattern), Not (`--st-none-line` with dotted pattern, 50% fill), then percentages in text: `63% · 21% · 16%` and the course count right in mono. Segments carry `title` with counts. Patterns defined as CSS gradients so the segments differ without colour: Partly `repeating-linear-gradient(45deg,var(--st-part-line) 0 4px,transparent 4px 7px)`; Not `repeating-linear-gradient(90deg,var(--st-none-line) 0 2px,transparent 2px 5px)`. Below 560 px: name above the bar, numbers below. Provide the same data as a visually hidden table (`<table class="sr-only">`) or a visible "Show as table".
Sticky in-page TOC at >= 1100 (right column, 220 px, `position:sticky; top:88px`, current section marked `aria-current`); on smaller screens a `<details>` "On this page".

### 4.10 Static pages (about, privacy, terms, disclaimer, report)

Shared `.prose` layout: `--maxw-read` 760, h1, last-updated line, h2 with 40 px top margin, 16/1.7 body, lists with custom 6 px route-dot markers (`--ink`), links underlined. About has a header illustration: the logo mark at 64 px with the tagline and an "Independent and unofficial" callout (`--info-soft` bg, 1 px `--info` at 30%, icon). Report page: a form (course code optional with datalist, what is wrong select, details textarea, optional contact) if `NEXT_PUBLIC_REPORT_URL` set, otherwise an honest unconfigured state (4.13). Disclaimer page repeats the footer text in full.

### 4.11 Loading skeletons
Per route `loading.tsx`: home none (static), courses (toolbar + 8 row skeletons + pagination bar), course (header block + 3 paragraph lines + tree skeleton), tree and chart (control bar + empty lane graph with pulsing dots), compare (table skeleton 3 columns).

### 4.12 404
```
                [ SVG: a route that ends abruptly at a dashed hollow stop, with a small vermilion "?" tag ]
  This stop isn't on the map.
  We couldn't find that page. The course may have been renamed, or the address has a typo.
  [ Search courses  Ctrl K ]    [ Browse the directory ]  [ Go home ]
```
Course-specific not found (valid route, no course): same layout, "We don't have a course called "XYZ 9999"." plus up to 5 near matches by code prefix (chips) when available.

### 4.13 Not-loaded and error states
- **Catalogue not loaded** (database empty or unreachable at render): full-width callout, `--warn-soft`, icon, h2 "The catalogue isn't loaded yet", body "This copy of YorkU Navigator has no course data. If you're running it locally, load the catalogue (see the README), then refresh.", secondary button "Read the setup notes". Pages still render their chrome. No fake empty lists.
- **Runtime error** (`error.tsx`): "Something went wrong on our side." + body "The page didn't load. Try again, and if it keeps happening please report it." + `Try again` primary button (calls `reset()`) + `Report a problem` secondary. Show an error digest in mono 12 px `--text-3`... must be >= 4.9:1 so use `--text-2`.
- **Offline / API fail** in client lists (palette, chart): inline `--warn-soft` strip "Couldn't load results. Retry".
- **Report channel not configured**: `--info-soft` callout "Reporting isn't set up on this copy yet." with a mailto-free explanation.

---

## 5. Graph visual spec (prerequisite map and course chart)

### 5.1 Prerequisite map (SVG)

Canvas: lane-based layout. Left to right = flow of prerequisite to this course to what it unlocks. Rows (lanes) = level (1000 at the bottom or top? decision: **1000 at top, 4000 at bottom** is wrong for "climbing"; recommended: **1000 at bottom, 4000 at top**, matching "levelling up"). Columns = depth from the focal course (left: depth -3..-1, centre: focal, right: +1..+3). Column width 188, lane height 96, node 148 x 52. Chart padding 24. Total width `(2*depth+1)*188`, scroll horizontally if wider than container.

Lane backgrounds: `<rect>` per lane alternating `--lane-a` / `--lane-b`, full width; left-edge label "1000" in mono 12/600 `--text-2` at x=12 (sticky via a duplicated HTML column outside the SVG scroll on phone), plus a 1 px `--border` line between lanes.

Node anatomy (148 x 52, radius 10):
```
┌───────────────────────────┐
│▌ EECS 2011            3.0 │   ← 4 px left bar in subject hue; code mono 14/600 `--text`; credits mono 12 `--text-2`
│▌ Fundamentals of Data St… │   ← title 11.5/500 `--text-2`, single line, ellipsis (full title in <title> and text twin)
└───────────────────────────┘
```
- Fill `--node-bg`; stroke 1.5 `--border-strong`; left bar = `subjectFill(h)`.
- Focal node: fill `--brand`, text `--on-brand`, stroke none, 2 px `--accent-bright` outer ring offset 3 px, tiny label above "You are here" 11/650 `--accent` caps.
- Status in node: top-right 10 px glyph (solid / half / hollow-dashed circle as in 3.5) with `<title>`. Not interpreted nodes use dashed stroke `6 4` on the node border; Partly use dashed `3 3`? Keep **one** language: dashed = loosely mentioned or not fully interpreted (both use `6 4`); Not interpreted additionally shows the hollow glyph. Interpreted: solid.
- Hit area: whole node is an `<a>` (`<g role="link">` or SVG `<a href>`), with `tabindex=0`, focus ring 3 px `--focus` via `outline` on `g:focus-visible > rect` (use `rect` stroke change plus drop `outline`).

Edge styles: Cubic Bezier from right-middle of source to left-middle of target (`M x1 y1 C x1+60 y1, x2-60 y2, x2 y2`), 2 px stroke `--edge`, `marker-end` arrowhead (6 px triangle, same colour via `context-stroke` where supported, else two markers). Solid = rule interpreted. Dashed `6 4` = loosely mentioned / part of an uninterpreted rule. OR alternatives: edges from alternatives into the same junction: a 10 px diamond junction node (`--surface-2`, 1.5 stroke) labelled "or" 10 px, one outgoing edge to the target (groups OR alternatives, matches the course page; spec notes it was not grouped before). AND stays as direct parallel edges.
Grade/permission annotation: tiny pill on the edge midpoint (e.g. "≥ C") 10 px in `--info-soft` rect; permission shown as a key glyph pill.

Interaction:
- Hover or focus on a node: that node's incoming and outgoing edges become `--edge-hi`, 3 px, and all unrelated nodes and edges drop to opacity .35 (`.graph:has(.node:hover) .node:not(:hover)...` is not reliable; use a tiny JS or `:focus-within`/class set). Neighbour nodes keep full opacity. Transition 120 ms.
- Click navigates to the course page (middle-click opens in new tab). "Re-centre here" link appears in the hover card: `Open route map for EECS 2011`.
- Hover card (desktop, HTML overlay): code, title, credits, status badge, "Opens 3 courses" count.
- Forward column capped at 12 per column: a final "+ 8 more" node (dashed outline, `--surface-2` fill) linking to a filtered directory; text twin lists them all.
- Depth control re-lays out; animate edge draw only on first render (stroke-dashoffset 400 ms), none under reduced motion.

Legend (toggle, default open desktop, collapsed phone): a row of items with miniature SVGs: solid line "Rule interpreted", dashed line "Mentioned loosely or not fully interpreted", diamond "One of these", pill "Minimum grade", filled left-bar "Subject colour", glyph set for statuses. Legend text 13 px `--text-2`. Placed under the controls bar, not over the graph.

Unknown/partial: a node whose own rule is Not interpreted shows an inline ghost stub to its left: a short dashed line ending in a dashed hollow circle labelled "Requirements not interpreted" (11 px) so the viewer knows prerequisites exist but cannot be drawn. If the focal course has no prerequisite text at all (positive statement), left side shows "No prerequisites listed" note, not blank space; if the field is missing, "Prerequisites unknown" dashed block.

### 5.2 Light and dark
Colours come only from tokens: lanes `--lane-a/-b`, edges `--edge` and `--edge-hi`, node fill `--node-bg`, subject colours from 2.3. Contrast: edge `#8A8372` on lane `#F1EEE6` is about 3.2:1; edge in dark `#5A6B7A` on `#101A22` about 3.1:1 (non-text, meets 3:1 for meaningful graphics; highlighted edges are higher). Node text always `--text` on `--node-bg` (16.5:1 / 14.7:1).

### 5.3 Course chart (layered dots)
- Canvas: lanes per level as in 5.1 but full width; x position inside a lane is a deterministic jitter-free packing: sort courses by subject index then code, place in a grid of cells 22 x 22 left to right, wrapping within the lane (lane height grows with count). Predictable, no force simulation, no overlap.
- Dot: circle r 7, fill `subjectFill(h)`, 1.5 px stroke `--surface` (separation). Interpretation: Interpreted solid; Partly: ring (stroke `--st-part-line`... simpler and consistent with the existing "outlined dot" behaviour) = **outlined dot** (fill `--surface`, stroke 2.5 subject colour) for not-fully-interpreted (both Partly and Not); Not interpreted additionally has a dashed outline. Legend explains.
- Hover/focus dot: r grows to 10 (120 ms), a tooltip card shows code, title, status; edges to prerequisites and unlocks (max 24) are drawn as thin curved lines from that dot (`--edge-hi` 1.5 px, solid or dashed per status), other dots dim to .35. Click opens the course page; Shift+click toggles pin. Hovering a legend subject highlights its dots.
- Keyboard: dots are in a `role="list"` of links in DOM order = lane order, Tab goes through them (up to 300 tab stops is heavy: add a "Skip chart" link before and `Skip to table version` link; arrow keys move between dots in the same lane using a roving tabindex: only one dot has tabindex=0).
- Label density: no labels on dots; show the code on hover or focus only. Lane label sticky.

### 5.4 Phone behaviour
- Prerequisite map < 760: default to **list-first route view**: vertical "route" built with the requirement-tree component for prerequisites, a focal "You are here" card, then "Opens" list; above it a toggle `[List | Map]`. Map mode shows the SVG at natural size in a horizontal scroll container (`overflow:auto; touch-action:pan-x pan-y; overscroll-behavior:contain`) with a fade at the edge, lane labels in a sticky left column, pinch-zoom of the page allowed. Depth capped at 2 on phone by default.
- Chart < 760: dots r 8, cell 28 for touch accuracy (min 24 CSS px target), tapping a dot shows the tooltip card as a bottom card with an "Open course" button (first tap selects, button navigates), lane labels sticky left, container horizontal scroll with fade.
- Both: "Text version" below stays the accessible baseline.

### 5.5 Text twin
Directly below the graph under h2 "Text version of this map" (not hidden, visible to all). Prerequisite map twin: `Prerequisites` -> the requirement tree component; `Opens` -> `<ul>` of course links with code, title, and an "(uncertain)" tag for dashed ones. Chart twin: a `<details>` "Table version" with a sortable-less `<table>`: code, title, subject, level, status. `<svg role="group" aria-labelledby="map-title map-desc">` with `<title>`/`<desc>` summarising counts; decorative lane rects `aria-hidden`.

---

## 6. Copywriting

Voice: calm, plain, specific. Short sentences. No exclamation marks, no emoji, no "oops". Say "York University" only to name the institution; always say "unofficial".

Rename every "YorkU Index" to "YorkU Navigator" (known occurrences: `web/src/app/layout.tsx` metadata default and template, header brand span, `web/src/app/about/page.tsx` line 10; grep for "YorkU Index" and "yorku-index" in README, specs, `package.json` name, API strings).

**Meta**: `title.default` "YorkU Navigator: course routes for York University"; template "%s | YorkU Navigator"; description: the secondary tagline.

**Home**
- Eyebrow: "Unofficial · Student-built · All York faculties"
- H1: "Find your route through the courses."
- Sub: "Search York undergraduate courses, read requirements the way a person would, and follow prerequisite paths from first year to fourth."
- Search placeholder: "Try "EECS 2011" or "calculus""
- Search button: "Search"
- Popular label: "Popular right now" -> since we have no analytics say "Often required by other courses" (honest, derived from leads-to counts).
- Stats labels: "courses in the catalogue", "requirements read successfully" (with tooltip "Interpreted or partly interpreted"), "last refreshed".
- Three ways in: "Course directory" / "Filter by faculty, subject, level and credits."; "Route map" / "See what leads to a course, and what it leads to."; "Course chart" / "Every course of a subject, layered by level."
- Honesty band: "What we know and what we don't. We have the York calendar's course entries. We don't have terms, sections, instructors, ratings or grades. Where something is missing, we say so." Link: "How it works".

**Status labels (everywhere)**: "Interpreted", "Partly interpreted", "Not interpreted".
Tooltips: Interpreted: "We turned this requirement into a rule you can follow." Partly: "We understood part of this requirement. Read the original wording to be sure." Not interpreted: "We couldn't turn this into a rule, so it is shown as written."
Disclaimer under requirements: "Requirements are read from the York calendar by software and can be wrong. Check the official calendar and your advisor before you enrol."

**Unknown copy**
- Offerings block: title "When it's offered", body "Terms, sections and times aren't in our data yet. Check the official York timetable for what's running." (link if URL known)
- Instructors: "Instructors aren't in our data."
- Ratings and grades: "We don't have ratings or grade data for this course."
- Generic chip: "Not in our data".
- Compare unknown row: "Not in our data for any of these courses."
- Never: "No data", "0", "N/A", "None".

**Positive "none" copy** (only when the catalogue says so): "No prerequisites listed in the calendar." / "No exclusions listed."

**Course page labels**: "Leads to" h2 "Courses that list EECS 1012 in their requirements"; dashed card caption "Mentioned loosely. The rule isn't fully interpreted."; Cross-lists "Also listed as"; Exclusions "You can't take both. Credit for any of these blocks credit for this course."? Use: "Credit for these courses may exclude credit for this one." (hedged); Variants "Other versions".
Provenance: "Source: York University undergraduate calendar. Catalogue data refreshed 27 Nov 2026. Requirement wording interpreted by YorkU Navigator." Button: "Report a problem with this course".

**Empty and no-result**
- Directory no results: "No courses match these filters." Body: "Try removing a filter or checking the spelling of the code." Button "Clear filters".
- Compare (<2): "Pick two or more courses to compare." Body "Add up to four from the directory or the search." Button "Search courses".
- Chart needs filter: "Choose what to draw." Body "A chart of every course would be unreadable. Pick a faculty, a subject or a level." 
- Chart over cap: "Showing the first 300 of {n} matching courses. Narrow by subject or level to see all of them."
- Subject empty: "No courses are listed for this subject yet."
- Leads-to empty (positive): "No courses in our catalogue list this course in their requirements." (hedged, since interpretation is partial) add "Some rules aren't interpreted, so this may be incomplete."
- Palette no results: see 3.2.

**Errors and system states**
- Not loaded: "The catalogue isn't loaded yet." / "This copy of YorkU Navigator has no course data. If you're running it yourself, load the catalogue and refresh."
- Error: "Something went wrong on our side." / "The page didn't load. Try again, and if it keeps happening, report it." Buttons "Try again", "Report a problem".
- 404: "This stop isn't on the map." / "We couldn't find that page. The address may have a typo, or the course may have been renamed." Buttons: "Search courses", "Browse the directory".
- Report not configured: "Reporting isn't set up on this copy yet. If you found a mistake, please tell whoever shared this site with you."

**Footer disclaimer**: "YorkU Navigator is an unofficial project made by students. It is not affiliated with, endorsed by, or operated by York University. Course information comes from the public York calendar and may be incomplete or out of date. Always confirm with the official calendar and your academic advisor."
Footer data line: "Catalogue data refreshed 27 Nov 2026 · v0.3".

**Palette and controls**: "Search courses" (button aria), "Jump to", "Recent", "Esc to close". Filters: "Filters", "Reset", "Show 1,284 courses". Tray: "Compare (2 of 4)", "Compare", "Add one more course", "You can compare up to four courses."

---

## 7. Accessibility checklist

Global
- [ ] Skip link, visible on focus. One `<main id="main">` per page, landmarks: `header`, `nav aria-label="Main"`, `main`, `footer`; breadcrumb `nav aria-label="Breadcrumb"`.
- [ ] One h1 per page, headings in order. Page `<title>` unique. `lang="en"`. Route change moves focus to main heading (Next default announcer plus `tabindex=-1` on h1).
- [ ] Focus ring visible on every interactive element, 2 px `--focus` at >= 3:1 against adjacent colours in both themes (5.8:1 and 8.8:1 vs bg). Never `outline:none` without replacement.
- [ ] Minimum target 44 x 44 on phone for buttons, rows, chips with actions; 24 x 24 minimum on desktop.
- [ ] No information by colour alone: status = shape + text + border style; subject colour = text code; compare differences = tint + "Different" text for SR (`<span class="sr-only">differs</span>`).
- [ ] Text contrast >= 4.5:1, UI components >= 3:1 (computed in section 2). Respect `prefers-reduced-motion`, `color-scheme`, zoom to 200% and 400% reflow at 320 px with no horizontal scroll except data regions (graph, compare table) which are labelled scroll regions with `tabindex=0`.
- [ ] `prefers-contrast: more` (optional enhancement): `--border` -> `--border-strong`, `--text-3` -> `--text-2`.

Command palette
- Pattern: ARIA combobox with listbox. Input `role="combobox" aria-expanded="true" aria-controls="palette-list" aria-activedescendant="<option id>" aria-autocomplete="list"`; list `role="listbox"`; rows `role="option" aria-selected`. Group labels `role="presentation"`.
- Keys: Ctrl/Cmd+K opens (ignored while typing in another text field unless it's the global shortcut: allowed everywhere); Down/Up move (wrap), Home/End move to first/last, Enter activates, Esc closes and returns focus to the invoking element, Tab closes the palette and moves on (no trap needed for combobox) OR trap focus inside dialog: **recommended: `role="dialog" aria-modal="true" aria-label="Search courses"` with a focus trap and Tab cycling input -> close button**.
- Live region: `aria-live="polite"` text "12 results" / "No results" updated after debounce 150 ms. Background `inert`.

Filters, tabs and toggles
- Filter form is a real `<form method="get">`; groups are `<fieldset><legend>`; counts are part of the label ("Lassonde, 214 courses"). Sheet is `<dialog>` with `aria-labelledby`; focus moves to the heading on open and returns to the Filters button on close. Active-filter chips are buttons "Remove filter Lassonde". Result count in `aria-live="polite"`.
- Segmented controls (depth, list/map): `role="radiogroup"` with native radio inputs; arrow keys change, selection applies without a page reload and announces "Depth 2".
- Switches: `<input type="checkbox" role="switch">`.
- Details/summary for expanders: native keyboard (Enter/Space); `summary` gets visible focus.
- Pagination: `<nav aria-label="Pagination">`, current `aria-current="page"`, links labelled "Page 5", prev/next "Previous page"/"Next page".

Graphs and twin
- SVG wrapper `role="group" aria-labelledby aria-describedby`; each node an SVG `<a>` with accessible name "EECS 2011, Fundamentals of Data Structures, 3 credits, interpreted, level 2000" (status in words). Decorative parts `aria-hidden`.
- Keyboard map for prerequisite map: Tab moves through nodes in reading order (left to right, top to bottom); Enter opens; Escape clears highlight. Highlight state also applied on `:focus` so keyboard users see connections. Chart: roving tabindex, Arrow keys within lane (Left/Right) and between lanes (Up/Down), Home/End lane ends, Enter opens, Space pins, `Skip chart` link provided.
- The text twin is visible, in DOM right after the graph, with the same data (every edge as a sentence in the list: "EECS 2011 is listed in the requirements of EECS 3101"). Graph pan containers are keyboard scrollable (`tabindex=0`, `aria-label`).
- Tooltips never hold unique information; the same is on the node `<title>` and twin.

Requirement tree
- Render as nested lists (`<ul>`/`<li>`) with group labels as text ("All of the following", "One of the following"); connector lines are CSS pseudo-elements (`aria-hidden` by nature). Chips are text. Status badge text is real text. The quote of uninterpreted text is a `<blockquote>` with a visually hidden prefix "Original wording, not interpreted:".

Compare
- `<table>` with `<caption class="sr-only">Comparison of EECS 1012, EECS 1019</caption>`, scope attributes, remove buttons labelled "Remove EECS 1012 from comparison". Tray as `role="region"` with live status.

Forms and errors
- Labels always visible and associated; errors use `aria-describedby` and `aria-invalid`, text starts with "Error:". No placeholder-only labels.

---

## 8. Implementation plan

Order is by impact per hour. Each step is independently shippable. Paths relative to `web/src`.

1. **Tokens and base** (45 min). `app/globals.css`: replace colour/type/space/radius/shadow/motion tokens (section 2), body and heading base, focus ring, reduced-motion rule, `.sr-only`, `.eyebrow`, `.code`. Keep old variable names as aliases temporarily (`--muted:var(--text-2)`, `--accent-soft` etc.) so untouched components do not break, then delete aliases at the end. Check both themes.
2. **Brand and chrome** (60 min). New `components/Logo.tsx` (SVG from 1.3), `app/icon.svg`; update `app/layout.tsx` (rename strings, header per 3.1, `<details>` mobile menu, footer 3.17 with route motif, data freshness line); rename in `app/about/page.tsx`; grep for other "YorkU Index". Update `ThemeToggle.tsx` to a 3-state icon button.
3. **Primitives** (45 min). In `globals.css`: `.btn*`, inputs, `.chip*`, status badges with icons (extend `StatusBadge` in `components/ReqView.tsx` to render the three SVG glyphs; move to `components/StatusBadge.tsx`), `UnknownBlock.tsx`, `EmptyState.tsx` (with the SVG), `Breadcrumb.tsx`.
4. **Requirement tree restyle** (60 min). `components/ReqView.tsx`: rail/stop/OR-elbow markup and CSS (3.10), leaf chips, quote block, "Show original text" details. Highest visual payoff on the most-visited page.
5. **Course page** (60 min). `app/courses/[slug]/page.tsx`: header zone, freshness line, route strip (new `components/RouteStrip.tsx`, HTML/CSS), two-column layout with sticky rail, unknown stack, provenance block (`components/Provenance.tsx`).
6. **Home hero** (75 min). `app/page.tsx`: hero, `components/HeroRoute.tsx` (SVG 4.1; server picks a real chain via a small query in `lib/`, static fallback), stats strip, three ways in, faculty tiles with coverage mini-bar, honesty band.
7. **Directory** (75 min). `app/courses/page.tsx`: new row component `components/CourseRow.tsx` (used by subject page too), sidebar plus `components/FilterSheet.tsx` (small client component with `<dialog>`), toolbar, active chips, pagination component `components/Pagination.tsx`, `loading.tsx` skeletons.
8. **Palette polish** (45 min). `components/CommandPalette.tsx`: layout per 3.2, mark highlights, groups, recent, footer hints, phone full-width, focus trap.
9. **Graphs** (90 min). `components/TreeGraph.tsx`: lanes, node anatomy, OR junction diamonds, edge styles, hover/focus highlight (class toggling), legend component `GraphLegend.tsx`, phone list-first mode; `components/ChartGraph.tsx`: grid packing, dot styles, hover edges, roving tabindex, caps banner; `lib/subjectHue.ts`.
10. **Compare and tray** (45 min). `components/Compare.tsx`: table with sticky header/column, differences toggle; tray restyle and live region.
11. **Subjects, methodology, static pages, error/404/not-loaded** (60 min). `app/subjects/*`, `app/methodology/page.tsx` (coverage bars, TOC), `.prose` styles, `app/not-found.tsx`, `app/error.tsx`, catalogue-not-loaded callout component.
12. **QA pass** (45 min). Axe or manual check in light and dark at 360, 768, 1280; keyboard walk of palette, filter sheet, graphs; reduced-motion emulation; confirm all contrast ratios in section 2 with real computed styles; update `specs/05-pages-and-features.md` and `state.md` build-status lines.

### Cheap "wow" details (each under 15 minutes)
- Hero route line draws itself once on load, stops pop in sequence, destination pulses softly (all off under reduced motion).
- Page-wide faint dot-grid on hero only, giving a "map paper" feel with zero cost.
- Active nav link gets a vermilion underline bar that slides in (transform scaleX 180 ms).
- Mono course codes with tabular numerals everywhere; code chips copy to clipboard on Alt+click (optional, text "Copied" swap).
- Row hover grows a 3 px vermilion bar from the left edge.
- Route strip stops are links and the current course stop is larger with the "You are here" label.
- `::selection{background:var(--accent-soft);color:var(--text)}`.
- Theme-aware `<meta name="theme-color">` (two tags with media queries: `#F6F4EF` / `#0C141B`).
- `text-wrap:balance` on headings and `pretty` on paragraphs.
- Palette empty state shows "Recent" courses from localStorage.
- Status badge click opens a one-sentence explanation popover (`popover` attribute, no JS).
- Footer route motif line with one vermilion stop, `aria-hidden`.
- Keyboard hint `kbd` styling (mono 11 px, 1 px border, 2 px bottom border for a keycap feel).
- Tray slides up with a 240 ms ease-out and the code chips pop (scale .9 to 1, 120 ms).
- Document-level `scroll-padding-top:80px` so anchors never hide under the sticky header.

Out of scope here: copy for features that need data we lack (timetable, instructors, reviews); program planner; a custom webfont (the system-stack strategy above is final).
