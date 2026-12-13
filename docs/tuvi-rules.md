# Quy Tắc Lịch Pháp & An Sao Tử Vi Đẩu Số (`docs/tuvi-rules.md`)

- **Phiên bản quy tắc (`rulesVersion`):** `1.1.0-namphai-ttl`
- **Trường phái chuẩn mặc định:** **Tử Vi Nam Phái Việt Nam** — căn cứ chính theo *Tử Vi Đẩu Số Tân Biên* (Vân Đằng Thái Thứ Lang, Sài Gòn 1956), đối chiếu các điểm khác biệt với *Tử Vi Đẩu Số Toàn Thư* (La Hồng Tiên / Trần Đoàn).
- **Nguyên tắc bất biến:** Thuật toán thuần hàm sinh 100% dữ liệu lá số ra JSON chuẩn (`schemaVersion: "1.0"`). Mọi dị bản giữa các phái được tách vào `TuViRuleConfig`; các điểm có nhiều bản in khác nhau được đánh dấu `[CẦN XÁC MINH]`.

---

## 1. Cấu Hình Dị Bản Trường Phái (`TuViRuleConfig`)

| Tham số | Giá trị mặc định | Tùy chọn khác | Lý do & Nguồn quy tắc |
|---|---|---|---|
| `tyHourMode` | `'early_zi_next_day'` | `'midnight_split'` | Chuẩn Nam Phái truyền thống: canh giờ Tý bắt đầu từ `23:00` thuộc ngày mới. Từ `23:00–23:59`, phải cộng `+1` ngày Dương lịch trước khi đổi Âm lịch và tính Can Chi năm/tháng/ngày/giờ. Chế độ `'midnight_split'` giữ ngày cũ cho Tý sớm (`23:00–23:59`). |
| `leapMonthRule` | `'split_15th'` | `'keep_current'` \| `'next_month'` | Chuẩn Vân Đằng Thái Thứ Lang cho tháng nhuận Âm lịch: ngày `1–15` tính theo tháng chính `M`, ngày `16–30` tính sang tháng kế tiếp `(M % 12) + 1` khi an Mệnh/Thân/Can Chi tháng/sao theo tháng. (`calendar.lunar` vẫn giữ nguyên `month: M, isLeap: true` để minh bạch). |
| `yearBoundary` | `'lunar_new_year'` | `'lichun'` | Chuẩn Tử Vi Đẩu Số Việt Nam: đổi Can Chi năm vào đúng **Mùng 1 Tết Âm lịch** (khác với Tử Bình/Bát Tự đổi theo tiết Lập Xuân `315°`). |
| `hoaLinhMode` | `'yin_yang_uck'` | `'fixed_hoa_cw_linh_ccw'` | Nam Phái TTL: Dương Nam / Âm Nữ an Hỏa Tinh thuận, Linh Tinh nghịch; Âm Nam / Dương Nữ an Hỏa Tinh nghịch, Linh Tinh thuận. (Toàn Thư dùng cố định Hỏa thuận – Linh nghịch). |
| `tuHoaTable` | `'nam_phai_ttl'` | `'toan_thu'` | Nam Phái TTL: Can Mậu `Hữu Bật` Hóa Khoa; Can Canh `Thái Dương – Vũ Khúc – Thái Âm – Thiên Đồng`; Can Nhâm `Tả Phụ` Hóa Khoa; Can Quý `Phá Quân – Cự Môn – Thái Âm – Tham Lang`. |
| `khoiVietTable` | `'nam_phai_ttl'` | `'alt_canh_tan_suu_mui'` | Nam Phái TTL: Giáp/Mậu `Sửu–Mùi`, Ất/Kỷ `Tý–Thân`, Bính/Đinh `Hợi–Dậu`, Canh/Tân `Ngọ–Dần`, Nhâm/Quý `Mão–Tỵ`. |
| `nguyetHanMode` | `'from_tieu_han'` | `'from_luu_thai_tue'` | `[CẦN XÁC MINH]` Vân Đằng Thái Thứ Lang khởi Nguyệt Hạn từ cung **Tiểu Hạn** (nghịch đến tháng sinh, thuận đến giờ sinh ra Tháng Giêng, rồi đi thuận 12 tháng); một số trình an sao Nam Phái khởi từ cung **Lưu Thái Tuế** (Lưu Đẩu Quân). |

