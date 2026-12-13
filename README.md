# Kepler Exoplanet Classification

![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)
![pandas](https://img.shields.io/badge/pandas-150458?style=flat-square&logo=pandas&logoColor=white)
![Plotly](https://img.shields.io/badge/Plotly-3F4F75?style=flat-square&logo=plotly&logoColor=white)

English · [한국어](README.ko.md)

Classifies Kepler Objects of Interest (KOI) from the NASA Exoplanet Archive as confirmed planets or false positives, then scores the unconfirmed candidates.
It started as a check of a social-media post claiming 94.8% accuracy, AUC 0.984 and 349 candidates above 90% — how much of that is reachable **without data leakage**?

**[Live space map](https://do-gongil.github.io/kepler-exoplanet-classification/)**: one page that goes from the Milky Way into the Solar System, out past the Oort cloud to the slice of sky Kepler watched, and into any of its 9,201 objects. A **Charts** button shows the same objects as plots.

## Demo

The journey runs **Milky Way › Solar System › Kepler field › star system** (breadcrumbs at the top; `Esc` steps back).

**Milky Way**: an illustrative particle model with the Sun 26,700 light-years from the centre. The violet cone is Kepler's line of sight; its stars are placed at their real direction and estimated distance.

![Space map](docs/screenshots/space.png)

**Solar System**: planets at their real positions for today's date (NASA JPL approximate orbital elements, valid 1800–2050) on real-size orbits, with time controls. Planet dots are enlarged; everything else is to scale. Buttons jump between scales: inner planets, giants, the Kuiper belt, the heliopause (~120 AU) and the Oort cloud (~2,000–100,000 AU, drawn as a model since it has never been observed directly). A violet line points toward the Kepler field.

![Solar System](docs/screenshots/solar.png)

![The Oort cloud](docs/screenshots/oort.jpg)

**Kepler field and star systems**: click a star, or search, to fly into its system.

![A star system in the space map](docs/screenshots/space-system.jpg)

**Charts** (button at the top) plots the same objects over the map. Filters are shared with the map, and clicking a dot flies to that star:

**Explorer**: 9,201 KOIs by orbital period × planet radius. Candidates are coloured by the model's probability; the legend doubles as the filter.

![Explorer](docs/screenshots/explorer.png)

**System view**: clicking a dot (or searching `K00750`) opens that star's system, with orbits at their real period ratios and the star tinted by its temperature.

![System view](docs/screenshots/system.png)

**Sky map**: the same KOIs by right ascension and declination. The outline of Kepler's 21 CCD modules over Cygnus and Lyra appears on its own.

![Sky map](docs/screenshots/sky.jpg)

**3D from Earth**: each star placed by its direction and its distance from Earth. Kepler stared down one narrow cone of the Galaxy; most of its stars sit within about 5,000 light-years. The line points at the open system (here Kepler-90, about 2,640 ± 390 light-years).

![3D from Earth](docs/screenshots/3d.jpg)

## What the three labels mean

Kepler measured the brightness of about 150,000 stars and looked for small, regular dips: the shadow of a planet crossing its star (a transit). A dip that survives automatic checks becomes a **Kepler Object of Interest (KOI)**, such as `K00351.01`. Many things besides planets dim a star, so a KOI is only a *possible* planet. The archive then sorts each one into three labels:

| Label | Meaning | In the table / shown in the explorer |
|---|---|---:|
| **Confirmed** | Verified as a planet | 2,748 / 2,746 |
| **Candidate** | Looks like a planet, not yet settled | 1,977 / 1,873 |
| **False positive** | Shown not to be a planet | 4,839 / 4,582 |

The explorer leaves out objects with no orbital period or radius, so its counts are slightly lower.

- **Confirmed** planets have independent evidence: the star's wobble measured from the ground (which also gives a mass), transit-timing variations caused by sibling planets, or statistical validation showing that non-planet explanations are very unlikely. Stars with several candidates were often validated this way, which is why KOIs on multi-candidate stars are 82% confirmed in this data.
- **Candidates** look like transits and have no clear evidence against them, but have not had the follow-up needed to settle them. Most orbit faint stars or are small. Each one may still turn out either way.
- **False positives** dim their star for some other reason. The table's four flags name the usual causes: a dip that is not transit-shaped (stellar variability or instrument noise, `koi_fpflag_nt`), two stars eclipsing each other (`koi_fpflag_ss`), the dimming coming from a neighbouring star (`koi_fpflag_co`), and light leaking in from another star's signal (`koi_fpflag_ec`).

**How this project uses them.** The model trains only on Confirmed vs. False positive, where the answer is known, then gives each Candidate a 0–100% score for how closely it resembles confirmed planets. That score sets the candidate colour (violet → pink) in the explorer. It is an estimate, not a verdict. The four flags, `koi_score` and `koi_pdisposition` come out of the labelling process itself, so they are kept out of the model; adding them back inflates accuracy to 0.999 (see below).

## Results

| Experiment | Accuracy | AUC | Candidates p>0.9 |
|---|---:|---:|---:|
| Baseline Random Forest, 12 features | 0.9335 | 0.9781 | 61 |
| Tuned HistGradientBoosting, 12 features | 0.9348 | 0.9811 | 305 |
| Retuned HGB, 44 features (test split) | 0.9611 | 0.9894 | 417 |
| Retuned HGB, 44 features (5-fold CV, star-grouped) | **0.9474** | **0.9856** | – |
| Post's claim, for reference | 0.948 | 0.984 | 349 |

The claim is reachable without leakage, and mostly through features rather than tuning. The single test split (0.9611) turned out to be a lucky one; cross-validation over all labelled rows puts the 44-feature model at about **0.95**, the same as the claim rather than above it.

## How it works

Each script is one experiment; it reads the downloaded table and writes a JSON/CSV summary that the next step or the README cites.

```mermaid
flowchart LR
    TAP[("NASA Exoplanet Archive<br/>TAP · cumulative table")] -->|"12 base columns"| CSV["kepler_cumulative.csv"]
    TAP -->|"19 extra columns"| EXT["kepler_cumulative_extra.csv"]
    TAP -->|"+ leakage columns"| LEAK["kepler_cumulative_with_leakage.csv"]
    CSV --> B["kepler_baseline.py<br/>LR · RF, 80/20 split"] --> M["metrics.json<br/>candidates_scored.csv"]
    LEAK --> L["kepler_leakage_comparison.py"] --> LJ["leakage_comparison.json"]
    CSV --> H["kepler_hyperparameter_search.py<br/>40 RF + 40 HGB, 5-fold CV"] --> HJ["hyperparameter_search.json"]
    CSV --> F["kepler_feature_expansion.py<br/>12 → 44 features"]
    EXT --> F --> FJ["feature_expansion.json"]
    F --> R["kepler_retune_expanded.py<br/>retune · refit on all rows"] --> RJ["retune_expanded44.json<br/>candidates_scored_expanded44.csv"]
    R --> G["kepler_group_split.py<br/>StratifiedGroupKFold(kepid)"] --> GJ["group_split.json"]
    TAP -->|"ra · dec + DR25 distance"| POS["kepler_positions.csv"]
    RJ --> S["make_site_data.py"] --> SITE["docs/data.json<br/>→ index.html (space map + charts)"]
    POS --> S
```

## Leakage matters more than tuning

`koi_score`, `koi_pdisposition` and the `koi_fpflag_*` columns are products of the disposition process itself, so they are excluded everywhere except the leakage comparison. Adding them back on the same split inflates Random Forest accuracy from 0.9335 to:

| Added columns | Accuracy | Candidates p>0.9 |
|---|---:|---:|
| `koi_score` | 0.9809 | 513 |
| `koi_fpflag_*` (4) | 0.9947 | 550 |
| `koi_pdisposition` | 0.9993 | 1,976 of 1,977 |

`koi_pdisposition` is effectively an answer key: 2,739 of 2,748 CONFIRMED rows are labelled CANDIDATE there, and 4,838 of 4,839 FALSE POSITIVE rows are labelled FALSE POSITIVE.

## Experiments

1. **Baseline** (`kepler_baseline.py`): 12 physical and stellar features, median imputation, stratified 80/20 split. Logistic regression 0.8254 / 0.8987, Random Forest 0.9335 / 0.9781.
2. **Leakage comparison** (`kepler_leakage_comparison.py`): the same split, with leakage columns added back one group at a time.
3. **Hyperparameter search** (`kepler_hyperparameter_search.py`): 40 Random Forest + 40 HistGradientBoosting combinations, 5-fold CV (AUC) on the training split only. Tuning RF did not help (0.9328 / 0.9771); switching to HGB helped a little (0.9348 / 0.9811).
4. **Feature expansion** (`kepler_feature_expansion.py`): engineered ratios and logs, 9 more physical columns, 3 TCE statistics and 6 uncertainty (`err1`) columns. CV AUC 0.9766 → 0.9860 and CV accuracy 0.9268 → 0.9461 at 44 features. `koi_count` is reported separately as a multiplicity proxy and kept out of the main model.
5. **Retune + rescore** (`kepler_retune_expanded.py`): a 40-combination search on the 44 features, one test-split check (0.9611 / 0.9894), then the candidates rescored with a model refit on all labelled rows: 417 of 1,977 at p>0.9.
6. **Same-star split check** (`kepler_group_split.py`): KOIs on multi-candidate stars are 82% CONFIRMED vs. 24% on single-candidate stars and share identical stellar features, so a KOI-level split could let a model memorise the star. Grouping folds by `kepid` changes little:

   | Setup | Random split acc / AUC | Star-grouped acc / AUC |
   |---|---:|---:|
   | Baseline RF, 12 features | 0.9225 / 0.9735 | 0.9197 / 0.9726 |
   | Retuned HGB, 44 features | 0.9485 / 0.9871 | 0.9474 / 0.9856 |

## Folder structure

```
kepler-exoplanet-classification/
├── kepler_baseline.py               experiment 1 · downloads kepler_cumulative.csv
├── kepler_baseline.ipynb            notebook version of the baseline
├── kepler_leakage_comparison.py     experiment 2 · downloads the leakage table
├── kepler_hyperparameter_search.py  experiment 3
├── kepler_feature_expansion.py      experiment 4 · downloads kepler_cumulative_extra.csv
├── kepler_retune_expanded.py        experiment 5 · COLS44 and engineer() live here
├── kepler_group_split.py            experiment 6
├── make_site_data.py                builds docs/data.json · downloads sky positions and distances
├── check_site.js                    self-check for the shared search parser (docs/find.js)
├── check_geo.mjs                    self-check for the sky → Galaxy coordinate maths (docs/geo.js)
├── *.json, candidates_scored*.csv   committed result summaries
├── requirements.txt
└── docs/                            GitHub Pages root
    ├── index.html, space.js         the space map: levels, camera flights, panel (three.js from CDN)
    ├── solar.js                     Solar System scene: planets, belts, heliopause, Oort cloud
    ├── charts.js                    charts overlay (Plotly loaded on first open)
    ├── points.js                    shared point shader and glow textures
    ├── geo.js                       sky → Galactic coordinates, planet positions (JPL elements)
    ├── find.js                      search parser
    ├── explorer.html                redirect: old charts link → index.html#charts
    ├── data.json                    9,201 KOIs: period, radius, model probability, sky position, distance
    ├── fonts/geist-latin.woff2      self-hosted Geist
    └── screenshots/                 README screenshots (8)
```

## Running

```bash
git clone https://github.com/do-gongil/kepler-exoplanet-classification.git
cd kepler-exoplanet-classification
pip install -r requirements.txt
python kepler_baseline.py               # downloads kepler_cumulative.csv
python kepler_leakage_comparison.py
python kepler_hyperparameter_search.py
python kepler_feature_expansion.py      # downloads kepler_cumulative_extra.csv
python kepler_retune_expanded.py
python kepler_group_split.py
```

The data files come from the NASA Exoplanet Archive TAP service and are not committed. The table is updated over time, so a fresh download can shift the numbers slightly.

To rebuild and preview the explorer:

```bash
python make_site_data.py                # writes docs/data.json
cd docs && python -m http.server        # http://localhost:8000
node check_site.js && node check_geo.mjs # self-checks
```

## Caveats

- A high candidate probability is not a confirmed planet; follow-up observation is still required.
- TCE statistics are missing for 0.4% of CONFIRMED vs. 13.8% of FALSE POSITIVE vs. 23.3% of CANDIDATE rows, so part of that tier's gain may come from missingness patterns rather than physics.
- The test split was looked at in several experiments, so the test numbers are not a pristine held-out evaluation; prefer the cross-validated figures.
- Candidate counts before the last step came from training-split models; the final 417 came from a model refit on all labelled rows.
- `koi_time0bk` (transit epoch) is among the base features and may partly encode observation timing rather than physics.
- The Milky Way in the space map is an illustrative model (published bar and arm shapes, Sun at 26,700 ly); only the Kepler stars are placed from data.
- Solar System positions use JPL's approximate elements, good to a fraction of a degree between 1800 and 2050; the belts and the Oort cloud are drawn as models of their published extent.
- Distances in the explorer come from the Kepler DR25 stellar table (isochrone fits, Mathur et al. 2017), not Gaia parallaxes; the median uncertainty is about ±22%. 30 stars with fitted distances of 0 or above 10,000 pc are treated as unknown, and the 3D view leaves out the under 1% of stars beyond 16,000 light-years.

## Data source

NASA Exoplanet Archive, Kepler Objects of Interest Cumulative Table (DOI: [10.26133/NEA4](https://doi.org/10.26133/NEA4)) and Kepler Stellar Properties (`keplerstellar`, DR25 delivery), via `https://exoplanetarchive.ipac.caltech.edu/TAP/sync`.

## Stack

`Python` `pandas` `scikit-learn` `three.js` `Plotly.js` `GitHub Pages`

## License

MIT — see `LICENSE`. The NASA Exoplanet Archive data is not included and is subject to the archive's own terms.
