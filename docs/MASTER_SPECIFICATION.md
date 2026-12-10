# MASTER SPECIFICATION — Chu Dịch Thư Viện (V2)

> Tài liệu đặc tả nghiệp vụ & kỹ thuật hợp nhất từ **Master Prompt V2** và **Additional Directive — Quota Management & Session Continuity**. Dùng làm nguồn chân lý chung cho mọi phiên làm việc và mọi AI model.

## 1. Mục tiêu sản phẩm & Nguyên tắc xuyên suốt
Nâng cấp codebase **Chu Dịch Thư Viện** hiện có (React + Vite + TypeScript + Tailwind v4 + shadcn/ui + Vercel-compatible Node API + Ollama Qwen + Hybrid RAG) thành nền tảng nghiên cứu, lập lá số, luận giải và đối chiếu huyền học phương Đông.

- **Không viết lại từ đầu / không đổi framework**. Reuse kiến trúc hiện có.
- **Thuật toán tách biệt hoàn toàn LLM**: Không dùng LLM để an sao, tính lịch, hay tự tạo cách cục.
- **Mọi nhận định phải có truy vết**: `Fact -> Relationship -> Rule -> Source Passage -> Claim`.
- **Không giả lập kết quả**: Thiếu nguồn/key/model thì ghi rõ blocker, không mock dưới danh nghĩa kết quả thật.
- **Bảo toàn Kinh Dịch Lục Hào hiện có**. Mai Hoa Dịch Số & Kỳ Môn Độn Giáp nằm trong roadmap (Phase 10), không làm phân tán trọng tâm Tử Vi & Bát Tự.

## 2. Kiến trúc thông tin (Information Architecture)
Thương hiệu: **Chu Dịch Thư Viện**

- **THƯ PHÒNG**: Tổng quan, Hồ sơ mệnh chủ, Lá số đã lưu.
- **MỆNH LÝ**: Lập lá số Tử Vi, Luận giải lá số, Bát Tự – Tứ Trụ, Khảo giờ sinh, So sánh lá số.
- **CHIÊM NGHIỆM**: Kinh Dịch Lục Hào (bảo toàn 100%), Mai Hoa Dịch Số (roadmap), Kỳ Môn Độn Giáp (roadmap).
- **NGHIÊN CỨU**: Hội luận đa phương pháp, Thư viện cổ thư, Tra cứu sao, Tra cứu cách cục, Nhật ký chiêm nghiệm.
- **HỆ THỐNG**: AI Assistant, Qwen configuration, RAG configuration, Feature configuration, Cài đặt giao diện.

Luồng ưu tiên (Vertical Slice):
`Tạo hồ sơ -> Lập lá số -> Xem lá số 12 cung tương tác -> Phân tích từng cung & Tam phương tứ chính -> Luận giải trực tiếp từ Qwen có căn cứ RAG -> Luận 12 cung & đa chương -> Vận hạn -> Bát Tự & Hội luận`.

## 3. Tạm ẩn Tarot (`FEATURE_TAROT_ENABLED=false`)
- Dùng feature flag tập trung (`VITE_FEATURE_TAROT_ENABLED` / `FEATURE_TAROT_ENABLED`, mặc định `false`).
- Ẩn hoàn toàn Tarot khỏi: Homepage, Navigation, Sidebar, Dashboard, Search, Quick actions, AI suggestions, Hội luận, Journal filter, direct routes (`?tab=tarot`), và API (`/api/read-tarot` trả `403`/`404` khi flag OFF).
- **Tuyệt đối không xóa** source code, dữ liệu, hình ảnh, lịch sử hay thuật toán Tarot. Phải bật lại được khi flag ON và có test cho cả hai trạng thái ON/OFF.

## 4. Định hướng UI/UX (Design System)
- Phong cách: **Modern Oriental Editorial × Classical Scholar Studio × Research Dashboard**.
- Design tokens:
  - Ancient Paper: `#F4F1E8` (Light Mode — Giấy Cổ)
  - Ink Black: `#202E29` (text chính)
  - Jade Green: `#345B50` (primary/ngọc bích)
  - Antique Gold: `#A1854D` (viền/nhấn cổ điển)
  - Cinnabar Red: `#9C382E` (ấn triện, Hào động, Hóa Kỵ/Sát tinh)
  - Dark Mode — Huyền Mặc (`#0E1014` / `#15181E`, contrast >= 4.5:1)
