# REFERENCE WEBSITE AUDIT — VẬN MỆNH (`https://vanmenh-tuvi.vercel.app/`)

- **Ngày khảo sát**: 2026-12-09
- **URL khảo sát**: `https://vanmenh-tuvi.vercel.app/` (kèm các tài nguyên công khai được phép trong `robots.txt`: `/sitemap.xml`, `/llms.txt`, `/skill.md`)
- **Bằng chứng ảnh chụp thực tế**: `screenshots/reference/vanmenh-home-1440.png` (Desktop 1440px) & `screenshots/reference/vanmenh-home-390.png` (Mobile 390px)
- **Giấy phép phát hiện**: **`AGPL-3.0-only`** (`VẬN MỆNH™ · Mã nguồn mở AGPL-3.0 · Tác giả: Nguyễn Thanh Thế (Sovana Lab™)`). Tuyệt đối KHÔNG sao chép mã nguồn frontend, logo, nhận diện thương hiệu, hình ảnh hay nội dung luận giải từ website tham khảo.

---

## 1. Phân tích cấu trúc giao diện đã xác minh trực tiếp (Verified Directly)

### A. Homepage & Header (`vanmenh-home-1440.png`, `vanmenh-home-390.png`)
- **Top bar**: Logo VẬN MỆNH + badge "Miễn phí 100%", chuyển đổi `East · VI` / `West · EN`, bật/tắt âm thanh, cỡ chữ `Aa`, Light/Dark mode, `Đã lưu (0)`, `AI Agents`, GitHub link.
- **Bố cục 2 cột trên Desktop**:
  - Cột trái: Tiêu đề *"Lập Lá Số Tử Vi & Bát Tự"*, 2 nút nhanh (`Mở Studio`, `Gieo Quẻ Ngay`), khung tranh thủy mặc cổ điển đi kèm thông điệp tu tâm.
  - Cột phải: Thẻ biểu mẫu **Lập Lá Số Mới** nổi bật trực tiếp trên trang chủ.
- **Khu vực dưới (3 thẻ tính năng)**:
  1. *Tinh Bàn 3 Phái & Hỏi Chuyên Gia* (nhắc "đường cong 10 Đại Vận 100 năm", 6 chương luận giải).
  2. *Bát Tự, Hợp Bàn, Trạch Nhật và Khảo Giờ* (Lục Hào 3D, Hợp Bàn 3 chế độ, Chọn Ngày Tốt, Định Bàn Bayes 96 câu).
  3. *Lõi Mở SOVANA & MCP* (lệnh `npx -y sovana-mcp` — 14 công cụ, `/api/agent`).

### B. Biểu mẫu Lập Lá Số Mới (Verified Directly)
- Họ và tên (tùy chọn), Giới tính (`Nam` / `Nữ`).
- Ngày sinh: nút chuyển `Dương lịch` / `Âm lịch`, nút `Chọn nhanh trên lịch`, 3 ô nhập trực tiếp Ngày / Tháng / Năm.
- Độ chính xác giờ sinh (3 tab): `Giờ chính xác` | `Khoảng buổi` | `Hoàn toàn không nhớ giờ sinh`.
- Nhập `Giờ (0–23)`, `Phút (0–59)` đồng bộ với dropdown `Chọn nhanh canh giờ (12 canh giờ)`.
- Chuẩn giờ lập lá số: `Giờ đồng hồ (mặc định)` | `Giờ Mặt Trời thật`.
- Nơi sinh: ô nhập `Tỉnh / Quận` + 5 chip chọn nhanh (`Hà Nội`, `TP.HCM`, `Đà Nẵng`, `Hải Phòng`, `Cần Thơ`).
- Mục gập `Tùy chọn nâng cao (nơi ở hiện nay, âm lịch, nghề nghiệp)`.
- 2 nút hành động: nút chính `Lập lá số →` và nút phụ `Chưa chắc giờ sinh? Kiểm tra lại`.

### C. Các phân hệ được tài liệu hóa trong `/llms.txt` & `/skill.md` (Documented Only)
- **Tử Vi 3 Phái**: Nam Phái (105 sao gốc + 9 sao lưu), Toàn Thư, Bắc Phái Phi Tinh (104 sao gốc + 9 sao lưu).
- **Bát Tự**: 4 trụ theo tiết khí, *Cùng Thông Bảo Giám* Điều Hậu, 10 Đại Vận, Lưu Niên/Lưu Nguyệt, `dungThanSynthesis`.
- **Hợp Bàn 3 chế độ**: `HON_NHAN`, `HOP_TAC`, `CHA_ME_CON_CAI`.
- **Trạch Nhật**: chọn ngày cá nhân hóa qua `/api/trach-nhat`.
- **Chu Dịch**: Mai Hoa & *Tăng San Bốc Dịch* Lục Hào.
- **Chiêm tinh Phương Tây** (`/en/west`, Rust/WASM) — **Tạm hoãn** theo Master Prompt V3 Section 05.
- **Không có trong website tham khảo**: **Kỳ Môn Độn Giáp** (Chu Dịch Thư Viện sẽ tự xây dựng ở Phase 10 / R9).

