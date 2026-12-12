# %% [markdown]
# Kepler — 특징 확장 실험 (누수 컬럼 제외, 교차검증만)
#
# 하이퍼파라미터 서치에서 고른 HistGradientBoosting 설정을 그대로 쓰고,
# 특징 집합만 단계적으로 넓혀 학습셋 안 5-fold CV로 비교합니다.
# 테스트셋은 건드리지 않습니다 (이미 여러 번 확인용으로 썼으므로).
#
# 제외 유지: koi_score, koi_pdisposition, koi_fpflag_* (disposition 파생)
# koi_count(시스템 내 후보 수)는 multiplicity 프록시라 마지막 단계로 분리해 표시합니다.
# koi_ingress, koi_sage, koi_model_chisq는 cumulative 테이블에서 전부 결측이라 제외했습니다.

# %%
import json
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.base import clone
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.pipeline import Pipeline

HERE = Path(__file__).parent if "__file__" in globals() else Path(".")
EXTRA_COLS = [
    "koi_ror", "koi_srho", "koi_sma", "koi_incl", "koi_dor", "koi_eccen",
    "koi_max_sngle_ev", "koi_max_mult_ev", "koi_count", "koi_num_transits",
    "koi_smet", "koi_smass", "koi_kepmag",
    "koi_period_err1", "koi_impact_err1", "koi_duration_err1",
    "koi_depth_err1", "koi_prad_err1", "koi_ror_err1",
]
extra_path = HERE / "kepler_cumulative_extra.csv"
if not extra_path.exists():
    query = "select kepoi_name," + ",".join(EXTRA_COLS) + " from cumulative"
    url = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync?" + urllib.parse.urlencode(
        {"query": query, "format": "csv"}
    )
    urllib.request.urlretrieve(url, extra_path)

BASE = [
    "koi_period", "koi_time0bk", "koi_impact", "koi_duration", "koi_depth",
    "koi_prad", "koi_teq", "koi_insol", "koi_model_snr",
    "koi_steff", "koi_slogg", "koi_srad",
]
PHYS = ["koi_ror", "koi_srho", "koi_sma", "koi_incl", "koi_dor", "koi_eccen",
        "koi_smet", "koi_smass", "koi_kepmag"]
TCE = ["koi_max_sngle_ev", "koi_max_mult_ev", "koi_num_transits"]
ERRS = ["koi_period_err1", "koi_impact_err1", "koi_duration_err1",
        "koi_depth_err1", "koi_prad_err1", "koi_ror_err1"]


def engineer(x: pd.DataFrame) -> pd.DataFrame:
    x = x.copy()
    eps = 1e-9
    for c in ["koi_period", "koi_duration", "koi_depth", "koi_prad",
              "koi_insol", "koi_model_snr"]:
        x["log_" + c] = np.log1p(x[c].clip(lower=0))
    x["duration_over_period"] = x.koi_duration / (x.koi_period * 24 + eps)
    x["depth_over_prad2"] = x.koi_depth / (x.koi_prad**2 + eps)
    x["prad_over_srad"] = x.koi_prad / (x.koi_srad + eps)
    x["teq_over_steff"] = x.koi_teq / (x.koi_steff + eps)
    x["impact_sq"] = x.koi_impact**2
    x["snr_over_sqrt_duration"] = x.koi_model_snr / (
        np.sqrt(x.koi_duration.clip(lower=0)) + eps)
    x["depth_times_snr"] = x.koi_depth * x.koi_model_snr
    x["insol_over_teq4"] = x.koi_insol / ((x.koi_teq / 1000) ** 4 + eps)
    return x


df = pd.read_csv(HERE / "kepler_cumulative.csv").merge(
    pd.read_csv(extra_path), on="kepoi_name", how="left")
labelled = df[df["koi_disposition"].isin(["CONFIRMED", "FALSE POSITIVE"])].copy()
y = (labelled["koi_disposition"] == "CONFIRMED").astype(int)
# 하이퍼파라미터 서치와 같은 학습/테스트 분할에서 학습 부분만 사용
idx_train, _ = train_test_split(
    labelled.index, test_size=0.2, random_state=42, stratify=y)
y_train = y.loc[idx_train]
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

# 하이퍼파라미터 서치의 best HistGradientBoosting (특징 확장 후 재튜닝은 하지 않음)
hgb = HistGradientBoostingClassifier(
    random_state=42, learning_rate=0.039492533179875146, max_iter=696,
    max_leaf_nodes=31, min_samples_leaf=80,
    l2_regularization=0.01707685960990949)

TIERS = {
    "base12": (BASE, False),
    "base12+engineered": (BASE, True),
    "base12+physical": (BASE + PHYS, False),
    "base12+engineered+physical": (BASE + PHYS, True),
    "+tce_stats": (BASE + PHYS + TCE, True),
    "+tce_stats+uncertainties": (BASE + PHYS + TCE + ERRS, True),
    "+tce_stats+uncertainties+koi_count": (BASE + PHYS + TCE + ERRS + ["koi_count"], True),
}

results = []
for name, (cols, use_eng) in TIERS.items():
    x = labelled.loc[idx_train, cols]
    if use_eng:
        x = engineer(x)
    pipe = Pipeline([("imp", SimpleImputer(strategy="median")),
                     ("clf", clone(hgb))])
    proba = cross_val_predict(pipe, x, y_train, cv=cv,
                              method="predict_proba", n_jobs=5)[:, 1]
    row = {
        "feature_set": name,
        "n_features": int(x.shape[1]),
        "cv_auc": round(float(roc_auc_score(y_train, proba)), 4),
        "cv_accuracy_at_0_5": round(float(accuracy_score(y_train, proba > 0.5)), 4),
    }
    print(row, flush=True)
    results.append(row)

summary = {
    "method": "5-fold CV on the training split only (same split as hyperparameter "
              "search); test split untouched; tuned HGB params reused without retuning",
    "excluded_leakage_columns": ["koi_score", "koi_pdisposition", "koi_fpflag_nt",
                                 "koi_fpflag_ss", "koi_fpflag_co", "koi_fpflag_ec"],
    "notes": [
        "koi_ingress, koi_sage, koi_model_chisq are entirely missing in the "
        "cumulative table and were dropped.",
        "TCE statistics are missing for 0.4% of CONFIRMED vs 13.8% of FALSE "
        "POSITIVE vs 23.3% of CANDIDATE rows; missingness itself is "
        "disposition-correlated, so treat that tier with care.",
        "koi_count (candidates per system, median 2 for CONFIRMED vs 1 for "
        "others) is a multiplicity proxy and is reported separately.",
    ],
    "post_claims": {"accuracy": 0.948, "auc": 0.984, "candidates_flagged": 349},
    "results": results,
}
(HERE / "feature_expansion.json").write_text(
    json.dumps(summary, indent=2, ensure_ascii=False))
print(json.dumps(summary, indent=2, ensure_ascii=False))
