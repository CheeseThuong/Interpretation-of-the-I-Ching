# REFERENCE FEATURE MATRIX & GAP ANALYSIS

Đối chiếu tính năng giữa `https://vanmenh-tuvi.vercel.app/` (tham khảo) với **Chu Dịch Thư Viện V3**.

| ID | Reference Feature | Evidence | Current Status | Target Status | Priority | Implementation Strategy | Dependency | Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| REF-01 | Header & App Shell (Light/Dark, Font `Aa`, Saved Profiles) | `vanmenh-home-1440.png` | Existing | Existing+ | P0 | Improve | P01-02 | Tarot OFF; có font `A-/A/A+`, Giấy Cổ/Huyền Mặc, sidebar hồ sơ, IA rõ ràng |
| REF-02 | Form Lập Lá Số đầy đủ + Quick VN city chips + 63↔34 aliases | `vanmenh-home-1440.png` | Partial | Complete | P0 | Improve | P02-04 | Đủ 3 chế độ giờ sinh, Âm/Dương 2 chiều, True Solar Time, quick chips (không tự chọn mặc định), hỗ trợ địa danh lịch sử VN |
| REF-03 | Historical VN Timezones (trước 1975 Nam UTC+8 vs Bắc UTC+7) | `sovana` MIT `vn_tz_regimes.json` + `/skill.md` | Missing | Complete | P1 | Adapt (MIT) | R1 | Phân biệt đúng lịch sử múi giờ VN theo vĩ tuyến 17 (1960–1975) + cảnh báo chênh lệch canh giờ |
| REF-04 | Canonical ChartIR & Engine Adapter Architecture | V3 Sections 10 & 12 | Missing | Complete | P0 | Build | R0 | Định nghĩa `CanonicalChartIR` bất biến bản mệnh + adapters cho Calendar, Tử Vi, Bát Tự, Hợp Bàn, Trạch Nhật |
| REF-05 | Tinh bàn 12 cung tương tác + SVG liên kết + Inspector | `vanmenh-tuvi` + `NatalChartGrid.tsx` | Existing | Complete+ | P0 | Preserve & Improve | P04-02 | Click cung highlight Tam hợp/Xung chiếu/Nhị hợp/Giáp cung, đồng bộ Inspector & Qwen context |
| REF-06 | Báo cáo luận giải 12 cung (A–M) + 12 chương × 4 tầng | V3 Section 17 (vượt tham khảo 6 chương) | Partial (8 chương × 3 tầng) | Complete (12 chương × 4 tầng) | P0 | Improve | P07-01 | Đủ 12 chương riêng biệt × 4 tầng (Đời thực / Chuyên môn / Liên cung / Evidence & Counter-evidence) + Consistency Validator |
| REF-07 | Evidence Explorer & Rule/Conflict Inspector | V3 Sections 16 & 27 | Partial | Complete | P1 | Build | R1 | Truy vết Claim → Fact IDs → Rule IDs → Relationship IDs → Counter-evidence & Source |
| REF-08 | Temporal Engine (Đại Hạn, Tiểu Hạn, Lưu Niên, Lưu Nguyệt, Quá khứ) | `TemporalAnalysisView.tsx` | Existing | Existing+ | P1 | Preserve | P08-01 | Bản mệnh bất biến khi đổi năm; đối chiếu 3 năm quá khứ + phản hồi tách biệt |
| REF-09 | Khảo Giờ Sinh (Birth Hour Explorer) | `TemporalAnalysisView.tsx` | Existing | Existing+ | P1 | Preserve & Improve | P08-01 | So sánh định tính 12 canh giờ + đối chiếu sự kiện; không tự sửa giờ gốc hay bịa % |
| REF-10 | Bát Tự Tứ Trụ + Hội Luận Tử Vi × Bát Tự | `BaZiSynthesisView.tsx` | Existing | Existing+ | P1 | Preserve | P09-01 | 4 trụ tiết khí, Tàng Can, Thập Thần, Đắc Lệnh/Đắc Địa/Đắc Thế, 8 Đại Vận, 6 trục hội luận |
| REF-11 | Hợp Bàn (2 lá số: Hôn nhân / Hợp tác / Cha mẹ–Con cái) | `/llms.txt` + `sovana` MIT `hopban.ts` | Missing | Complete | P1 | Build (qualitative-first) | R1, P09-01 | UI 2 lá số song song Tử Vi + Bát Tự, phân tích 3 chế độ, Phi Hóa tham khảo, không bịa % tương hợp |
| REF-12 | Trạch Nhật (Chọn ngày truyền thống minh bạch quy tắc) | `/llms.txt` + V3 Section 21 | Missing | Complete | P1 | Build | P02-02 | Lịch Âm/Dương, Can Chi, Tiết khí, Thập Nhị Kiến Trừ, giờ Hoàng Đạo theo quy ước nguồn rõ, đối chiếu tuổi mệnh chủ, không chấm điểm tùy tiện |
| REF-13 | Kinh Dịch Lục Hào | `KinhDichPage.tsx` | Existing | Existing | P0 | Preserve | None | Bảo toàn 100%, 16/16 + 7/7 tests pass, zero regression |
| REF-14 | Mai Hoa Dịch Số & Kỳ Môn Độn Giáp | V3 Section 22 | Missing | Planned (R9/P10) | P2 | Build | R8 | Thuật toán xác minh độc lập (Kỳ Môn không có trong SOVANA) |
| REF-15 | Export Center (JSON, Markdown, Print/PDF) | V3 Section 27 | Partial (JSON) | Complete | P1 | Improve | R7 | Xuất JSON cấu trúc, Markdown báo cáo 12 chương và chế độ In/PDF sạch |
| REF-16 | Chiêm tinh Phương Tây & Thần Số Học | `vanmenh-home-1440.png` | Not Applicable | Deferred | Low | Defer | None | Tạm hoãn theo V3 Section 05 để tập trung huyền học phương Đông |
| REF-17 | Tarot Module | `FEATURE_TAROT_ENABLED=false` | Disabled (Preserved) | Disabled (Preserved) | P0 | Preserve (OFF) | P01-01 | Tiếp tục ẩn hoàn toàn, không xóa code/data |

