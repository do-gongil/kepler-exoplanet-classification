---
name: Kepler Planet Explorer
description: A night-sky instrument for browsing every object NASA's Kepler telescope flagged as a possible planet.
colors:
  ink: "#030014"
  ink-raised: "#0b0624"
  eclipse-ink: "#05011a"
  text: "#efedfd"
  text-2: "rgba(239, 237, 253, 0.64)"
  line: "rgba(255, 255, 255, 0.07)"
  line-strong: "rgba(255, 255, 255, 0.12)"
  panel: "rgba(255, 255, 255, 0.02)"
  violet: "#7c5cff"
  violet-soft: "#a48fff"
  confirmed: "#d9d2ff"
  false-pos: "#5a5379"
  cand-low: "#5641c4"
  cand-mid: "#8b5cf6"
  cand-rose: "#d65fd0"
  cand-high: "#ff8fd8"
  candidate-solid: "#c084fc"
  error: "#ffbe76"
  hud-glass: "rgba(11, 6, 36, 0.72)"
  tip-ink: "#140b33"
typography:
  display:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "54px"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 500
    lineHeight: 1.55
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.55
  body-large:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: "\"tnum\""
  control:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.55
  caption:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.55
  scene-label:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    letterSpacing: "0.02em"
rounded:
  window: "16px"
  inset: "12px"
  field: "8px"
  row: "10px"
  segment: "7px"
  switch: "9px"
  pill: "32px"
spacing:
  row: "10px"
  bar-y: "14px"
  panel-x: "18px"
  gap: "20px"
  page-x: "32px"
  page-x-compact: "16px"
components:
  window:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.window}"
  window-bar:
    textColor: "{colors.text}"
    typography: "{typography.title}"
    padding: "14px 18px"
  pill:
    textColor: "{colors.text-2}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "3px 11px"
  layer-row:
    textColor: "{colors.text}"
    typography: "{typography.control}"
    rounded: "{rounded.row}"
    padding: "10px"
  layer-row-hover:
    backgroundColor: "rgba(255, 255, 255, 0.035)"
  switch-off:
    backgroundColor: "rgba(255, 255, 255, 0.08)"
    rounded: "{rounded.switch}"
    width: "30px"
    height: "18px"
  switch-on:
    backgroundColor: "{colors.violet}"
    rounded: "{rounded.switch}"
    width: "30px"
    height: "18px"
  orbit-canvas:
    backgroundColor: "{colors.eclipse-ink}"
    rounded: "{rounded.inset}"
  table-header:
    backgroundColor: "{colors.ink-raised}"
    textColor: "{colors.text-2}"
    typography: "{typography.label}"
    padding: "6px 8px"
  link:
    textColor: "{colors.violet-soft}"
  hud-panel:
    backgroundColor: "{colors.hud-glass}"
    rounded: "{rounded.window}"
  info-panel:
    backgroundColor: "{colors.hud-glass}"
    rounded: "{rounded.window}"
    width: "380px"
  crumb:
    textColor: "{colors.text-2}"
    typography: "{typography.label}"
    rounded: "{rounded.field}"
    padding: "5px 10px"
  crumb-current:
    backgroundColor: "{colors.violet}"
    textColor: "#ffffff"
  button-primary:
    backgroundColor: "{colors.violet}"
    textColor: "#ffffff"
    typography: "{typography.control}"
    rounded: "{rounded.row}"
    padding: "9px 16px"
  button-ghost:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.row}"
    padding: "8px 14px"
  find-field-dock:
    backgroundColor: "{colors.hud-glass}"
    textColor: "{colors.text}"
    typography: "{typography.control}"
    rounded: "{rounded.inset}"
    padding: "10px 12px 10px 36px"
    width: "320px"
  hover-tip:
    backgroundColor: "{colors.tip-ink}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.row}"
    padding: "8px 10px"
  view-switch:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.row}"
    padding: "3px"
  view-button:
    textColor: "{colors.text-2}"
    typography: "{typography.label}"
    rounded: "{rounded.segment}"
    padding: "4px 10px"
  view-button-active:
    backgroundColor: "{colors.violet}"
    textColor: "#ffffff"
  find-field:
    backgroundColor: "rgba(255, 255, 255, 0.03)"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.field}"
    padding: "6px 10px 6px 31px"
    width: "250px"
