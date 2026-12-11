# KNOWN ISSUES & BLOCKERS

## Active Blockers / Missing External Inputs
1. **Thiếu tài liệu tham khảo người dùng nhắc trong Section 04**:
   - "Ba ảnh giao diện website tham khảo" và "Hai tài liệu văn bản chứa nội dung luận giải lá số mẫu" chưa có trong workspace.
   - *Ảnh hưởng*: Thiết kế hiện bám sát đặc tả chi tiết của Master Prompt V2 (Sections 07–18). Nếu người dùng cung cấp sau, sẽ đối chiếu và bổ sung.
2. **Thiếu `qwen3-embedding:0.6b` trên Ollama local**:
   - `data/rag/manifest.json` hiện có `hasVectors: false` (`dimensions: 0`). RAG đang hoạt động ở chế độ **Cross-lingual Lexical BM25** (1102 chunks).
   - *Khắc phục*: Người dùng có thể chạy `ollama pull qwen3-embedding:0.6b && npm run ingest` khi muốn bật dense vector hybrid search.
3. **Chưa có corpus cổ thư Tử Vi & Bát Tự gốc trong `data_sources/`**:
   - `data_sources/chinese-poetry/` chỉ chứa Tứ Thư, Kinh Thi, Sở Từ, Mông Học, Cổ Văn Quan Chỉ, U Mộng Ảnh.
   - *Ảnh hưởng*: Không được tự bịa nguyên văn cổ thư Tử Vi/Bát Tự. Ở Phase 05, cần xây dựng Rule Registry & Passage metadata với các quy tắc đã xác minh và ghi rõ nguồn/phạm vi, đồng thời hỗ trợ ingest cổ thư có bản quyền hợp lệ khi có.
4. **Agent Skills chưa cài đầy đủ**:
   - Đã có sẵn `ui-ux-pro-max` trong `_ui_references/ui-ux-pro-max-skill/.claude/skills/ui-ux-pro-max/SKILL.md`.
   - Anthropic Skills, Vercel Agent Skills, Superpowers chưa có trong workspace/global.

## Environment & Tooling Quirks
1. **PowerShell Execution Policy trên Windows**: `npm` (`npm.ps1`) bị chặn; luôn dùng `npm.cmd` khi chạy lệnh trong PowerShell.
2. **Chrome DevTools MCP**: Báo lỗi `ENOENT DevToolsActivePort` vì Chrome người dùng chưa bật remote debugging (`chrome://inspect/#remote-debugging`). Dùng fallback `chrome.exe --headless=new --screenshot=...` để chụp kiểm chứng UI tự động.
3. **Git branch creation trong sandbox**: Cần `BypassSandbox: true` khi tạo/sửa file trong `.git/refs/heads/`.
4. **Encoding lưu ý**: `src/types/rag.ts` dòng 71 có chuỗi mojibake `'Má»™c' | 'Thá»§y' | 'Há» a' | 'Thá»•'` (cần kiểm tra và sửa an toàn không làm vỡ type Lục Hào).


---