---

## 2. Lịch Pháp & Múi Giờ Lịch Sử Việt Nam

1. **Đổi Dương ↔ Âm lịch (1900–2100):** Thuật toán thiên văn Hồ Ngọc Đức (dựa trên Jean Meeus, *Astronomical Algorithms* — Sóc/New Moon & Trung khí 30° kinh độ Mặt Trời theo kinh tuyến địa phương, mặc định `UTC+7` cho Việt Nam).
2. **Múi giờ Việt Nam & Giai đoạn lịch sử (`src/lib/calendar/solarTime.ts`):**
   - **Trước 14/03/1945 & sau 13/06/1975 đến nay:** Toàn quốc dùng `UTC+07:00` (kinh tuyến chuẩn `105°E`).
   - **14/03/1945 – 02/09/1945:** Đông Dương dùng `UTC+09:00` (giờ Tokyo).
   - **01/01/1960 – 12/06/1975:** Phía Bắc vĩ tuyến 17 dùng `UTC+07:00`; phía Nam vĩ tuyến 17 (Sài Gòn / VNCH) dùng `UTC+08:00`. *(IANA `Asia/Ho_Chi_Minh` mã hóa theo Sài Gòn `UTC+8`, nên hàm `resolveVietnamHistoricalRegime` tách rõ theo vĩ độ `17.0°N`).*
   - `[CẦN XÁC MINH]`: Giai đoạn chuyển tiếp `1945–1959` tại miền Nam có sắc lệnh đổi `UTC+8` (01/04/1947 – 30/06/1955 dùng `UTC+8`, sau đó `UTC+7` tới cuối 1959); nếu người dùng nhập năm sinh 1947–1955 tại miền Nam và bật Giờ Mặt Trời thật, IANA `Asia/Ho_Chi_Minh` tự động tra bảng tzdb lịch sử.
3. **Can Chi 4 trụ Tử Vi:**
   - **Năm:** Theo `lunarYear` (hoặc năm Lập Xuân nếu `yearBoundary = 'lichun'`). `(year - 4) mod 10` (Can), `(year - 4) mod 12` (Chi).
   - **Tháng:** Ngũ Hổ Độn từ Can năm (`Giáp/Kỷ -> Bính Dần`, `Ất/Canh -> Mậu Dần`, `Bính/Tân -> Canh Dần`, `Đinh/Nhâm -> Nhâm Dần`, `Mậu/Quý -> Giáp Dần`) tính theo `effectiveLunarMonth`.
   - **Ngày:** Từ số Ngày Julius hiệu lực `effectiveJdn`: `cycle = (effectiveJdn + 49) mod 60`.
   - **Giờ:** Chi giờ `floor(((effHour + 1) mod 24) / 2)`; Can giờ theo Ngũ Thử Độn từ Can ngày (`Giáp/Kỷ -> Giáp Tý`...).

---

## 3. Thứ Tự Phụ Thuộc An Lá Số (11 Bước Tất Định)

1. **Bước 1 — Âm Dương & Thuận/Nghịch Lý:**
   - Năm Dương (`Giáp, Bính, Mậu, Canh, Nhâm`), Năm Âm (`Ất, Đinh, Kỷ, Tân, Quý`) kết hợp Giới tính → `Dương Nam`, `Âm Nữ` (Đại Hạn đi **thuận**); `Âm Nam`, `Dương Nữ` (Đại Hạn đi **nghịch**).
   - `thuanNghich`: Nếu `(yearBranchIdx % 2) === (menhBranchIdx % 2)` → `"Âm Dương thuận lý"`; ngược lại → `"Âm Dương nghịch lý"`.
