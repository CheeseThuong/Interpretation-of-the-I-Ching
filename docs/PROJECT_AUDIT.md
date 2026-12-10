# PROJECT AUDIT & BASELINE (PHASE 00)

- **Ngày kiểm toán**: 2026-12-09
- **Git branch ban đầu**: `main` @ `5ca8fae` (clean working tree)
- **Feature branch đã tạo**: `feature/chu-dich-advanced-natal-chart`

## 1. Tech Stack & Kiến trúc hiện có
- **Frontend**: React `19.2.6`, TypeScript `~6.0.2`, Vite `8.0.12`, Tailwind CSS `v4.3.3` (`@tailwindcss/vite`), `shadcn` (`@base-ui/react`), `lucide-react`.
- **Testing & Lint**: Vitest `4.1.6`, ESLint `10.3.0`, TypeScript `tsc -b`.
- **Backend / API**: Vercel-compatible Node HTTP handlers trong `api/` được mount trực tiếp qua Vite dev middleware trong `vite.config.ts`:
  - `GET /api/ai/health` (`api/ai/health.ts`)
  - `POST /api/ai/interpret` (`api/ai/interpret.ts`) — SSE streaming + Hybrid RAG + 3-tier fallback (`local-ollama` -> `cloud-ai` Groq -> `algorithmic-rag`)
  - `POST /api/read-hexagram` (`api/read-hexagram.ts`) — legacy
  - `POST /api/read-tarot` (`api/read-tarot.ts`) — Tarot endpoint
- **Routing**: URL query string (`?tab=home|kinhdich|tarot|journal&mode=casting|manual|ai-reading`) quản lý trong `src/App.tsx` + `window.history.pushState`. Không dùng React Router.
- **State & Storage**: React `useState` / hooks + `localStorage` (`src/lib/memory/localReadingMemory.ts`, `src/lib/memory/userProfile.ts`). Chưa có database server (PostgreSQL/SQLite).

## 2. Đánh giá các Module hiện có
| Module | Trạng thái | Ghi chú kỹ thuật |
|---|---|---|
| **Kinh Dịch Lục Hào** | Hoạt động hoàn chỉnh | `KinhDichPage.tsx`, `src/utils/hexagram.ts`, `src/utils/ichingDeterministic.ts`, `src/data/iching64.ts` (64 quẻ, 384 hào). Bảo toàn 100%. |
| **Calendar Engine** | Sơ khai (chỉ Can Chi gần đúng) | `src/utils/lunarCalendar.ts` có JDN + Can Chi ngày/giờ + bảng Tiết khí xấp xỉ theo ngày dương lịch cố định. **Chưa có** chuyển đổi Âm lịch, tháng nhuận, kinh độ Mặt Trời, IANA timezone, True Solar Time. |
| **Tử Vi** | Dữ liệu tĩnh placeholder | `src/data/tuvi.ts` chỉ có danh sách tĩnh 14 chính tinh và 12 cung (có `TODO`). Chưa có calculation engine. |
| **Bát Tự** | Mock data | `src/data/battu.ts` chỉ có `MOCK_BAT_TU_CHART` với ghi chú `[MOCK DATA]`. Chưa có calculation engine. |
| **Tarot** | Đang bật công khai | Xuất hiện ở `App.tsx`, `Header.tsx`, `GallerySection.tsx` (`src/data/shared.ts`), `JournalSection.tsx`, `TarotSection.tsx`, `DecisionSection.tsx`, `api/read-tarot.ts`, `src/lib/ai/contextBundle.ts`. Cần ẩn hoàn toàn qua feature flag `FEATURE_TAROT_ENABLED=false` mà không xóa code. |
| **Journal** | Hoạt động (localStorage) | `JournalSection.tsx` lưu kết quả Chu Dịch & Tarot. Cần lọc Tarot khi flag OFF và nâng cấp lưu hồ sơ/lá số Tử Vi. |
| **Design System** | Thủy Mặc v1 (`DESIGN.md`) | Light (`#F8F5EE`) & Dark (`#0E1014`), font `Noto Serif`, `Be Vietnam Pro`, `Noto Serif SC`. Cần cập nhật bổ sung token Ngọc Bích (`#345B50`), Giấy Cổ (`#F4F1E8`), Mực Đen (`#202E29`), Vàng Cổ (`#A1854D`), Chu Sa (`#9C382E`). |

