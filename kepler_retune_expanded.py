# %% [markdown]
# Kepler — 확장 특징(44개) 재튜닝 + 후보 재채점 (준비만 해둔 스크립트, 아직 실행 안 함)
#
# 목적: 특징 확장 실험에서 CV AUC 0.9860 / 정확도 0.9461이 나온 44개 특징
# (base12 + 파생 14 + 물리 9 + TCE 통계 3 + 불확실성 6)으로 HistGradientBoosting을
# 다시 튜닝하고, 후보 1,977개를 재채점해 게시물 주장(349개)과 비교한다.
#
# 방법론 주의:
# - 누수 컬럼 제외 유지: koi_score, koi_pdisposition, koi_fpflag_*
# - koi_count는 multiplicity 프록시라 메인 결과에서 제외 (45개 변형은 참고용으로만 기록)
# - 서치는 학습 분할 안에서만 5-fold CV(AUC 기준), 40개 조합 — 이전 서치와 같은 공간/분할
# - 테스트 분할은 서치 후 마지막 확인에 한 번만 사용
# - 후보 채점은 테스트 확인 후 전체 labelled(CONFIRMED+FALSE POSITIVE)로 재학습한 모델로 수행
#   (이전 베이스라인/튜닝의 후보 개수는 학습 분할 모델 기준이라, 비교 시 이 차이를 명시할 것)
# - TCE 통계 결측률이 disposition과 강하게 연결돼 있음(CONFIRMED 0.4% / FP 13.8% /
#   CANDIDATE 23.3%) — 후보 확률 해석 시 주의

# %%
import json
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import loguniform, randint
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import RandomizedSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline

HERE = Path(__file__).parent if "__file__" in globals() else Path(".")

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
COLS44 = BASE + PHYS + TCE + ERRS  # + 파생 14개 = 44개


def engineer(x: pd.DataFrame) -> pd.DataFrame:
    # kepler_feature_expansion.py와 동일하게 유지할 것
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


def main() -> None:
    df = pd.read_csv(HERE / "kepler_cumulative.csv").merge(
        pd.read_csv(HERE / "kepler_cumulative_extra.csv"),
        on="kepoi_name", how="left")
    labelled = df[df["koi_disposition"].isin(["CONFIRMED", "FALSE POSITIVE"])].copy()
    candidates = df[df["koi_disposition"] == "CANDIDATE"].copy()
    y = (labelled["koi_disposition"] == "CONFIRMED").astype(int)

    X = engineer(labelled[COLS44])
    assert X.shape[1] == 44, X.shape
    X_cand = engineer(candidates[COLS44])

    # 이전 서치/특징 확장과 같은 분할
    idx_train, idx_test = train_test_split(
        labelled.index, test_size=0.2, random_state=42, stratify=y)
    X_train, X_test = X.loc[idx_train], X.loc[idx_test]
    y_train, y_test = y.loc[idx_train], y.loc[idx_test]
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

    hgb = Pipeline([("imp", SimpleImputer(strategy="median")),
                    ("clf", HistGradientBoostingClassifier(random_state=42))])
    space = {  # 이전 하이퍼파라미터 서치와 같은 공간
        "clf__learning_rate": loguniform(0.01, 0.3),
        "clf__max_leaf_nodes": [15, 31, 63, 127],
        "clf__min_samples_leaf": [10, 20, 40, 80],
        "clf__l2_regularization": loguniform(1e-4, 1.0),
        "clf__max_iter": randint(200, 801),
    }
    search = RandomizedSearchCV(hgb, space, n_iter=40, scoring="roc_auc",
                                cv=cv, random_state=42, n_jobs=-1, refit=True)
    search.fit(X_train, y_train)

    # 테스트 분할 마지막 확인 (서치에 쓰지 않음)
    proba_test = search.predict_proba(X_test)[:, 1]
    # 후보 재채점: 전체 labelled로 재학습
    final = Pipeline([("imp", SimpleImputer(strategy="median")),
                      ("clf", HistGradientBoostingClassifier(
                          random_state=42,
                          **{k.replace("clf__", ""): v
                             for k, v in search.best_params_.items()}))])
    final.fit(X, y)
    cand_p = final.predict_proba(X_cand)[:, 1]

    scored = candidates[["kepoi_name"]].copy()
    scored["p_confirmed_like"] = cand_p
    scored.sort_values("p_confirmed_like", ascending=False).to_csv(
        HERE / "candidates_scored_expanded44.csv", index=False)

    summary = {
        "method": "40-combo RandomizedSearchCV (5-fold, AUC) on training split only, "
                  "44 expanded features, leakage columns excluded, koi_count excluded; "
                  "test split checked once; candidates rescored with model refit on "
                  "all labelled rows",
        "n_features": 44,
        "cv_best_auc": round(float(search.best_score_), 4),
        "test_accuracy": round(float(accuracy_score(y_test, proba_test > 0.5)), 4),
        "test_auc": round(float(roc_auc_score(y_test, proba_test)), 4),
        "candidates_total": int(len(candidates)),
        "candidates_p_over_0_9": int((cand_p > 0.9).sum()),
        "best_params": {k.replace("clf__", ""): (float(v) if isinstance(v, float) else v)
                        for k, v in search.best_params_.items()},
        "reference": {
            "feature_expansion_cv_44": {"cv_auc": 0.9860, "cv_accuracy": 0.9461},
            "tuned_hgb_base12_test": {"accuracy": 0.9348, "auc": 0.9811,
                                      "candidates_p_over_0_9": 305},
            "post_claims": {"accuracy": 0.948, "auc": 0.984,
                            "candidates_flagged": 349},
        },
        "notes": [
            "Candidate count uses a model refit on all labelled rows; earlier "
            "counts (61/100/305) used training-split models, so compare with care.",
            "TCE statistics missingness is disposition-correlated "
            "(CONFIRMED 0.4% / FALSE POSITIVE 13.8% / CANDIDATE 23.3%).",
            "High candidate probability is not a confirmed planet.",
        ],
    }
    (HERE / "retune_expanded44.json").write_text(
        json.dumps(summary, indent=2, ensure_ascii=False))
    print(json.dumps(summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