- Typography: Heading `Noto Serif`, Body `Be Vietnam Pro`, CJK `Noto Serif SC`.
- Bắt buộc: Light/Dark mode, collapsible sidebar, font size controls, responsive (375, 390, 768, 1024, 1440, 1920), keyboard nav, accessibility, skeletons, empty/error states. Không lạm dụng hiệu ứng trang trí gây chiếm diện tích workspace.

## 5. Đặc tả các Engine cốt lõi

### 5.1. Shared Calendar Engine (Phase 02)
- Chuyển đổi hai chiều Dương lịch ↔ Âm lịch (có tháng nhuận, kiểm tra ngày hợp lệ, giới hạn năm 1900–2100+).
- Thiên Can, Địa Chi, Lục Thập Hoa Giáp (JDN chuẩn).
- 24 Tiết khí (kinh độ Mặt Trời biểu kiến chính xác ~1 phút).
- Nơi sinh, Latitude/Longitude, IANA timezone, historical UTC offset, DST.
- **True Solar Time (Giờ Mặt Trời thật)**: hiệu chỉnh timezone + kinh độ + Equation of Time, phát hiện đổi ngày & đổi canh giờ, cảnh báo nếu khác giờ đồng hồ.
- 3 chế độ độ chính xác giờ sinh: (1) Giờ chính xác (giờ/phút ↔ Địa Chi), (2) Khoảng buổi (sinh tập hợp canh giờ ứng viên), (3) Không nhớ giờ (chuyển Khảo giờ sinh).
- Phân biệt rõ lịch Âm (Tử Vi) và tháng Tiết khí / Lập Xuân (Bát Tự).

### 5.2. Tử Vi Deterministic Calculation Engine (Phase 03)
- Rule Profile đầu tiên: **Tử Vi Nam Phái Việt Nam** (`nam_phai_vn_v1`) có `schoolId`, `version`, nguồn quy tắc và giới hạn rõ ràng. Không trộn trường phái.
- Tính: Âm Dương, Bản Mệnh (Nạp Âm), Ngũ Hành Cục, Mệnh, Thân (Thân cư cung nào), Mệnh Chủ, Thân Chủ, quan hệ Mệnh–Cục.
- 12 cung động theo vị trí Địa Chi thực tế (không hardcode).
- Đầy đủ **14 chính tinh** + **phụ tinh cốt lõi** (Tả Hữu, Xương Khúc, Khôi Việt, Lộc Tồn, Thiên Mã, Kình Đà, Hỏa Linh, Không Kiếp, vòng Thái Tuế, vòng Bác Sĩ, vòng Tràng Sinh, Đào Hồng Hỉ, Long Phượng, Cô Quả, v.v.).
- **Miếu / Vượng / Đắc / Bình / Hãm** theo bảng riêng của rule profile.
- **Tứ Hóa** (Lộc, Quyền, Khoa, Kỵ) tách bạch tầng thời gian: Bản mệnh, Đại Hạn, Lưu Niên, Lưu Nguyệt.
- **Tuần Trung Không Vong**, **Triệt Lộ Không Vong**, **Vô Chính Diệu** (kèm quy tắc đối cung/mượn sao theo trường phái).
- Bắt buộc có **Golden Test Cases** xác minh độc lập (TDD).

### 5.3. Interactive Natal Chart Studio & Chart Reasoning Engine (Phase 04)
- Bố cục lá số 4×4 (12 cung viền ngoài, 4 ô trung tâm gộp làm bảng Mệnh chủ).
- Click cung -> highlight cung chọn + 2 cung Tam hợp + 1 cung Xung chiếu (tùy chọn Nhị hợp, Giáp cung) + đường liên kết SVG có thể bật/tắt + mở Inspector Panel.
- **Knowledge Graph** (TS/JSON adjacency): Nodes (`NatalChart`, `Palace`, `Star`, `Transformation`, `Element`, `Pattern`, `TemporalLayer`, `InterpretationRule`, `Evidence`, `SourcePassage`, `Claim`) & Edges (`LOCATED_IN`, `TRINE_WITH`, `OPPOSES`, `SIX_HARMONY_WITH`, `ADJACENT_TO`, `FLANKED_BY`, `TRANSFORMS`, `SUPPORTS`, `CONSTRAINS`, `QUALIFIES`, `BORROWS_FROM`, `ACTIVATES`, `DERIVED_FROM`, `SUPPORTED_BY`, `CONTRADICTS`).
- **Tam phương tứ chính** tính từ vị trí Địa Chi thực tế (kiểm thử đủ 12 cung).
- **Phân tích 6 lớp**: Nội tại -> Tam hợp -> Xung chiếu -> Quan hệ bổ sung -> Vận hạn -> Hội luận.
- **Claim & Evidence Schema** có cấu trúc, kèm **Conflict Resolution** (không xóa bỏ nhận định trái chiều, không bịa điểm số/xác suất như "81/100" hay "79%").

