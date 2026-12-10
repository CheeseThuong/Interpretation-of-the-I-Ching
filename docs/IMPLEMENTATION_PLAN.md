# IMPLEMENTATION PLAN — Chu Dịch Thư Viện V2

Kế hoạch triển khai theo thứ tự phụ thuộc (Dependency-driven), ưu tiên hoàn thành **Vertical Slice thực tế của Tử Vi + Qwen + RAG** (Phases 00 → 06) trước khi mở rộng sang báo cáo 12 cung/8 chương, vận hạn, Bát Tự và các bộ môn còn lại.

## PHASE 00 — Audit, Baseline & Persistent Context
- **Mục tiêu**: Kiểm toán codebase, kiểm tra Qwen/RAG, tạo feature branch, chụp baseline UI, thiết lập tài liệu Persistent Context (`MASTER_SPECIFICATION`, `PROJECT_AUDIT`, `IMPLEMENTATION_PLAN`, `ARCHITECTURE_DECISIONS`, `PROGRESS_TRACKER`, `SESSION_HANDOFF`, `KNOWN_ISSUES`, `TEST_REPORT`).
- **Acceptance Criteria**: Build/lint/test baseline pass; Ollama Qwen xác minh live; tài liệu `docs/` đầy đủ.

## PHASE 01 — UI/UX System, Navigation Shell & Tarot Feature Flag
- **Mục tiêu**:
  1. Triển khai `src/config/features.ts` (`FEATURE_TAROT_ENABLED` mặc định `false`, hỗ trợ override cho test).
  2. Ẩn Tarot khỏi `Header`, `App` (redirect/block `?tab=tarot`), `GallerySection` (`shared.ts`), `JournalSection`, và `api/read-tarot.ts` (trả `403` khi flag OFF). Không xóa bất kỳ file Tarot nào.
  3. Cập nhật Design Tokens (`#F4F1E8`, `#202E29`, `#345B50`, `#A1854D`, `#9C382E`) trong `src/styles/index.css` (Light Giấy Cổ + Dark Huyền Mặc) và cập nhật `Header` / App Shell theo IA mới (Thư Phòng, Mệnh Lý, Chiêm Nghiệm, Nghiên Cứu, Hệ Thống) có collapsible sidebar trên desktop & drawer trên mobile, font size control.
  4. Tạo trang **Lập Lá Số Mới** (form đầy đủ 8.1–8.8) và khung **Natal Chart Studio Workspace** (4×4 grid + Inspector Panel).
  5. Unit test cho Tarot flag cả ON và OFF (UI helper + API handler).
- **Acceptance Criteria**: Tarot biến mất hoàn toàn khi OFF, hoạt động lại khi ON; Kinh Dịch Lục Hào không regression; build/lint/test pass; responsive 390px & 1440px sạch.

## PHASE 02 — Shared Calendar Engine & Birth Profile
- **Mục tiêu**:
  1. Hoàn thiện `src/lib/calendar/`:
     - `astronomy.ts`: JDN, New Moon (Meeus/Hồ Ngọc Đức), ΔT, apparent solar longitude, 24 solar terms, Equation of Time.
     - `lunar.ts`: Chuyển đổi hai chiều Dương lịch ↔ Âm lịch có tháng nhuận (1900–2100), kiểm tra hợp lệ.
     - `solarTime.ts`: Nơi sinh (danh mục tỉnh/thành VN + thành phố quốc tế + nhập tọa độ thủ công), IANA timezone & historical UTC offset (qua `Intl.DateTimeFormat`), True Solar Time, cảnh báo lệch canh giờ / đổi ngày.
     - `sexagenary.ts`: Can Chi năm/tháng/ngày/giờ tách biệt quy ước Tử Vi (Âm lịch) và Bát Tự (Tiết khí / Lập Xuân), quy tắc giờ Tý, ngày Sóc/Vọng.
     - `birthTimeCandidates.ts`: Chế độ 1 (chính xác), Chế độ 2 (khoảng buổi -> tập canh giờ), Chế độ 3 (không nhớ giờ -> 12 canh giờ).
  2. Lưu trữ hồ sơ mệnh chủ (`src/lib/memory/birthProfiles.ts` qua `localStorage`, sẵn sàng schema cho DB).
  3. Kết nối trực tiếp vào Form Lập Lá Số (preview hai chiều Âm/Dương, Can Chi, True Solar Time diff).
  4. TDD unit tests: năm nhuận, tháng nhuận, giờ Tý 23:00–00:59, giao Lập Xuân, True Solar Time đổi ngày, DST, input lỗi.
- **Acceptance Criteria**: Toàn bộ calendar tests pass, preview form cập nhật real-time chính xác.

## PHASE 03 — Tử Vi Deterministic Calculation Engine (`nam_phai_vn_v1`)
- **Mục tiêu**:
  1. Thiết kế `src/lib/ziwei/` hoàn toàn thuần TypeScript, không phụ thuộc LLM:
     - `types.ts` & `ruleProfile.ts`: Metadata trường phái `nam_phai_vn_v1`, phiên bản, quy ước, giới hạn.
     - `constants.ts`: Bảng Nạp Âm 60 Hoa Giáp, Ngũ Hành Cục (Ngũ Hổ Độn + Nạp Âm cung Mệnh), bảng Miếu/Vượng/Đắc/Bình/Hãm 14 chính tinh & phụ tinh chính theo Nam Phái, bảng Tứ Hóa 10 Can, Mệnh Chủ / Thân Chủ.
     - `stars.ts`: An Mệnh, An Thân, 12 cung, 14 chính tinh (vòng Tử Vi + vòng Thiên Phủ), Tả Hữu, Xương Khúc, Khôi Việt, Lộc Tồn, Thiên Mã, Kình Đà, Hỏa Linh, Không Kiếp, vòng Thái Tuế, vòng Bác Sĩ, vòng Tràng Sinh, các phụ tinh xác minh khác.
     - `tuanTriet.ts`: Tuần Trung Không Vong, Triệt Lộ Không Vong, đánh dấu Vô Chính Diệu & đối cung.
     - `engine.ts`: Hàm `calculateZiWeiChart(input)` deterministic + `calculationTrace` cho từng bước.
  2. Golden test cases độc lập xác minh An Mệnh, An Thân, Cục, 14 chính tinh, Tứ Hóa, Tuần Triệt, Vô Chính Diệu.
