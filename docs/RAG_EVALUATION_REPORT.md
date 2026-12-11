# RAG EVALUATION & INDEPENDENT HOLDOUT BENCHMARK REPORT (V4.1)

> **Tất cả phép đo chạy trực tiếp qua hàm production `searchRagCorpus()` (`src/lib/rag/retriever.ts`).**  
> **Định nghĩa chỉ số minh bạch:** **Hit Rate@K** đo tỷ lệ truy vấn positive có ít nhất 1 đoạn nguồn phù hợp trong top-K (khác với Multi-Document Recall đầy đủ khi một truy vấn có hàng chục tài liệu liên quan).  
> **Artifacts:** `artifacts/rag/benchmark_before_after.json` (V1 vs V2), `artifacts/rag/benchmark_v3_hybrid_3048.json` (V3 3,048 Hybrid), `artifacts/rag/benchmark_v41_hybrid_holdout.json` (V4 36,443 Hybrid + Holdout 50).

## 1. Bảng So Sánh 4 Phiên Bản Trên Bộ Hồi Quy 120 Truy Vấn (`eval_dataset_120.json`)

| Cấu hình | Chunks / Vectors | Hit Rate@5 | Hit Rate@10 | Hit Rate@20 | MRR | nDCG@10 | Domain Routing | Tarot Leakage | Neg Abstention | P50 / P95 (ms) | Startup / RSS |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **V1 Baseline** | `1,102 / 0` | `35.56%` | `44.44%` | `52.22%` | `0.2775` | `0.3165` | `0.00%` | `70.00%` | `100.00%` | `5.39 / 6.95` | — |
| **V2 (3,048 Lexical Only)** | `3,048 / 0` | `88.89%` | `93.33%` | `96.67%` | `0.8203` | `0.8281` | `100.00%` | `0.00%` | `100.00%` | `4.20 / 12.50` | `414ms / 324MB` |
| **V3 (3,048 Dense Only)** | `3,048 / 3,048` | `94.44%` | `94.44%` | `94.44%` | `0.8513` | `0.8605` | `100.00%` | `0.00%` | `75.00%` | `28.89 / 48.68` | `504ms / 347MB` |
| **V3 (3,048 HYBRID RRF)** | `3,048 / 3,048` | `92.22%` | **`94.44%`** | `95.56%` | **`0.8704`** | **`0.8644`** | **`100.00%`** | **`0.00%`** | `90.00%` | `33.20 / 47.35` | `504ms / 347MB` |
| **V4.1 (36,443 Lexical Only)** | `36,443 / 3,041` | `91.11%` | `93.33%` | `94.44%` | `0.8859` | `0.8633` | `100.00%` | `0.00%` | `100.00%` | `64.11 / 155.53` | `4282ms / 1226MB` |
| **V4.1 (36,443 HYBRID RRF)** | `36,443 / 3,041` | `91.11%` | **`93.33%`** | `94.44%` | `0.8490` | `0.8536` | **`100.00%`** | **`0.00%`** | `90.00%` | `96.65 / 196.84` | `4282ms / 1226MB` |

## 2. Bảng So Sánh 3 Chế Độ Trên Bộ **Holdout Độc Lập 50 Truy Vấn Chưa Từng Thấy** (`eval_holdout_50.json`)

*(Không dùng để xây dựng từ điển hay điều chỉnh trọng số; gồm tiếng Việt diễn đạt tự nhiên, Hán giản/phồn thể, trích dẫn gần đúng, câu hỏi liên tác phẩm, mệnh lý lẫn nhiễu văn học và 10 câu âm tính.)*

| Cấu hình (Trên bộ Holdout 50 câu) | Hit Rate@5 | Hit Rate@10 | Hit Rate@20 | MRR | nDCG@10 | Domain Routing | Tarot Leakage | Neg Abstention | P50 / P95 (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **V3 (3,048) — A. Lexical Only** | `69.44%` | `72.22%` | `75.00%` | `0.5788` | `0.6056` | `100.00%` | `0.00%` | `90.00%` | `1.87 / 7.67` |
| **V3 (3,048) — B. Dense Only** | `86.11%` | `88.89%` | `88.89%` | `0.6850` | `0.7148` | `100.00%` | `0.00%` | `100.00%` | `28.69 / 37.01` |
| **V3 (3,048) — C. HYBRID RRF** | **`91.67%`** | **`97.22%`** | **`97.22%`** | **`0.6854`** | **`0.7690`** | **`100.00%`** | **`0.00%`** | `90.00%` | `29.25 / 50.02` |
| **V4.1 (36,443) — A. Lexical Only** | `72.22%` | `75.00%` | `80.56%` | `0.5753` | `0.6115` | `100.00%` | `0.00%` | `90.00%` | `12.54 / 108.59` |
| **V4.1 (36,443) — B. Dense Only** | `86.11%` | `88.89%` | `88.89%` | `0.6850` | `0.7149` | `100.00%` | `0.00%` | `100.00%` | `29.85 / 36.47` |
| **V4.1 (36,443) — C. HYBRID RRF** | **`91.67%`** | **`97.22%`** | **`97.22%`** | **`0.6853`** | **`0.7674`** | **`100.00%`** | **`0.00%`** | `90.00%` | `45.34 / 169.05` |

## 3. Giải Đáp Các Câu Hỏi Điều Tra Bắt Buộc (V4.1 Section 18)

1. **Chênh lệch 18 vs 20 tệp JSON ở V4:** Nhẩm nhanh bước đầu trước khi chạy scanner thiếu 2 tệp trong `蒙学` (`13` tệp chứ không phải `11`). [rag-inventory.mjs](file:///d:/Projects/kinh_dich/scripts/rag-inventory.mjs) xác minh trực tiếp trên đĩa chính xác **20 tệp JSON** ở 6 thư mục ban đầu, và sau mở rộng Batch A+B+D là **61 tệp JSON hợp lệ**.
2. **Vì sao Exact Title Recall baseline v1 là `0%`:** V1 `scoreCrossLingualLexical()` chỉ khớp danh sách khái niệm tiếng Việt cố định (`concepts.ts`) và hoàn toàn không gập Phồn↔Giản hay khớp nguyên văn tiêu đề/tác giả Hán văn.
3. **Vì sao Out-of-Corpus Zero-Hit Rate ở V4 giảm từ `100%` xuống `95%`:** Truy vấn `Q106` (*"React 19 useTransition Suspense fiber"*) có token số `"19"` khớp `"Tắc 19"` / `"Đoạn 19"`. Đã sửa tại `tokenizeHybrid()` (`normalize.ts`) bỏ qua token thuần số → đưa `negativeAbstentionRate` Lexical về lại **`100.00%`**.
4. **Vì sao P95 tăng khi mở rộng corpus:** Khi tăng từ 1,102 → 3,048 → 36,443 chunks, tập postings BM25 cho các từ Hán tần suất cao mở rộng tương ứng (V4.1 36K Lexical P95 = `155ms`, Hybrid P95 = `196ms` gồm ~30ms Ollama `/api/embed`). Chưa có suy giảm chất lượng trên Holdout 50 (`97.22%` giữ nguyên dù thêm 33,402 bài thơ từ).
5. **Bằng chứng Pilot 100 chunks (`artifacts/rag/embedding_pilot_100.json`):** `qwen3-embedding:0.6b` (`1024d`, L2-normalized), `0` NaN/zero-norm, `densePilotHitAt5 = 87.5%`, tốc độ embedding thực tế `47.4 chunks/s` (3,048 chunks trong `64.3s`).