---

# Design System: Kepler Planet Explorer

## Overview

**Creative North Star: "The Night-Sky Instrument"**

This is the user-pinned Reflect look (reflect.app, via getdesign.md), interpreted by hand: the getdesign.md Reflect DESIGN.md is paywalled, so every value here was derived from the shipped pages, not copied from Reflect's spec. Two surfaces share the world: the chart explorer (`docs/explorer.html`) and the full-screen three.js space map (`docs/index.html` with `docs/space.js`). Geist (self-hosted, variable 100–900) substitutes for Reflect's proprietary AeonikPro. The world is a deep ink-violet sky with a single soft violet aurora at the top, lavender text, and hairline-framed app windows that hold the data without competing with it.

The data is the light source. Points on the scatter are the brightest things on the page; chrome is near-invisible (2% white fills, 7% white hairlines). Violet is the one interactive colour, and its glow is internal: inset shadows on pills and switches, a halo around the eclipse orb, never a coloured slab. Density is moderate and instrument-like: a wide framed plot, a narrow right rail of controls, tabular numerals everywhere.

Motion is calm and single-eased (`cubic-bezier(0.16, 1, 0.3, 1)`): toggles slide, rows tint, and the signature moment is the eclipse orb igniting into a temperature-tinted star while orbits expand out of it. Reduced motion shows the static system.

On the space map the sky itself is the page: glass HUD panels float over a full-bleed scene, and the same data colours light the Kepler stars, so a confirmed planet looks the same in a chart, a table and the galaxy.

**Key Characteristics:**
- Dark-only (`color-scheme: dark`) ink-violet ground with one radial aurora.
- On the space map, blurred glass HUD panels float over a full-bleed scene.
- Hairline-framed, near-transparent app windows with a soft drop and a 4% inset top highlight.
- One violet accent for interaction; a violet-to-magenta ramp reserved for model-estimated candidates.
- Geist 500 for headings, Geist 400 for everything else, tabular numerals throughout.
- The legend is the filter: toggle rows and a gradient slider, no chart legend or colorbar.

## Colors

A monochrome ink-violet world lit by lavender text and one violet accent, with a separate violet-to-pink ramp that encodes model probability.

### Primary
- **Aurora Violet** (`violet`): the active state. Switch tracks when on, the aurora wash at the top of the page, the selection highlight, the focus halo around the slider thumb, the hover-label border.
- **Soft Violet** (`violet-soft`): violet as text and line. Links, the focus-visible outline, the caret, the active modebar icon, the inset glow inside pills and switches, the eclipse rim's shadow.

### Secondary (data encoding)
- **Pale Lavender** (`confirmed`): confirmed planets. The brightest data mark; also the status dot in the system table.
- **Dim Slate Violet** (`false-pos`): false positives. Deliberately recessive so the eye skips them.
- **Candidate Ramp** (`cand-low` → `cand-mid` at 55% → `cand-rose` at 80% → `cand-high`): model-estimated resemblance to confirmed planets, from blue-violet through violet and orchid to pink. Used identically by the scatter colourscale, the slider track and the legend's diamond swatch.
- **Candidate Orchid** (`candidate-solid`): the single tint for a candidate where a ramp position cannot be shown (system table status dot, planets in the orbit canvas).

