# Kepler Exoplanet Classification

Classifying Kepler Objects of Interest (KOI) as confirmed planets vs. false
positives, using the NASA Exoplanet Archive cumulative KOI table
(9,564 rows: 4,839 FALSE POSITIVE / 2,748 CONFIRMED / 1,977 CANDIDATE).
Candidates are never used for training; they are only scored at the end.

This project started as a check of a social-media post claiming 94.8%
accuracy, AUC 0.984, and 349 candidates flagged at >90% probability.
The experiments below ask how much of that is reachable **without data
leakage**, and what actually drives the gap.

## Headline results

| Experiment | Accuracy | AUC | Candidates p>0.9 |
|---|---:|---:|---:|
| Baseline Random Forest (12 features) | 0.9335 | 0.9781 | 61 |
| Tuned HistGradientBoosting (12 features) | 0.9348 | 0.9811 | 305 |
| Expanded 44 features, retuned HGB | **0.9611** | **0.9894** | **417** |
| Post's claim (for reference) | 0.948 | 0.984 | 349 |

The claimed numbers are reachable — and exceeded — without leakage,
mainly through feature selection rather than hyperparameter tuning.

## Leakage matters more than tuning

`koi_score`, `koi_pdisposition`, and the `koi_fpflag_*` columns are
products of the disposition process itself, so they are excluded
everywhere except in the leakage comparison. Adding them back on the
same split inflates Random Forest accuracy from 0.9335 to:

- `+koi_score`: 0.9809 (513 candidates p>0.9)
- `+koi_fpflag_*`: 0.9947 (550 candidates)
- `+koi_pdisposition`: 0.9993 (1,976 of 1,977 candidates)

`koi_pdisposition` is effectively an answer key: 2,739 of 2,748
CONFIRMED rows are labelled CANDIDATE there, and 4,838 of 4,839
FALSE POSITIVE rows are labelled FALSE POSITIVE.

## What closed the gap

1. **Baseline** (`kepler_baseline.py`) — 12 physical/stellar features,
   median imputation, stratified 80/20 split. Logistic regression
   0.8254 / 0.8987, Random Forest 0.9335 / 0.9781.
2. **Leakage comparison** (`kepler_leakage_comparison.py`) — same split,
   feature sets with leakage columns added back one group at a time.
3. **Hyperparameter search** (`kepler_hyperparameter_search.py`) —
   40 Random Forest + 40 HistGradientBoosting combinations, 5-fold CV
   (AUC) on the training split only. Tuning RF did not help
   (0.9328 / 0.9771); switching to HGB helped a little (0.9348 / 0.9811).
4. **Feature expansion** (`kepler_feature_expansion.py`) — engineered
   features, 9 more physical columns, 3 TCE statistics, and 6
   uncertainty (`err1`) columns. CV AUC rose 0.9766 → 0.9860 and CV
   accuracy 0.9268 → 0.9461 at 44 features. `koi_count` is reported
   separately as a multiplicity proxy and excluded from the main model.
5. **Retune + rescore** (`kepler_retune_expanded.py`) — 40-combination
   search on the 44 features, one test-split check
   (0.9611 / 0.9894), then candidates rescored with a model refit on
   all labelled rows: 417 of 1,977 at p>0.9.

## Caveats

- A high candidate probability is not a confirmed planet; follow-up
  observation is still required.
- TCE statistics are missing for 0.4% of CONFIRMED vs. 13.8% of
  FALSE POSITIVE vs. 23.3% of CANDIDATE rows, so part of that tier's
  gain may come from missingness patterns rather than physics.
- The test split was checked in several experiments, so the final
  test numbers are not a pristine held-out evaluation.
- Candidate counts before the last step came from training-split
  models; the final 417 came from a model refit on all labelled rows.

## Run it

```bash
pip install -r requirements.txt
python kepler_baseline.py              # downloads kepler_cumulative.csv
python kepler_leakage_comparison.py
python kepler_hyperparameter_search.py
python kepler_feature_expansion.py     # downloads kepler_cumulative_extra.csv
python kepler_retune_expanded.py
```

Data files are downloaded from the NASA Exoplanet Archive TAP service
and are not committed to this repository. Result summaries from the
runs above are committed as JSON/CSV files next to the scripts.

## Data source

NASA Exoplanet Archive, Kepler Objects of Interest Cumulative Table
(DOI: 10.26133/NEA4), via
`https://exoplanetarchive.ipac.caltech.edu/TAP/sync`.