2. **Bước 2 — An Mệnh & An Thân:**
   - Từ cung Dần (`2`) kể tháng Giêng, đi **thuận** đến `effectiveLunarMonth`, từ đó kể giờ Tý:
     - Đi **nghịch** đến giờ sinh → **Cung Mệnh**: `menh = (2 + effMonth - 1 - hourBranch) mod 12`.
     - Đi **thuận** đến giờ sinh → **Cung Thân**: `than = (2 + effMonth - 1 + hourBranch) mod 12`.
   - **Mệnh Chủ** (theo Chi cung Mệnh `Tý..Hợi`): `Tham Lang, Cự Môn, Lộc Tồn, Văn Khúc, Liêm Trinh, Vũ Khúc, Phá Quân, Vũ Khúc, Liêm Trinh, Văn Khúc, Lộc Tồn, Cự Môn`.
   - **Thân Chủ** (theo Chi năm sinh `Tý..Hợi`): `Linh Tinh, Thiên Tướng, Thiên Lương, Thiên Đồng, Văn Xương, Thiên Cơ, Hỏa Tinh, Thiên Tướng, Thiên Lương, Thiên Đồng, Văn Xương, Thiên Cơ`.
3. **Bước 3 — Lập 12 Cung:** Từ Mệnh đi **nghịch** lần lượt: `Mệnh → Huynh Đệ → Phu Thê → Tử Tức → Tài Bạch → Tật Ách → Thiên Di → Nô Bộc → Quan Lộc → Điền Trạch → Phúc Đức → Phụ Mẫu`.
4. **Bước 4 — Ngũ Hành Cục:** Dùng Ngũ Hổ Độn tìm Thiên Can cung Mệnh; tra Nạp Âm của Can Chi cung Mệnh → `Thủy Nhị Cục (2)`, `Mộc Tam Cục (3)`, `Kim Tứ Cục (4)`, `Thổ Ngũ Cục (5)`, `Hỏa Lục Cục (6)`.
5. **Bước 5 — An Sao Tử Vi & Vòng Tử Vi (6 chính tinh):**
   - Với ngày âm `D` (`1..30`) và số Cục `C` (`2..6`):
     - Nếu `D mod C === 0`: `q = D / C`, `ziwei = (2 + q - 1) mod 12`.
     - Nếu `r = D mod C !== 0`: mượn `add = C - r`, `q = (D + add) / C`, `base = 2 + q - 1`; nếu `add` chẵn thì `ziwei = (base + add) mod 12`, nếu `add` lẻ thì `ziwei = (base - add) mod 12`.
   - Từ `Tử Vi` đi **nghịch**: `Tử Vi (0)`, `Thiên Cơ (-1)`, *(bỏ 1)*, `Thái Dương (-3)`, `Vũ Khúc (-4)`, `Thiên Đồng (-5)`, *(bỏ 2)*, `Liêm Trinh (-8)`.
6. **Bước 6 — An Sao Thiên Phủ & Vòng Thiên Phủ (8 chính tinh) + Độ Sáng:**
   - Đối xứng Tử Vi qua trục Dần–Thân: `thienPhu = (4 - ziwei) mod 12`.
   - Từ `Thiên Phủ` đi **thuận**: `Thiên Phủ (0)`, `Thái Âm (+1)`, `Tham Lang (+2)`, `Cự Môn (+3)`, `Thiên Tướng (+4)`, `Thiên Lương (+5)`, `Thất Sát (+6)`, *(bỏ 3)*, `Phá Quân (+10)`.
   - Tra bảng độ sáng `M / V / Đ / B / H` theo Địa Chi cung cho 14 chính tinh (Nguồn: Vân Đằng Thái Thứ Lang).
