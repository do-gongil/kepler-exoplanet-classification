# %% [markdown]
# Kepler — 같은 별(kepid)의 KOI가 train/test에 갈라지면 숫자가 부풀려지나
#
# 기존 실험은 KOI 단위 랜덤 분할이라, 한 별의 KOI 여러 개가 train과 test에 나뉠 수 있다.
# 같은 별의 KOI는 항성 특징(steff/slogg/srad/smet/smass/kepmag)이 똑같고,
# 다중 후보 별의 KOI는 대부분 CONFIRMED라 "별을 외우는" 지름길이 생긴다.
#
# 모델/하이퍼파라미터는 그대로 두고 분할 방식만 바꿔 비교한다:
# - random: StratifiedKFold (기존 방식)
# - group:  StratifiedGroupKFold(groups=kepid) — 한 별의 KOI는 한 fold에만
# 전체 labelled 7,587행에 5-fold CV. 재튜닝 없음 (분할 효과만 분리).

# %%
import json
from pathlib import Path

import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import StratifiedGroupKFold, StratifiedKFold, cross_val_predict
from sklearn.pipeline import Pipeline

from kepler_retune_expanded import COLS44, engineer

HERE = Path(__file__).parent if "__file__" in globals() else Path(".")
BASE = COLS44[:12]
STELLAR = ["koi_steff", "koi_slogg", "koi_srad", "koi_smet", "koi_smass", "koi_kepmag"]


def main() -> None:
    df = pd.read_csv(HERE / "kepler_cumulative.csv").merge(
        pd.read_csv(HERE / "kepler_cumulative_extra.csv"), on="kepoi_name", how="left")
    lab = df[df["koi_disposition"].isin(["CONFIRMED", "FALSE POSITIVE"])].reset_index(drop=True)
    y = (lab["koi_disposition"] == "CONFIRMED").astype(int)
    groups = lab["kepid"]
    n_per_star = groups.map(groups.value_counts())

    rf = Pipeline([("imp", SimpleImputer(strategy="median")),
                   ("clf", RandomForestClassifier(n_estimators=300, random_state=42, n_jobs=-1))])
    hgb44 = Pipeline([("imp", SimpleImputer(strategy="median")),
                      ("clf", HistGradientBoostingClassifier(  # retune_expanded44.json best_params
                          random_state=42, learning_rate=0.2464598838968806, max_iter=213,
                          max_leaf_nodes=31, min_samples_leaf=20,
                          l2_regularization=0.00011299516083106625))])
    X44 = engineer(lab[COLS44])
    setups = {
        "baseline_rf_12": (rf, lab[BASE]),
        "retuned_hgb_44": (hgb44, X44),
        "retuned_hgb_44_no_stellar": (hgb44, X44.drop(columns=STELLAR)),
    }
    splitters = {
        "random": (StratifiedKFold(5, shuffle=True, random_state=42), None),
        "group_kepid": (StratifiedGroupKFold(5, shuffle=True, random_state=42), groups),
    }

    results = []
    for name, (model, X) in setups.items():
        for split, (cv, g) in splitters.items():
            p = cross_val_predict(model, X, y, cv=cv, groups=g, method="predict_proba")[:, 1]
            multi = n_per_star > 1
            row = {
                "setup": name, "split": split, "n_features": int(X.shape[1]),
                "cv_auc": round(float(roc_auc_score(y, p)), 4),
                "cv_accuracy": round(float(accuracy_score(y, p > 0.5)), 4),
                "acc_multi_koi_stars": round(float(accuracy_score(y[multi], p[multi] > 0.5)), 4),
                "acc_single_koi_stars": round(float(accuracy_score(y[~multi], p[~multi] > 0.5)), 4),
            }
            print(row, flush=True)
            results.append(row)

    summary = {
        "method": "5-fold CV on all labelled rows; StratifiedKFold vs StratifiedGroupKFold(kepid); "
                  "fixed hyperparameters, no retuning",
        "data": {
            "labelled_rows": int(len(lab)), "stars": int(groups.nunique()),
            "rows_on_multi_koi_stars": int((n_per_star > 1).sum()),
            "confirmed_rate_multi_koi_stars": round(float(y[n_per_star > 1].mean()), 3),
            "confirmed_rate_single_koi_stars": round(float(y[n_per_star == 1].mean()), 3),
        },
        "results": results,
    }
    (HERE / "group_split.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False))
    print(json.dumps(summary["data"], indent=2))


if __name__ == "__main__":
    main()
