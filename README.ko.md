# Kepler Exoplanet Classification

![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)
![pandas](https://img.shields.io/badge/pandas-150458?style=flat-square&logo=pandas&logoColor=white)
![Plotly](https://img.shields.io/badge/Plotly-3F4F75?style=flat-square&logo=plotly&logoColor=white)

[English](README.md) · 한국어

NASA Exoplanet Archive의 Kepler 관심 천체(KOI)를 확인된 행성과 오탐으로 분류하고, 아직 확인되지 않은 후보에 확률을 매깁니다.
"정확도 94.8%, AUC 0.984, 90% 이상 후보 349개"라는 소셜미디어 게시물을 검증하면서 시작했습니다. 그 숫자 중 얼마만큼이 **데이터 누수 없이** 나오는지 확인합니다.

**[라이브 탐색기](https://do-gongil.github.io/kepler-exoplanet-classification/)**: 모든 KOI를 궤도 주기와 반지름으로 찍은 그래프입니다. 점을 클릭하거나 KOI 번호로 검색하면 그 별의 행성계가 열립니다.

## Demo

**탐색기**: KOI 9,201개를 궤도 주기 × 행성 반지름으로 표시합니다. 후보는 모델 확률에 따라 색이 달라지고, 범례가 곧 필터입니다.

![탐색기](docs/screenshots/explorer.png)

**행성계 보기**: 점을 클릭하거나 `K00750`처럼 검색하면 그 별의 행성계가 열립니다. 궤도는 실제 주기 비율로 돌고, 별은 표면 온도에 따른 색으로 그려집니다.

![행성계 보기](docs/screenshots/system.png)

## Results

| 실험 | 정확도 | AUC | p>0.9 후보 |
|---|---:|---:|---:|
| 베이스라인 Random Forest, 특징 12개 | 0.9335 | 0.9781 | 61 |
| 튜닝한 HistGradientBoosting, 특징 12개 | 0.9348 | 0.9811 | 305 |
| 재튜닝 HGB, 특징 44개 (테스트 분할) | 0.9611 | 0.9894 | 417 |
| 재튜닝 HGB, 특징 44개 (별 단위 5-fold CV) | **0.9474** | **0.9856** | – |
| 게시물 주장 (참고) | 0.948 | 0.984 | 349 |

게시물의 숫자는 누수 없이도 도달할 수 있고, 대부분은 튜닝이 아니라 특징 덕분입니다. 테스트 분할 한 번의 결과(0.9611)는 운 좋게 쉬운 분할이었습니다. 학습용 데이터 전체를 교차검증하면 특징 44개 모델은 약 **0.95**로, 주장을 넘어선 것이 아니라 같은 수준입니다.

## How it works

스크립트 하나가 실험 하나입니다. 내려받은 테이블을 읽고, 다음 단계나 README가 인용하는 JSON/CSV 요약을 씁니다.

```mermaid
flowchart LR
    TAP[("NASA Exoplanet Archive<br/>TAP · cumulative 테이블")] -->|"기본 컬럼 12개"| CSV["kepler_cumulative.csv"]
    TAP -->|"추가 컬럼 19개"| EXT["kepler_cumulative_extra.csv"]
    TAP -->|"+ 누수 컬럼"| LEAK["kepler_cumulative_with_leakage.csv"]
    CSV --> B["kepler_baseline.py<br/>LR · RF, 80/20 분할"] --> M["metrics.json<br/>candidates_scored.csv"]
    LEAK --> L["kepler_leakage_comparison.py"] --> LJ["leakage_comparison.json"]
    CSV --> H["kepler_hyperparameter_search.py<br/>RF 40 + HGB 40, 5-fold CV"] --> HJ["hyperparameter_search.json"]
    CSV --> F["kepler_feature_expansion.py<br/>특징 12 → 44개"]
    EXT --> F --> FJ["feature_expansion.json"]
    F --> R["kepler_retune_expanded.py<br/>재튜닝 · 전체 행으로 재학습"] --> RJ["retune_expanded44.json<br/>candidates_scored_expanded44.csv"]
    R --> G["kepler_group_split.py<br/>StratifiedGroupKFold(kepid)"] --> GJ["group_split.json"]
    RJ --> S["make_site_data.py"] --> SITE["docs/data.json → docs/index.html<br/>GitHub Pages"]
```

## Leakage matters more than tuning

`koi_score`, `koi_pdisposition`, `koi_fpflag_*` 컬럼은 판정 과정 자체에서 만들어진 값이라, 누수 비교 실험을 빼고는 모든 실험에서 제외했습니다. 같은 분할에서 이 컬럼들을 다시 넣으면 Random Forest 정확도 0.9335가 이렇게 부풀려집니다.

| 추가한 컬럼 | 정확도 | p>0.9 후보 |
|---|---:|---:|
| `koi_score` | 0.9809 | 513 |
| `koi_fpflag_*` (4개) | 0.9947 | 550 |
| `koi_pdisposition` | 0.9993 | 1,977개 중 1,976 |

`koi_pdisposition`은 사실상 정답지입니다. CONFIRMED 2,748개 중 2,739개가 여기서 CANDIDATE로, FALSE POSITIVE 4,839개 중 4,838개가 FALSE POSITIVE로 적혀 있습니다.

## Experiments

1. **베이스라인** (`kepler_baseline.py`): 물리·항성 특징 12개, 중앙값 대체, 층화 80/20 분할. 로지스틱 회귀 0.8254 / 0.8987, Random Forest 0.9335 / 0.9781.
2. **누수 비교** (`kepler_leakage_comparison.py`): 같은 분할에서 누수 컬럼을 한 묶음씩 다시 넣어 비교.
3. **하이퍼파라미터 탐색** (`kepler_hyperparameter_search.py`): Random Forest 40개 + HistGradientBoosting 40개 조합, 학습 분할 안에서만 5-fold CV(AUC). RF 튜닝은 효과가 없었고(0.9328 / 0.9771), HGB로 바꾸니 조금 나아졌습니다(0.9348 / 0.9811).
4. **특징 확장** (`kepler_feature_expansion.py`): 비율·로그 파생 특징, 물리 컬럼 9개, TCE 통계 3개, 불확실성(`err1`) 컬럼 6개. 특징 44개에서 CV AUC 0.9766 → 0.9860, CV 정확도 0.9268 → 0.9461. `koi_count`는 다중 행성계 프록시라 따로 보고하고 메인 모델에서는 뺐습니다.
5. **재튜닝 + 재채점** (`kepler_retune_expanded.py`): 특징 44개로 40개 조합을 탐색하고 테스트 분할을 한 번 확인(0.9611 / 0.9894)한 뒤, 학습용 데이터 전체로 다시 학습한 모델로 후보를 채점했습니다. 1,977개 중 417개가 p>0.9.
6. **같은 별 분할 검사** (`kepler_group_split.py`): 후보가 여러 개인 별의 KOI는 82%가 CONFIRMED(후보가 하나인 별은 24%)이고 항성 특징이 서로 같아서, KOI 단위로 나누면 모델이 별을 외울 수 있습니다. `kepid`로 묶어 나눠도 결과는 거의 같았습니다.

   | 설정 | 랜덤 분할 acc / AUC | 별 단위 분할 acc / AUC |
   |---|---:|---:|
   | 베이스라인 RF, 특징 12개 | 0.9225 / 0.9735 | 0.9197 / 0.9726 |
   | 재튜닝 HGB, 특징 44개 | 0.9485 / 0.9871 | 0.9474 / 0.9856 |

## Folder structure

```
kepler-exoplanet-classification/
├── kepler_baseline.py               실험 1 · kepler_cumulative.csv 다운로드
├── kepler_baseline.ipynb            베이스라인 노트북 버전
├── kepler_leakage_comparison.py     실험 2 · 누수 컬럼 포함 테이블 다운로드
├── kepler_hyperparameter_search.py  실험 3
├── kepler_feature_expansion.py      실험 4 · kepler_cumulative_extra.csv 다운로드
├── kepler_retune_expanded.py        실험 5 · COLS44와 engineer()가 여기 있음
├── kepler_group_split.py            실험 6
├── make_site_data.py                탐색기용 docs/data.json 생성
├── check_site.js                    탐색기 검색 파서 자체 점검
├── *.json, candidates_scored*.csv   커밋된 결과 요약
├── requirements.txt
└── docs/                            GitHub Pages 루트
    ├── index.html                   탐색기 (정적 파일 하나, Plotly는 CDN)
    ├── data.json                    KOI 9,201개의 주기·반지름·모델 확률
    ├── fonts/geist-latin.woff2      자체 호스팅 Geist 폰트
    └── screenshots/                 README 스크린샷 (2)
```

## Running

```bash
git clone https://github.com/do-gongil/kepler-exoplanet-classification.git
cd kepler-exoplanet-classification
pip install -r requirements.txt
python kepler_baseline.py               # kepler_cumulative.csv 다운로드
python kepler_leakage_comparison.py
python kepler_hyperparameter_search.py
python kepler_feature_expansion.py      # kepler_cumulative_extra.csv 다운로드
python kepler_retune_expanded.py
python kepler_group_split.py
```

데이터 파일은 NASA Exoplanet Archive TAP 서비스에서 내려받으며 커밋하지 않습니다. 테이블이 계속 갱신되므로 새로 받으면 숫자가 조금 달라질 수 있습니다.

탐색기를 다시 만들고 미리 보려면:

```bash
python make_site_data.py                # docs/data.json 생성
cd docs && python -m http.server        # http://localhost:8000
node check_site.js                      # 검색 파서 자체 점검
```

## Caveats

- 후보의 확률이 높다고 확인된 행성은 아닙니다. 추가 관측이 필요합니다.
- TCE 통계 결측률이 CONFIRMED 0.4%, FALSE POSITIVE 13.8%, CANDIDATE 23.3%로 크게 달라서, 해당 특징으로 얻은 성능 일부는 물리량이 아니라 결측 패턴에서 왔을 수 있습니다.
- 테스트 분할을 여러 실험에서 확인했기 때문에 테스트 수치는 완전히 독립적인 평가가 아닙니다. 교차검증 수치를 우선하세요.
- 마지막 단계 이전의 후보 개수는 학습 분할로 학습한 모델 기준이고, 최종 417개는 학습용 데이터 전체로 다시 학습한 모델 기준입니다.
- 기본 특징에 들어 있는 `koi_time0bk`(통과 시각 기준점)는 물리량보다 관측 시기를 일부 반영할 수 있습니다.

## Data source

NASA Exoplanet Archive, Kepler Objects of Interest Cumulative Table (DOI: [10.26133/NEA4](https://doi.org/10.26133/NEA4)), `https://exoplanetarchive.ipac.caltech.edu/TAP/sync` 경유.

## Stack

`Python` `pandas` `scikit-learn` `Plotly.js` `GitHub Pages`

## License

MIT — `LICENSE` 참고. NASA Exoplanet Archive 데이터는 포함되어 있지 않으며 아카이브 자체 이용 조건을 따릅니다.