### 5.4. Pattern Recognition & RAG Foundation (Phase 05)
- **Rule Registry** cho cách cục (Tử Phủ Vũ Tướng, Sát Phá Tham, Cơ Nguyệt Đồng Lương, Cự Nhật, Nhật Nguyệt, Dương Lương Xương Lộc, Khoa Quyền Lộc, Vô Chính Diệu, v.v.) phân tích 3 tầng: Điều kiện gốc / Điều kiện bổ trợ / Điều kiện giới hạn (phá cách).
- **RAG Knowledge Base**: phân nhóm `ziwei`, `bazi`, `iching`, `liuyao`, `meihua`, `qimen`, `classical_philosophy`, `tarot` (inactive). Metadata đầy đủ, Hybrid retrieval + entity-aware expansion + Source Inspector. Không tự tạo nguyên văn cổ thư.

### 5.5. Qwen AI Live Integration & Expert Chat (Phase 06)
- Tích hợp Qwen chạy trực tiếp trên web qua backend (Local Ollama `qwen3:8b` / `qwen3:4b` / `qwen3.8:27b`, hoặc OpenAI-compatible/Cloud Qwen). Không gửi API key xuống frontend, chống SSRF.
- **Context Builder**: trích xuất subgraph theo scope (không đổ toàn bộ DB), có fingerprint cache.
- **Structured Output + SSE Streaming**: tiến trình thực tế, cho phép hủy, đánh dấu bản nháp trước validation, đối chiếu toàn bộ Fact/Rule/Relationship/Source ID sau sinh.
- **System Prompt riêng cho Qwen**: cấm tự an sao, cấm bịa trích dẫn, cấm chẩn đoán y khoa / đầu tư / dự báo chắc chắn, chống prompt injection từ RAG.
- **AI Expert Chat**: hỏi đáp trực tiếp theo lá số & cung đang chọn, xem căn cứ, highlight cung/sao.

### 5.6. Full 12-Palace Report, Temporal Engine, Bát Tự & Synthesis (Phases 07–09)
- Luận đủ 12 cung (cấu trúc A–M) + Cung Thân riêng + 4 trục liên cung chính + 4 trục chủ đề + 8 chương chuyên đề (bố cục 3 tầng: Đời thực / Chuyên môn / Truy vết).
- **Report Orchestration** theo từng section (retry/resume/cancel/cache độc lập).
- **Consistency Validation Engine**: Structural + Claim + Semantic validation.
- **Temporal Engine**: Bản mệnh bất biến + Đại Hạn + Tiểu Hạn + Lưu Niên + Lưu Nguyệt + Historical Review (mặc định 3 năm gần nhất) + Birth Time Explorer.
- **Bát Tự Engine**: 4 trụ theo tiết khí, Nhật Chủ, Tàng Can, Thập Thần, Ngũ Hành, Sinh khắc/Hợp xung, Vượng suy, Khởi vận/Đại vận/Lưu niên + Hội luận Tử Vi × Bát Tự (không đồng nhất Ngũ Hành Cục với Nhật Chủ).

## 6. Cơ chế Continuity & Definition of Done
- Cập nhật `docs/PROGRESS_TRACKER.md` và `docs/SESSION_HANDOFF.md` ngay sau mỗi task quan trọng.
- Chia nhỏ task có thể kiểm thử độc lập; không đánh dấu `Completed` khi chưa chạy verification.
- Không tự ý commit/push/reset/destructive migration khi chưa được phép.
