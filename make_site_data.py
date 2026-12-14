"""docs/data.json 생성 — GitHub Pages 시각화용 (docs/index.html이 읽음).

kepler_cumulative.csv + kepler_cumulative_extra.csv + candidates_scored_expanded44.csv 필요.
하늘 좌표(ra, dec)와 DR25 거리(dist, pc)는 kepler_positions.csv로 없으면 내려받는다.
"""
import json
import urllib.parse
import urllib.request
from pathlib import Path

import pandas as pd

HERE = Path(__file__).parent
COLS = ["kepid", "kepoi_name", "koi_disposition", "koi_period", "koi_prad",
        "koi_steff", "koi_sma", "ra", "dec", "dist_pc", "dist_err_pc"]
MAX_DIST_PC = 10_000  # DR25 거리 중 0 pc 이하·10 kpc 초과(30개 별)는 적합 실패로 보고 버림

pos_path = HERE / "kepler_positions.csv"
if not pos_path.exists():
    # cumulative의 하늘 좌표 + Kepler DR25 항성 테이블의 거리 (Mathur et al. 2017, 등시선 적합)
    query = ("select c.kepoi_name, c.ra, c.dec, s.dist, s.dist_err1, s.dist_err2 "
             "from cumulative c left join keplerstellar s "
             "on c.kepid = s.kepid and s.st_delivname = 'q1_q17_dr25_stellar'")
    url = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync?" + urllib.parse.urlencode(
        {"query": query, "format": "csv"})
    urllib.request.urlretrieve(url, pos_path)

pos = pd.read_csv(pos_path)
ok = (pos["dist"] > 0) & (pos["dist"] <= MAX_DIST_PC)
pos["dist_pc"] = pos["dist"].where(ok).round(1)
pos["dist_err_pc"] = ((pos["dist_err1"].abs() + pos["dist_err2"].abs()) / 2).where(ok).round(1)  # 위·아래 오차의 평균 (err2도 양수로 저장돼 있음)
err = pos["dist_err_pc"].dropna()
assert (err >= 0).all() and err.median() < pos["dist_pc"].median(), "distance error looks wrong: check dist_err1/dist_err2 signs"
pos[["ra", "dec"]] = pos[["ra", "dec"]].round(5)

df = (pd.read_csv(HERE / "kepler_cumulative.csv")
      .merge(pd.read_csv(HERE / "kepler_cumulative_extra.csv"), on="kepoi_name", how="left")
      .merge(pd.read_csv(HERE / "candidates_scored_expanded44.csv"), on="kepoi_name", how="left")
      .merge(pos[["kepoi_name", "ra", "dec", "dist_pc", "dist_err_pc"]], on="kepoi_name", how="left"))
df = df[COLS + ["p_confirmed_like"]].dropna(subset=["koi_period", "koi_prad"])
df["p_confirmed_like"] = df["p_confirmed_like"].round(3)
df["koi_disposition"] = df["koi_disposition"].map(
    {"CONFIRMED": "C", "FALSE POSITIVE": "F", "CANDIDATE": "K"})

# 열 단위 배열로 저장 (행 단위보다 훨씬 작음), NaN -> null
out = {c: [None if pd.isna(v) else v for v in df[c].tolist()] for c in df.columns}
(HERE / "docs" / "data.json").write_text(json.dumps(out, separators=(",", ":")))
print(len(df), "rows,", int(df["dist_pc"].notna().sum()), "with distance ->", HERE / "docs" / "data.json")