7. **Bước 7 — Các Vòng 12 Sao (36 sao):**
   - **Vòng Thái Tuế (12 sao, từ Chi năm đi thuận):** `Thái Tuế, Thiếu Dương, Tang Môn, Thiếu Âm, Quan Phù, Tử Phù, Tuế Phá, Long Đức, Bạch Hổ, Phúc Đức, Điếu Khách, Trực Phù`.
   - **Lộc Tồn & Vòng Bác Sĩ (1 + 12 sao):**
     - `Lộc Tồn` theo Can năm (`Giáp->Dần, Ất->Mão, Bính/Mậu->Tỵ, Đinh/Kỷ->Ngọ, Canh->Thân, Tân->Dậu, Nhâm->Hợi, Quý->Tý`).
     - Từ `Lộc Tồn` an `Bác Sĩ`, Dương Nam/Âm Nữ đi **thuận**, Âm Nam/Dương Nữ đi **nghịch**: `Bác Sĩ, Lực Sĩ, Thanh Long, Tiểu Hao, Tướng Quân, Tấu Thư, Phi Liêm, Hỷ Thần, Bệnh Phù, Đại Hao, Phục Binh, Quan Phủ`.
   - **Vòng Tràng Sinh (12 sao):** Khởi theo Cục (`Thủy 2 / Thổ 5 -> Thân (8)`, `Mộc 3 -> Hợi (11)`, `Kim 4 -> Tỵ (5)`, `Hỏa 6 -> Dần (2)`), Dương Nam/Âm Nữ đi **thuận**, Âm Nam/Dương Nữ đi **nghịch**: `Tràng Sinh, Mộc Dục, Quan Đới, Lâm Quan, Đế Vượng, Suy, Bệnh, Tử, Mộ, Tuyệt, Thai, Dưỡng`.
8. **Bước 8 — Lục Cát, Lục Sát, Thiên Mã & Tuần / Triệt:**
   - **Lục Cát (6):**
     - `Tả Phụ`: Thìn + `(effMonth - 1)` (thuận); `Hữu Bật`: Tuất - `(effMonth - 1)` (nghịch).
     - `Văn Xương`: Tuất - `hourBranch` (nghịch); `Văn Khúc`: Thìn + `hourBranch` (thuận).
     - `Thiên Khôi`, `Thiên Việt`: theo bảng `khoiVietTable` từ Can năm.
   - **Lục Sát (6) & Thiên Mã (1):**
     - `Kình Dương`: `locTon + 1`; `Đà La`: `locTon - 1`.
     - `Địa Không`: Hợi - `hourBranch`; `Địa Kiếp`: Hợi + `hourBranch`.
     - `Hỏa Tinh`, `Linh Tinh`: Khởi giờ Tý theo Tam Hợp Chi năm (`Dần Ngọ Tuất -> Sửu / Mão`, `Thân Tý Thìn -> Dần / Tuất`, `Tỵ Dậu Sửu -> Mão / Tuất`, `Hợi Mão Mùi -> Dậu / Tuất`), đi thuận/nghịch theo `hoaLinhMode`.
     - `Thiên Mã`: Theo Tam Hợp Chi năm (`Dần Ngọ Tuất -> Thân`, `Thân Tý Thìn -> Dần`, `Tỵ Dậu Sửu -> Hợi`, `Hợi Mão Mùi -> Tỵ`).
   - **Tuần Trung Không Vong (2 cung):** `start = (yearBranch - yearStem) mod 12`, hai cung Tuần là `(start + 10) mod 12` và `(start + 11) mod 12`.
   - **Triệt Lộ Không Vong (2 cung):** `Giáp/Kỷ -> Thân–Dậu`, `Ất/Canh -> Ngọ–Mùi`, `Bính/Tân -> Thìn–Tỵ`, `Đinh/Nhâm -> Dần–Mão`, `Mậu/Quý -> Tý–Sửu`.