- **Acceptance Criteria**: 100% golden tests pass; cùng input + profile luôn cho cùng output.

## PHASE 04 — Interactive Natal Chart Studio & Chart Reasoning Engine
- **Mục tiêu**:
  1. `src/lib/ziwei/relationships.ts`: Tính Tam phương tứ chính, Nhị hợp, Giáp cung từ vị trí Địa Chi thực tế; xây dựng Knowledge Graph (`nodes`, `edges`) và `PalaceSubgraph`.
  2. `src/lib/ziwei/claims.ts`: Claim & Evidence schema + Conflict detection.
  3. `src/components/ziwei/NatalChartGrid.tsx`: Lưới 4×4 tương tác (12 cung + 4 ô trung tâm Mệnh chủ), phân nhóm sao rõ ràng (không chỉ dựa vào màu), SVG overlay đường liên kết Tam hợp / Xung chiếu / Nhị hợp / Giáp cung (bật/tắt được), toolbar điều khiển hiển thị.
  4. `src/components/ziwei/PalaceInspector.tsx`: Hiển thị chi tiết cung chọn, sao tọa thủ, tam hợp, xung chiếu, quan hệ bổ sung, nút "Luận giải cung này bằng Qwen".
- **Acceptance Criteria**: Click bất kỳ cung nào trong 12 cung đều highlight đúng Tam hợp/Xung chiếu (verified bằng unit test 12/12 cung + browser test).

## PHASE 05 — Pattern Recognition Engine & RAG Foundation
- **Mục tiêu**:
  1. `src/lib/ziwei/patterns.ts`: Rule Registry cho các cách cục kinh điển (Tử Phủ Vũ Tướng, Sát Phá Tham, Cơ Nguyệt Đồng Lương, Cự Nhật, Nhật Nguyệt, Dương Lương Xương Lộc, Khoa Quyền Lộc, Vô Chính Diệu...) với đánh giá 3 tầng (Gốc / Bổ trợ / Giới hạn).
  2. Mở rộng RAG (`src/lib/rag/`): phân domain (`ziwei`, `bazi`, `iching`, `classical_philosophy`, `tarot` inactive), entity-aware retrieval, Citation Validator, Classical Source Inspector UI.
- **Acceptance Criteria**: Pattern tests (đủ/thiếu/bổ trợ/phá cách) pass; RAG domain filtering chặn tuyệt đối Tarot khi OFF.

## PHASE 06 — Qwen Live Integration & Vertical Slice Completion
- **Mục tiêu**:
  1. `api/ai/ziwei.ts` (mount vào `vite.config.ts`): Provider adapter cho Ollama Qwen (`qwen3:8b` / `qwen3:4b` / `qwen3.8:27b`), Context Builder từ subgraph, Qwen Runtime System Prompt riêng (Section 20.9), SSE streaming, AbortController, Validation đối chiếu Fact/Rule/Relationship/Source ID, Fingerprint Cache.
  2. UI tích hợp trực tiếp vào `PalaceInspector` & **AI Expert Chat** bên cạnh lá số.
  3. E2E test thực tế qua backend tới Ollama Qwen thật (ghi nhận bằng chứng request/response & latency).
- **Acceptance Criteria**: Hoàn thành Vertical Slice thực tế: Nhập ngày sinh -> Lập lá số -> Click cung -> Nhận luận giải Qwen live có stream & căn cứ RAG/Rule.

## PHASE 07 — Full 12-Palace Report & Consistency Validation
- Luận đủ 12 cung (cấu trúc A–M), Cung Thân, 4 trục liên cung, Bắt mạch con người, 8 chương chuyên đề (3 tầng), Report Orchestrator (từng section: generate/retry/cancel/resume), Consistency Validation Engine.

## PHASE 08 — Temporal Reasoning Engine & Birth Time Explorer
- Đại Hạn (timeline), Tiểu Hạn, Lưu Niên, Lưu Nguyệt (xử lý tháng nhuận), kiểm tra bất biến bản mệnh, Historical Review (3 năm gần nhất + phản hồi), Khảo giờ sinh so sánh nhiều ứng viên.

## PHASE 09 — Bát Tự Context Engine & Cross-Method Synthesis
- Bát Tự Engine (4 trụ theo tiết khí, Nhật Chủ, Tàng Can, Thập Thần, Ngũ Hành, Sinh khắc/Hợp xung, Khởi vận/Đại vận/Lưu niên), Interactive Four Pillars UI, Hội luận Tử Vi × Bát Tự.

## PHASE 10 — Expanded Metaphysics Modules
- Bảo toàn & nâng cấp Lục Hào; triển khai Mai Hoa Dịch Số & Thời gia Kỳ Môn Độn Giáp theo quy tắc xác minh.

## PHASE 11 — Full QA, Export & Deployment Readiness
- Regression toàn diện, Security (SSRF/secret check), Performance, Accessibility, Export PDF/PNG/JSON, Deployment checklist.
