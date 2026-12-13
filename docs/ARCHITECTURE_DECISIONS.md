# ARCHITECTURE DECISIONS (ADR)

Mọi quyết định kỹ thuật quan trọng được lưu tại đây để mọi model/phiên làm việc tuân thủ thống nhất.

## ADR-001: Giữ nguyên stack React 19 + Vite 8 + TypeScript + Tailwind v4 + Vercel Node API
- **Quyết định**: Không thay đổi framework, không thêm React Router hay backend server tách biệt. Mở rộng điều hướng URL query (`?tab=...&view=...`) và mount API endpoints mới qua `vite.config.ts` (tương thích 1-1 với Vercel serverless functions trong `api/`).
- **Lý do**: Giữ zero-regression cho Kinh Dịch Lục Hào và luồng deploy hiện tại.

## ADR-002: Feature Flag tập trung cho Tarot (`FEATURE_TAROT_ENABLED=false`)
- **Quyết định**: Tạo `src/config/features.ts` dùng chung cho Frontend và API (`isTarotEnabled()`). Đọc từ `import.meta.env?.VITE_FEATURE_TAROT_ENABLED` (client) hoặc `process.env.FEATURE_TAROT_ENABLED` (server), mặc định `false`. Hỗ trợ override tường minh trong test.
- **Lý do**: Đảm bảo Tarot bị chặn cả ở UI, navigation, search/gallery, journal filter, direct URL (`?tab=tarot`) và API (`api/read-tarot.ts`) mà không xóa bất kỳ mã nguồn hay dữ liệu Tarot nào.

## ADR-003: Pure TypeScript Deterministic Engines (tách biệt hoàn toàn khỏi LLM & React)
- **Quyết định**: Toàn bộ Calendar Engine (`src/lib/calendar/`), Tử Vi Engine (`src/lib/ziwei/`), Bát Tự Engine (`src/lib/bazi/`) viết bằng TypeScript thuần, không import React hay gọi LLM, hoạt động đồng nhất ở cả Browser và Node (API/Vitest).
- **Lý do**: 100% reproducible, dễ chạy TDD & Golden Tests nhanh (<1s), API backend có thể tự tính lại/xác minh lá số để chống gian lận context gửi lên Qwen.

## ADR-004: Rule Profile có phiên bản cho Tử Vi (`nam_phai_vn_v1`)
- **Quyết định**: Giai đoạn đầu triển khai đầy đủ và kiểm định kỹ một Rule Profile duy nhất: **Tử Vi Nam Phái Việt Nam (`nam_phai_vn_v1`)**. Kiến trúc cho phép đăng ký thêm profile (Trung Châu, Bắc Phái Phi Tinh) sau khi có nguồn quy tắc xác minh. Không trộn quy tắc giữa các trường phái.
- **Lý do**: Đảm bảo tính nhất quán của bảng độ sáng Miếu/Vượng/Đắc/Bình/Hãm, Tứ Hóa, Tuần/Triệt và cách cục.

## ADR-005: Knowledge Graph biểu diễn bằng TypeScript Adjacency Structure (không cài Neo4j)
- **Quyết định**: Biểu diễn đồ thị lá số (`ChartKnowledgeGraph` gồm `nodes` và `edges` có `ruleId`, `schoolId`, `temporalLayer`, `evidenceRefs`) bằng cấu trúc dữ liệu JSON/TS có thể serialize và lưu kèm chart.
- **Lý do**: Phù hợp stack serverless + client hiện tại, zero infra overhead, truy xuất subgraph O(1)/O(V+E) cho Context Builder của Qwen.

## ADR-006: Historical Timezone & Geocoding không phụ thuộc API trả phí
- **Quyết định**: Dùng bộ dữ liệu địa điểm tích hợp (63 tỉnh/thành Việt Nam + ~50 thành phố lớn quốc tế có tọa độ + IANA timezone) kết hợp chế độ nhập tọa độ/IANA timezone thủ công; tính historical UTC offset & DST trực tiếp bằng `Intl.DateTimeFormat` chuẩn ECMAScript của trình duyệt/Node.
- **Lý do**: Zero API cost, hoạt động offline 100%, không cần API key bên ngoài, không mặc định +07:00 hay tọa độ Hà Nội khi người dùng chưa chọn.

## ADR-007: Lưu trữ dữ liệu hiện tại bằng `localStorage` có versioned schema
- **Quyết định**: Hồ sơ mệnh chủ, lá số đã lưu, báo cáo luận giải và nhật ký chiêm nghiệm dùng `localStorage` với schema có `schemaVersion` và `chartVersion` (sẵn sàng chuyển sang PostgreSQL/Supabase khi có DB server).
- **Lý do**: Repository chưa có database server; không tự ý thêm hạ tầng phức tạp khi chưa có yêu cầu/quyền cấu hình DB.

