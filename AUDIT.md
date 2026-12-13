# AUDIT.md — Khảo Sát Toàn Diện Hệ Thống Tử Vi Đẩu Số (Giai Đoạn 0)

> **Phạm vi:** Chỉ đọc mã nguồn hiện tại trên nhánh `main` (`5d3e8d2`), chưa sửa bất kỳ file mã nguồn nào.  
> **Mục tiêu:** Chẩn đoán nguyên nhân gốc cho 5 hạng mục nâng cấp và lập kế hoạch triển khai tuần tự theo từng cổng nghiệm thu (Giai đoạn 1 → 4).

---

## 1. Sơ Đồ Module Hiện Tại

```text
src/lib/calendar/                    # Tầng Lịch Pháp (thuần hàm)
├── astronomy.ts                     # JDN, New Moon (Meeus/Hồ Ngọc Đức), Solar Longitude, EoT
├── lunar.ts                         # solarToLunar / lunarToSolar (1900–2100, mặc định UTC+7)
├── sexagenary.ts                    # Can Chi năm/tháng/ngày/giờ, Nạp Âm 60 Hoa Giáp, ZiHourRule
├── solarTime.ts                     # 46 địa điểm, lịch sử múi giờ VN (1945, 1960–1975), True Solar Time
└── birthTimeCandidates.ts           # Phân giải 3 chế độ độ chính xác giờ sinh

src/lib/ziwei/                       # Tầng Engine An Sao & Luận Giải Cấu Trúc
├── types.ts                         # ZiWeiChart, PalaceData, PlacedStar, Graph, Pattern
├── constants.ts                     # Bảng quy tắc `nam_phai_vn_v1` (CHƯA có stars.registry)
├── engine.ts                        # calculateZiWeiChart() — CHỈ AN 64 SAO
├── relationships.ts                 # Tam Phương Tứ Chính, Nhị Hợp, Giáp Cung, Knowledge Graph
├── patterns.ts                      # Nhận diện cách cục 3 tầng (chỉ mới xét các sao hiện có)
├── temporalEngine.ts                # Đại Hạn, Tiểu Hạn, Lưu Niên, Lưu Nguyệt, Khảo giờ sinh
├── interpretationEngine.ts          # Sinh báo cáo 12 cung A–M & 12 chương 4 tầng (deterministic)
├── consistencyValidator.ts          # Kiểm tra cấu trúc/ngữ nghĩa (CHƯA kiểm tra allowlist sao LLM)
└── reportOrchestrator.ts            # Điều phối sinh báo cáo theo từng mục

src/components/ziwei/                # Tầng Render Lá Số & Không Gian Làm Việc
├── ZiWeiWorkspacePage.tsx           # Shell 3 vùng, điều hướng studio/report/temporal/bazi/hopban/trachnhat
├── NatalChartForm.tsx               # Biểu mẫu nhập ngày giờ nơi sinh (thiếu tùy chọn leapMonthRule/yearBoundary)
├── NatalChartGrid.tsx               # Lưới 4×4 + Thiên Bàn + SVG nối cung (BỎ RƠI 24 SAO KHI RENDER!)
├── PalaceInspector.tsx              # Thanh kiểm tra cung bên phải + tab "Qwen AI & Hỏi Đáp"
├── AdvancedReportView.tsx           # Hiển thị báo cáo 12 cung / 12 chương
└── TemporalAnalysisView.tsx         # Hiển thị Đại/Tiểu/Nguyệt hạn & đối chiếu quá khứ

src/utils/export/exportZiWeiPng.ts   # Xuất SVG/PNG lá số (cắt bớt sao & hard-code 21 mã hex)

src/lib/rag/ & api/                  # Tầng Cổ Thư RAG & API Luận Giải
├── data/rag/{corpus,documents,manifest}.json  # 3.048 chunks (448 Chu Dịch + 2.600 chinese-poetry; 0 CHUNK TỬ VI)
├── src/lib/rag/{retriever,router,normalize,parsers,citationValidator}.ts
├── src/lib/ai/{ziweiPrompt,cloudProvider,clientCloudSettings,ichingPrompt,browserOllama}.ts
├── api/ai/{ziwei,health,interpret}.ts         # Endpoint SSE gọi Qwen/Ollama/Cloud (lộ tên AI/model/route)
└── api/rag/{stats,search,explain}.ts          # Endpoint tra cứu cổ thư RAG
```

---

## 2. Nguyên Nhân Gốc Của Lỗi Thiếu Sao & Sai Lệch Dữ Liệu

### 2.1. Bảng Tóm Tắt 5 Nguyên Nhân Gốc (File / Hàm / Dòng Cụ Thể)