## V4 RAG Known Constraints & Honest Gaps (2026-12-10)
1. **Local Sparse-Checkout Scope (`data_sources/chinese-poetry`)**: Bản clone cục bộ chỉ materialize 6 thư mục (20 tệp JSON — đã nạp 100%). 8 bộ Tier 3 upstream (`全唐诗`, `御定全唐詩`, `宋词`, `五代诗词`, `元曲`, `曹操诗集`, `纳兰性德`, `水墨唐诗`) chưa tồn tại trên đĩa cục bộ; không tự ý `git pull` để bảo toàn snapshot. Parser `tier3_generic_poetry_array` đã đăng ký sẵn.
2. **Dense Vector Embeddings (`pendingEmbeddingChunks = 3,048`)**: Ollama cục bộ chưa cài `qwen3-embedding:0.6b` (`hasVectors: false`). Hệ thống chạy 100% Lexical BM25 + Exact Match + RRF (Recall@10 = 93.33%, P50 = 3.61ms) và lưu sẵn `data/rag/pending_embeddings.json` để resume khi người dùng chạy `ollama pull qwen3-embedding:0.6b && node scripts/rag-cli.mjs ingest --all --embed`.
3. **Knowledge Gap Cổ Thư Chuyên Ngành**: `chinese-poetry` không chứa nguyên bản *Tử Vi Đẩu Số Toàn Thư*, *Uyên Hải Tử Bình*, *Mai Hoa Dịch Số*, *Kỳ Môn Độn Giáp*; toàn bộ nguồn trong `chinese-poetry` được gắn vai trò `DOCTRINAL_SOURCE` / `CULTURAL_CONTEXT` / `ILLUSTRATIVE_REFERENCE` (tuyệt đối không gán `DIRECT_RULE_SOURCE`).
4. **Local Ollama `/api/rag/explain` HTTP 500 tại thời điểm probe**: Endpoint `/api/rag/explain` xử lý lỗi trung thực (trả `502` thông báo lỗi Ollama cục bộ, không tạo bản dịch giả); cần kiểm tra RAM/VRAM hoặc khởi động lại Ollama service trên máy host nếu gặp HTTP 500 khi gọi `qwen3:4b`.


---

## V4.1 Updated Status & Remaining Honest Pending Items (2026-12-10)
1. **[RESOLVED]** Ollama HTTP 500 trên `/api/rag/explain`: Đã xác định chính xác từ `server-1.log` (`stream:false` gây hủy kết nối chờ header sau >30s + `think:false` rò suy luận + lỗi `out.content` thay vì `contentDelta`). Đã khắc phục và xác minh **6/6 HTTP 200 live** trên `qwen3:4b`.
2. **[RESOLVED]** `qwen3-embedding:0.6b` & Dense Retrieval: Đã kéo thành công (`ac6da0dfba84`, `1024d`), embed 100% Tier 1 + Tier 2 + Chu Dịch (`3,041` chunks đang hoạt động song song với BM25 qua RRF).
3. **[OPEN — PENDING BY ARCHITECTURE]** Batch C (`全唐诗` 633 JSON + `御定全唐詩` 900 JSON): Theo `docs/ADR_011_LARGE_SCALE_RAG_STORAGE.md`, `36,443` chunks in-memory đã dùng `1.23 GB` RSS (`4.28s` startup); mở rộng thêm >300,000 bài Đường–Tống thi vào V8 RAM trên máy 16 GB sẽ gây nguy cơ OOM. Cần chuyển tầng lưu trữ sang Stage 2 **SQLite FTS5 (`node:sqlite`)** trước khi checkout Batch C.
4. **[OPEN — PENDING QUEUE]** `33,402` chunks Tier 3 (`宋词`, `元曲`, `五代诗词`, `曹操诗集`, `水墨唐诗`, `纳兰性德`) đã đạt 100% Lexical BM25 và đang nằm sẵn trong `data/rag/pending_embeddings.json` (chạy `node scripts/rag-cli.mjs ingest --all --embed --batch-size 32` mất ~12–15 phút trên RTX 4060 để embed tiếp).
5. **[OPEN — PENDING LICENSE APPROVAL]** 15 nguồn cổ thư chuyên ngành huyền học (`docs/SPECIALIZED_KNOWLEDGE_GAP.md`) giữ trạng thái `PENDING_LICENSE_VERIFICATION` / `EXCLUDED_COPYRIGHT`, chờ người dùng phê duyệt trước khi tải từ Wikisource API.
6. **[OBSERVED IN CASE 6]** Trên `qwen3:4b`, prompt Lục Hào (`api/ai/interpret.ts`) chứa chỉ dẫn nhắc tới `<think>` khiến một số lần sinh còn lặp lại lời nhắc tiếng Anh ở đầu đoạn — cần tinh chỉnh câu chữ trong `src/lib/ai/ichingPrompt.ts` ở bước tiếp theo.
