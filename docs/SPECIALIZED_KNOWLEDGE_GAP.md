# SPECIALIZED CLASSICAL KNOWLEDGE GAP ANALYSIS (MASTER PROMPT V4.1 — SECTION 15)

> **Ngày lập:** 2026-12-10  
> **Nguyên tắc bắt buộc:**
> 1. `chinese-poetry` là kho văn học và triết học (Nho gia, Kinh Thi, Sở Từ, Cổ văn, Thi từ); **không** được coi là nguồn quy tắc chuyên ngành (`DIRECT_RULE_SOURCE`) cho Tử Vi, Bát Tự, Mai Hoa, Kỳ Môn hay Trạch Nhật.
> 2. Không tự tạo / bịa nội dung cổ thư, không bulk-scrape khi chưa xác minh giấy phép và điều khoản sử dụng (ToS).
> 3. Các nguồn chưa đủ xác minh giấy phép được đánh dấu `PENDING_LICENSE_VERIFICATION`, chưa nạp tự động vào corpus production.

---

## 1. Bảng Phân Tích Khoảng Trống Cổ Thư Chuyên Ngành

| Discipline | Required Source | Existing Coverage | Missing Chapters | Candidate Source | License | Verification Status |
|---|---|---|---|---|---|---|
| **Tử Vi** | *Tử Vi Đẩu Số Toàn Thư* (紫微斗數全書) | `0%` văn bản gốc trong RAG; quy tắc tính toán an sao hiện nằm trong deterministic engine `nam_phai_vn_v1` (`src/lib/ziwei/engine.ts`) | Toàn bộ 4 quyển (An tinh pháp, Thập nhị cung luận, Cách cục, Hạn vận) | Chinese Wikisource (`zh.wikisource.org/wiki/紫微斗數全書`) / Internet Archive (bản in cổ Minh–Thanh) | Public Domain (nguyên bản cổ) / CC BY-SA 4.0 (Wikisource text compilation) | `PENDING_LICENSE_VERIFICATION` (chưa tải, cần kiểm tra dị bản & trích xuất sạch) |
| **Tử Vi** | *Tử Vi Đẩu Số Toàn Tập* (紫微斗數全集) | `0%` văn bản gốc trong RAG | Toàn bộ các thiên bình chú phụ tinh & Tứ Hóa | Wikisource / CText (kiểm tra quyền truy cập API không scrape) | Public Domain (nguyên bản cổ); CText ToS cấm bulk scraping | `PENDING_LICENSE_VERIFICATION` (không bulk-scrape CText) |
| **Tử Vi** | Tài liệu Tử Vi Nam Phái Việt Nam (Vân Đằng Thái Thứ Lang, Thiên Lương...) | `0%` nguyên văn trong RAG (chỉ tham chiếu quy tắc toán học chuẩn hóa ở engine, không sao chép văn bản có bản quyền) | Bản quyền tác giả hiện đại — **không nạp nguyên văn** | Quy tắc chuẩn hóa clean-room & rule registry nội bộ (`src/lib/ziwei/constants.ts`) + SOVANA clean-room MIT metadata | Copyrighted (sách hiện đại) → **KHÔNG INGEST**; chỉ dùng rule specs tự biên soạn MIT | `EXCLUDED_COPYRIGHT` (giữ clean-room rule registry) |
| **Bát Tự** | *Uyên Hải Tử Bình* (淵海子平) | `0%` nguyên văn trong RAG; engine tính Tứ Trụ, Thập Thần, Tàng Can, Đại Vận chạy tất định (`src/lib/bazi/engine.ts`) | Toàn bộ 5 quyển (Thập thần, Cách cục, Dụng thần, Thần sát, Thi quyết) | Chinese Wikisource (`zh.wikisource.org/wiki/淵海子平`) | Public Domain (nguyên bản cổ Tống–Minh) / CC BY-SA 4.0 | `PENDING_LICENSE_VERIFICATION` |
| **Bát Tự** | *Tam Mệnh Thông Hội* (三命通會 — Vạn Dân Anh) | `0%` nguyên văn trong RAG | Toàn bộ 12 quyển (Nạp Âm, Ngũ hành sinh khắc, Nhật thời đoạn) | Chinese Wikisource (`zh.wikisource.org/wiki/三命通會`, bản Tứ Khố Toàn Thư) | Public Domain (Minh) / CC BY-SA 4.0 | `PENDING_LICENSE_VERIFICATION` |
| **Bát Tự** | *Tích Thiên Tủy* (滴天髓) | `0%` nguyên văn trong RAG | Thông thần luận, Lục thân luận, Vượng suy & Điều hậu | Chinese Wikisource (`zh.wikisource.org/wiki/滴天髓`) | Public Domain (nguyên bản cổ; chú giải Nhậm Thiết Tiều đời Thanh) / CC BY-SA 4.0 | `PENDING_LICENSE_VERIFICATION` |
| **Bát Tự** | *Tử Bình Chân Thuyên* (子平真詮 — Thẩm Hiếu Chiêm) | `0%` nguyên văn trong RAG | 48 chương Cách cục & Dụng thần | Chinese Wikisource (`zh.wikisource.org/wiki/子平真詮`) | Public Domain (Thanh — bản gốc không gồm bình chú hiện đại có bản quyền) | `PENDING_LICENSE_VERIFICATION` |
| **Bát Tự** | *Cùng Thông Bảo Giám / Lan Giang Võng* (窮通寶鑑) | `0%` nguyên văn trong RAG | 10 Thiên Can × 12 Nguyệt Lệnh Điều Hậu | Chinese Wikisource (`zh.wikisource.org/wiki/窮通寶鑑`) | Public Domain (Minh–Thanh) / CC BY-SA 4.0 | `PENDING_LICENSE_VERIFICATION` |
| **Lục Hào** | *Chu Dịch* (周易 Kinh Văn, Thoán Truyện, Tượng Truyện) | **100% 64 quẻ + 384 hào (`448` chunks `DIRECT_RULE_SOURCE`)** tại `src/data/hexagramContent.ts` | *Hệ Từ Truyện*, *Thuyết Quái*, *Tự Quái*, *Tạp Quái* (Thập Dực mở rộng) | `src/data/hexagramContent.ts` (đang dùng) + Wikisource *Chu Dịch Thập Dực* | Project MIT + Public Domain cổ văn | `VERIFIED_CORE_ACTIVE` (64 quẻ) / `PENDING_EXPANSION` (Thập Dực) |
| **Lục Hào** | *Tăng San Bốc Dịch* (增刪卜易 — Dã Hạc Lão Nhân) | `0%` nguyên văn trong RAG; thuật toán Nạp Giáp / Lục Thân / Lục Thú / Tuần Không chạy ở `src/utils/hexagram.ts` | Nguyên văn các chương Dụng Thần, Nguyên/Kỵ/Cừu Thần, Nhật Nguyệt kiến, Tuần Không, Tam Hợp | Chinese Wikisource (`zh.wikisource.org/wiki/增刪卜易`) | Public Domain (Thanh) / CC BY-SA 4.0 | `PENDING_LICENSE_VERIFICATION` |
| **Lục Hào** | *Bốc Phệ Chính Tông* (卜筮正宗 — Vương Hồng Tự) | `0%` nguyên văn trong RAG | Thập bát vấn đáp, Hoàng Kim Sách thiên kim phú | Chinese Wikisource (`zh.wikisource.org/wiki/卜筮正宗`) | Public Domain (Thanh) / CC BY-SA 4.0 | `PENDING_LICENSE_VERIFICATION` |
| **Mai Hoa** | *Mai Hoa Dịch Số* (梅花易數 — Thiệu Ung quy thuộc) | `0%` nguyên văn trong RAG; engine khởi quẻ & Thể Dụng chạy tại `src/lib/meihua/meihuaEngine.ts` | Quyển 1–5 (Tượng số dịch lý, Thể Dụng sinh khắc, 18 loại chiêm nghiệm) | Chinese Wikisource (`zh.wikisource.org/wiki/梅花易數`) | Public Domain (Tống–Minh) / CC BY-SA 4.0 | `PENDING_LICENSE_VERIFICATION` |
| **Kỳ Môn** | *Kỳ Môn Độn Giáp Thống Tông* (奇門遁甲統宗) | `0%` nguyên văn trong RAG; engine Thời gia Chuyển bàn chạy độc lập tại `src/lib/qimen/qimenEngine.ts` (xác nhận SOVANA không có Kỳ Môn) | Toàn bộ các thiên Dương Độn/Âm Độn, Cửu Tinh, Bát Môn, Bát Thần, Cách cục khắc ứng | Chinese Wikisource / Internet Archive (bản Tứ Khố / cổ bản) | Public Domain (Minh–Thanh) | `PENDING_LICENSE_VERIFICATION` |
| **Kỳ Môn** | *Độn Giáp Diễn Nghĩa* (遁甲演義 — Trình Đạo Sinh) | `0%` nguyên văn trong RAG | Quyển 1–4 | Chinese Wikisource (`zh.wikisource.org/wiki/遁甲演義`) | Public Domain (Minh, Tứ Khố Toàn Thư) / CC BY-SA 4.0 | `PENDING_LICENSE_VERIFICATION` |
| **Trạch Nhật** | *Hiệp Kỷ Biện Phương Thư* (協紀辨方書 — Khâm định đời Thanh) | `0%` nguyên văn trong RAG; Thập Nhị Kiến Trừ & Giờ Hoàng Đạo chạy tất định tại `src/lib/electional/trachNhatEngine.ts` | Toàn bộ 36 quyển (Bản nguyên, Nghĩa lệ, Thần sát, Dụng sự nghi kỵ) | Chinese Wikisource (`zh.wikisource.org/wiki/協紀辨方書`) | Public Domain (Thanh, 1741) / CC BY-SA 4.0 | `PENDING_LICENSE_VERIFICATION` |