| # | Nguyên nhân gốc | Vị trí chính xác | Tác động thực tế |
|---|---|---|---|
| **R1** | **Engine chỉ an 64/105+ sao** — bỏ trống hoàn toàn toàn bộ nhóm `phu_tinh` (~46+ sao) | `src/lib/ziwei/engine.ts` (`calculateZiWeiChart`, dòng `253–381`) & `src/lib/ziwei/types.ts:72` | Mặc dù khai báo `StarCategory = ... \| 'phu_tinh'`, `engine.ts` chỉ an: 14 Chính tinh (`281–309`), 6 Lục Cát (`320–326`), 2 Lộc Mã (`330–331`), 6 Lục Sát (`332–346`), 12 vòng Thái Tuế (`349–351`), 12 vòng Bác Sĩ (`354–357`), 12 vòng Tràng Sinh (`360–364`) = **đúng 64 sao**. Hoàn toàn vắng mặt ~46+ phụ tinh theo Can/Chi/Tháng/Ngày/Giờ/Cố định (xem §2.2). |
| **R2** | **UI lưới 12 cung tự lọc bỏ 24 sao đã an** (chỉ vẽ 40/64 sao!) | `src/components/ziwei/NatalChartGrid.tsx` (`renderPalaceCell`, dòng `81–84`, `171–192`) | Chỉ render `chinh_tinh` (14), `luc_cat`+`loc_ma` (8), `luc_sat` (6), `trang_sinh` (12) = **40 sao**. Bỏ rơi hoàn toàn `thai_tue` (12 sao: Thái Tuế, Tang Môn, Bạch Hổ, Quan Phù, Tuế Phá, Điếu Khách…) và `bac_si` (12 sao: Bác Sĩ, Thanh Long, Tiểu/Đại Hao, Phục Binh, Tướng Quân…) và mọi `phu_tinh`. Tương tự, `src/utils/export/exportZiWeiPng.ts:45-47` vừa bỏ rơi các vòng này vừa `.slice(0, 5)` cắt bớt cát/sát tinh. |
| **R3** | **Tầng prompt luận giải cũng tự lọc bỏ 24 sao** | `src/lib/ai/ziweiPrompt.ts` (`formatStars`, dòng `61–62`) | Lọc cứng `s.category !== 'thai_tue' && s.category !== 'bac_si'`, khiến bài luận giải mất sạch Thái Tuế, Tang Hổ, Thanh Long, Đại/Tiểu Hao, Phục Binh… |
| **R4** | **Thiếu độ sáng Miếu/Vượng/Đắc/Bình/Hãm cho phụ tinh cốt lõi** | `src/lib/ziwei/engine.ts` (dòng `320–346`) & `src/lib/ziwei/constants.ts:97-113` | Chỉ có bảng độ sáng cho 14 chính tinh. Toàn bộ Xương Khúc, Tả Hữu, Khôi Việt, Lộc Mã, Kình Đà, Hỏa Linh, Không Kiếp đều có `brightness: null`. |
| **R5** | **Lỗi ranh giới Giờ Tý sớm (`23:00–23:59`), Tháng nhuận & Nhập Âm lịch** | `src/lib/ziwei/engine.ts` (dòng `170–191`, `217–218`, `278`, `452–470`) & `src/lib/calendar/sexagenary.ts:174-191` | (a) Khi `hour = 23` và `ziHourRule = 'early_zi_next_day'`, `sexagenary.ts:176` cộng `+1` vào `effectiveJdn` (chỉ đổi Can Chi ngày/giờ), nhưng `engine.ts:170` **không dịch `lunarDate.day/month/year` sang hôm sau** → Tử Vi (an theo `lunarDate.day` dòng `278`) và Mệnh/Thân (an theo `lunarDate.month` dòng `217–218`) bị tính nhầm sang ngày cũ! (b) Khi `calendarType === 'lunar'` (`engine.ts:173-182`), bỏ qua hoàn toàn `computeSolarTime`. (c) Chưa có tham số `leapMonthRule` và `yearBoundary`. (d) `engine.ts:460` đẩy `annual` Tứ Hóa trực tiếp vào `palaces[].stars[].transformations` (trộn tầng lưu niên vào dữ liệu bản mệnh). (e) Schema `PalaceData` thiếu `tieuHan` và `nguyetHan` trong JSON lá số chuẩn. |

### 2.2. Danh Sách ~46+ Phụ Tinh Chuẩn Hiện Đang Bị Thiếu Trong `engine.ts`

- **Theo Thiên Can năm (8+ sao):** `Lưu Hà`, `Thiên Trù`, `Thiên Quan`, `Thiên Phúc`, `Quốc Ấn`, `Đường Phù`, `Lưu Niên Văn Tinh` *(cần xác minh tên gọi: Thiên Văn/Văn Tinh)*, `Thiên Khôi/Việt` *(đã có nhưng cần xác minh dị bản Can Giáp/Mậu/Canh/Tân)*.
- **Theo Địa Chi năm (18+ sao):** `Đào Hoa`, `Hồng Loan`, `Thiên Hỷ`, `Long Trì`, `Phượng Các`, `Thiên Khốc`, `Thiên Hư`, `Cô Thần`, `Quả Tú`, `Hoa Cái`, `Kiếp Sát`, `Phá Toái`, `Thiên Đức`, `Nguyệt Đức`, `Thiên Không` *(phân biệt rõ với Địa Không)*, `Giải Thần` *(đồng cung Phượng Các)*, `Đẩu Quân`, `Thiên Tài`, `Thiên Thọ` *(từ Mệnh/Thân đếm theo Chi năm)*.
- **Theo Tháng sinh âm lịch (7+ sao):** `Thiên Hình`, `Thiên Riêu`, `Thiên Y` *(đồng cung Thiên Riêu)*, `Thiên Giải`, `Địa Giải`, `Thiên Nguyệt`, `Âm Sát`, `Thiên Vu`.
- **Theo Ngày sinh âm lịch (4 sao):** `Tam Thai`, `Bát Tọa` *(từ Tả Phụ/Hữu Bật)*, `Ân Quang`, `Thiên Quý` *(từ Văn Xương/Văn Khúc)*.
- **Theo Giờ sinh (2 sao):** `Thai Phụ`, `Phong Cáo`.
- **Cố định theo cung (4 sao):** `Thiên La` (Thìn), `Địa Võng` (Tuất), `Thiên Thương` (cung Nô Bộc), `Thiên Sứ` (cung Tật Ách).