9. **Bước 9 — Phụ Tinh Theo Can / Chi / Tháng / Ngày / Giờ / Cố Định (40 sao chuẩn TTL):**
   - **Theo Can năm (6 sao):**
     - `Lưu Hà`: Giáp->Dậu, Ất->Tuất, Bính->Mùi, Đinh->Thân, Mậu->Tỵ, Kỷ->Ngọ, Canh->Mão, Tân->Thìn, Nhâm->Hợi, Quý->Dần. *(Ghi chú `[CẦN XÁC MINH]`: một số bản in khác ghi Đinh->Thìn, Mậu->Ngọ, Canh->Thân).*
     - `Thiên Trù`: Giáp/Đinh->Tỵ, Ất/Mậu/Tân->Ngọ, Bính->Tý, Kỷ->Thân, Canh->Dần, Nhâm->Dậu, Quý->Tuất. *(Ghi chú `[CẦN XÁC MINH]`: dị bản Quý->Hợi).*
     - `Thiên Quan`: Giáp->Mùi, Ất->Thìn, Bính->Tỵ, Đinh->Dần, Mậu->Mão, Kỷ->Dậu, Canh->Hợi, Tân->Dậu, Nhâm->Tuất, Quý->Ngọ.
     - `Thiên Phúc`: Giáp->Dậu, Ất->Thân, Bính->Tý, Đinh->Hợi, Mậu->Mão, Kỷ->Dần, Canh->Ngọ, Tân->Tỵ, Nhâm->Ngọ, Quý->Tỵ.
     - `Quốc Ấn`: `locTon + 8` (kể Lộc Tồn là 1 thuận đến 9).
     - `Đường Phù`: `locTon - 7` (kể Lộc Tồn là 1 nghịch đến 8).
   - **Theo Chi năm (19 sao):**
     - `Thiên Không`: `yearBranch + 1` (trước Thái Tuế 1 cung, đồng cung Thiếu Dương).
     - `Long Trì`: Thìn + `yearBranch`; `Phượng Các`: Tuất - `yearBranch`; `Giải Thần`: Tuất - `yearBranch` (đồng cung Phượng Các).
     - `Thiên Khốc`: Ngọ - `yearBranch`; `Thiên Hư`: Ngọ + `yearBranch`.
     - `Thiên Đức`: Dậu + `yearBranch`; `Nguyệt Đức`: Tỵ + `yearBranch`.
     - `Hồng Loan`: Mão - `yearBranch`; `Thiên Hỷ`: Dậu - `yearBranch` (xung Hồng Loan).
     - `Cô Thần`: Hợi/Tý/Sửu->Dần, Dần/Mão/Thìn->Tỵ, Tỵ/Ngọ/Mùi->Thân, Thân/Dậu/Tuất->Hợi.
     - `Quả Tú`: Hợi/Tý/Sửu->Tuất, Dần/Mão/Thìn->Sửu, Tỵ/Ngọ/Mùi->Thìn, Thân/Dậu/Tuất->Mùi.
     - `Đào Hoa`: Dần/Ngọ/Tuất->Mão, Thân/Tý/Thìn->Dậu, Tỵ/Dậu/Sửu->Ngọ, Hợi/Mão/Mùi->Tý.
     - `Hoa Cái`: Dần/Ngọ/Tuất->Tuất, Thân/Tý/Thìn->Thìn, Tỵ/Dậu/Sửu->Sửu, Hợi/Mão/Mùi->Mùi.
     - `Kiếp Sát`: Thân/Tý/Thìn->Tỵ, Hợi/Mão/Mùi->Thân, Dần/Ngọ/Tuất->Hợi, Tỵ/Dậu/Sửu->Dần.
     - `Phá Toái`: Dần/Thân/Tỵ/Hợi->Dậu, Tý/Ngọ/Mão/Dậu->Tỵ, Thìn/Tuất/Sửu/Mùi->Sửu.
     - `Thiên Tài`: `menhBranch + yearBranch`; `Thiên Thọ`: `thanBranch + yearBranch`.
     - `Đẩu Quân`: `yearBranch - (effMonth - 1) + hourBranch`.
   - **Theo Tháng sinh âm lịch (5 sao):**
     - `Thiên Hình`: Dậu + `(effMonth - 1)`.
     - `Thiên Riêu`: Sửu + `(effMonth - 1)`; `Thiên Y`: đồng cung `Thiên Riêu`.
     - `Thiên Giải`: Thân + `(effMonth - 1)`; `Địa Giải`: Mùi + `(effMonth - 1)`.
   - **Theo Ngày sinh âm lịch (4 sao):**
     - `Tam Thai`: `taPhu + (lunarDay - 1)`; `Bát Tọa`: `huuBat - (lunarDay - 1)`.
     - `Ân Quang`: `vanXuong + lunarDay - 2`; `Thiên Quý`: `vanKhuc - lunarDay + 2`.
   - **Theo Giờ sinh (2 sao):**
     - `Thai Phụ`: Ngọ + `hourBranch`; `Phong Cáo`: Dần + `hourBranch`.
   - **Cố định (4 sao):**
     - `Thiên La`: Thìn (`4`); `Địa Võng`: Tuất (`10`).
     - `Thiên Thương`: cung Nô Bộc (`menh - 7`); `Thiên Sứ`: cung Tật Ách (`menh - 5`).
