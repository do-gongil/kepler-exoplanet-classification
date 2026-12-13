# Kepler Exoplanet Classification

![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)
![pandas](https://img.shields.io/badge/pandas-150458?style=flat-square&logo=pandas&logoColor=white)
![Plotly](https://img.shields.io/badge/Plotly-3F4F75?style=flat-square&logo=plotly&logoColor=white)

[English](README.md) · 한국어

NASA Exoplanet Archive의 Kepler 관심 천체(KOI)를 확인된 행성과 오탐으로 분류하고, 아직 확인되지 않은 후보에 확률을 매깁니다.
"정확도 94.8%, AUC 0.984, 90% 이상 후보 349개"라는 소셜미디어 게시물을 검증하면서 시작했습니다. 그 숫자 중 얼마만큼이 **데이터 누수 없이** 나오는지 확인합니다.

**[라이브 우주 지도](https://do-gongil.github.io/kepler-exoplanet-classification/)**: 한 페이지에서 우리 은하 → 태양계 → 오르트 구름 너머 Kepler가 바라본 하늘 조각 → 9,201개 천체 각각의 행성계까지 이어서 탐험합니다. 위쪽 **Charts** 버튼을 누르면 같은 천체를 그래프로 볼 수 있습니다.

## Demo

여정은 **은하 › 태양계 › Kepler 시야 › 행성계** 순서입니다(위쪽 경로 버튼, `Esc`로 한 단계 뒤로).

**우리 은하**: 설명용 입자 모델이며, 태양은 중심에서 26,700광년 떨어져 있습니다. 보라색 원뿔이 Kepler의 시선 방향이고, 그 안의 별들은 실제 방향과 추정 거리에 놓여 있습니다.

![우주 지도](docs/screenshots/space.png)

**태양계**: NASA JPL 근사 궤도 요소(1800–2050년 유효)로 계산한 오늘 날짜의 실제 행성 위치와 실제 크기의 궤도, 시간 흐름 조절. 행성 점만 크게 키웠고 나머지는 실제 축척입니다. 버튼으로 내행성 · 거대 행성 · 카이퍼 벨트 · 태양권계면(~120 AU) · 오르트 구름(~2,000–100,000 AU, 직접 관측된 적이 없어 모델로 그림) 단계를 오갈 수 있고, 보라색 선이 Kepler 시야 방향을 가리킵니다.

![태양계](docs/screenshots/solar.png)

![오르트 구름](docs/screenshots/oort.jpg)

**Kepler 시야와 행성계**: 별을 클릭하거나 검색하면 그 행성계로 날아갑니다.

![우주 지도 속 행성계](docs/screenshots/space-system.jpg)

**Charts**(위쪽 버튼)는 같은 천체를 지도 위에 그래프로 보여줍니다. 필터는 지도와 공유하고, 점을 클릭하면 그 별로 날아갑니다.

**탐색기**: KOI 9,201개를 궤도 주기 × 행성 반지름으로 표시합니다. 후보는 모델 확률에 따라 색이 달라지고, 범례가 곧 필터입니다.

![탐색기](docs/screenshots/explorer.png)

**행성계 보기**: 점을 클릭하거나 `K00750`처럼 검색하면 그 별의 행성계가 열립니다. 궤도는 실제 주기 비율로 돌고, 별은 표면 온도에 따른 색으로 그려집니다.

![행성계 보기](docs/screenshots/system.png)

**하늘 지도**: 같은 KOI를 적경·적위로 찍으면, 백조자리와 거문고자리에 걸친 Kepler의 CCD 모듈 21개 윤곽이 저절로 드러납니다.

![하늘 지도](docs/screenshots/sky.jpg)

**지구 기준 3D**: 각 별을 방향과 지구로부터의 거리로 배치했습니다. Kepler는 은하의 좁은 원뿔 하나만 계속 바라봤고, 별 대부분은 약 5,000광년 안에 있습니다. 선은 열린 행성계를 가리킵니다(여기서는 Kepler-90, 약 2,640 ± 390광년).

![지구 기준 3D](docs/screenshots/3d.jpg)

## What the three labels mean

Kepler는 별 약 15만 개의 밝기를 재면서, 행성이 별 앞을 지나갈 때(통과) 생기는 작고 규칙적인 밝기 감소를 찾았습니다. 자동 검사를 통과한 신호에는 `K00351.01` 같은 **KOI(Kepler 관심 천체)** 번호가 붙습니다. 별빛이 줄어드는 이유는 행성 말고도 많으므로 KOI는 아직 행성일 *수도 있는* 신호이고, 아카이브는 이를 세 가지로 분류합니다.

| 분류 | 의미 | 테이블 전체 / 탐색기 표시 |
|---|---|---:|
| **Confirmed (확인된 행성)** | 행성으로 검증 완료 | 2,748 / 2,746 |
| **Candidate (후보)** | 행성처럼 보이지만 아직 확정 못 함 | 1,977 / 1,873 |
| **False positive (오탐)** | 행성이 아니라고 판정됨 | 4,839 / 4,582 |

탐색기는 궤도 주기나 반지름 값이 없는 천체를 빼서 숫자가 조금 적습니다.

- **확인된 행성**은 별도 증거가 있습니다. 지상에서 잰 별의 흔들림(질량도 알 수 있음), 같은 별의 다른 행성 때문에 생기는 통과 시각 변화(TTV), 또는 행성이 아닌 다른 원인일 확률이 매우 낮다는 통계적 검증입니다. 후보가 여러 개인 별이 이런 방식으로 많이 확정되었기 때문에, 이 데이터에서 다중 후보 별의 KOI는 82%가 확인된 행성입니다.
- **후보**는 통과 신호처럼 생겼고 뚜렷한 반대 증거도 없지만, 확정에 필요한 후속 관측이 아직 안 된 상태입니다. 대부분 별이 어둡거나 행성이 작은 경우이며, 나중에 어느 쪽으로든 판정될 수 있습니다.
- **오탐**은 행성이 아닌 다른 이유로 별빛이 줄어든 경우입니다. 테이블의 네 가지 플래그가 흔한 원인을 나타냅니다: 통과 모양이 아닌 신호(별 자체 변동이나 장비 잡음, `koi_fpflag_nt`), 두 별이 서로를 가리는 식쌍성(`koi_fpflag_ss`), 옆 별에서 일어난 어두워짐(`koi_fpflag_co`), 다른 별의 신호가 번져 들어온 오염(`koi_fpflag_ec`).

**이 프로젝트에서의 쓰임.** 모델은 답이 정해진 확인된 행성과 오탐만으로 학습하고, 후보마다 확인된 행성과 얼마나 비슷한지를 0~100%로 매깁니다. 이 값이 탐색기에서 후보의 색(보라 → 분홍)을 정합니다. 판정이 아니라 추정입니다. 네 가지 플래그와 `koi_score`, `koi_pdisposition`은 판정 과정에서 나온 값이라 모델 입력에서 뺐습니다. 다시 넣으면 정확도가 0.999까지 부풀려집니다(아래 참고).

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
    TAP -->|"적경·적위 + DR25 거리"| POS["kepler_positions.csv"]
    RJ --> S["make_site_data.py"] --> SITE["docs/data.json<br/>→ index.html (우주 지도 + 차트)"]
    POS --> S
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
├── make_site_data.py                탐색기용 docs/data.json 생성 · 하늘 좌표·거리 다운로드
├── check_site.js                    공용 검색 파서(docs/find.js) 자체 점검
├── check_geo.mjs                    하늘 좌표 → 은하 좌표 계산(docs/geo.js) 자체 점검
├── *.json, candidates_scored*.csv   커밋된 결과 요약
├── requirements.txt
└── docs/                            GitHub Pages 루트
    ├── index.html, space.js         우주 지도: 단계, 카메라 이동, 패널 (three.js는 CDN)
    ├── solar.js                     태양계 장면: 행성, 소행성대·카이퍼 벨트, 태양권계면, 오르트 구름
    ├── charts.js                    차트 오버레이 (Plotly는 처음 열 때 로드)
    ├── points.js                    공용 점 셰이더와 빛 번짐 텍스처
    ├── geo.js                       하늘 좌표 → 은하 좌표, 행성 위치 (JPL 궤도 요소)
    ├── find.js                      검색 파서
    ├── explorer.html                이전 차트 주소 → index.html#charts 로 이동
    ├── data.json                    KOI 9,201개의 주기·반지름·모델 확률·하늘 좌표·거리
    ├── fonts/geist-latin.woff2      자체 호스팅 Geist 폰트
    └── screenshots/                 README 스크린샷 (8)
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
node check_site.js && node check_geo.mjs # 자체 점검
```

## Caveats

- 후보의 확률이 높다고 확인된 행성은 아닙니다. 추가 관측이 필요합니다.
- TCE 통계 결측률이 CONFIRMED 0.4%, FALSE POSITIVE 13.8%, CANDIDATE 23.3%로 크게 달라서, 해당 특징으로 얻은 성능 일부는 물리량이 아니라 결측 패턴에서 왔을 수 있습니다.
- 테스트 분할을 여러 실험에서 확인했기 때문에 테스트 수치는 완전히 독립적인 평가가 아닙니다. 교차검증 수치를 우선하세요.
- 마지막 단계 이전의 후보 개수는 학습 분할로 학습한 모델 기준이고, 최종 417개는 학습용 데이터 전체로 다시 학습한 모델 기준입니다.
- 기본 특징에 들어 있는 `koi_time0bk`(통과 시각 기준점)는 물리량보다 관측 시기를 일부 반영할 수 있습니다.
- 우주 지도의 은하는 발표된 막대·나선팔 모양을 바탕으로 한 설명용 모델이며(태양은 중심에서 26,700광년), 데이터로 배치한 것은 Kepler 별뿐입니다.
- 태양계 위치는 JPL 근사 궤도 요소를 쓰며 1800–2050년 사이에 1도 미만의 오차로 맞습니다. 소행성대·카이퍼 벨트·오르트 구름은 알려진 범위를 바탕으로 한 모델입니다.
- 탐색기의 거리는 Gaia 시차가 아니라 Kepler DR25 항성 테이블의 등시선 적합값(Mathur et al. 2017)이며, 오차 중앙값이 약 ±22%입니다. 적합 거리가 0이거나 10,000 pc를 넘는 별 30개는 거리 미상으로 처리했고, 3D 보기에서는 16,000광년보다 먼 별(1% 미만)을 뺐습니다.

## Data source

NASA Exoplanet Archive, Kepler Objects of Interest Cumulative Table (DOI: [10.26133/NEA4](https://doi.org/10.26133/NEA4))와 Kepler Stellar Properties(`keplerstellar`, DR25 배포본), `https://exoplanetarchive.ipac.caltech.edu/TAP/sync` 경유.

## Stack

`Python` `pandas` `scikit-learn` `three.js` `Plotly.js` `GitHub Pages`

## License

MIT — `LICENSE` 참고. NASA Exoplanet Archive 데이터는 포함되어 있지 않으며 아카이브 자체 이용 조건을 따릅니다.
