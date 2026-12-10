# RAG CANONICAL SCHEMA, NORMALIZATION & CHUNKING SPEC (V4)

## 1. Canonical Document Schema (`CanonicalRagDocument` — `data/rag/documents.json`)

Định nghĩa tại `src/types/rag.ts`:
- **Định danh & phân tầng:** `document_id`, `dataset_id`, `collection`, `collection_vi`, `tier` (`1 | 2 | 3 | 4`).
- **Thư mục tác phẩm:** `work_title_original`, `work_title_vi`, `author_original`, `author_vi`, `dynasty`, `chapter`, `section`, `paragraph_count`.
- **Văn bản (bất biến nguyên tác):**
  - `original_text`: giữ nguyên 100% Hán văn gốc (Phồn thể / Giản thể nguyên bản, không bao giờ ghi đè).
  - `normalized_text`: bản chuẩn hóa Unicode NFC + gập Phồn→Giản + chuẩn hóa dấu câu chỉ phục vụ chỉ mục tìm kiếm.
  - `translation_vi` & `translation_status`: phân tách rõ `verified_curated` (64 quẻ Chu Dịch) với `untranslated` và `ai_generated_cached` (dịch theo yêu cầu bởi Qwen, gắn nhãn AI rõ ràng).
- **Phân loại & Bằng chứng:** `genre`, `domains[]`, `topics[]`, `evidence_role` (`DIRECT_RULE_SOURCE | DOCTRINAL_SOURCE | CULTURAL_CONTEXT | ILLUSTRATIVE_REFERENCE | UNVERIFIED_SOURCE`).
- **Truy vết nguồn gốc (Provenance):**
  - `source_repository`, `source_commit`, `source_path`, `source_record_pointer` (JSONPath chính xác từng phần tử/nested subpoem), `source_url` (GitHub blob URL trỏ đúng commit), `content_hash` (SHA-256), `license`, `verification_status`, `parser_version`.
- **Quản lý trùng lặp & dị bản:**
  - `source_edition`, `edition_group` (VD: `sanzijing` liên kết bản truyền thống và bản tân biên), `source_aliases[]` (lưu bản trùng đã hợp nhất mà không mất nguồn).
- **Liên kết phân cấp:** `chunk_ids[]`.

## 2. Hierarchical Parent–Child Chunking (`CHUNKING_VERSION = 2.0.0`)

- **Thơ ngắn & tiểu phẩm (`<= 380` ký tự, gồm Kinh Thi, Đường Thi, Thiên Gia Thi, U Mộng Ảnh):** Giữ nguyên toàn bài trong **1 chunk duy nhất** để không làm đứt cấu trúc thơ tứ tuyệt / bát cú.
- **Văn xuôi cổ, kinh điển Nho gia & trường thi (`> 380` ký tự):** Chia theo ranh giới đoạn văn hoặc dấu câu Hán cổ (`。！？；\n`) với kích thước mục tiêu ~`280–380` ký tự CJK.
- Mỗi chunk (`ClassicalRagChunk`) mang đầy đủ: `parent_doc_id`, `chunk_index`, `total_chunks`, `prev_chunk_id`, `next_chunk_id`, `paragraph_range`, cùng toàn bộ metadata provenance và tương thích ngược 100% với trường v1 (`id`, `source_book`, `chapter`, `title`, `content_zh`, `content_vi`, `keywords`, `category`, `hexagram_no`, `line_no`).

## 3. Chuẩn Hóa Văn Bản Hán – Việt (`src/lib/rag/normalize.ts`)

1. Bóc BOM (`\uFEFF`), chuẩn hóa Unicode NFC, chuẩn hóa khoảng trắng toàn giác (`\u3000`).
2. Ánh xạ Phồn thể → Giản thể (`foldTraditionalToSimplified`) cho tìm kiếm xuyên biến thể mà vẫn bảo toàn `original_text`.
3. Tách từ lai (`tokenizeHybrid`): tạo token tiếng Việt không dấu + CJK unigrams & CJK bigrams (không dùng tokenizer tiếng Anh mặc định cho Hán văn).
4. Từ điển thuật ngữ Việt – Hán Việt – Giản/Phồn thể (`VI_ZH_TERMINOLOGY_DICTIONARY`) mở rộng truy vấn tự động theo tên bộ sách, tác giả nổi tiếng, khái niệm triết lý, thi ca và ngũ thuật.