### 2.3. Cách Tái Hiện Nhanh Lỗi Thiếu Sao & Lỗi Giờ Tý

1. **Tái hiện thiếu sao trên UI:** Mở `?tab=tuvi`, lập lá số bất kỳ (ví dụ Nam `15/08/1990 09:30`), kiểm tra lưới 12 cung trong `NatalChartGrid.tsx`:
   - Tổng sao engine trả ra trong `chart.palaces.flatMap(p => p.stars).length === 64` (vắng toàn bộ Đào Hoa, Hồng Loan, Thiên Hỷ, Thiên Hình, Thiên Riêu, Cô Thần, Quả Tú, Long Trì, Phượng Các, Khốc Hư, Quang Quý, Thai Tọa…).
   - Tổng sao hiển thị trên 12 ô lưới chỉ là `40/64` vì `Thai Tuế` (12 sao) và `Bác Sĩ` (12 sao) bị bỏ qua ở `NatalChartGrid.tsx:81-84`.
2. **Tái hiện lỗi ranh giới Giờ Tý (`23:30`):** Gọi `calculateZiWeiChart({ gender: 'male', calendarType: 'solar', year: 1990, month: 8, day: 15, hour: 23, minute: 30, timeStandard: 'local_clock', ziHourRule: 'early_zi_next_day' })`:
   - `pillars.day` đã chuyển sang ngày 16/08 dương lịch (`Quý Sửu`), nhưng `lunarDate.day` vẫn là `25` (thay vì `26` của ngày hôm sau) → sao Tử Vi tại `engine.ts:278` an nhầm vị trí theo ngày 25!
3. **Tái hiện điểm yếu của bộ test hiện tại (`src/lib/ziwei/ziwei.test.ts`):**
   - Bộ test hiện tại chỉ kiểm tra 1 lá số mẫu duy nhất (`15/08/1990 09:30`), chỉ assert 14 chính tinh + 4 Tứ Hóa + Tuần/Triệt (KHÔNG kiểm tra vị trí từng chính tinh/phụ tinh theo nguồn độc lập, KHÔNG kiểm tra tháng nhuận, giờ Tý 23h vs 0h, năm giáp ranh Tết, 4 tổ hợp Âm/Dương Nam/Nữ, và chưa có property-based test trên ≥ 5.000 mẫu).

---

## 3. Khảo Sát Màu Sắc, Design Tokens & Lệch Phong Cách UI

### 3.1. Hạn Chế Của Token Hiện Tại (`src/styles/index.css`)
- **Thiếu file `tokens.css` độc lập và thiếu hoàn toàn hệ token Ngũ Hành 5 hành tiết chế** (`Kim / Mộc / Thủy / Hỏa / Thổ` có tỷ lệ tương phản đạt chuẩn AA và không chỉ dựa vào màu).
- **Thiếu token `motion` (`--duration-*`, `--ease-*`) và thiếu quy tắc kiểm soát `prefers-reduced-motion` đồng bộ** cho toàn bộ hiệu ứng lưới cung.
- **Tồn tại nhiều bí danh token cũ trùng lặp** (`--amber`, `--stone`, `--dark`, `--accent-purple`, `--accent-blue`, `--white`, `--black` ở `index.css:47-68`) và chú thích đầu file (`#F9F6F0`, `#B91C1C`, `#C5A059` ở dòng `3–5`) lệch với giá trị thực tế (`#F4F1E8`, `#9C382E`, `#A1854D` ở dòng `16–41`).
- **Tương phản đáng ngờ cần đo bằng script CI:**
  - `.seal-stamp` dark mode hard-code `#FCA5A5` / `#DC2626` (`index.css:245-246`).
  - `--text-subtle: #6E7B75` trên `--bg-main: #F4F1E8` (~3.85:1 — **dưới 4.5:1** cho chữ nhỏ!).
  - `--gold: #A1854D` trên `--bg-card: #FCFBF7` (~3.17:1 — **dưới 4.5:1** nếu dùng làm màu chữ thường!).
  - `--text-subtle: #78716C` trên `--bg-card: #15181E` (~3.88:1 — **dưới 4.5:1**!).
  - Không có watermark SVG phong cách hoàng tộc Nam Á (mandala, sen cách điệu, jali, filigree/vòm cung) và chưa có trang xem thử `/dev/watermark`.

### 3.2. Danh Sách File Hard-Code Mã Màu (Hex / `rgba` / Tailwind Palette) Ngoài `index.css`

