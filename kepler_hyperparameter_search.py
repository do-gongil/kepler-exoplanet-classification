# %% [markdown]
# Kepler — 하이퍼파라미터 서치 (누수 없는 12개 특징만)
#
# 학습셋 안에서만 5-fold 교차검증으로 고르고, 테스트셋은 마지막 확인에만 씁니다.
# 점수 기준은 AUC입니다. 정확도와 후보 p>0.9 개수도 같이 기록합니다.

# %%
import json
from pathlib import Path

import pandas as pd
from scipy.stats import loguniform, randint
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import RandomizedSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline

FEATURES = [
    "koi_period", "koi_time0bk", "koi_impact", "koi_duration", "koi_depth",
    "koi_prad", "koi_teq", "koi_insol", "koi_model_snr",
    "koi_steff", "koi_slogg", "koi_srad",
]
HERE = Path(__file__).parent if "__file__" in globals() else Path(".")
df = pd.read_csv(HERE / "kepler_cumulative.csv")  # 누수 컬럼이 없는 베이스라인 파일

labelled = df[df["koi_disposition"].isin(["CONFIRMED", "FALSE POSITIVE"])].copy()
candidates = df[df["koi_disposition"] == "CANDIDATE"].copy()
y = (labelled["koi_disposition"] == "CONFIRMED").astype(int)
X_train, X_test, y_train, y_test = train_test_split(
    labelled[FEATURES], y, test_size=0.2, random_state=42, stratify=y
)
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

# %% 랜덤포레스트 서치
rf = Pipeline([("imp", SimpleImputer(strategy="median")),
               ("clf", RandomForestClassifier(random_state=42, n_jobs=-1))])
rf_space = {
    "clf__n_estimators": randint(300, 801),
    "clf__max_depth": [None, 8, 12, 16, 24, 32],
    "clf__min_samples_leaf": [1, 2, 4, 8],
    "clf__min_samples_split": [2, 5, 10],
    "clf__max_features": ["sqrt", "log2", 0.5, None],
    "clf__class_weight": [None, "balanced", "balanced_subsample"],
}
rf_search = RandomizedSearchCV(rf, rf_space, n_iter=40, scoring="roc_auc",
                               cv=cv, random_state=42, n_jobs=-1, refit=True)
rf_search.fit(X_train, y_train)

# %% HistGradientBoosting 서치 (모델 선택 비교)
hgb = Pipeline([("imp", SimpleImputer(strategy="median")),
                ("clf", HistGradientBoostingClassifier(random_state=42))])
hgb_space = {
    "clf__learning_rate": loguniform(0.01, 0.3),
    "clf__max_leaf_nodes": [15, 31, 63, 127],
    "clf__min_samples_leaf": [10, 20, 40, 80],
    "clf__l2_regularization": loguniform(1e-4, 1.0),
    "clf__max_iter": randint(200, 801),
}
hgb_search = RandomizedSearchCV(hgb, hgb_space, n_iter=40, scoring="roc_auc",
                                cv=cv, random_state=42, n_jobs=-1, refit=True)
hgb_search.fit(X_train, y_train)

# %% 테스트셋으로 마지막 확인 (서치에 쓰지 않음)
def evaluate(name, search):
    model = search.best_estimator_
    pred, proba = model.predict(X_test), model.predict_proba(X_test)[:, 1]
    cand_p = model.predict_proba(candidates[FEATURES])[:, 1]
    out = {
        "model": name,
        "cv_best_auc": round(float(search.best_score_), 4),
        "test_accuracy": round(float(accuracy_score(y_test, pred)), 4),
        "test_auc": round(float(roc_auc_score(y_test, proba)), 4),
        "candidates_p_over_0_9": int((cand_p > 0.9).sum()),
        "best_params": {k.replace("clf__", ""): (None if v is None else
                        float(v) if isinstance(v, float) else v)
                        for k, v in search.best_params_.items()},
    }
    print(json.dumps(out, indent=2, ensure_ascii=False))
    return out

results = [evaluate("random_forest_tuned", rf_search),
           evaluate("hist_gradient_boosting_tuned", hgb_search)]
summary = {
    "baseline_random_forest": {"test_accuracy": 0.9335, "test_auc": 0.9781, "candidates_p_over_0_9": 61},
    "tuned": results,
    "post_claims": {"accuracy": 0.948, "auc": 0.984, "candidates_flagged": 349},
    "note": "Search used 5-fold CV on the training split only; test split used once for final check.",
}
(HERE / "hyperparameter_search.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False))
print("\n" + json.dumps(summary, indent=2, ensure_ascii=False))
