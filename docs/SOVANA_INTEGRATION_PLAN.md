# SOVANA INTEGRATION PLAN & ENGINE COMPATIBILITY MATRIX

## 1. Chiến lược kiến trúc (Adapter Architecture — KHÔNG fork/ghi đè)
1. **Giữ hoàn toàn Clean-Room MIT**: Không dùng bất kỳ gói `AGPL-3.0-only` nào (`sovana-mcp@0.5.0`, mã web `vanmenh-tuvi`).
2. **Canonical ChartIR (`src/lib/ir/canonicalChartIR.ts`)**: Lớp biểu diễn chuẩn trung lập cho toàn bộ UI, Report Engine, Evidence Explorer và Qwen Context Builder. Dữ liệu bản mệnh bất biến (`immutableNatal`), tách biệt hoàn toàn với `temporalOverlays`, có `fingerprint` tái lập được.
3. **Engine Adapters (`src/lib/engines/adapters.ts`)**: Chuẩn hóa các interface:
   - `CalendarProvider`
   - `ZiWeiEngineAdapter`
   - `BaZiEngineAdapter`
   - `SynastryEngineAdapter` (Hợp Bàn)
   - `ElectionalEngineAdapter` (Trạch Nhật)
4. **Chiến lược tích hợp theo từng phân hệ**:

| Phân hệ | Engine hiện tại (Chu Dịch Thư Viện) | SOVANA v0.2.0 (MIT) | Quyết định | Lý do & Rollback |
|---|---|---|---|---|
| **Lịch Âm/Dương & Tiết Khí** | `src/lib/calendar/` (9/9 tests pass) | `@sovana/geo-time` (JPL DE440s + pre-1975 VN TZ + 63↔34) | **Preserve + Enhance** | Giữ engine hiện tại, bổ sung trực tiếp quy tắc múi giờ lịch sử VN (1945–1975) và ánh xạ địa danh lịch sử 63↔34 (MIT/statutory). Không cần cài package chưa lên npm. |
| **Tử Vi Đẩu Số** | `src/lib/ziwei/` (`nam_phai_vn_v1`, 12/12 Tam phương tứ chính verified) | `@sovana/kernel` (`nam-phai` + `toan-thu`) | **Preserve + Wrap in ChartIR Adapter** | Đã hoạt động ổn định với Qwen live & 12 cung A–M; bọc qua `ZiWeiEngineAdapter` để sau này có thể cắm thêm trường phái Toàn Thư song song mà không sửa UI. |
| **Bát Tự – Tứ Trụ** | `src/lib/bazi/` (3/3 tests pass) | `@sovana/kernel` (`bazi.ts`) | **Preserve + Wrap in Adapter** | Đã có 4 trụ tiết khí, Tàng Can, Thập Thần, Đắc Lệnh/Đắc Địa/Đắc Thế, Điều Hậu, 8 Đại Vận & Hội luận Tử Vi × Bát Tự. |
| **Lục Hào Chu Dịch** | `src/utils/hexagram.ts` + `ichingDeterministic.ts` (23/23 tests pass) | `@sovana/kernel` (`liuyao.ts`) | **Preserve 100%** | Không thay thế; bảo toàn zero regression. |
| **Hợp Bàn (2 lá số)** | Chưa có | `@sovana/solver` (`hopban.ts`) | **Build Clean-Room (Qualitative-First)** | Xây dựng `src/lib/synastry/hopBanEngine.ts` hỗ trợ đủ 3 chế độ (`HON_NHAN`, `HOP_TAC`, `CHA_ME_CON_CAI`), Phi Hóa hai chiều `A→B` / `B→A`, đối chiếu cả Tử Vi & Bát Tự, **không bịa % tương hợp**. |
| **Trạch Nhật** | Chưa có | Không có trong MIT v0.2.0 | **Build Clean-Room** | Xây dựng `src/lib/electional/trachNhatEngine.ts` dùng Can Chi, Tiết khí, Thập Nhị Kiến Trừ (Kiến/Trừ/Mãn/Bình/Định/Chấp/Phá/Nguy/Thành/Thu/Khai/Bế), Giờ Hoàng Đạo, đối chiếu tuổi mệnh chủ, không chấm điểm tốt/xấu tùy tiện. |
| **Kỳ Môn & Mai Hoa** | Chưa có | Kỳ Môn không có trong SOVANA | **Build ở Phase R9/P10** | Triển khai độc lập theo nguồn xác minh sau khi hoàn tất R1/R7/R8. |

## 2. Ánh xạ Roadmap V3 (`R0–R10`) vào V2 (`P00–P11`)
- `R0` (Reference & SOVANA Audit) → **Completed** (bổ sung song song sau `P09-01`, giữ nguyên toàn bộ task ID `P00`–`P09`).
- `R1` (Adapter Architecture, Canonical ChartIR, Pre-1975 VN TZ + 63↔34 GIS enhancement & PoC tests) → Triển khai ngay (`V3-R1`).
- `R2–R6` → Đã hoàn thành thực tế trong `P01`–`P06` (Calendar, Tử Vi, Studio 4×4, Graph, Qwen Live SSE verified).
- `R7` (Nâng cấp Báo Cáo từ 8 chương × 3 tầng lên **12 chương × 4 tầng** + Evidence Explorer + Export Markdown/Print PDF) → Triển khai ngay (`V3-R7`).
- `R8` (Hợp Bàn 3 chế độ + Trạch Nhật minh bạch quy tắc + tích hợp UI Studio) → Triển khai ngay (`V3-R8`).
- `R9` (= `P10-01`: Mai Hoa Dịch Số & Kỳ Môn Độn Giáp) & `R10` (= `P11-01`: Full QA & Release Readiness).