- **Hard-code hex / `rgb()` / `rgba()` (18 tệp, tổng 261 vị trí):**
  - `src/styles/tarot.css` (66 matches — phong cách tím/neon cũ lệch hệ thống)
  - `src/components/ui/AIReadingDisplay.tsx` (51 matches)
  - `src/components/ui/ReadingSynthesis.tsx` (46 matches)
  - `src/utils/export/exportZiWeiPng.ts` (21 matches: `#202E29`, `#345B50`, `#9C382E`, `#A1854D`, `#F4F1E8`…)
  - `src/utils/export/buildManualChartSvg.ts` (17 matches)
  - `src/components/sections/TarotSection.tsx` (10 matches)
  - `src/components/ui/HexagramChart.tsx` (7 matches) & `src/utils/export/svgElements.ts` (7 matches)
  - `src/components/KinhDichPage.tsx` (5 matches) & `src/data/canchi.ts` (5 matches — màu 5 hành hard-code)
  - `src/components/iching/OllamaStatusBar.tsx` (3), `GallerySection.tsx` (3), `HeroSection.tsx` (3), `FoundationSection.tsx` (2), `GalleryModal.tsx` (2), `kinh-dich-vip.css` (2), `Header.tsx` (1), `NatalChartGrid.tsx` (`rgba(161, 133, 77, 0.06)` ở dòng `347`).
- **Hard-code Tailwind palette (`emerald-*`, `amber-*`, `rose-*`, `white`, `black`… — 13 tệp):**
  - `src/components/sections/FoundationSection.tsx` (14 dòng)
  - `src/components/rag/KnowledgeBaseExplorer.tsx` (9 dòng: `emerald-500/10`, `amber-500/10`, `rose-500/10`…)
  - `src/components/iching/OllamaStatusBar.tsx` (5), `TarotSection.tsx` (5)
  - `src/components/ziwei/NatalChartGrid.tsx` (3 dòng: `text-white` cứng ở dòng `111`, `155`, `202`)
  - `Header.tsx` (2), `GallerySection.tsx` (2), `HeroSection.tsx` (2), `KinhDichPage.tsx` (1), `CloudAiSettingsDialog.tsx` (1), `sheet.tsx` / `dialog.tsx` / `alert-dialog.tsx` (3).
- **Lệch phong cách & Responsive/UX của bảng lá số:**
  - `NatalChartGrid.tsx:90-101` dùng React state click để đổi highlight Tam Phương Tứ Chính (re-render toàn bộ 12 ô cung); chưa tách cơ chế hover/focus nhẹ bằng class CSS/attribute và chưa có bottom sheet chi tiết cung/sao trên mobile (`360px` / `390px`), khiến mobile phải cuộn rất dài xuống dưới mới thấy `PalaceInspector`.
  - Chưa có micro-interactions an sao tuần tự và hiệu ứng ánh kim nhẹ trên viền Thiên Bàn (có hỗ trợ `prefers-reduced-motion`).

---

## 4. Hạn Chế Của Pipeline RAG & Luận Giải Hiện Tại

| Thành phần | Hiện trạng kiểm chứng trong code | Hạn chế & Khoảng trống cần khắc phục ở Giai đoạn 2 |
|---|---|---|
| **Kho dữ liệu & Chunking** | `data/rag/corpus.json` có 3.048 chunk (`448` Chu Dịch + `2.600` văn học/Nho gia `chinese-poetry`). **0 chunk chuyên ngành Tử Vi Đẩu Số** (`citationValidator.ts:55-61` tự thừa nhận `directRuleSources.length === 0`). | Thiếu kho tri thức Tử Vi chuẩn hóa theo đơn vị ngữ nghĩa: `sao × trạng thái (M/V/Đ/B/H)`, `sao × cung`, `tổ hợp sao / cách cục`, `ý nghĩa 12 cung`, `Tam Phương Tứ Chính / Giáp / Nhị Hợp / Xung Chiếu`, `Tứ Hóa`, `Đại/Tiểu Hạn`. |
| **Metadata Schema** | `src/types/rag.ts` chỉ có `collection`, `dynasty`, `author`, `domains`, `evidence_role`. | Chưa có bộ metadata Tử Vi có cấu trúc: `id, type, stars[], star_group, palace, status, pattern, interpretation_kind, element, source, version`. |
| **Retrieval & Reranking** | `api/ai/ziwei.ts:279-303` ghép chuỗi từ khóa tự do (`"cung Mệnh tu thân xử thế..."`) gửi vào `retrieveMultiHop()`. Trên Vercel (`vectors.bin` gitignored), dense embedding bị tắt (chỉ còn BM25). Không có bước rerank. | Chưa sinh truy vấn có cấu trúc trực tiếp từ JSON lá số (sao thực có + trạng thái + sao Tam Phương Tứ Chính); chưa **lọc cứng theo metadata** (`palace`, `stars[]`, `status`); chưa có tầng **rerank** trước khi lấy top-k; cần cơ chế embedding chạy được cả trên Vercel hoặc vector store nhẹ cho kho Tử Vi. |
| **Chống bịa sao (Anti-hallucination)** | `src/lib/ai/ziweiPrompt.ts:171-190` (`validateZiWeiOutput`) chỉ kiểm tra 2 regex (`xx/100` và 4 cụm từ khẳng định). `api/ai/ziwei.ts:101,352` đặt `temperature: 0.45`, đầu ra là Markdown tự do, không bắt buộc JSON/cấu trúc và không truyền **allowlist tên sao**. | **Rủi ro bịa sao cao:** LLM có thể tự nhắc tới sao không có trên cung/lá số mà bộ hậu kiểm vẫn chấm `valid: true`. Thiếu hẳn **bộ kiểm tra hậu kỳ dùng `stars.registry`** để quét mọi tên sao trong output, đối chiếu với allowlist sao thực tế của lá số/cung và tự động lọc/sinh lại khi vi phạm; `temperature` nên hạ thấp (`0.15–0.25`). |
| **Đánh giá (Evaluation)** | `data/rag/eval_dataset_120.json` và `eval_holdout_50.json` chỉ đánh giá truy xuất Kinh Thi/Luận Ngữ/Chu Dịch. | Chưa có bộ benchmark **≥ 20 lá số/câu hỏi Tử Vi** đo trước/sau: tỷ lệ bịa sao (mục tiêu `0%`), `recall@k`, và tỷ lệ câu có trích `chunk_id`. |

