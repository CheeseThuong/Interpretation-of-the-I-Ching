# RAG COVERAGE REPORT — GRANULAR ACCOUNTING (V4.1)

> **Manifest Version:** `2.0.0` (`data/rag/manifest.json`)  
> **Source Snapshot:** `https://github.com/chinese-poetry/chinese-poetry` @ `b8594f81a89752241442f2ce267d6f66f96704ee`  
> **Nguyên tắc kế toán dữ liệu:** Tách bạch tuyệt đối giữa **Local Checkout** vs **Full Pinned Upstream Repository**, tệp, bản ghi thô, tác phẩm chuẩn, bản trùng hợp nhất, dị bản, phân đoạn (chunks), chỉ mục từ vựng, vector embeddings và pending queue.

## 1. Local Checkout vs Full Pinned Upstream Coverage (`b8594f81a8`)

| Phạm vi | Tệp theo dõi | Tệp JSON | Trạng thái |
|---|---:|---:|---|
| **Full Pinned Git Tree (`git ls-tree -r HEAD`)** | `2,285` | `2,246` (`1,596` nội dung + `650` phụ trợ `rank/`/`strains/`/`loader/`) | Pin nguyên commit `b8594f81a8`, không `git pull` |
| **V4 Baseline (6 thư mục ban đầu)** | `33` | `20` hợp lệ | `1.25%` tệp JSON nội dung upstream |
| **V4.1 Hiện tại (12 thư mục: +Batch A, B, D)** | `85` | **`61` hợp lệ** (`24` loại trừ có ghi nhận) | **`3.82%`** số tệp JSON nội dung upstream (100% nội dung ngoài `全唐诗`/`御定全唐詩`) |
| **Chưa materialize (Batch C — chờ Stage 2 SQLite FTS5 theo ADR-011)** | `1,535` | `1,533` (`全唐诗` 633 + `御定全唐詩` 900) | Giữ ngoài in-memory JSON để tránh vượt quá 16 GB RAM máy host |

## 2. Tiến Trình Độ Bao Phủ (V1 → V2 → V3 → V4.1)

| Chỉ số | V1 Baseline | V2 (Local 6 dirs, Lexical) | V3 (Local 6 dirs, Hybrid) | **V4.1 (12 dirs: +Batch A/B/D)** |
|---|---:|---:|---:|---:|
| Tệp nội dung cục bộ nạp vào | `9 / 20` | `20 / 20` | `20 / 20` | **`61 / 61`** (+1 Chu Dịch core) |
| Bản ghi thô (`rawRecordsParsed`) | Không đo | `1,539` | `1,539` | **`34,790`** |
| Tác phẩm chuẩn (`canonicalDocumentCount`) | Không tách | `1,523` | `1,523` | **`34,493`** |
| Trùng lặp chính xác hợp nhất (`exactDuplicatesMerged`) | `0` | `16` | `16` | **`297`** (lưu `source_aliases`) |
| Dị bản liên kết (`editionVariantsLinked`) | `0` | `2` | `2` | **`2`** (`sanzijing`) |
| Tổng phân đoạn (`chunkCount`) | `1,102` | `3,048` | `3,048` | **`36,443`** (`448` Chu Dịch + `35,995` Cổ thư) |
| Chỉ mục Lexical BM25 (`lexicalIndexedChunks`) | Không có BM25 | `3,048` (100%) | `3,048` (100%) | **`36,443` (100%)** |
| Vector Embeddings (`vectorEmbeddedChunks`, `1024d`) | `0` | `0` | **`3,048` (100%)** | **`3,041` (100% Tier 1+2+Chu Dịch)** |
| Pending Embeddings (`pendingEmbeddingChunks`) | Không theo dõi | `3,048` | **`0`** | **`33,402` (Tier 3 pending queue)** |
| Bản ghi lỗi (`failedRecordCount`) | Không đo | `0` | `0` | **`0`** |

## 3. Độ Bao Phủ Chi Tiết Theo Từng Bộ Sưu Tập (V4.1)

| Bộ sưu tập | Tầng | Tệp hợp lệ | Bản ghi thô | Tác phẩm chuẩn | Trùng hợp nhất | Chunks | Lexical | Vector (`1024d`) | Pending | Lỗi |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `周易` (Chu Dịch Kinh Văn) | 1 | 1 | 64 | 64 | 0 | 448 | 448 | **448** | 0 | 0 |
| `四书五经` (Đại Học, Trung Dung, Mạnh Tử) | 1 | 3 | 16 | 16 | 0 | 233 | 233 | **233** | 0 | 0 |
| `楚辞` (Sở Từ) | 1 | 1 | 65 | 65 | 0 | 143 | 143 | **143** | 0 | 0 |
| `论语` (Luận Ngữ) | 1 | 1 | 20 | 20 | 0 | 97 | 97 | **97** | 0 | 0 |
| `诗经` (Kinh Thi) | 1 | 1 | 305 | 305 | 0 | 317 | 317 | **317** | 0 | 0 |
| `幽梦影` (U Mộng Ảnh) | 2 | 1 | 219 | 219 | 0 | 224 | 224 | **224** | 0 | 0 |
| `蒙学` (13 bộ cổ văn & thi tuyển) | 2 | 13 | 850 | 827 | 23 | 1,579 | 1,579 | **1,579** | 0 | 0 |
| `五代诗词` (Hoa Gian Tập & Nam Đường) | 3 | 13 | 544 | 544 | 0 | 598 | 598 | 0 | 598 | 0 |
| `元曲` (Nguyên Khúc) | 3 | 1 | 10,914 | 10,890 | 24 | 11,255 | 11,255 | 0 | 11,255 | 0 |
| `宋词` (Tống Từ — trọn 24 tệp JSON) | 3 | 24 | 21,333 | 21,084 | 249 | 21,088 | 21,088 | 0 | 21,088 | 0 |
| `曹操诗集` (Tào Tháo Thi Tập) | 3 | 1 | 26 | 26 | 0 | 26 | 26 | 0 | 26 | 0 |
| `水墨唐诗` (Thủy Mặc Đường Thi) | 3 | 1 | 176 | 176 | 0 | 178 | 178 | 0 | 178 | 0 |
| `纳兰性德` (Nạp Lan Tính Đức) | 3 | 1 | 258 | 257 | 1 | 257 | 257 | 0 | 257 | 0 |
| **Tổng cộng** | — | **62** | **34,790** | **34,493** | **297** | **36,443** | **36,443** | **3,041** | **33,402** | **0** |
