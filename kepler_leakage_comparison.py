# %% [markdown]
# Kepler — 누수 컬럼을 넣으면 숫자가 얼마나 부풀려지나
#
# 같은 분할(random_state=42, test 20%)에서 특징 집합만 바꿔 비교합니다.
# - baseline: 누수 없는 12개 특징
# - +koi_score
# - +fpflag 4개
# - +koi_pdisposition (원-핫)
# - all leakage: 전부
#
# 누수 컬럼은 정답 판정 과정에서 만들어진 값이라, 실전 후보 판정에는 쓸 수 없습니다.
# 이 비교는 "게시물 숫자가 왜 높을 수 있는지"를 확인하는 용도입니다.

# %%
import json
from pathlib import Path

import pandas as pd
import requests
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

BASE = [
    "koi_period", "koi_time0bk", "koi_impact", "koi_duration", "koi_depth",
    "koi_prad", "koi_teq", "koi_insol", "koi_model_snr",
    "koi_steff", "koi_slogg", "koi_srad",
]
FPFLAGS = ["koi_fpflag_nt", "koi_fpflag_ss", "koi_fpflag_co", "koi_fpflag_ec"]
HERE = Path(__file__).parent if "__file__" in globals() else Path(".")
DATA = HERE / "kepler_cumulative_with_leakage.csv"

# %% 데이터 받기 (누수 컬럼 포함 버전, 베이스라인 파일은 건드리지 않음)
if not DATA.exists():
    cols = ["kepid", "kepoi_name", "koi_disposition", "koi_pdisposition", "koi_score"] + FPFLAGS + BASE
    r = requests.get(
        "https://exoplanetarchive.ipac.caltech.edu/TAP/sync",
        params={"query": f"select {','.join(cols)} from cumulative", "format": "csv"},
        timeout=120,
    )
    r.raise_for_status()
    DATA.write_bytes(r.content)

df = pd.read_csv(DATA)
print(df.shape)
print(df["koi_disposition"].value_counts(dropna=False))
print("\nkoi_pdisposition x koi_disposition")
print(pd.crosstab(df["koi_pdisposition"], df["koi_disposition"], dropna=False))
print("\nkoi_score by disposition (median)")
print(df.groupby("koi_disposition")["koi_score"].median())
print("\nfpflag 합계 by disposition (mean)")
print(df.groupby("koi_disposition")[FPFLAGS].mean().round(3))

# %% 특징 집합 준비
df["pdis_is_candidate"] = (df["koi_pdisposition"] == "CANDIDATE").astype(int)
df["pdis_is_false_positive"] = (df["koi_pdisposition"] == "FALSE POSITIVE").astype(int)

feature_sets = {
    "baseline_12": BASE,
    "plus_koi_score": BASE + ["koi_score"],
    "plus_fpflags": BASE + FPFLAGS,
    "plus_pdisposition": BASE + ["pdis_is_candidate", "pdis_is_false_positive"],
    "all_leakage": BASE + ["koi_score"] + FPFLAGS + ["pdis_is_candidate", "pdis_is_false_positive"],
}

labelled = df[df["koi_disposition"].isin(["CONFIRMED", "FALSE POSITIVE"])].copy()
candidates = df[df["koi_disposition"] == "CANDIDATE"].copy()
y = (labelled["koi_disposition"] == "CONFIRMED").astype(int)
idx_train, idx_test = train_test_split(labelled.index, test_size=0.2, random_state=42, stratify=y)

# %% 같은 분할에서 비교
rows = []
importances = None
for set_name, feats in feature_sets.items():
    X_train, X_test = labelled.loc[idx_train, feats], labelled.loc[idx_test, feats]
    y_train, y_test = y.loc[idx_train], y.loc[idx_test]
    for model_name, model in {
        "logistic": Pipeline([("imp", SimpleImputer(strategy="median")), ("sc", StandardScaler()),
                              ("clf", LogisticRegression(max_iter=1000))]),
        "random_forest": Pipeline([("imp", SimpleImputer(strategy="median")),
                                   ("clf", RandomForestClassifier(n_estimators=300, random_state=42, n_jobs=-1))]),
    }.items():
        model.fit(X_train, y_train)
        pred, proba = model.predict(X_test), model.predict_proba(X_test)[:, 1]
        cand_p = model.predict_proba(candidates[feats])[:, 1]
        rows.append({
            "feature_set": set_name, "model": model_name, "n_features": len(feats),
            "accuracy": round(float(accuracy_score(y_test, pred)), 4),
            "auc": round(float(roc_auc_score(y_test, proba)), 4),
            "candidates_p_over_0_9": int((cand_p > 0.9).sum()),
        })
        if set_name == "baseline_12" and model_name == "random_forest":
            importances = sorted(zip(feats, model.named_steps["clf"].feature_importances_),
                                 key=lambda t: t[1], reverse=True)

table = pd.DataFrame(rows)
print("\n" + table.to_string(index=False))
print("\n베이스라인 RF 특징 중요도")
for f, v in importances:
    print(f"  {f:16s} {v:.4f}")

table.to_csv(HERE / "leakage_comparison.csv", index=False)
summary = {
    "rows_total": int(len(df)),
    "comparison": rows,
    "baseline_rf_feature_importance": [{"feature": f, "importance": round(float(v), 4)} for f, v in importances],
    "post_claims": {"accuracy": 0.948, "auc": 0.984, "candidates_flagged": 349},
}
(HERE / "leakage_comparison.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False))
print("\n" + json.dumps(summary, indent=2, ensure_ascii=False))