---

## 5. Kiểm Kê Toàn Bộ Dấu Vết AI Đang Bị Lộ (Giai Đoạn 4)

Kết quả quét toàn bộ repository cho thấy dấu vết AI/LLM/RAG/Model đang lộ ở **6 lớp**:

1. **HTML Meta & Tiêu đề trang (`index.html`):**
   - Dòng `7`: `<title>Chu Dịch Thư Viện · Tử Vi Đẩu Số, Bát Tự, Kinh Dịch & Cổ Thư AI</title>`
   - Dòng `10`: `meta description` chứa `"kho cổ thư RAG và Qwen AI trực tuyến"`
2. **Giao diện người dùng (UI copy, nút bấm, nhãn, biểu tượng `Sparkles`/`Cpu`/`Cloud`):**
   - `src/components/Header.tsx`: nút `"Qwen Cloud"` / `"Qwen Local"` / `"Cấu hình AI"`, mở hộp thoại `CloudAiSettingsDialog.tsx` (lộ toàn bộ `Groq Cloud`, `Qwen3-32B`, `Alibaba Qwen Cloud (DashScope)`, `OpenRouter`, `Ollama Local`, `API Key`, `GROQ_API_KEY`, `QWEN_API_KEY`).
   - `src/components/ziwei/PalaceInspector.tsx`: tab `"Qwen AI & Hỏi Đáp"` (dòng `161`), nút `"Luận Qwen"` kèm icon `<Sparkles>` (dòng `200–201`), trạng thái `"Đang kết nối Qwen AI..."` (dòng `75`), hiển thị tên `modelUsed` (`qwen3:8b`, `qwen/qwen3-32b`).
   - `src/components/ziwei/AdvancedReportView.tsx`: nút/nhãn liên quan Qwen AI & RAG (`11` vị trí).
   - `src/components/ziwei/NatalChartForm.tsx`: dòng `"không sử dụng AI để an sao"` (`5` vị trí nhắc từ AI).
   - `src/components/rag/KnowledgeBaseExplorer.tsx`: badge `"Kho Cổ Thư RAG · Hybrid Retrieval"`, `"Qwen AI (qwen3:8b)"`, `"Embedding (qwen3-embedding:0.6b)"`, `"BM25"`, `"Vector Dense"`, `"Hybrid (RRF)"`, `"Xem Trace truy xuất"` (`25` vị trí).
   - `src/components/sections/HeroSection.tsx`: `"Kho Cổ Thư RAG và Qwen AI trực tuyến"`, icon `<Sparkles>`.
   - `src/components/Footer.tsx:15`: `"Cổ Thư RAG · Qwen Cloud AI"`.
   - `src/components/KinhDichPage.tsx` (`46` vị trí), `OllamaStatusBar.tsx` (`30` vị trí), `ThinkingAccordion.tsx` (`4` vị trí), `AIReadingDisplay.tsx` (`5` vị trí), `public/assets/oracle-reading.svg` (`1` vị trí).
3. **Client-side LLM & Key Leak (vi phạm nguyên tắc "gọi LLM chỉ ở server"):**
   - `src/lib/ai/clientCloudSettings.ts`: lưu API Key & provider trong `localStorage` trình duyệt và gửi qua header `x-ai-key` / `x-ai-provider` / `x-ai-model`.
   - `src/lib/ai/browserOllama.ts`: cho phép trình duyệt gọi thẳng `http://127.0.0.1:11434`.
   - `src/lib/ai/ichingPrompt.ts` & `src/lib/ai/ziweiPrompt.ts` được import hoặc có thể bị lộ trong bundle phía client nếu không cô lập hoàn toàn phía server.
4. **Tên Route API & URL query:**
   - `/api/ai/ziwei`, `/api/ai/health`, `/api/ai/interpret`, `/api/rag/stats`, `/api/rag/search`, `/api/rag/explain` (trong `api/`, `vite.config.ts`, `vercel.json`, và các file fetch ở `src/`).
   - Query param `?mode=ai-reading` trong `src/App.tsx:54`.