---

## 2. Quy Tắc Thực Thi Trong Hệ Thống Hiện Tại (Evidence Authority)

1. **Ranh giới tuyệt đối:** Khi Qwen AI luận giải Tử Vi, Bát Tự, Kỳ Môn, Mai Hoa hoặc Trạch Nhật:
   - Mọi vị trí sao, Tứ Trụ, Dụng Thần, Quẻ Chủ/Hỗ/Biến, Cửu Cung/Bát Môn đều đến từ **Deterministic Calculation Engine** (`Fact IDs` + `Rule IDs`).
   - `routeRagQuery()` và `buildStructuredQwenRagContext()` tự động chèn mục `[5. KHOẢNG TRỐNG DỮ LIỆU / GIỚI HẠN BẰNG CHỨNG]` cảnh báo rõ `chinese-poetry` chỉ là `DOCTRINAL_SOURCE` / `CULTURAL_CONTEXT` / `ILLUSTRATIVE_REFERENCE`.
   - `validateRagCitations()` hậu kiểm đầu ra để chặn mọi trích dẫn giả hoặc dùng Luận Ngữ/Kinh Thi/Đường Thi chứng minh quy tắc an sao.
2. **Lộ trình nạp hợp pháp tiếp theo (khi được người dùng phê duyệt):**
   - Tải chính thức từng tác phẩm Public Domain từ **Wikisource API (`action=parse`, ghi rõ CC BY-SA 4.0 + bản gốc Public Domain + revision ID)** thay vì scrape CText; lưu trong `data_sources/specialized_classics/` với manifest giấy phép riêng và kiểm định từng chương trước khi gắn `DIRECT_RULE_SOURCE`.