### Feedback
- **Signal Amber** (`error`): input errors only (the Find field's border and message). Amber sits outside both the violet accent and the candidate ramp, so an error can never be read as data.

### Neutral
- **Ink Violet** (`ink`): page ground and scrollbar track.
- **Raised Ink** (`ink-raised`): the opaque sticky header of the system table, so rows scroll cleanly beneath it.
- **Eclipse Ink** (`eclipse-ink`): the orbit canvas surface and the dark disc of the unopened orb; one step lighter than the ground so the canvas reads as a viewport.
- **Lavender** (`text`): primary text, plot font, table values.
- **Lavender 64%** (`text-2`): secondary text, counts, axis ticks, captions, pill text.
- **Hairline** (`line`) and **Hairline Strong** (`line-strong`): window borders and row dividers; the strong variant only under table headers and on plot axis lines.
- **Glass** (`panel`): chart-explorer window fill. Never more opaque than this; the aurora shows through.
- **HUD Glass** (`hud-glass`): space-map panel and dock fill, always paired with a 14px backdrop blur so moving stars behind it soften rather than compete with text.
- **Tip Ink** (`tip-ink`): hover tips on both surfaces (Plotly hover labels and the space-map tip), always with a 1px `violet` border.

### Named Rules
**The One Accent Rule.** Violet means "on" or "interactive". It never encodes data and never fills a panel.

**The Ramp Is the Model Rule.** The violet-to-pink ramp appears only where the model's candidate probability is being shown (scatter, slider, candidate swatch). Confirmed and false-positive marks never use it, and it is always paired with copy saying it is a model guess.

## Typography

**Display Font:** Geist (with system-ui, sans-serif)
**Body Font:** Geist (with system-ui, sans-serif)

**Character:** One neutral grotesk at two weights. Size and the tight negative tracking on the title do the hierarchy work; numbers are tabular so counts and table columns align.

### Hierarchy
- **Display** (500, 54px, 1.1, -0.03em; 34px under 980px): the page title only. Balanced wrapping.
- **Headline** (500, 22px, -0.02em; 18px under 860px): the space-map info panel title.
- **Title** (500, 16px; 15px in window bars under 980px): window bar headings and the open system's name.
- **Body Large** (400, 16px, 1.55): the lede under the title, capped at 66ch with `text-wrap: pretty`, in `text-2`.
- **Body** (400, 15px, 1.55, `tnum`): base text.
- **Control** (400, 14px): layer toggle rows.
- **Label** (400, 13px): pills, counts, slider label, notes, table cells, system meta, footer, Plotly axis titles and hover labels.
- **Caption** (400, 12px): slider end labels and Plotly tick labels. The space map's notes and hint line sit at 12.5px.
- **Scene Label** (400, 12px, +0.02em): names projected onto the 3D scene, with an 11px `text-2` subline, centred above the point, and `text-shadow: 0 1px 8px rgba(3,0,20,0.9)` so they read over any star field. Fade over 0.3s.

The space map's title is 34px (24px under 860px), the same display style at its compact size.

### Named Rules
**The Two Weights Rule.** Only 400 and 500. Emphasis comes from colour (`text` vs `text-2`) and size, not bold.

**The Tabular Rule.** `font-feature-settings: "tnum"` is set on body and inherited everywhere; every count, percentage and measurement aligns.

## Layout

A centred page capped at 1600px. The masthead (mark + title + lede) sits top-left with 40px top padding. Below it, a two-column grid: the framed scatter fills `minmax(0, 1fr)` and a fixed 380px right rail stacks the filter window and the system window, all separated by a 20px gap. Page gutters are 32px.

The grid stretches its rows; the plot window is a flex column whose plot fills the remaining height (`flex: 1`, minimum `clamp(440px, calc(100vh - 290px), 760px)`), while the rail aligns to the top. The framed scatter fills the first viewport below the masthead and grows to the rail's height when a system opens.

Inside windows: a wrapping bar with 14px × 18px padding, centred items, a 10px × 12px gap and a hairline under it; body content inset 18px; toggle rows padded 10px inside an 8px well.

**Space map.** The scene canvas fills the viewport. HUD elements are fixed: title and breadcrumbs top-left (24px × 28px inset, 14px apart), the 380px info panel top-right (24px inset, scrolling body, max height `100vh − 48px`), and the dock bottom-left (find field and hint, 8px apart, max 420px). The camera's view is offset (`setViewOffset`) by half the panel width so the scene centres in the space the panel leaves free. Under 860px the panel becomes a bottom sheet (12px inset, max 46vh), the dock sits just above it at full width, the hint hides, and the scene centre shifts up by 24% of the height.

Under 980px the explorer grid collapses to `minmax(0, 1fr)`, gutters drop to 16px, window bars tighten to 12px × 14px, the title drops to 34px, the plot minimum to `max(360px, 62vh)`, the View switch and then the Find field each take their own full-width row under the bar title, confirmed marks shrink to 4px at 60% opacity so the dense core stays readable, plot dragging is disabled so touch scrolls the page, and opening a system scrolls its window into view.

## Elevation & Depth

Depth comes from translucency and light, not stacked surfaces. Windows are 2% white glass on the ink ground with one soft, deep drop shadow and a faint inset top highlight. Interactive elements glow from inside (inset violet). The only bright, outward glow is the eclipse orb and its planets on the canvas. On the space map, HUD panels use `hud-glass` with a 14px backdrop blur and a slightly deeper window float (0.7 black); the primary button lifts on a neutral black drop, never a coloured one.

### Shadow Vocabulary
- **Window float** (`box-shadow: 0 24px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.04)`): every framed window.
- **Pill inner glow** (`box-shadow: inset 0 -7px 11px rgba(164,143,255,0.12)`): status pills.
- **Switch-on inner glow** (`box-shadow: inset 0 -4px 8px rgba(164,143,255,0.35)`): toggle track when on.
- **Thumb halo** (`box-shadow: 0 0 0 4px rgba(124,92,255,0.35), 0 2px 6px rgba(0,0,0,0.5)`): range slider thumb.
- **HUD float** (`box-shadow: 0 24px 60px -20px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.04)` + `backdrop-filter: blur(14px)`): space-map glass panels.
- **Primary lift** (`box-shadow: inset 0 -6px 12px rgba(164,143,255,0.35), 0 8px 20px -8px rgba(0,0,0,0.6)`; hover `inset … 0.45, 0 10px 24px -8px rgba(0,0,0,0.7)`): primary button.
- **Aurora** (`radial-gradient(60rem 26rem at 30% -8rem, rgba(124,92,255,0.22), transparent 70%)`): page background, once, at the top.

### Named Rules
**The Light Comes From Inside Rule.** Violet glows are inset or emitted by data; no element gets an outer coloured shadow except the orb and planets on the orbit canvas and the lit bodies of the 3D scene. Buttons that lift use neutral black drops.

## Shapes

Soft, nested radii that tighten as elements get smaller: windows 16px, the orbit canvas 12px, toggle rows 10px, the switch 9px (a full capsule at 18px tall), pills fully round (32px), slider track 3px, focus outline 6px. Circles mark confirmed and false-positive data; candidates are diamonds (Plotly `diamond`, and a 2px-radius rotated square in the legend). Borders are always 1px hairlines.

## Components

### Window
Hairline glass frame for every content region.
- **Corner Style:** 16px.
- **Background:** `panel` glass over the ink ground.
- **Shadow Strategy:** Window float (see Elevation).
- **Border:** 1px `line`.
- **Bar:** title left (its text names the current view), then the View switch, with the Find field and pill pushed right; items centred, wrapping with a 10px × 12px gap, 14px × 18px padding, hairline divider below. Bar messages (for example the Find error) take their own full-width row.

### HUD Glass Panel (space map)
- **Corner Style:** 16px, same as windows.
- **Background:** `hud-glass` with a 14px backdrop blur.
- **Border / Shadow:** 1px `line` hairline; HUD float.
- **Info panel:** 380px, head padded 20px × 20px × 4px with a 22px headline and 13px `text-2` subline; scrolling body padded 12px × 20px × 20px, 14px `text-2` paragraphs with 500-weight `text` emphasis, a two-column facts list (13px, `text-2` terms, right-aligned values). Hosts the same layer toggles, probability slider and system table as the explorer.

### Breadcrumbs (space map)
Milky Way › Kepler field › KIC …, in a glass bar with 4px padding and 12px radius.
- **Steps:** 13px `text-2`, 8px radius, 5px × 10px padding; hover brightens to `text` on 5% white.
- **Current** (`aria-current="step"`): white on `violet` with the switch-on inner glow, the same on-state as switches and view segments.
- **Unavailable:** 35% opacity. Separators are 12px `text-2` at 50%.

### Buttons
- **Shape:** 10px radius.
- **Primary:** white 14px/500 on `violet`, 9px × 16px padding, Primary lift shadow; hover rises 1px and deepens the glow and drop over 0.2s ease-out.
- **Ghost:** `text` 13px on 2% white, 1px `line-strong` hairline, 8px × 14px padding; hover turns the border soft violet (50%).

### Hover Tip
13px on `tip-ink` with a 1px `violet` border, 10px radius, 8px × 10px padding, offset 14px right of the pointer; name in 500, details in `text-2`.

### Pill
Quiet status readout (for example "9,201 shown").
- **Style:** `text-2` at 13px, 3px × 11px padding, 1px `line` border, fully round, inner violet glow from below.

### View Switch
A segmented control (`role="group"`, label "View") right after the plot title, choosing Orbits, Sky map or 3D from Earth.
- **Container:** 2% white fill, 1px `line` border, 10px radius, 3px padding, 2px gap.
- **Segments:** 13px `text-2`, 7px radius, 4px × 10px padding; hover brightens text to `text`.
- **Active** (`aria-pressed="true"`): white text on `violet` with the switch-on inner glow, the same on-state as a toggle switch.
- **Narrow:** under 980px it takes a full-width row above the Find field, segments sharing the width equally.

### Find Field
Search in the plot's title bar (`role="search"`) for a KOI or star number.
- **Style:** 250px wide, 13px text, 3% white fill, 1px `line` border, gently rounded (8px), padding 6px 10px 6px 31px; a 14px stroked search icon (1.6 stroke, `text-2`) inset 10px from the left; `text-2` placeholder.
- **Focus:** no outline; the border turns `violet-soft` with a 3px `rgba(124,92,255,0.25)` ring. Border and ring ease over 0.2s.
- **Error:** the border turns `error` amber, and a 13px `error` message (`role="status"`) appears on its own full-width row under the bar.
- **Narrow:** under 980px the field spans the full width on its own row beneath the title.
- **Dock variant (space map):** 320px, 14px text, `hud-glass` fill with 14px blur, 12px radius, padding 10px 12px 10px 36px, 15px icon inset 12px; full width under 860px. Same focus and error treatment. A 12.5px `text-2` hint line sits under it.

### Layer Toggle Row (legend-as-filter)
A full-width button per data layer: swatch, name, count, switch.
- **Shape:** 10px radius, 4-column grid (14px swatch, name, count, 30px switch), 12px gap, 10px padding.
- **Hover:** background tints to 3.5% white over 0.2s ease-out.
- **State:** `aria-pressed`. Off dims the swatch and name to 40% opacity and parks the switch.

### Switch
- **Off:** 30 × 18px capsule, 8% white track, `text-2` knob.
- **On:** `violet` track with its inner glow, white knob slid 12px. Track and knob animate over 0.25s ease-out.

### Probability Slider
- **Track:** 6px, 3px radius, filled with the candidate ramp so the control doubles as the colour key.
- **Thumb:** 18px white circle with the violet thumb halo.
- **Context:** label + live percentage above, "Unlike / Like known planets" captions below, and a note that the colour is a model estimate.

### Scatter Plot (signature)
Plotly on a transparent paper, log-log axes with hand-set decade ticks (period 1, 10, 100, 1,000; radius 0.5 to 100), 5% white gridlines and 12% white axis lines, `text-2` tick labels, no legend, no colorbar. Marks draw in order false positives, candidates, confirmed: false positives 4px at 55% opacity, candidates 6px diamonds coloured by probability with opacity 0.6 + 0.4·p, confirmed 5px at 85% on top (4px at 60% under 980px). A selected system is ringed with 16px open white circles. Hover labels are deep violet (`#140b33`) with a `violet` border and Geist 13px.

### Plot Views
All three views keep the same marks, colours and order (false positives, candidates, confirmed); only the space changes.
- **Orbits:** period × radius, as above.
- **Sky map:** right ascension reversed so east is on the left, declination scaled by 1/cos(44.5°) so the Kepler field keeps its true shape, ticks suffixed with °.
- **3D from Earth:** Plotly scatter3d in a transparent scene with true data proportions, 7% white gridlines, 12px axis titles and 11px ticks in `text-2`. Marks shrink to 0.45× their 2D size; candidates sit at 0.8 opacity, other layers at 0.5 or less. Earth is a 6px sky-blue (`#8fd3ff`, used only here) marker labelled "Earth"; an open system gets a 2px white sight line (55%) from Earth and a 9px open white circle.

### Orbit Canvas (signature)
A 16:10 `eclipse-ink` viewport with 12px corners and a sparse field of faint lavender stars. At rest it shows the eclipse orb: a dark disc with a lavender light rim, a violet halo and three faint guide rings, with "Click a dot to open its system" beneath. Opening a system ignites the disc into a star tinted by its surface temperature, then expands orbits at real period ratios over 1.1s, with radii scaled (`(30 + 76·√(a/aMax))·u`, u = canvas height / 250) so the outermost orbit and its planet stay inside the frame with an exponential ease-out; planets glow in their status colour (false positives without glow). Reduced motion renders the final state without animation.

### System Location Line
Under the system meta, in `text` rather than `text-2`: approximate distance in light-years with its uncertainty, then RA and Dec in degrees and the sky field. Hidden when empty.

### Data Table
Sits in a 186px-tall scroll area; when rows overflow, the bottom fades through a mask (`linear-gradient(#000 82%, rgba(0,0,0,0.25))`) that clears once scrolled to the end. Columns are Object, Orbit (days), Radius, and Model guess (only when the system holds a candidate). There is no status column: each object name leads with a 7px dot in its status colour, and the status word sits in a visually hidden span and the cell title, so the dot is never the only carrier. 13px, 7px × 8px cells (6px × 8px headers), cells never wrap, hairline row dividers, `text-2` column headers on a sticky `ink-raised` header with a strong hairline; every column after the first is right-aligned.

### Space Map Scene (signature)
- **Galaxy:** additive particles from a warm core (`#ffd9b0`) through lavender arms (`confirmed`) to violet dust (`violet`), with rare pink HII knots (`cand-high`, a nod to the ramp's bright end, not data).
- **Kepler stars:** each star coloured by its best visible object (confirmed > highest-probability candidate > false positive), in the same data colours as the charts.
- **Kepler field:** a `violet` cone at 6% opacity, additive.
- **Star system:** a temperature-tinted star with an additive glow sprite, Lambert-lit planets in their data colours (faint self-glow, near none for false positives), 10% white orbit rings, under a dim violet ambient light.
- **Motion:** camera flights 1.8s and the dive into a system 1.5s, both ease-in-out cubic; a 0.5s canvas fade (ease-out) on scene change; loading screen fades over 0.6s. Reduced motion jumps straight to the destination.

### Links
`violet-soft`, underline offset 3px at 40% opacity, full opacity on hover.

## Do's and Don'ts

### Do:
- **Do** keep windows as glass: `panel` fill, 1px `line` border, 16px radius, Window float shadow.
- **Do** reserve `violet` for on/interactive states and `violet-soft` for links, focus and glows.
- **Do** use the candidate ramp only for model probability, and always say near it that it is a model guess.
- **Do** make the legend the filter: toggle rows with counts, not a chart legend.
- **Do** set every number in tabular Geist and right-align numeric table columns.
- **Do** pair every status dot with the status word (visually hidden text or title) so colour is never the only signal.
- **Do** float space-map HUD on `hud-glass` with a 14px backdrop blur, and offset the camera so the scene centres in the space the panel leaves free.
- **Do** use the violet on-state (violet fill, white text, inset glow) for every "current" or "on" control: switches, view segments, current breadcrumb.
- **Do** draw confirmed marks last, above candidates and false positives.
- **Do** ease every transition with `cubic-bezier(0.16, 1, 0.3, 1)` and honour `prefers-reduced-motion`.

### Don't:
- **Don't** add opaque grey panels or raise window fill above 2% white; that is the stock dark dashboard this world refuses.
- **Don't** show Plotly's default legend or a colorbar.
- **Don't** use weights other than 400 and 500.
- **Don't** give UI elements outer coloured glows; glow belongs inside controls and to the orb and planets.
- **Don't** colour confirmed or false-positive marks from the candidate ramp.