5. **Payload Response & Thông báo lỗi API:**
   - `api/ai/ziwei.ts`: phát SSE event chứa `model: "qwen3:8b"`, `engine: "cloud-ai" | "local-ollama"`, `promptVersion`, `label: "Đang luận giải... bằng Qwen..."`, `label: "Đang truy xuất cổ thư đa tầng (Hybrid RRF)..."`, và thông báo lỗi nhắc thẳng `"Cloud AI trên Vercel"`, `"GROQ_API_KEY / QWEN_API_KEY"`, `"Ollama"`.
   - Tương tự ở `api/ai/health.ts`, `api/ai/interpret.ts`, `api/rag/explain.ts`, `api/rag/stats.ts`.
6. **Console Logs & Sourcemap Production:**
   - `18` lệnh `console.log/warn/error` chứa chuỗi `'AI'`, `'Groq'`, `'RAG'` trong `api/read-hexagram.ts`, `api/read-tarot.ts`, `api/ai/interpret.ts`, `src/components/sections/TarotSection.tsx`, `src/lib/ai/tarotReference.ts`.
   - `vite.config.ts` chưa khai báo tường minh `build: { sourcemap: false }` để đảm bảo không vô tình xuất sourcemap ở production.

---

## 6. Kế Hoạch Chi Tiết Giai Đoạn 1–4 & Ước Lượng Rủi Ro

### Giai đoạn 1 — Engine Lịch Pháp & An Sao Chuẩn (Dự kiến 3–4 commit nhỏ)
1. **Chuẩn hóa tài liệu quy tắc `docs/tuvi-rules.md` + `FIXTURES_NEEDED.md`:** Ghi rõ nguồn/trường phái cho từng quy tắc an sao, các tham số cấu hình (`tyHourMode`, `leapMonthRule`, `yearBoundary`), đánh dấu `[CẦN XÁC MINH]` tại các điểm dị bản giữa các phái.
2. **Nâng cấp tầng lịch pháp (`src/lib/calendar/`):** Bổ sung tham số cấu hình thuần hàm `tyHourMode` (`early_zi_next_day` | `midnight_split`), `leapMonthRule` (`keep_current` | `split_15th` | `next_month`), `yearBoundary` (`lunar_new_year` | `lichun`); sửa dứt điểm lỗi dịch `lunarDate` khi `hour === 23` và hỗ trợ `computeSolarTime` cho cả đầu vào Âm lịch; ghi chú đầy đủ các giai đoạn múi giờ lịch sử Việt Nam (`1945 UTC+9`, `1960–1975 Bắc UTC+7 / Nam UTC+8`, sau `13/06/1975 UTC+7`).
3. **Xây dựng `src/lib/ziwei/stars.registry.ts` (~105–112 sao chuẩn) + Schema JSON v1.0 có kiểm định:**
   - Viết **test đỏ** tái hiện lỗi thiếu sao (64 sao vs ~105+ sao, UI bỏ rơi 24 sao, lỗi giờ Tý 23h) trước khi sửa.
   - Đầy đủ 14 chính tinh (kèm M/V/Đ/B/H + ngũ hành), Lục Cát, Lục Sát (kèm M/V/Đ/B/H), Tứ Hóa, vòng Thái Tuế (12), vòng Lộc Tồn–Bác Sĩ (12), vòng Tràng Sinh (12), Tuần/Triệt, và ~46+ phụ tinh theo Can/Chi/Tháng/Ngày/Giờ/Cố định.
   - Thứ tự an theo đúng đồ thị phụ thuộc; xuất JSON đúng schema `schemaVersion: "1.0"` (gồm `input`, `calendar`, `thienBan`, `palaces[]` với `tieuHan`, `nguyetHan`, `relations`, và `audit`), kiểm bằng schema validator thuần TypeScript (hoặc `zod` nếu được duyệt thêm dependency nhẹ).
   - Cập nhật `NatalChartGrid.tsx` & `exportZiWeiPng.ts` đọc trực tiếp từ JSON chuẩn, hiển thị đầy đủ các nhóm sao (không còn bỏ rơi 24 sao!).
4. **Kiểm chứng:**
   - Property-based test trên **≥ 5.000 bộ ngày/giờ sinh ngẫu nhiên + ca biên**.
   - Test đối chiếu **≥ 3 lá số mẫu độc lập** (có giờ Tý 23h–24h & 0h–1h, tháng nhuận, đủ 4 tổ hợp Âm/Dương Nam/Nữ, năm giáp ranh Tết); nếu chưa có lá số mẫu độc lập từ người dùng thì tạo `it.todo` + `FIXTURES_NEEDED.md`.
- **Rủi ro chính (Cao):** Dị bản quy tắc giữa Nam Phái (Vân Đằng Thái Thứ Lang / Thiên Lương) và Toàn Thư (Hỏa/Linh thuận nghịch, Khôi/Việt Can Canh Tân, Tứ Hóa Can Canh/Mậu/Nhâm/Quý, Lưu Hà/Thiên Trù). **Giảm thiểu:** Ghi rõ nguồn từng bảng trong `docs/tuvi-rules.md`, đánh dấu `[CẦN XÁC MINH]` và chờ duyệt trước khi chốt.

