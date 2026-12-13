# FIXTURES_NEEDED.md — Danh Sách Lá Số Mẫu Đối Chiếu Độc Lập (Giai Đoạn 1)

> **Nguyên tắc 3 (Cấm test vòng tròn):** Tuyệt đối không lấy kết quả tự sinh của `engine.ts` để điền làm đáp án mong đợi.  
> Các ca kiểm thử đối chiếu lá số thực tế đã được tạo khung `it.todo(...)` trong `src/lib/ziwei/fixtures.test.ts`. Vui lòng cung cấp dữ liệu đầu ra từ nguồn Nam Phái độc lập bạn tin cậy (sách Vân Đằng Thái Thứ Lang hoặc trình an sao chuẩn của bạn) cho 4 bộ hồ sơ dưới đây (bao phủ đủ 4 ca biên + đủ 4 tổ hợp `Dương Nam / Âm Nữ / Âm Nam / Dương Nữ`).

---

## Cấu Trúc Dữ Liệu Cần Cung Cấp Cho Mỗi Lá Số Mẫu

Với mỗi ca dưới đây (hoặc bạn có thể thay bằng ngày/giờ sinh tương đương mà bạn đã có sẵn lá số giấy), chỉ cần gửi lại:
1. **Thông tin Thiên Bàn:**
   - Ngày Âm lịch quy đổi (`ngày/tháng/năm`, có nhuận không), Tứ Trụ Can Chi (`năm, tháng, ngày, giờ`).
   - Âm Dương (`Dương Nam / Âm Nữ / Âm Nam / Dương Nữ`), Thuận/Nghịch lý, Bản Mệnh Nạp Âm, Ngũ Hành Cục, Mệnh Chủ, Thân Chủ.
   - Địa Chi cung **Mệnh**, Địa Chi cung **Thân** (Thân cư cung nào), 2 cung **Tuần**, 2 cung **Triệt**.
2. **Bảng 12 cung (`Tý` → `Hợi`):**
   - Tên cung tại từng Địa Chi, khoảng tuổi **Đại Hạn** (`from–to`), Chi **Tiểu Hạn** tại cung.
   - Danh sách **Chính tinh** (+ trạng thái `M/V/Đ/B/H` + `Tứ Hóa` nếu có) và **Phụ tinh tiêu biểu** tại từng cung (đặc biệt: `Lộc Tồn, Kình, Đà, Hỏa, Linh, Không, Kiếp, Xương, Khúc, Tả, Hữu, Khôi, Việt, Đào, Hồng, Hỷ, Mã, Hình, Riêu, Cô, Quả, Quang, Quý, Thai, Tọa, Lưu Hà, Thiên Trù, Quốc Ấn, Đường Phù`).

---

## 4 Bộ Lá Số Mẫu Đề Xuất (Đủ 4 Ca Biên & 4 Tổ Hợp Âm/Dương × Nam/Nữ)

### Fixture 1 — Ca Chuẩn Thường (**Dương Nam**)
- **Đầu vào gợi ý:** Nam, sinh Dương lịch `15/08/1990`, lúc `09:30` (giờ Tỵ), múi giờ Việt Nam (`UTC+7`).
- **Mục tiêu kiểm chứng:** Kiểm tra toàn diện 108 sao Bách Linh Bát Tinh, Đại Hạn đi thuận, Hỏa Tinh thuận / Linh Tinh nghịch, Tứ Hóa Can Canh (`Nhật – Vũ – Âm – Đồng`), Khôi Việt Can Canh (`Ngọ – Dần`).

### Fixture 2 — Ca Biên Giờ Tý Sớm `23:30` & Giờ Tý Muộn `00:30` (**Âm Nữ**)
- **Đầu vào gợi ý:**
  - **2A (Tý sớm `23:30`):** Nữ, sinh Dương lịch `19/10/1991`, lúc `23:30` (`tyHourMode = 'early_zi_next_day'`).
  - **2B (Tý muộn `00:30`):** Nữ, sinh Dương lịch `20/10/1991`, lúc `00:30`.
- **Mục tiêu kiểm chứng:** Xác nhận `23:30` ngày `19/10` chuyển đồng bộ sang ngày Âm lịch của `20/10` (Tân Mùi — Âm Nữ, Đại Hạn đi thuận), khớp với `00:30` ngày `20/10` khi dùng `early_zi_next_day`, và khác ngày với chế độ `midnight_split`.

### Fixture 3 — Ca Biên Tháng Nhuận Ngày > 15 (**Âm Nam**)
- **Đầu vào gợi ý:** Nam, sinh Dương lịch `10/04/2023` (tức ngày **20 tháng 2 nhuận** năm Quý Mão — ngày `> 15` trong tháng nhuận), lúc `14:15` (giờ Mùi).
- **Mục tiêu kiểm chứng:** Xác nhận `leapMonthRule = 'split_15th'` giữ `calendar.lunar = { day: 20, month: 2, year: 2023, isLeap: true }` nhưng an Mệnh/Thân/sao theo tháng **3** Âm lịch; đồng thời kiểm chứng tổ hợp **Âm Nam** (Đại Hạn đi nghịch, Hỏa nghịch / Linh thuận, Tứ Hóa Can Quý `Phá – Cự – Âm – Tham`).

### Fixture 4 — Ca Biên Giáp Ranh Trước Mùng 1 Tết Âm Lịch (**Dương Nữ**)
- **Đầu vào gợi ý:** Nữ, sinh Dương lịch `05/02/2024` (đã sang năm Dương lịch 2024 và đã qua tiết **Lập Xuân** 04/02/2024, nhưng vẫn là ngày **26 tháng Chạp năm Quý Mão** — trước Mùng 1 Tết Giáp Thìn `10/02/2024`), hoặc ca Dương Nữ sinh ngày `12/02/2024` (Mùng 3 Tết **Giáp Thìn** — Dương Nữ) để đối chiếu cặp trước/sau Tết, lúc `06:00` (giờ Mão).
- **Mục tiêu kiểm chứng:** Xác nhận `yearBoundary = 'lunar_new_year'` giữ năm Quý Mão trước Mùng 1 Tết (dù đã qua Lập Xuân) và chuyển sang Giáp Thìn (**Dương Nữ**, Đại Hạn đi nghịch) đúng từ Mùng 1 Tết.

