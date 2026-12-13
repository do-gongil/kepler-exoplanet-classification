---
version: 1
slug: "docs-index-html"
primary_target: "docs/index.html"
related_targets: []
---

# Surface: Kepler Planet Explorer (docs/index.html)

Mode: Experience. The data is the work; chrome recedes.
Audience: general public arriving from the repo or a shared link. English UI.
Task: see all 9,201 Kepler objects by period and radius, tell confirmed / false positive / candidate apart, filter candidates by model probability, click one dot to open its star system.
Constraints: keep existing composition (scatter left, legend-filters + system panel right); single static file, Plotly CDN, no build. Model probability is never presented as a confirmation.

## Direction contract

THESIS: A night-sky instrument, not a dashboard: the scatter is a field of lights on ink-violet, and opening a system is an eclipse moment, the star glowing like Reflect's orb with its planets circling. Refuses the stock dark dashboard (grey panels, default Plotly legend, colorbar).

OWN-WORLD: Reflect, hand-interpreted (pinned). Ground #030014 ink-violet with one soft violet aurora at the top; lavender text #efedfd, secondary at 60%. Panels are hairline-framed app windows (rgba white 0.02 fill, 0.07 border, 16px radius). Violet primary #7c5cff with inset top glow; Geist 500 for display, Geist 400 body, tabular numerals. Confirmed = pale lavender, false positive = dim slate violet, candidates = violet to magenta glow by probability.

STORY: Visitor learns each dot is something Kepler flagged, sees most real planets are small and close-in, hides the false alarms, raises the probability bar, opens a system, and leaves knowing probabilities are model guesses.

FIRST VIEWPORT: Title and one-sentence explanation top-left; framed scatter fills ~70% width and most of the height; right rail holds the legend that is also the filter (toggle rows, gradient + slider), then the system window with its glowing star canvas and table. Primary action: clicking a dot.

FORM: pinned whole, seed: none (pinned) — "Reflect 느낌으로 직접 해석" + "구성 유지, 스타일만 교체". Signature interaction: system opens with orbits expanding from the star (ease-out), star tinted by its real temperature; reduced motion shows the static system.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
