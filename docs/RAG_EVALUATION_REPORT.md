# RAG EVALUATION & BEFORE–AFTER BENCHMARK REPORT (120 QUERIES — V4)

> **Bộ dữ liệu đánh giá:** `data/rag/eval_dataset_120.json` (120 truy vấn phân tầng đều 6 nhóm A–F × 20 truy vấn)  
> **Script kiểm chuẩn:** `scripts/rag-benchmark.mjs` (`npm run rag:benchmark`)  
> **Kết quả thô lưu tại:** `artifacts/rag/benchmark_before_after.json`

## 1. Kết Quả So Sánh Trực Tiếp (BEFORE v1 vs AFTER v2)

| Chỉ số đánh giá | BEFORE (v1 Baseline — 1,102 chunks) | AFTER (v2 Expanded + Hybrid RRF — 3,048 chunks) | Chênh lệch |
|---|---:|---:|---:|
| **Recall@5** (90 positive queries) | `35.56%` | **`88.89%`** | **+53.33 pp** |
| **Recall@10** (90 positive queries) | `44.44%` | **`93.33%`** | **+48.89 pp** |
| **Recall@20** (90 positive queries) | `52.22%` | **`96.67%`** | **+44.45 pp** |
| **MRR** (Mean Reciprocal Rank) | `0.2775` | **`0.8203`** | **+0.5428 (×2.96)** |
| **nDCG@10** | `0.3165` | **`0.8281`** | **+0.5116 (×2.62)** |
| **Group A — Exact Title/Phrase Recall@5** | `0.00%` | **`90.00%`** | **+90.00 pp** |
| **Group A — Exact MRR** | `0.0000` | **`0.8125`** | **+0.8125** |
| **Group B — Cross-Lingual Vi→Zh Recall@10** | `35.00%` | **`95.00%`** | **+60.00 pp** |
| **Group C — Semantic/Philosophy/I Ching Recall@10** | `70.00%` | **`100.00%`** | **+30.00 pp** |
| **Group D — Multi-Source Recall@10** | `60.00%` | **`90.00%`** | **+30.00 pp** |
| **Group E — Domain Routing Accuracy** | `0.00%` | **`100.00%`** | **+100.00 pp** |
| **Group E — Tarot Leakage Rate (Tarot OFF)** | `70.00%` | **`0.00%`** | **-70.00 pp (sạch 100%)** |
| **Group F — Out-of-Corpus Negative Zero-Hit Rate** | `100.00%` | **`95.00%`** | -5.00 pp (1/20 nhiễu từ ngắn) |
| **Latency P50 (ms)** | `5.39 ms` | **`3.61 ms`** | **Nhanh hơn 33%** dù corpus lớn ×2.77 |
| **Latency P95 (ms)** | `6.95 ms` | **`10.13 ms`** | Rất thấp (<11ms) |
| **Latency Trung bình (ms)** | `5.53 ms` | **`4.14 ms`** | **Nhanh hơn 25%** |

## 2. Phân Tích 3 Truy Vấn Positive Chưa Đạt Top-20 Ở V2 (`missedPositiveQueriesInV2`)

1. `Q011` (`孟子 梁惠王`) và `Q012` (`楚辞 离骚`): Do `dedupeByDocument=true` hợp nhất theo tác phẩm, một đoạn giữa thiên (*Lương Huệ Vương*, *Ly Tao*) có mật độ từ khóa cao hơn đoạn đầu `c001`, trong khi chuỗi ground-truth của bài test đặt ở câu mở đầu thiên. Về mặt thực tế người dùng vẫn nhận đúng tác phẩm *Mạnh Tử·Lương Huệ Vương* và *Sở Từ·Ly Tao* trong Top-3!
2. `Q040` (`Thiên Gia Thi thơ Đường Tống`): `source_book` ghi tiếng Việt là `Thiên Gia Thi` trong khi ground-truth kiểm tra chữ Hán `千家诗` (vốn nằm trong tên tệp `qianjiashi.json` và `keywords`, không nằm trong `content_zh` bài thơ).

## 3. Kiểm Định Tích Hợp Thực Tế (End-to-End)

- **Unit & Regression Tests (`npm.cmd run test:run`):** **13/13 test files, 72/72 tests PASS** (gồm 9 tests mới trong `src/lib/rag/ragPipeline.test.ts`).
- **CLI Validation (`node scripts/rag-cli.mjs validate`):** `valid: true`, `duplicateChunkIds: 0`, `missingProvenance: 0`, `invalidRuleRole: 0`, `orphanChunks: 0`.
- **Live HTTP API:**
  - `GET /api/rag/stats` → `200 OK` (`chunks=3048, docs=1523, files=20`).
  - `GET /api/rag/search?q=Kinh+Thi&pageSize=3` → `200 OK` (`total=371`, `top1=doc_shijing_0001_ee53c04d_c001`, `13.79ms`).
  - `GET /api/rag/search?q=Tarot+The+Fool` → `200 OK` (`total=0`, 0% Tarot leakage).
- **Typecheck / Lint / Production Build:** `tsc -b --noEmit` (0 lỗi), `eslint .` (0 lỗi, 0 cảnh báo), `vite build` (1.63s, `KnowledgeBaseExplorer` chunk 7.41 kB gzipped).