10. **Bước 10 — Tứ Hóa Bản Mệnh (4 sao + gắn tag `tuHoa`):**
    - Tra bảng `tuHoaTable` theo Can năm → xác định 4 sao gốc khác nhau cho `Hóa Lộc`, `Hóa Quyền`, `Hóa Khoa`, `Hóa Kỵ`.
    - Vừa gắn thuộc tính `tuHoa` lên đúng sao gốc đó, vừa an 4 phụ tinh `Hóa Lộc`, `Hóa Quyền`, `Hóa Khoa`, `Hóa Kỵ` vào đúng cung chứa sao gốc (tổng cộng đủ **108 sao chuẩn Bách Linh Bát Tinh**).
11. **Bước 11 — Đại Hạn, Tiểu Hạn & Nguyệt Hạn:**
    - **Đại Hạn (10 năm/cung):** Khởi từ cung Mệnh ở tuổi `cuc.number`, Dương Nam/Âm Nữ đi **thuận**, Âm Nam/Dương Nữ đi **nghịch** (`from = cuc + step*10`, `to = from + 9`).
    - **Tiểu Hạn (ghi Chi năm trên từng cung):** Khởi tuổi 1 (Chi năm sinh) theo Tam Hợp Chi năm (`Dần Ngọ Tuất -> Thìn`, `Thân Tý Thìn -> Tuất`, `Tỵ Dậu Sửu -> Mùi`, `Hợi Mão Mùi -> Sửu`), Nam đi **thuận**, Nữ đi **nghịch**.
    - **Nguyệt Hạn (`Th1`..`Th12`):** Theo `nguyetHanMode` (mặc định `'from_tieu_han'`: từ cung Tiểu Hạn của năm xem hạn đi nghịch đến `effectiveLunarMonth`, thuận đến `hourBranch` được `Th1`, rồi đi thuận đến `Th12`).

---

## 4. Báo Cáo Bao Phủ Sao Theo Nhóm (108 Sao Chuẩn — Không Độn Sao)

