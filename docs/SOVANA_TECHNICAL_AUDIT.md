# SOVANA TECHNICAL & LICENSE AUDIT (PHASE R0)

- **Repository đã kiểm toán**: `https://github.com/nguyenthanhthe/sovana`
- **Commit kiểm toán**: `f3e7f3a` (`v0.2.0`)
- **Kiểm tra npm registry**:
  - `@sovana/geo-time`, `@sovana/kernel`, `@sovana/solver`, `@sovana/mcp`: **404 Not Found** trên npmjs.org (chưa publish dưới scope `@sovana/*`).
  - `sovana-mcp@0.5.0`: tồn tại trên npmjs.org nhưng mang giấy phép **`AGPL-3.0-only`**!

---

## 1. Kiểm toán giấy phép & nguồn gốc (License & Provenance)

| Nguồn | Phiên bản | Giấy phép | Kết luận cho Chu Dịch Thư Viện (MIT) |
|---|---|---|---|
| `github.com/nguyenthanhthe/sovana` (`f3e7f3a`) | `0.2.0` | **MIT License** (`Copyright (c) 2026 Nguyễn Thanh Thế`) + GeoNames `CC BY 4.0` attribution (`CREDITS.md`), zero `CC BY-NC-SA` | **Hợp lệ để tham khảo thuật toán / adapter** nếu giữ nguyên copyright notice & GeoNames CC BY 4.0 attribution |
| `vanmenh-tuvi.vercel.app` (Web app) | `2.0.0` / `0.7.1` | **`AGPL-3.0-only`** | **KHÔNG sao chép mã nguồn, UI code, hình ảnh, nội dung luận giải** |
| npm `sovana-mcp@0.5.0` | `0.5.0` | **`AGPL-3.0-only`** | **KHÔNG cài làm dependency trong codebase MIT**; chỉ có thể cấu hình riêng phía dev MCP nếu người dùng tự chọn |

---

## 2. Đánh giá từng Package trong SOVANA v0.2.0 (MIT)

### 2.1. `@sovana/geo-time` (`packages/geo-time`, ~16.8 KB gzip)
- **Ưu điểm nổi bật**:
  - Dữ liệu lịch sử múi giờ Việt Nam theo vĩ tuyến 17 (`specs/geo/vn_tz_regimes.json`: 1945 UTC+9, 1960–1975 VNCH UTC+8 vs VNDCCH UTC+7, 13/06/1975 thống nhất UTC+7).
  - Ánh xạ địa danh hành chính Việt Nam 2 chiều `63 ↔ 34` tỉnh/thành (`Nghị quyết 202/2025/QH15`) kèm bí danh lịch sử (`Sài Gòn`, `Gia Định`, `Hà Tây`, v.v.).
  - Ephemeris nhị phân NASA JPL `DE440s` (1900–2100, `58.9 KB`), phân biệt lịch Âm Việt Nam `UTC+7` (`121-CP`) và lịch Trung Quốc `UTC+8`.
- **Đối chiếu với `src/lib/calendar/` hiện có**:
  - Engine hiện tại của Chu Dịch Thư Viện đã có JDN, Hồ Ngọc Đức/Meeus Âm↔Dương 1900–2100, 24 Tiết khí biểu kiến, NOAA EoT, `Intl.DateTimeFormat` IANA timezone/DST quốc tế, và 3 chế độ giờ sinh.
  - **Cần bổ sung ngay cho engine của ta**: (1) Quy tắc múi giờ lịch sử Việt Nam trước 1975 (Nam UTC+8 vs Bắc UTC+7), và (2) Ánh xạ địa danh cũ/mới (Sài Gòn, Gia Định, Hà Tây, 63↔34) có ghi nhận nguồn MIT/statutory!

### 2.2. `@sovana/kernel` (`packages/kernel`, ~23.0 KB gzip)
- **Thực tế có trong v0.2.0**:
  - `ziwei.ts`: Tử Vi 2 trường phái (`nam-phai` 109 sao + `toan-thu`), `sihua.ts`, `patterns.ts` (49 cách cục Toàn Thư Q.1).
  - `bazi.ts`: Tứ Trụ, Thập Thần, *Cùng Thông Bảo Giám* Điều Hậu, đánh giá vượng suy định lượng (`bps`).
  - `liuyao.ts`: 64 quẻ Chu Dịch & Mai Hoa cơ bản.
- **Thực tế KHÔNG có trong v0.2.0**:
  - **Không có Kỳ Môn Độn Giáp**.
  - **Không có Trạch Nhật** (Trạch Nhật chỉ có trên bản AGPL-3.0 `sovana@0.5.0`).
  - **Không có Bắc Phái Phi Tinh** trong repo MIT v0.2.0 (chỉ có trên bản AGPL-3.0 `0.5.0`).

### 2.3. `@sovana/solver` (`packages/solver`, ~25.3 KB gzip)
- **Thực tế có trong v0.2.0**:
  - `dag.ts`: Forward-chaining DAG rule solver có tracking mâu thuẫn paraconsistent.
  - `rectify.ts`: Bayesian birth-hour rectifier. *(Lưu ý V3: không dùng điểm xác suất Bayes làm khẳng định tuyệt đối về giờ sinh thật!)*
  - `hopban.ts`: Hợp Bàn 2 lá số (`HON_NHAN`, `HOP_TAC`) kèm cross-chart Phi Hóa và 5 trụ cột đối chiếu. *(Lưu ý V3: Chu Dịch Thư Viện trình bày định tính có điều kiện, không dùng điểm % tương hợp thiếu căn cứ thực nghiệm!)*

### 2.4. `@sovana/mcp` & 5 Domain Skills (`skills/thay-*`)
- Đã đọc thực tế `packages/mcp/README.md` và `SKILL.md` của 5 domain skills (`thay-tu-vi`, `thay-dinh-gio`, `thay-bat-tu`, `thay-gieo-que`, `thay-hop-ban`).
- **Quy tắc hữu ích đã rút ra để áp dụng vào hệ thống của ta**:
  - Không bao giờ để LLM ước lượng lịch, tiết khí hay vị trí sao.
  - Khảo giờ sinh chỉ dựa trên các đặc trưng cấu trúc có thể kiểm chứng (không dùng mô tả tính cách chung chung).
  - Hợp Bàn phải phân biệt rõ chiều tương tác bất đối xứng (`A → B` khác `B → A`), không dùng định kiến dân gian "Tứ hành xung" đơn giản, không phán quyết ly hôn/đổ vỡ.
- **Không thực thi script bên ngoài chưa kiểm duyệt** và không phụ thuộc vào runtime Python (`sovana` Python package không cần thiết vì stack Chu Dịch Thư Viện là thuần TypeScript + Node).