### Giai đoạn 2 — Dữ Liệu & Pipeline RAG Tử Vi Chống Bịa Sao (Dự kiến 2–3 commit)
1. **Xây dựng kho tri thức Tử Vi chuẩn hóa (`data/rag/tuvi_kb.json`)** tách theo đơn vị ngữ nghĩa tự đủ nghĩa (`sao × trạng thái`, `sao × cung`, `cách cục`, `12 cung`, `Tam Phương Tứ Chính / Giáp / Nhị Hợp / Xung Chiếu`, `Tứ Hóa`, `Đại/Tiểu Hạn`) với đầy đủ 11 trường metadata (`id, type, stars[], star_group, palace, status, pattern, interpretation_kind, element, source, version`).
2. **Nâng cấp Retrieval 5 bước:** Sinh truy vấn có cấu trúc từ JSON lá số → Lọc cứng metadata → Hybrid BM25 + Embedding (RRF) → Rerank theo mức khớp sao/cung/trạng thái → Top-k.
3. **Lá chắn chống bịa sao:** Chỉ truyền JSON lá số + chunks đã truy xuất + **allowlist tên sao thực có**; hạ `temperature ≤ 0.2`; xuất cấu trúc có trích `[chunk_id]`; viết **Post-Generation Star Guard** dùng `stars.registry` quét mọi tên sao trong output — nếu có sao ngoài allowlist thì tự động lọc hoặc sinh lại 1 lần.
4. **Đánh giá định lượng:** Bộ benchmark **≥ 20 lá số/câu hỏi**, xuất báo cáo trước/sau về tỷ lệ bịa sao (mục tiêu `0%`), `recall@k`, tỷ lệ câu có trích nguồn, và demo luận giải 1 lá số mẫu.
- **Rủi ro chính (Trung bình – Cao):** Chất lượng embedding trên Vercel Serverless (không có Ollama cục bộ). **Giảm thiểu:** Tính sẵn vector nhúng gọn nhẹ cho kho `tuvi_kb` (vài trăm KB–vài MB, nạp nhanh trong RAM) hoặc dùng dense vector nhẹ không cần dịch vụ ngoài khi runtime, kèm fallback BM25+Metadata minh bạch.

### Giai đoạn 3 — Design Tokens, Tương Phản, Watermark SVG Hoàng Gia & Responsive (Dự kiến 3 commit)
1. **Tách `src/styles/tokens.css`** làm nguồn token duy nhất (nền, nền nổi, chữ, chữ phụ, viền, đỏ chu sa, vàng đồng, 5 hành tiết chế, typography, spacing, radius, shadow, motion); dọn sạch 100% hex hard-code ngoài `tokens.css` (bao gồm `exportZiWeiPng.ts`, `NatalChartGrid.tsx`, `canchi.ts`, `KnowledgeBaseExplorer.tsx`…); thêm script kiểm tra tự động cấm hex hard-code trong CI.
2. **Script kiểm tra tương phản WCAG tự động (`scripts/check-contrast.mjs`):** Tính tỷ lệ tương phản cho mọi cặp chữ/nền (≥ 4.5:1 chữ thường, ≥ 3:1 chữ lớn/UI) ở cả chủ đề chính & phụ (`prefers-color-scheme`), đảm bảo màu Ngũ Hành luôn đi kèm nhãn/ký hiệu hành.
3. **Bộ Watermark SVG phong cách hoàng tộc Nam Á** (mandala đối xứng, sen cách điệu, jali, filigree/vòm cung — mỗi SVG ≤ 3 KB, tái sử dụng `<symbol>`/`<pattern>`, `opacity: 0.03–0.08`, `pointer-events: none`, `aria-hidden="true"`) đặt tại nền trang, tâm Thiên Bàn, khung tiêu đề, 4 góc thẻ + trang xem thử `/dev/watermark`.
4. **Micro-interactions & Responsive (`360 / 390 / 768 / 1280 px`):** Highlight Tam Phương Tứ Chính khi hover/focus bằng class/data-attribute (không re-render cả 12 cung), hiệu ứng an sao tuần tự, ánh kim nhẹ trên viền (tôn trọng `prefers-reduced-motion`); mobile hiển thị gọn và bấm cung/sao mở bottom sheet (vùng chạm ≥ 44px).
- **Rủi ro chính (Trung bình):** Tương phản màu Ngũ Hành (đặc biệt Kim/Thổ/Hỏa) trên cả nền sáng và nền tối + độ rõ chữ trên watermark. **Giảm thiểu:** Chạy script toán học WCAG tự động kiểm từng cặp màu và giữ `opacity` watermark ở `0.03–0.06`.

