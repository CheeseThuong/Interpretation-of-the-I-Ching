# Chu Dịch Thư Viện · Kinh Dịch AI & Cổ Thư RAG

Ứng dụng web tra cứu **Lục Hào Chu Dịch (64 quẻ · 384 hào)**, đối chiếu kho điển tịch Á Đông chọn lọc (**Tứ Thư · Kinh Thi · Sở Từ · Mông Học · U Mộng Ảnh**) và luận giải trực tiếp qua mô hình ngôn ngữ **Qwen chạy cục bộ trên Ollama** với giao diện **Thủy Mặc Hiện Đại (Modern Neo-Oriental / Zen-Tech)**.

> ⚠️ **Lưu ý văn hóa & trách nhiệm**: Đây là không gian tra cứu triết học cổ điển, chiêm nghiệm nhân sinh và hỗ trợ phản tư khi ra quyết định. Không mê tín hóa và không thay thế tư vấn chuyên môn về y tế, pháp lý hay tài chính.

---

## Điểm Nổi Bật Kiến Trúc

1. **Kho Dữ Liệu Kép (`iching_core` + `classical_reference`)**:
   - **64/64 Quẻ Chu Dịch cốt lõi** (`src/data/iching64.ts`, `src/data/hexagramsFull.ts`): Đầy đủ tên Hán tự, Bính âm, ký hiệu Unicode (`䷀`–`䷿`), nguyên văn **Quái từ (Thoán từ)**, **Đại Tượng truyện**, **384 Hào từ** kèm bảng tính **Bát Cung, Thế/Ứng, Nạp Giáp Can Chi, Lục Thân, Lục Thú**.
   - **Tuyển chọn tinh hoa từ `chinese-poetry`**: Chỉ nạp các bộ sách triết lý, đạo đức và điển tích cao (*Đại Học*, *Trung Dung*, *Luận Ngữ*, *Mạnh Tử*, *Kinh Thi*, *Sở Từ*, *Tăng Quảng Hiền Văn*, *Chu Tử Gia Huấn*, *Ấu Học Quỳnh Lâm*, *Cổ Văn Quan Chỉ*, *U Mộng Ảnh*) — loại bỏ hàng trăm nghìn bài thơ Đường/Tống gây nhiễu ngữ cảnh.
2. **Cross-Lingual Hybrid RAG (Trung – Việt)**:
   - Ánh xạ khái niệm song ngữ Việt ↔ Hán (*âm dương, ngũ hành, đạo đức, thời vận, nhân sự, công danh, gia đạo, tài lộc, ẩn nhẫn*) kết hợp **Dense Vector Cosine Similarity** (`Ollama /api/embed`) và **Lexical Fallback**.
   - Chỉ mục nhị phân siêu nhẹ (`data/rag/corpus.json` + `data/rag/vectors.bin`), không cần cài đặt C++/Docker phức tạp.
3. **Ollama Streaming & Qwen3 Reasoning (`<think>`)**:
   - Luồng SSE (`POST /api/ai/interpret`) trả tức thì thẻ trích dẫn cổ thư RAG, tách riêng luồng suy luận nội tâm `<think>...</think>` của dòng model Qwen3 thành khối đóng/mở gọn gàng và render Markdown thời gian thực.
   - Cơ chế **Resilience**: Nếu Ollama đang tắt hoặc chưa tải model, phần tra cứu 64 quẻ, 6 hào và bảng Lục Hào vẫn hoạt động độc lập 100% kèm hướng dẫn 1 dòng để bật AI.
4. **Giao Diện Thủy Mặc Hiện Đại (Light & Dark Mode — `DESIGN.md`)**:
   - **Light Mode (Giấy Tuyên Chỉ `#F8F5EE`, Mực Tàu `#1C1917`)** & **Dark Mode (Huyền Mặc `#0E1014`, Chữ Ngà `#E7E5E4`)**, nhấn **Đỏ Chu Sa (`#B91C1C`)** cho Hào Động / ấn triện và **Vàng Đồng Cổ (`#C29B56`)** cho đường viền tinh tế.
   - Tư liệu hình ảnh 100% thực tế thuộc phạm vi Công cộng (Public Domain / CC0) tại `public/images/demo/` với ghi nhận nguồn đầy đủ trong [CREDITS.md](./public/images/CREDITS.md).
   - Code-splitting (`React.lazy`), ghi nhớ thành phần (`React.memo`), và gộp cập nhật token theo `requestAnimationFrame` mượt 60fps.

---

## Cấu Trúc Thư Mục Chính

