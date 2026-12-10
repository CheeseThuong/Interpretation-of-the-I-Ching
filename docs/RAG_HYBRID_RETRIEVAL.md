# RAG HYBRID RETRIEVAL, MULTI-DOMAIN ROUTER & CITATION VALIDATION (V4)

## 1. Kiến Trúc Hybrid Retrieval (`src/lib/rag/retriever.ts`)

```text
User query
 -> Unicode NFC & BOM strip + Language detection (vi | zh | mixed)
 -> Multi-Domain Router (src/lib/rag/router.ts) — luôn loại trừ `tarot_inactive` khi Tarot OFF
 -> Cross-Lingual Query Expansion (Việt <-> Hán Việt <-> Giản/Phồn thể)
 -> Parallel Channels:
    [1] Exact Title / Author / Book / Quoted Phrase Match (1.60× RRF weight + opening chunk preference)
    [2] Okapi BM25 Inverted Index (CJK unigram/bigram + Vietnamese tokens, k1=1.5, b=0.75, 1.15× RRF weight)
    [3] Dense Cosine Vector Search (tự động kích hoạt khi `manifest.hasVectors === true`, 1.25× RRF weight)
 -> Reciprocal Rank Fusion (RRF, k=60)
 -> Canonical Parent Document Deduplication (`parent_doc_id`) + Optional Parent/Neighbor Context Expansion
 -> Paginated Response + Facets + Observability Trace (`RagRetrievalTrace`)
```

## 2. Multi-Domain Router & Tarot-OFF Isolation (`src/lib/rag/router.ts`)

- Định tuyến 8 nhóm: `iching`, `ziwei`, `bazi`, `meihua`, `qimen`, `philosophy`, `poetry`, `general`.
- Đọc cờ `isTarotEnabled()` từ `src/config/features.ts`:
  - Khi `FEATURE_TAROT_ENABLED=false` (mặc định), luôn thêm `tarot_inactive` vào `excludedDomains`.
  - Khi người dùng truy vấn thuần túy về Tarot (`Tarot`, `Major Arcana`, `The Fool`, `Rider Waite`...), trả về **0 kết quả** (`0.0%` Tarot leakage).
- Khi định tuyến sang `ziwei`, `bazi`, `qimen`, router tự động đính kèm `knowledgeGapNote` ghi rõ kho `chinese-poetry` không chứa nguyên bản sách an sao / lập bàn chuyên ngành, ngăn AI nhầm lẫn vai trò nguồn.

## 3. Multi-Hop Retrieval & Backend Citation Validation (`src/lib/rag/citationValidator.ts`, `api/ai/ziwei.ts`)

- `retrieveMultiHop()` phân rã truy vấn lá số phức tạp thành nhiều truy vấn con song song (tối đa 5 sub-queries), hợp nhất kết quả theo `parent_doc_id` và cân bằng đa dạng nguồn (`maxPerBook = 2`).
- `buildStructuredQwenRagContext()` chia ngữ cảnh truyền vào Qwen thành 5 khối rõ ràng:
  1. `DIRECT_RULE_SOURCE`
  2. `DOCTRINAL_SOURCE`
  3. `CULTURAL_CONTEXT`
  4. `ILLUSTRATIVE_REFERENCE`
  5. `KHOẢNG TRỐNG DỮ LIỆU / GIỚI HẠN BẰNG CHỨNG`
- `validateRagCitations()` kiểm định hậu kỳ đầu ra Qwen trên backend:
  - Xác minh mọi `[ID:...]` có tồn tại trong danh sách citations đã truy xuất.
  - Cảnh báo nếu văn bản sinh ra gán nhầm Luận Ngữ / Kinh Thi / Đường Thi làm bằng chứng an sao Tử Vi, tính Dụng Thần Bát Tự hay an tinh bàn Kỳ Môn.

## 4. Bảo Toàn Kinh Dịch Lục Hào

- `retrieveForHexagramReading()` giữ nguyên 100% chữ ký hàm, bản đồ tra cứu O(1) `ichingByHexNo` trên 448 chunks `iching_core` (`DIRECT_RULE_SOURCE`) và tự động nâng cấp phần `classicalCitations` sang Hybrid RRF trên toàn bộ 2,600 chunks cổ thư.