## ADR-008: Ranh giới Giấy phép Nghiêm Ngặt (MIT vs AGPL-3.0)
- **Quyết định**: Không cài đặt `sovana-mcp@0.5.0` (`AGPL-3.0-only`) và không sao chép mã nguồn/UI/nội dung từ `vanmenh-tuvi.vercel.app` (`AGPL-3.0-only`) vào codebase MIT của Chu Dịch Thư Viện. Chỉ tham khảo khái niệm kỹ thuật/quy chuẩn lịch sử công khai và nguồn Clean-Room MIT (`nguyenthanhthe/sovana` v0.2.0 `f3e7f3a`, giữ nguyên copyright & GeoNames CC BY 4.0 attribution nếu tái sử dụng dữ liệu).
- **Lý do**: Bảo toàn giấy phép MIT sạch cho Chu Dịch Thư Viện và tuân thủ V3 Section 06 & 31.

## ADR-009: Canonical ChartIR & Engine Adapter Layer
- **Quyết định**: Xây dựng `CanonicalChartIR` (`src/lib/ir/canonicalChartIR.ts`) tách biệt hoàn toàn dữ liệu bản mệnh bất biến (`immutableNatal`) khỏi `temporalOverlays`, cùng bộ interface Adapter (`src/lib/engines/adapters.ts`). Frontend, Report Engine và Qwen Context Builder làm việc qua Canonical ChartIR & Adapters thay vì phụ thuộc vào internal types bên ngoài.
- **Lý do**: Hỗ trợ kiểm định chéo đa trường phái, dễ cắm thêm adapter về sau, và chống rò rỉ/biến đổi dữ liệu bản mệnh khi đổi năm.

## ADR-010: Thiết kế Qualitative-First cho Hợp Bàn & Trạch Nhật
- **Quyết định**: Module Hợp Bàn (3 chế độ: Hôn nhân, Hợp tác, Cha mẹ–Con cái) và module Trạch Nhật trình bày quy tắc, điều kiện, tương tác hai chiều (`A→B` vs `B→A`), điểm thuận lợi và điểm cần lưu tâm bằng nhãn định tính có căn cứ; không bịa tỷ lệ % tương hợp hay hệ thống điểm ngày tốt/xấu tùy tiện.
- **Lý do**: Tuân thủ nghiêm ngặt chính sách học thuật và chống ngụy khoa học của Master Prompt V2 & V3.

## ADR-012: Kiến trúc Zero Remote API — In-Browser WebGPU Qwen3 (`@mlc-ai/web-llm`) & Feature-Flagged Legacy Rollback
- **Quyết định**: Chuyển mặc định runtime sang suy luận AI trực tiếp trong trình duyệt bằng `@mlc-ai/web-llm@0.2.89` (`Apache-2.0`, WASM `v0_2_87`) chạy trong Web Worker riêng (`webllm.worker.ts`) kết hợp 4 hồ sơ thích ứng (`Light`, `Balanced`, `Advanced`, `Rule-only`). Đặt mặc định `FEATURE_LOCAL_AI_ENABLED=true`, `FEATURE_REMOTE_AI_ENABLED=false`, `FEATURE_OLLAMA_HTTP_ENABLED=false`, `FEATURE_OFFLINE_MODE_ENABLED=true`. Không xóa các tuyến HTTP cũ (`api/ai/*`, `api/rag/explain.ts`, `api/read-hexagram.ts`) mà khóa sau feature flag (`403 REMOTE_AI_DISABLED`) để giữ khả năng rollback khi cần.
- **Lý do**: Đáp ứng yêu cầu tối thượng Section 02 của Master Prompt V5 — bảo vệ tuyệt đối dữ liệu ngày giờ sinh của người dùng trên thiết bị, không yêu cầu API key hay cài Ollama server riêng, và hoạt động hoàn toàn ngoại tuyến sau khi tải tài nguyên tĩnh.

## ADR-013: Browser-Local RAG bằng Gói Tri Thức Tĩnh Checksum SHA-256 & IndexedDB Okapi BM25
- **Quyết định**: Xuất kho cổ thư thành 4 gói JSON tĩnh có chữ ký SHA-256 trong `public/knowledge-packs/` (`pack-ziwei-metaphysics`, `pack-iching-core`, `pack-confucian-classics`, `pack-classical-prose-poetry`) và lưu trữ trong IndexedDB (`chudich_knowledge_packs_v5`). Truy xuất chạy 100% client-side bằng Okapi BM25 + Exact Match + ánh xạ Phồn↔Giản & Việt–Hán, trung thực hiển thị `Lexical-only Local Mode` (`vectorSearchActive: false`) khi chưa nạp mô hình embedding cục bộ trong trình duyệt.
- **Lý do**: Loại bỏ hoàn toàn phụ thuộc HTTP vào `/api/rag/*` hoặc `/api/embed` trong luồng mặc định/ngoại tuyến, đồng thời bảo toàn `data/rag/*` và đảm bảo rò rỉ Tarot = `0%`.