### Giai đoạn 4 — Ẩn Hoàn Toàn Dấu Vết AI & Tối Ưu Hiệu Năng (Dự kiến 2–3 commit)
1. **Xóa sạch dấu vết AI trên 6 lớp:** Đổi tên route (`/api/tuvi/luan-giai`, `/api/kinhdich/luan-giai`, `/api/cothu/*`, `/api/he-thong/trang-thai`), thay toàn bộ microcopy/aria/meta/title/icon (`Sparkles`→biểu tượng truyền thống), ẩn `CloudAiSettingsDialog`, `OllamaStatusBar`, `browserOllama.ts` khỏi giao diện người dùng (mọi gọi LLM chỉ ở server, không gửi khóa/prompt/tên model xuống client), xóa sạch `console.log` lộ từ khóa AI, khóa `build.sourcemap = false`, lập `docs/microcopy.md`, đặt đúng 1 dòng miễn trừ trung tính ở chân trang: *"Nội dung luận giải mang tính tham khảo."*
2. **Tối ưu hiệu năng & đo trước/sau:** `React.memo` cho từng ô cung, tách state hover khỏi grid, subset font tiếng Việt + `font-display: swap`, code-split trang luận giải, tối giản SVG inline; đo trước/sau Lighthouse mobile (LCP < 2.5s, CLS < 0.1, INP < 200ms), bundle size, và số lần re-render bảng lá số.
- **Rủi ro chính (Thấp – Trung bình):** Đổi tên route API cần đồng bộ cả `api/`, `vite.config.ts`, `vercel.json`, và các bộ test để không gãy tính năng Lục Hào/Thư Viện đang chạy. **Giảm thiểu:** Chạy hồi quy toàn bộ unit test + build + kiểm tra grep tự động `0` chuỗi AI trong `dist/` sau khi đổi.

---

## 7. Các Điểm `[CẦN XÁC MINH]` & Câu Hỏi Quyết Định Trước Khi Sang Giai Đoạn 1

1. **Lá số mẫu đối chiếu độc lập (cho Giai đoạn 1):** Bạn có sẵn ≥ 3 lá số mẫu (ngày/giờ sinh dương hoặc âm + bảng sao chuẩn theo phần mềm/sách bạn tin cậy, bao gồm ca giờ Tý `23h–24h` & `0h–1h`, tháng nhuận, đủ 4 tổ hợp Âm/Dương Nam/Nữ, năm giáp ranh Tết) để mình dùng làm ground-truth test đối chiếu không? Nếu chưa, mình sẽ tạo `it.todo` + `FIXTURES_NEEDED.md` theo đúng Nguyên tắc 3.
2. **Trường phái & dị bản quy tắc an sao mặc định (`[CẦN XÁC MINH]`):**
   - **Trường phái mặc định:** Chốt theo **Tử Vi Nam Phái Việt Nam (Vân Đằng Thái Thứ Lang)** hay **Tử Vi Đẩu Số Toàn Thư** cho các điểm khác biệt:
     - *Hỏa Tinh / Linh Tinh:* đi thuận/nghịch theo Âm Dương Nam Nữ (Nam Phái) hay cố định Hỏa thuận – Linh nghịch (Toàn Thư)?
     - *Tứ Hóa Can Canh (`Thái Dương – Vũ Khúc – Thái Âm – Thiên Đồng` hay `... – Thiên Phủ/Thái Âm`?), Can Mậu (`Hữu Bật` hay `Thái Dương` Hóa Khoa?), Can Nhâm (`Tả Phụ` hay `Thiên Phủ` Hóa Khoa?)?*
     - *Thiên Khôi / Thiên Việt:* Can Giáp/Mậu `[Sửu, Mùi]`, Canh/Tân `[Ngọ, Dần]` (đang dùng) hay dị bản khác?
   - **Tham số lịch mặc định:** Xác nhận giá trị mặc định mong muốn cho:
     - `tyHourMode`: `'early_zi_next_day'` (23:00–23:59 tính sang ngày hôm sau) hay `'midnight_split'` (tách Tý sớm/Tý muộn qua 00:00)?
     - `leapMonthRule`: `'split_15th'` (1–15 tính tháng trước, 16–30 tính tháng sau), `'keep_current'` hay `'next_month'`?
     - `yearBoundary`: `'lunar_new_year'` (Mùng 1 Tết Âm lịch — chuẩn Tử Vi) hay `'lichun'` (Lập Xuân)?
3. **Chủ đề giao diện chính (Giai đoạn 3):** Bạn chọn chủ đề mặc định nào trong 2 phương án `[giấy dó/ngà | huyền mặc trầm]`? (Chủ đề còn lại sẽ tự động chuyển qua `prefers-color-scheme` và nút chuyển đổi).
4. **Phạm vi ảnh hưởng tới các module hiện có (Giai đoạn 4):**
   - Khi ẩn toàn bộ dấu vết AI (bao gồm bỏ nút "Cấu hình AI" / BYOK phía client để mọi gọi mô hình chỉ nằm ở server), có giữ nguyên các trang **Kinh Dịch Lục Hào**, **Bát Tự**, **Mai Hoa**, **Kỳ Môn**, **Thư Viện Cổ Thư** (và đổi tên/microcopy chúng sang ngôn ngữ học thuật thuần Việt, không còn từ "AI/RAG") hay chỉ ẩn trên trang Tử Vi? *(Mình khuyến nghị ẩn đồng bộ trên toàn bộ ứng dụng để không lộ dấu vết AI ở bất kỳ trang nào.)*
   - Về schema validator ở Giai đoạn 1: bạn có đồng ý cài thêm `zod` (nhẹ, không dependency phụ) hay ưu tiên giữ 0 dependency mới bằng validator thuần TypeScript?