| Nhóm (`group`) | Vòng (`ring`) | Số lượng | Danh sách sao |
|---|---|---:|---|
| `chinh_tinh` | `vong_tu_vi` | 6 | Tử Vi, Thiên Cơ, Thái Dương, Vũ Khúc, Thiên Đồng, Liêm Trinh |
| `chinh_tinh` | `vong_thien_phu` | 8 | Thiên Phủ, Thái Âm, Tham Lang, Cự Môn, Thiên Tướng, Thiên Lương, Thất Sát, Phá Quân |
| `luc_cat` | `none` | 6 | Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc, Thiên Khôi, Thiên Việt |
| `luc_sat` | `none` | 6 | Kình Dương, Đà La, Hỏa Tinh, Linh Tinh, Địa Không, Địa Kiếp |
| `loc_ma` | `vong_loc_ton` / `none` | 2 | Lộc Tồn, Thiên Mã |
| `tu_hoa` | `none` | 4 | Hóa Lộc, Hóa Quyền, Hóa Khoa, Hóa Kỵ *(đồng thời gắn `tuHoa` lên 4 sao gốc)* |
| `phu_tinh` | `vong_thai_tue` | 12 | Thái Tuế, Thiếu Dương, Tang Môn, Thiếu Âm, Quan Phù, Tử Phù, Tuế Phá, Long Đức, Bạch Hổ, Phúc Đức, Điếu Khách, Trực Phù |
| `phu_tinh` | `vong_bac_si` | 12 | Bác Sĩ, Lực Sĩ, Thanh Long, Tiểu Hao, Tướng Quân, Tấu Thư, Phi Liêm, Hỷ Thần, Bệnh Phù, Đại Hao, Phục Binh, Quan Phủ |
| `phu_tinh` | `vong_trang_sinh` | 12 | Tràng Sinh, Mộc Dục, Quan Đới, Lâm Quan, Đế Vượng, Suy, Bệnh, Tử, Mộ, Tuyệt, Thai, Dưỡng |
| `phu_tinh` | `theo_can_nam` | 6 | Lưu Hà, Thiên Trù, Thiên Quan, Thiên Phúc, Quốc Ấn, Đường Phù |
| `phu_tinh` | `theo_chi_nam` | 19 | Thiên Không, Long Trì, Phượng Các, Giải Thần, Thiên Khốc, Thiên Hư, Thiên Đức, Nguyệt Đức, Hồng Loan, Thiên Hỷ, Cô Thần, Quả Tú, Đào Hoa, Hoa Cái, Kiếp Sát, Phá Toái, Thiên Tài, Thiên Thọ, Đẩu Quân |
| `phu_tinh` | `theo_thang` | 5 | Thiên Hình, Thiên Riêu, Thiên Y, Thiên Giải, Địa Giải |
| `phu_tinh` | `theo_ngay` | 4 | Tam Thai, Bát Tọa, Ân Quang, Thiên Quý |
| `phu_tinh` | `theo_gio` | 2 | Thai Phụ, Phong Cáo |
| `phu_tinh` | `co_dinh` | 4 | Thiên La, Địa Võng, Thiên Thương, Thiên Sứ |
| **Tổng cộng** | — | **108** | *(Cộng thêm 2 cờ không vong `tuan: boolean`, `triet: boolean` trên 12 cung)* |

---

## 5. Tổng Hợp Các Điểm `[CẦN XÁC MINH]` Khi Đối Chiếu Lá Số Thực Tế

1. **`[CẦN XÁC MINH]` Lưu Hà (Can Đinh, Mậu, Canh):** Đang dùng khẩu quyết phổ biến tại Việt Nam (`Giáp Dậu, Ất Tuất, Bính Mùi, Đinh Thân, Mậu Tỵ, Kỷ Ngọ, Canh Mão, Tân Thìn, Nhâm Hợi, Quý Dần`); một số trình an sao khác dùng `Đinh Thìn, Mậu Ngọ, Canh Thân`.
2. **`[CẦN XÁC MINH]` Thiên Trù (Can Quý):** Đang dùng `Quý -> Tuất`; một số bản in dùng `Quý -> Hợi`.
3. **`[CẦN XÁC MINH]` Độ sáng phụ tinh (Xương/Khúc, Hỏa/Linh, Thiên Riêu):** Bảng Đắc/Hãm của Lục Cát & Lục Sát đang lấy theo *Tử Vi Đẩu Số Tân Biên*; một vài ô Bình/Đắc (ví dụ Văn Xương/Văn Khúc tại Hợi/Mão, Thiên Riêu tại Dần vs Hợi) có khác biệt nhỏ giữa các tác giả Nam Phái.
4. **`[CẦN XÁC MINH]` Khởi Nguyệt Hạn (`nguyetHanMode`):** Mặc định khởi từ cung **Tiểu Hạn** (`'from_tieu_han'`) theo sách Vân Đằng Thái Thứ Lang; nếu phần mềm đối chiếu của bạn khởi từ cung **Lưu Thái Tuế**, chỉ cần chuyển `nguyetHanMode = 'from_luu_thai_tue'` trong `TuViRuleConfig`.