---

## 2. Feature Inventory (Danh mục chức năng)

| Feature ID | Tên tính năng | Nhóm | Phân loại xác minh | Đánh giá cải tiến cho Chu Dịch Thư Viện |
|---|---|---|---|---|
| REF-01 | Top bar gọn (Font `Aa`, Dark/Light, Saved Profiles, AI Agents) | Homepage / Shell | Verified directly | Giữ thương hiệu Chu Dịch Thư Viện; bỏ West/EN & Sound; thêm IA 5 nhóm rõ ràng |
| REF-02 | Form Lập Lá Số 2 cột ngay đầu luồng + Quick city chips | Chart Creation | Verified directly | Đã có `NatalChartForm.tsx` + preview Âm/Dương + True Solar Time; bổ sung quick chips VN (không tự chọn mặc định) & hỗ trợ địa danh lịch sử 63↔34 |
| REF-03 | 3 chế độ giờ sinh (Chính xác / Khoảng buổi / Không nhớ) | Chart Creation | Verified directly | Đã triển khai trong `birthTimeCandidates.ts` & `NatalChartForm.tsx` |
| REF-04 | Hiệu chỉnh Giờ Mặt Trời thật & Múi giờ lịch sử VN trước 1975 | Calendar / GIS | Verified directly + Documented | Đã có Meeus EoT & `Intl` TZ; bổ sung quy tắc múi giờ lịch sử VN (1960–1975 miền Nam UTC+8 vs Bắc UTC+7) & ánh xạ 63↔34 tỉnh |
| REF-05 | Tinh bàn 12 cung + 3 trường phái (Nam Phái, Toàn Thư, Bắc Phái) | Chart Studio | Documented only | Hiện có `nam_phai_vn_v1`; bổ sung kiến trúc Adapter & Canonical ChartIR để hỗ trợ đa trường phái sạch |
| REF-06 | Luận giải 6 chương chuyên sâu | Interpretation | Documented only | **Vượt trội hơn tham khảo**: Chu Dịch Thư Viện nâng lên **12 chương × 4 tầng** (Đời thực / Chuyên môn / Liên cung / Evidence & Counter-evidence) |
| REF-07 | Bắt mạch đời người & Luận 12 cung | Interpretation | Documented only | Đã có 10 chiều Bắt mạch + 12 cung A–M + Cung Thân riêng + Consistency Validator |
| REF-08 | Đường cong 10 Đại Vận "100 năm" & Sóng vận hạn 12 tháng | Temporal | Documented only | **Cải tiến đạo đức/học thuật**: bỏ nhãn "100 năm trọn đời" và bỏ điểm số vận khí ngẫu nhiên; giữ Timeline Đại Hạn + Tiểu Hạn + Lưu Niên + Lưu Nguyệt 12 tháng + Đối chiếu quá khứ |
| REF-09 | Hỏi Chuyên Gia trực tiếp trên lá số | AI Chat | Documented only | Đã có Qwen Live SSE (`PalaceInspector.tsx` + `/api/ai/ziwei`) gắn chặt subgraph cung đang chọn & RAG cổ thư |
| REF-10 | Bát Tự Tứ Trụ & Điều Hậu | Bát Tự | Documented only | Đã triển khai `src/lib/bazi/` (4 trụ tiết khí, Tàng Can, Thập Thần, Đắc Lệnh/Đắc Địa/Đắc Thế, Điều Hậu, 8 Đại Vận) + Hội luận Tử Vi × Bát Tự |
| REF-11 | Khảo Giờ Sinh (Định Bàn) | Rectification | Verified directly (CTA) + Documented | Đã có bảng đối chiếu 12 canh giờ định tính (`TemporalAnalysisView.tsx`), không tự bịa % xác suất hay sửa giờ sinh gốc |
| REF-12 | Hợp Bàn (2 lá số: Hôn nhân / Hợp tác / Cha mẹ–Con cái) | Synastry | Documented only | Triển khai mới ở **Phase R8** (song song 2 lá số Tử Vi + Bát Tự, phân tích có điều kiện, không bịa % tương hợp) |
| REF-13 | Trạch Nhật (Chọn ngày theo truyền thống) | Electional | Documented only | Triển khai mới ở **Phase R8** (Lịch Âm/Dương, Can Chi, Tiết khí, Trực 12 Kiến Trừ, đối chiếu tuổi mệnh chủ, không chấm điểm tốt/xấu tùy tiện) |
| REF-14 | Lục Hào Chu Dịch & Mai Hoa | Divination | Documented only | Lục Hào đã hoàn chỉnh (bảo toàn 100%); Mai Hoa & Kỳ Môn triển khai ở Phase R9/P10 |
| REF-15 | Chiêm tinh Phương Tây (`/en/west`) | West Astrology | Verified directly (toggle) + Documented | **Deferred** theo Master Prompt V3 Section 05 |
| REF-16 | MCP & AI Agents integration | Ecosystem | Verified directly + Documented | Lưu ý `sovana-mcp@0.5.0` là AGPL-3.0; không nhúng vào codebase MIT; Qwen production dùng backend Adapter & Canonical ChartIR trực tiếp |

