# RAG CORPUS AUDIT & ROOT CAUSE ANALYSIS (MASTER PROMPT V4)

> **Ngày kiểm toán:** 2026-12-09  
> **Phạm vi:** Toàn bộ pipeline RAG hiện có của **Chu Dịch Thư Viện** và bản clone cục bộ `data_sources/chinese-poetry`.

---

## 1. Xác Minh Kho Dữ Liệu Cục Bộ (`data_sources/chinese-poetry`)

| Thông số | Giá trị đo thực tế |
|---|---|
| Đường dẫn cục bộ | `d:\Projects\kinh_dich\data_sources\chinese-poetry` |
| Source Repository | `https://github.com/chinese-poetry/chinese-poetry` |
| Giấy phép (Repo) | MIT License (mã nguồn & cấu trúc; văn bản cổ thư thuộc phạm vi công cộng, bảo toàn attribution) |
| Commit SHA cục bộ | `b8594f81a89752241442f2ce267d6f66f96704ee` |
| Trạng thái git | Sparse-checkout (không tự động `git pull` / không thay đổi snapshot cục bộ) |
| Thư mục đã materialize (6) | `四书五经`, `论语`, `诗经`, `楚辞`, `幽梦影`, `蒙学` |
| Bộ sưu tập Tier 3 upstream chưa materialize cục bộ (8) | `全唐诗`, `御定全唐詩`, `宋词`, `五代诗词`, `元曲`, `曹操诗集`, `纳兰性德`, `水墨唐诗` |
| Tổng số tệp quét (trừ `.git`) | **33 tệp** (`1,781,352` bytes) |
| Tệp nội dung hợp lệ (JSON) | **20 tệp** (`1,722,583` bytes) |
| Tệp bị loại trừ có kiểm soát | **13 tệp** (README, LICENSE, `.gitignore`, `.travis.yml`, `_config.yml`, `requirements.txt`, `test_poetry.py`, `log.log`) |
| Số schema duy nhất phát hiện | **16 schema signatures** |
| Số lỗi parse JSON | **0** |

Artifacts đầu ra của bước kiểm kê (`scripts/rag-inventory.mjs`):
- `artifacts/rag/corpus_inventory.json`
- `artifacts/rag/corpus_inventory.csv`
- `artifacts/rag/dataset_summary.json`
- `artifacts/rag/schema_inventory.json`
- `artifacts/rag/parse_errors.jsonl`

---

## 2. Phân Tích Nguyên Nhân Gốc (Root Cause Analysis — Baseline v1)

Trước đợt nâng cấp V4, `data/rag/manifest.json` (v1.0.0) chỉ có **1,102 chunks** (`448` `iching_core` + `654` `classical_reference`, `hasVectors: false`). Qua kiểm tra trực tiếp `scripts/ingest-rag.mjs` và `src/lib/rag/retriever.ts`, xác định **7 nguyên nhân gốc**:

1. **Hardcoded file list bỏ qua 11/20 tệp (55% tệp cục bộ):**
   - `scripts/ingest-rag.mjs` v1 chỉ đọc 9 tệp cố định (`daxue`, `zhongyong`, `mengzi`, `lunyu`, `shijing`, `chuci`, `youxueqionglin`, `youmengying`, `guwenguanzhi`).
   - Bỏ qua hoàn toàn **11 tệp JSON hợp lệ**: `蒙学/baijiaxing.json`, `dizigui.json`, `qianjiashi.json`, `qianziwen.json`, `sanzijing-new.json`, `sanzijing-traditional.json`, `shenglvqimeng.json`, `tangshisanbaishou.json` (152 KB), `wenzimengqiu.json` (177 KB), `zengguangxianwen.json`, `zhuzijiaxun.json`.
2. **Hardcoded truncation / slicing trên 6/9 tệp đã nạp:**
   - `mengzi.json`: `grouped.slice(0, 22)` cắt phần cuối các thiên dài.
   - `shijing.json`: `if (items.length >= 120) break` bỏ rơi **185/305 bài thơ Kinh Thi** và cắt `text.slice(0, 420)`.
   - `chuci.json`: lọc whitelist `prioritySections` + `grouped.slice(0, 8)`.
   - `youxueqionglin.json`: whitelist chỉ 12 chương + `grouped.slice(0, 5)`.
   - `youmengying.json`: `youmeng.slice(0, 90)` bỏ rơi **129/219 tắc U Mộng Ảnh**.
   - `guwenguanzhi.json`: `items.length < 80` và chỉ lấy `grouped[0]` (bỏ rơi >140 bài cổ văn và cắt cụt toàn bộ đoạn 2..N của từng bài).
3. **Chưa xử lý cấu trúc mảng lồng nhau (`nested multi-poem series`):**
   - Trong `蒙学/qianjiashi.json`, 5 tổ hợp thơ lớn (như *Thu Hưng Bát Thủ* — Đỗ Phủ, *Tuyết Mai* — Lư Mai Pha) dùng `paragraphs: [{ subchapter, paragraphs: string[] }]`; parser đơn giản sẽ âm thầm bỏ qua 5 tổ hợp này.
4. **Không chuẩn hóa Phồn thể ↔ Giản thể:**
   - Truy vấn Phồn thể (`詩經`, `關雎`, `論語`, `春曉`) không khớp bản Giản thể và ngược lại (`Group A Exact Recall@5 = 0%` ở v1).
5. **Thiếu kênh Exact Match, BM25 Inverted Index và RRF Fusion:**
   - `retriever.ts` v1 chỉ quét tuyến tính theo `scoreCrossLingualLexical` với danh sách concept hẹp, `topKClassical = 4` cố định, không tách `parent_doc_id`.
6. **Không có Multi-Domain Router & chưa cách ly Tarot ở tầng truy xuất:**
   - Truy vấn về Tarot ở v1 trả về tới **70%** kết quả nhiễu (`E_tarot_leakage_rate = 0.70`) thay vì từ chối sạch khi `FEATURE_TAROT_ENABLED=false`.
7. **Embedding model chưa được tải trên Ollama cục bộ:**
   - `qwen3-embedding:0.6b` chưa có trong local Ollama (`hasVectors: false`). Hệ thống v2 giữ trung thực tuyệt đối trạng thái `vectorEmbeddedChunks = 0`, `pendingEmbeddingChunks = 3048` và đạt **100% bao phủ Lexical BM25 + Exact Match** trong khi lưu sẵn hàng đợi `data/rag/pending_embeddings.json`.

