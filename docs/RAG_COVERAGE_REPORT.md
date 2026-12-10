# RAG COVERAGE REPORT — GRANULAR ACCOUNTING (V4)

> **Manifest Version:** `2.0.0` (`data/rag/manifest.json`)  
> **Source Snapshot:** `chinese-poetry` @ `b8594f81a89752241442f2ce267d6f66f96704ee`  
> **Nguyên tắc kế toán dữ liệu:** Tách bạch tuyệt đối giữa tệp, bản ghi thô, tác phẩm chuẩn, bản trùng hợp nhất, dị bản, phân đoạn (chunks), chỉ mục từ vựng và vector embeddings.

## 1. Bảng Tổng Hợp Độ Bao Phủ (Before v1 vs After v2)

| Chỉ số | Baseline v1 (`1.0.0`) | Upgraded v2 (`2.0.0`) | Thay đổi |
|---|---:|---:|---|
| Tổng số tệp quét (`chinese-poetry`, trừ `.git`) | Không quét tự động | **33 tệp** | Quét đệ quy 100% |
| Tệp nội dung hợp lệ được nạp | `9 / 20` (45%) | **`20 / 20` (100%)** | **+11 tệp (100% cục bộ)** |
| Tệp bị loại trừ có ghi nhận | Không ghi nhận | **13 tệp** | Minh bạch trong `corpus_inventory.json` |
| Bản ghi thô đã parse (`rawRecordsParsed`, gồm 64 quẻ Chu Dịch) | Không đo | **1,539** | +16 sub-poems nested ở `qianjiashi` |
| Tác phẩm chuẩn (`canonicalDocumentCount`) | Không tách | **1,523** | 64 Chu Dịch + 1,459 cổ thư |
| Bản trùng chính xác hợp nhất (`exactDuplicatesMerged`) | `0` | **16** | Gắn `source_aliases`, không xóa |
| Dị bản được liên kết (`editionVariantsLinked`) | `0` | **2** | `sanzijing-traditional` ↔ `sanzijing-new` |
| Tổng phân đoạn (`chunkCount`) | `1,102` | **3,048** | **×2.77 lần** |
| — `iching_core` (`DIRECT_RULE_SOURCE`) | `448` | **448** | Bảo toàn 100% |
| — `classical_reference` | `654` | **2,600** | **×3.98 lần** |
| Chỉ mục toàn văn (`lexicalIndexedChunks`) | Không có BM25 index | **3,048 (100%)** | BM25 + Exact Match |
| Vector embeddings (`vectorEmbeddedChunks`) | `0` (`hasVectors: false`) | **0** (`hasVectors: false`) | Trung thực, không giả lập |
| Hàng đợi chờ embedding (`pendingEmbeddingChunks`) | Không theo dõi | **3,048** | Lưu tại `data/rag/pending_embeddings.json` |
| Số bản ghi lỗi (`failedRecordCount`) | Không đo | **0** | 0 lỗi parse / 0 chunk mồ côi |
| Dung lượng `corpus.json` | `1.15 MB` | **`7.81 MB`** | +`4.93 MB` (`documents.json`) |

## 2. Chi Tiết Độ Bao Phủ Từng Bộ Sưu Tập

| Bộ sưu tập | Tầng | Tệp hợp lệ | Bản ghi thô | Tác phẩm chuẩn | Trùng hợp nhất | Dị bản | Chunks | Lexical | Vector | Pending | Lỗi |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `周易` (Chu Dịch Kinh Văn) | 1 | 1 | 64 | 64 | 0 | 0 | 448 | 448 | 0 | 448 | 0 |
| `四书五经` (Đại Học, Trung Dung, Mạnh Tử) | 1 | 3 | 16 | 16 | 0 | 0 | 233 | 233 | 0 | 233 | 0 |
| `论语` (Luận Ngữ) | 1 | 1 | 20 | 20 | 0 | 0 | 97 | 97 | 0 | 97 | 0 |
| `诗经` (Kinh Thi — 305/305 bài) | 1 | 1 | 305 | 305 | 0 | 0 | 317 | 317 | 0 | 317 | 0 |
| `楚辞` (Sở Từ — 65/65 thiên) | 1 | 1 | 65 | 65 | 0 | 0 | 143 | 143 | 0 | 143 | 0 |
| `幽梦影` (U Mộng Ảnh — 219/219 tắc) | 2 | 1 | 219 | 219 | 0 | 0 | 224 | 224 | 0 | 224 | 0 |
| `蒙学` (13 bộ cổ văn & thi tuyển) | 2 | 13 | 850 | 834 | 16 | 2 | 1,586 | 1,586 | 0 | 1,586 | 0 |
| **Tổng cộng** | — | **21** | **1,539** | **1,523** | **16** | **2** | **3,048** | **3,048** | **0** | **3,048** | **0** |

## 3. Kế Hoạch Nâng Cấp Dense Vector Embeddings (Khi Tải Model Cục Bộ)

- Hiện local Ollama đang cài `qwen3:4b`, `qwen3:8b`, `qwen3.8:27b` và **chưa tải** `qwen3-embedding:0.6b` (hoặc `bge-m3`).
- Hệ thống không gọi API trả phí bên ngoài và không đánh dấu sai `hasVectors: true`.
- Khi người dùng tải model embedding cục bộ (`ollama pull qwen3-embedding:0.6b`), chỉ cần chạy:
  ```bash
  node scripts/rag-cli.mjs ingest --all --embed
  ```
  để tự động sinh `data/rag/vectors.bin` và kích hoạt song song kênh Dense Cosine trong RRF.

