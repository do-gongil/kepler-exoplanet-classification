# %% [markdown]
# Kepler 행성 분류 — 베이스라인
#
# NASA Exoplanet Archive 누적 KOI 테이블로 CONFIRMED vs FALSE POSITIVE를 분류합니다.
# CANDIDATE는 학습에 쓰지 않고, 마지막에 확률만 매겨봅니다.
#
# **누수 주의:** `koi_score`, `koi_pdisposition`, `koi_fpflag_*`는 정답을 사실상 포함하므로
# 특징에서 제외합니다. 아래 특징 목록에 없습니다.

# %%
import json
from pathlib import Path

import pandas as pd
import requests
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

FEATURES = [
    "koi_period", "koi_time0bk", "koi_impact", "koi_duration", "koi_depth",
    "koi_prad", "koi_teq", "koi_insol", "koi_model_snr",
    "koi_steff", "koi_slogg", "koi_srad",
]
LEAKAGE = ["koi_score", "koi_pdisposition", "koi_fpflag_nt", "koi_fpflag_ss", "koi_fpflag_co", "koi_fpflag_ec"]
assert not set(FEATURES) & set(LEAKAGE)

DATA = Path(__file__).with_name("kepler_cumulative.csv") if "__file__" in globals() else Path("kepler_cumulative.csv")

# %% 데이터 받기 (이미 있으면 재사용)
if not DATA.exists():
    query = (
        "select kepid,kepoi_name,koi_disposition,"
        + ",".join(FEATURES)
        + " from cumulative"
    )
    r = requests.get(
        "https://exoplanetarchive.ipac.caltech.edu/TAP/sync",
        params={"query": query, "format": "csv"},
        timeout=120,
    )
    r.raise_for_status()
    DATA.write_bytes(r.content)

df = pd.read_csv(DATA)
print(df.shape)
print(df["koi_disposition"].value_counts(dropna=False))

# %% 학습용 / 후보 분리
labelled = df[df["koi_disposition"].isin(["CONFIRMED", "FALSE POSITIVE"])].copy()
candidates = df[df["koi_disposition"] == "CANDIDATE"].copy()
y = (labelled["koi_disposition"] == "CONFIRMED").astype(int)
X = labelled[FEATURES]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
print(f"train={len(X_train)} test={len(X_test)} candidates={len(candidates)}")

# %% 모델 2개 학습
models = {
    "logistic_regression": Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(max_iter=1000)),
    ]),
    "random_forest": Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("clf", RandomForestClassifier(n_estimators=300, random_state=42, n_jobs=-1)),
    ]),
}

results = {}
for name, model in models.items():
    model.fit(X_train, y_train)
    pred = model.predict(X_test)
    proba = model.predict_proba(X_test)[:, 1]
    results[name] = {
        "accuracy": round(float(accuracy_score(y_test, pred)), 4),
        "auc": round(float(roc_auc_score(y_test, proba)), 4),
        "confusion_matrix": confusion_matrix(y_test, pred).tolist(),
    }
    print(f"\n{name}: accuracy={results[name]['accuracy']} AUC={results[name]['auc']}")
    print(classification_report(y_test, pred, target_names=["FALSE POSITIVE", "CONFIRMED"]))

# %% 후보(CANDIDATE)에 확률 매기기 — 확인된 행성이 아님
best_name = max(results, key=lambda k: results[k]["auc"])
best = models[best_name]
candidates = candidates.assign(p_planet=best.predict_proba(candidates[FEATURES])[:, 1])
candidates = candidates.sort_values("p_planet", ascending=False)
n_over_90 = int((candidates["p_planet"] > 0.9).sum())
print(f"\nbest={best_name}  candidates p>0.9: {n_over_90} / {len(candidates)}")
print(candidates[["kepoi_name", "p_planet"]].head(20).to_string(index=False))

out_dir = DATA.parent
candidates[["kepid", "kepoi_name", "p_planet"] + FEATURES].to_csv(out_dir / "candidates_scored.csv", index=False)
summary = {
    "rows_total": int(len(df)),
    "labelled": int(len(labelled)),
    "candidates": int(len(candidates)),
    "features": FEATURES,
    "leakage_excluded": LEAKAGE,
    "models": results,
    "best_model": best_name,
    "candidates_p_over_0_9": n_over_90,
    "post_claims_to_compare": {"accuracy": 0.948, "auc": 0.984, "candidates_flagged": 349},
}
(out_dir / "metrics.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False))
print("\n" + json.dumps(summary, indent=2, ensure_ascii=False))
