"""docs/data.json 생성 — GitHub Pages 시각화용 (docs/index.html이 읽음).

kepler_cumulative.csv + kepler_cumulative_extra.csv + candidates_scored_expanded44.csv 필요.
"""
import json
from pathlib import Path

import pandas as pd

HERE = Path(__file__).parent
COLS = ["kepid", "kepoi_name", "koi_disposition", "koi_period", "koi_prad",
        "koi_teq", "koi_steff", "koi_srad", "koi_sma"]

df = (pd.read_csv(HERE / "kepler_cumulative.csv")
      .merge(pd.read_csv(HERE / "kepler_cumulative_extra.csv"), on="kepoi_name", how="left")
      .merge(pd.read_csv(HERE / "candidates_scored_expanded44.csv"), on="kepoi_name", how="left"))
df = df[COLS + ["p_confirmed_like"]].dropna(subset=["koi_period", "koi_prad"])
df["p_confirmed_like"] = df["p_confirmed_like"].round(3)
df["koi_disposition"] = df["koi_disposition"].map(
    {"CONFIRMED": "C", "FALSE POSITIVE": "F", "CANDIDATE": "K"})

# 열 단위 배열로 저장 (행 단위보다 훨씬 작음), NaN -> null
out = {c: [None if pd.isna(v) else v for v in df[c].tolist()] for c in df.columns}
(HERE / "docs" / "data.json").write_text(json.dumps(out, separators=(",", ":")))
print(len(df), "rows ->", HERE / "docs" / "data.json")
