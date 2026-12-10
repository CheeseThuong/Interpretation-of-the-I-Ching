# DEPLOYMENT READINESS CHECKLIST — CHU DỊCH THƯ VIỆN V3

- **Ngày kiểm định**: 2026-12-09
- **Git branch**: `feature/chu-dich-advanced-natal-chart` (tách từ `main` @ `5ca8fae`; chưa tự ý commit/push/deploy theo quy tắc an toàn).
- **Trạng thái tổng thể**: **READY FOR REVIEW & MANUAL DEPLOY**

---

## 1. Chất lượng mã nguồn & Kiểm thử tự động
- **Unit & Integration Tests (`npm.cmd run test:run`)**: **PASS — 12/12 files, 63/63 tests** (579ms):
  - Feature flag Tarot ON/OFF (`features.test.ts` + `apiHandlers.test.ts`)
  - Shared Calendar Engine: năm nhuận, tháng nhuận 1900–2100, Tiết khí, Lập Xuân vs Tết, giờ Tý, DST, True Solar Time đổi ngày, múi giờ lịch sử VN trước 1975 vĩ tuyến 17 (`calendar.test.ts` + `v3Engines.test.ts`)
  - Tử Vi Engine `nam_phai_vn_v1`: 14 chính tinh, 12/12 Tam phương tứ chính, Tứ Hóa, Tuần/Triệt, bất biến bản mệnh (`ziwei.test.ts`)
  - Advanced Report 12 cung A–M, Cung Thân, 4+4 trục, 12 chương × 4 tầng & Consistency Validator (`interpretation.test.ts`)
  - Temporal Engine: Đại Hạn, Tiểu Hạn, Lưu Niên, Lưu Nguyệt 12 tháng + tháng nhuận, Historical Review 3 năm, Khảo Giờ Sinh (`temporal.test.ts`)
  - Bát Tự 4 trụ tiết khí, Tàng Can, Thập Thần, Đắc Lệnh/Đắc Địa/Đắc Thế, 8 Đại Vận & Hội luận Tử Vi × Bát Tự (`bazi.test.ts`)
  - Canonical ChartIR, Hợp Bàn 3 chế độ (Phi Hóa 2 chiều `A→B`/`B→A`), Trạch Nhật Thập Nhị Kiến Trừ & Giờ Hoàng Đạo (`v3Engines.test.ts`)
  - Mai Hoa Dịch Số & Thời Gia Kỳ Môn Độn Giáp – Chuyển Bàn (`meihua.test.ts`, `qimen.test.ts`)
  - Kinh Dịch Lục Hào & Chu Hy rules (`hexagram.test.ts`, `thinkParser.test.ts`, `apiHandlers.test.ts` — bảo toàn 100%, zero regression)
- **Typecheck (`npm.cmd run typecheck`)**: **PASS (0 errors)**
- **Lint (`npm.cmd run lint`)**: **PASS (0 errors, 0 warnings)**
- **Production Build (`npm.cmd run build`)**: **PASS (2.03s)** — code-splitting sạch (`ZiWeiWorkspacePage` 59 kB gzip, `KinhDichPage` 26.5 kB gzip, `DivinationExpansionPage` 7.5 kB gzip).

## 2. Bảo mật, Giấy phép & Quyền riêng tư
- **Secret Scan**: `0` API keys/secrets bị lộ trong `src/`, `api/`, `dist/assets/*.js`.
- **SSRF & API Keys**: `OLLAMA_BASE_URL` và `GROQ_API_KEY` chỉ đọc ở biến môi trường server, không gửi xuống client và không cho người dùng truyền URL tùy ý.
- **License Clean-Room MIT**: Không có bất kỳ dependency `AGPL-3.0` (`sovana-mcp`) hay mã nguồn copy từ `vanmenh-tuvi.vercel.app` trong `package.json` hay `src/`.
- **Tarot Isolation**: `FEATURE_TAROT_ENABLED=false` mặc định; ẩn khỏi UI/nav/gallery/journal, chặn `?tab=tarot` và trả `403` tại `POST /api/read-tarot` trong khi bảo toàn toàn bộ mã nguồn/dataset Tarot.
- **Dữ liệu người dùng**: Hồ sơ mệnh chủ, phản hồi đối chiếu quá khứ và cache báo cáo lưu cục bộ trên `localStorage` của người dùng.

## 3. Cấu hình Biến môi trường khi Deploy
Sao chép từ `.env.example`:
- `FEATURE_TAROT_ENABLED=false` & `VITE_FEATURE_TAROT_ENABLED=false`
- `OLLAMA_BASE_URL` (trỏ tới Ollama local hoặc tunnel Qwen)
- `OLLAMA_CHAT_MODEL=qwen3:8b` (hoặc `qwen3:4b` / `qwen3.8:27b` tùy hạ tầng VRAM)
- `OLLAMA_EMBED_MODEL=qwen3-embedding:0.6b` *(tùy chọn: chạy `ollama pull qwen3-embedding:0.6b && npm run ingest` để bật Dense Vector Hybrid RAG)*

## 4. Các mục tùy chọn mở rộng về sau (Không chặn release)
- Ingest thêm kho cổ thư Tử Vi & Bát Tự gốc có giấy phép công khai vào `data/rag/` (`P05-02`).
- Cắm thêm trường phái Tử Vi Toàn Thư / Bắc Phái Phi Tinh qua `ZiWeiEngineAdapter` (đã chuẩn bị sẵn interface & Canonical ChartIR).
- Chuyển lưu trữ hồ sơ từ `localStorage` sang PostgreSQL/Supabase nếu bổ sung tài khoản đăng nhập.