## 3. Qwen AI & RAG Baseline
- **Ollama Local (`http://127.0.0.1:11434`)**: **ONLINE** (đã xác minh trực tiếp bằng `GET /api/tags`).
  - Models đang có sẵn trên máy:
    - `qwen3:4b` (4.0B, Q4_K_M, thinking)
    - `qwen3:8b` (8.2B, Q4_K_M, thinking) — mặc định trong `.env.example`
    - `qwen3.8:27b` (27.3B, Q4_K_M, vision/thinking)
  - **Lưu ý**: Chưa tải model embedding `qwen3-embedding:0.6b` trên Ollama.
- **RAG Corpus (`data/rag/`)**:
  - `manifest.json`: `chunkCount = 1102` (`iching_core`: 448, `classical_reference`: 654), `hasVectors: false`, `dimensions: 0`.
  - Hiện chạy **Cross-lingual Lexical BM25** trên 12 bộ sách: Chu Dịch (448), Đại Học (16), Trung Dung (39), Luận Ngữ (84), Mạnh Tử (157), Kinh Thi (120), Sở Từ (61), Tăng Quảng Hiền Văn (43), Chu Tử Gia Huấn (3), Ấu Học Quỳnh Lâm (32), U Mộng Ảnh (19), Cổ Văn Quan Chỉ (80).
  - **Chưa có** corpus riêng cho `ziwei` và `bazi` (cần xây dựng theo nguồn xác minh ở Phase 05/09).
- **Cloud fallback**: `.env.local` có cấu hình `GROQ_API_KEY` (đã redacted, độ dài 56 ký tự).

## 4. Agent Skills Inventory
- Đã tìm thấy và đọc `SKILL.md` của **UI/UX Pro Max** tại `_ui_references/ui-ux-pro-max-skill/.claude/skills/ui-ux-pro-max/SKILL.md` (kèm các skill con: `design`, `design-system`, `ui-styling`, `brand`, `banner-design`, `slides`).
- **Áp dụng thực tế từ UI/UX Pro Max**:
  - Priority 1 Accessibility (Contrast >= 4.5:1, aria-labels, keyboard nav, focus rings).
  - Priority 2 Touch & Interaction (min 44×44px target, loading feedback).
  - Priority 5 Layout & Responsive (mobile-first, no horizontal scroll ở 375px–1920px).
  - Priority 8 Forms & Feedback (visible labels, inline validation, progressive disclosure).
  - Priority 10 Charts & Data (không chỉ dùng màu sắc để phân biệt nhóm sao/trạng thái).
- Các repo skills khác (Anthropic Skills, Vercel Agent Skills, Superpowers) **chưa được cài** trong `.agents/skills/`, `.agent/skills/` hay thư mục global của máy; ghi nhận trung thực, không tuyên bố đã dùng nếu chưa đọc `SKILL.md`.

## 5. Tài liệu tham khảo (Reference Materials)
- Trong workspace hiện có `_ui_references/` (awesome-design-md, magicui, react-bits, shadcn-ui, ui-ux-pro-max-skill) và `data_sources/chinese-poetry/`.
- **Ghi nhận thiếu dữ liệu**: "Ba ảnh giao diện website tham khảo" và "Hai tài liệu văn bản chứa nội dung luận giải lá số mẫu" được nhắc trong Section 04 của Master Prompt **không tồn tại trong repository** tại thời điểm kiểm toán. Thiết kế sẽ dựa theo đặc tả chi tiết của Master Prompt V2 (Sections 07–18) và có thể tinh chỉnh thêm nếu người dùng cung cấp file.

## 6. Kết quả chạy Baseline
- `npm.cmd run test:run`: **PASSED** — 3 test files, 27/27 tests passed (`thinkParser.test.ts` 5, `hexagram.test.ts` 16, `apiHandlers.test.ts` 6).
- `npm.cmd run build`: **PASSED** (`tsc -b && vite build`, 1.55s).
- `npm.cmd run lint`: **PASSED** (0 errors, 0 warnings).
- Dev server: `http://localhost:5173/` chạy ổn định (Vite 8.0.13).
- Baseline screenshots đã chụp bằng headless Chrome tại artifact folder `screenshots/baseline/`:
  - `home-1440.png`, `home-390.png`, `kinhdich-1440.png`, `tarot-1440.png`, `journal-1440.png`.
  - Xác nhận Tarot đang hiển thị trên thanh nav (`Header.tsx`) và thẻ "Chiêm Tinh & Trải Bài Tarot" trên Homepage (`GallerySection.tsx`).