```text
kinh_dich/
├── api/
│   ├── ai/
│   │   ├── health.ts            # GET /api/ai/health (Trạng thái Ollama, danh sách model, RAG status)
│   │   └── interpret.ts         # POST /api/ai/interpret (Hybrid RAG + Ollama SSE Streaming + <think> parser)
│   ├── read-hexagram.ts         # Legacy endpoint
│   └── read-tarot.ts            # Endpoint luận bài Tarot
├── data/
│   └── rag/                     # Kho tri thức đã chuẩn hóa (corpus.json, manifest.json, vectors.bin)
├── data_sources/
│   └── chinese-poetry/          # Kho cổ văn gốc clone tạm (đã loại trừ trong .gitignore)
├── scripts/
│   └── ingest-rag.mjs           # CLI ETL nạp dữ liệu Kinh Dịch + chinese-poetry & tạo vector index
└── src/
    ├── components/
    │   ├── iching/              # Bộ UI Thủy Mặc: HexagramClassicalPanel, OllamaStatusBar,
    │   │                        # ThinkingAccordion, MarkdownRenderer, ClassicalCitationsPanel
    │   ├── ui/
    │   │   └── HexagramSvg.tsx  # Trực quan hóa 6 hào bằng SVG sắc nét (○ / × Hào Động Đỏ Chu Sa)
    │   ├── Header.tsx           # Thanh điều hướng + chuyển đổi Tuyên Chỉ / Huyền Mặc
    │   └── KinhDichPage.tsx     # Không gian Lập Quẻ & Luận Giải 2 cột (Desktop) / xếp dọc (Mobile)
    ├── data/
    │   ├── iching64.ts          # Điển tịch đầy đủ 64 quẻ Chu Dịch (Hán - Việt)
    │   ├── hexagramsFull.ts     # Hợp nhất dữ liệu chi tiết 64 quẻ & 384 hào
    │   └── hexagrams.ts         # Cấu trúc nhị phân, Bát Cung, Nạp Giáp
    └── lib/
        ├── ai/
        │   ├── ichingPrompt.ts  # System Prompt 4 phần & chống bịa trích dẫn cổ văn
        │   └── thinkParser.ts   # Streaming parser tách thẻ <think>...</think>
        └── rag/
            ├── concepts.ts      # Từ điển ánh xạ khái niệm Việt ↔ Cổ văn Hán tự
            └── retriever.ts     # Hybrid Vector + Lexical RAG Retriever
```

---

## Hướng Dẫn Cài Đặt & Vận Hành

### 1. Yêu cầu hệ thống
- **Node.js** >= 20 (khuyến nghị Node 22/24)
- **Ollama** cài đặt tại máy local: [https://ollama.com/download](https://ollama.com/download)

### 2. Cài đặt thư viện dự án
```bash
npm install
```

### 3. Khởi chạy Ollama & Tải mô hình Qwen
Mở terminal và kéo mô hình hội thoại cùng mô hình tạo vector:
```bash
# Khởi động Ollama server (nếu chưa chạy nền)
ollama serve

# Tải mô hình luận giải tiếng Việt / chữ Hán (mặc định)
ollama pull qwen3:8b

# Tải mô hình tạo vector đa ngôn ngữ nhẹ (khuyến nghị)
ollama pull qwen3-embedding:0.6b
```

Tạo file `.env.local` (hoặc sao chép từ `.env.example`):
```env
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_CHAT_MODEL=qwen3:8b
OLLAMA_EMBED_MODEL=qwen3-embedding:0.6b
OLLAMA_NUM_CTX=8192
OLLAMA_KEEP_ALIVE=15m
```

### 4. Tải dữ liệu cổ văn `chinese-poetry` & Chạy Pipeline ETL (RAG)
Để tránh tải toàn bộ hàng trăm MB thơ Đường/Tống không cần thiết, sử dụng sparse checkout gọn nhẹ:
```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/chinese-poetry/chinese-poetry data_sources/chinese-poetry
git -C data_sources/chinese-poetry sparse-checkout set 四书五经 论语 诗经 楚辞 蒙学 幽梦影
```

Chạy script chuẩn hóa dữ liệu và đánh chỉ mục vector:
```bash
# Chạy thử nhanh với 100 hoặc 200 đoạn (khuyến nghị để kiểm tra nhanh)
npm run ingest -- --limit 100

# Hoặc nạp toàn bộ kho tri thức chọn lọc (64 quẻ + cổ thư)
npm run ingest

# Kiểm thử truy vấn RAG trực tiếp trên CLI
npm run ingest -- --query "Tôi có nên chuyển công việc mới lúc này không?"
```
> *Lưu ý*: Nếu máy chưa tải `qwen3-embedding:0.6b`, script `ingest` sẽ tự động dùng mô hình Qwen sẵn có trên Ollama hoặc lưu `corpus.json` để hoạt động ở chế độ Lexical RAG mà không gây lỗi.

### 5. Khởi chạy ứng dụng
```bash
npm run dev
```
Mở trình duyệt tại `http://localhost:5173`.

---

## Kiểm Thử & Chất Lượng Mã Nguồn

```bash
# Kiểm tra kiểu TypeScript nghiêm ngặt (Frontend + Vite/API Node)
npm run typecheck

# Kiểm tra chuẩn ESLint
npm run lint

# Chạy bộ Unit Tests (Vitest)
npm run test:run

# Build bản Production
npm run build
```

---

## Bản Quyền & Tư Liệu
- Bản văn gốc Kinh Dịch và kho cổ tịch từ [chinese-poetry](https://github.com/chinese-poetry/chinese-poetry) thuộc phạm vi di sản công cộng / giấy phép MIT.
- Hình ảnh cổ họa & tư liệu bảo tàng tại `public/images/demo/`: xem chi tiết tác giả và giấy phép Public Domain / CC0 tại [public/images/CREDITS.md](./public/images/CREDITS.md).
- Mã nguồn ứng dụng: MIT License.
