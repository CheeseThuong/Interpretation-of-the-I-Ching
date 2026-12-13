# Báo Cáo Bao Phủ Sao Tử Vi Đẩu Số (`docs/star-coverage-report.md`)

- **Registry nguồn:** `src/lib/ziwei/stars.registry.ts` (`STARS_REGISTRY`)
- **Phiên bản quy tắc:** `1.1.0-namphai-ttl` (Tử Vi Nam Phái Việt Nam — Vân Đằng Thái Thứ Lang)
- **Tổng số sao bản mệnh trong Registry:** **108 sao** *(Bách Linh Bát Tinh — 0 sao trùng ID, 0 sao trùng tên, 0 sao độn)*
- **Không vong trên cung:** **2 cặp** (`tuan: boolean` × 2 cung, `triet: boolean` × 2 cung)

---

## 1. Thống Kê Theo Nhóm (`group`)

| Nhóm (`group`) | Số sao | Tỷ trọng | Bố cục hiển thị trên lưới 12 cung & PNG |
|---|---:|---:|---|
| `chinh_tinh` | **14** | 12.96% | Đỉnh cung (in đậm + trạng thái `M/V/Đ/B/H`) |
| `luc_cat` | **6** | 5.56% | Cột trái (Cát tinh trọng yếu, in bán đậm) |
| `luc_sat` | **6** | 5.56% | Cột phải (Sát tinh trọng yếu, sắc chu sa bán đậm) |
| `loc_ma` | **2** | 1.85% | Cột trái (`Lộc Tồn`, `Thiên Mã`, in bán đậm) |
| `tu_hoa` | **4** | 3.70% | Cột trái (`Hóa Lộc, Hóa Quyền, Hóa Khoa`) & Cột phải (`Hóa Kỵ`), đồng thời gắn `tuHoa` lên 4 sao gốc |
| `phu_tinh` | **76** | 70.37% | Cột trái (`37` Cát tinh), Cột phải (`27` Hung/Bại tinh), Chân cung (`12` sao Vòng Tràng Sinh) |
| **Tổng cộng** | **108** | **100%** | **108/108 sao hiển thị đầy đủ trên cả `NatalChartGrid.tsx` và `exportZiWeiPng.ts`** |

---

## 2. Thống Kê Theo Vòng & Quy Tắc Khởi An (`ring`)

| Vòng / Quy tắc (`ring`) | Số sao | Bất biến kiểm định trên 5.110 lá số (`property.test.ts`) |
|---|---:|---|
| `vong_tu_vi` | **6** | Mỗi sao xuất hiện đúng 1 lần, có trạng thái `M/V/Đ/B/H` |
| `vong_thien_phu` | **8** | Mỗi sao xuất hiện đúng 1 lần, đối xứng Tử Vi qua trục Dần–Thân, có `M/V/Đ/B/H` |
| `vong_thai_tue` | **12** | Phủ kín đúng 12/12 cung (mỗi cung 1 sao) |
| `vong_bac_si` | **12** | Phủ kín đúng 12/12 cung (khởi từ Lộc Tồn, thuận/nghịch theo Âm Dương) |
| `vong_trang_sinh` | **12** | Phủ kín đúng 12/12 cung (khởi theo Cục, thuận/nghịch theo Âm Dương) |
| `vong_loc_ton` | **1** | `Lộc Tồn` theo Thiên Can năm (không bao giờ rơi vào Tứ Mộ Thìn/Tuất/Sửu/Mùi) |
| `theo_can_nam` | **6** | `Lưu Hà, Thiên Trù, Thiên Quan, Thiên Phúc, Quốc Ấn, Đường Phù` |
| `theo_chi_nam` | **19** | `Thiên Không, Long Trì, Phượng Các, Giải Thần, Thiên Khốc, Thiên Hư, Thiên Đức, Nguyệt Đức, Hồng Loan, Thiên Hỷ, Cô Thần, Quả Tú, Đào Hoa, Hoa Cái, Kiếp Sát, Phá Toái, Thiên Tài, Thiên Thọ, Đẩu Quân` |
| `theo_thang` | **5** | `Thiên Hình, Thiên Riêu, Thiên Y, Thiên Giải, Địa Giải` *(tính theo `effectiveLunarMonth` sau `leapMonthRule`)* |
| `theo_ngay` | **4** | `Tam Thai, Bát Tọa, Ân Quang, Thiên Quý` *(đối xứng qua trục Sửu–Mùi)* |
| `theo_gio` | **2** | `Thai Phụ, Phong Cáo` |
| `co_dinh` | **4** | `Thiên La` (Thìn), `Địa Võng` (Tuất), `Thiên Thương` (Nô Bộc), `Thiên Sứ` (Tật Ách) |
| `none` (Lục Cát / Lục Sát / Mã / Tứ Hóa) | **17** | `6` Lục Cát + `6` Lục Sát + `1` Thiên Mã + `4` Tứ Hóa |
| **Tổng cộng** | **108** | **Zod `NatalChartSchemaV1` pass 100% (5.110/5.110 mẫu)** |

