# TEST REPORT — Chu Dịch Thư Viện V2

## 1. Baseline (Phase 00 — 2026-12-09)
| Command | Result | Details |
|---|---|---|
| `npm.cmd run test:run` | **PASS** | 3 files, 27/27 tests passed (495ms) |
| `npm.cmd run build` | **PASS** | `tsc -b && vite build` (1.55s) |
| `npm.cmd run lint` | **PASS** | 0 errors, 0 warnings |
| `GET http://127.0.0.1:11434/api/tags` | **PASS** | Ollama online: `qwen3:4b`, `qwen3:8b`, `qwen3.8:27b` |

## 2. Phase 01–06 Vertical Slice (2026-12-09)
| Command | Result | Details |
|---|---|---|
| `npm.cmd run test:run` | **PASS** | 6 files, **46/46 tests passed** (512ms): `features.test.ts` (3), `calendar.test.ts` (9), `ziwei.test.ts` (6), `thinkParser.test.ts` (5), `hexagram.test.ts` (16), `apiHandlers.test.ts` (7, bao gồm Tarot API 403 OFF / 400 ON) |
| `npm.cmd run typecheck` | **PASS** | `tsc -b --noEmit` — 0 errors |
| `npm.cmd run lint` | **PASS** | ESLint — 0 errors, 0 warnings |
| `npm.cmd run build` | **PASS** | `tsc -b && vite build` (1.56s); `ZiWeiWorkspacePage` lazy-loaded (27.13 kB gzip) |
| Headless Chrome UI capture | **PASS** | 4 PNGs (`home-1440`, `tuvi-form-1440`, `tuvi-form-390`, `tarot-blocked-1440`) — Tarot ẩn hoàn toàn khỏi nav & homepage; form Tử Vi 3 cột hiển thị chính xác |
| `POST http://localhost:5173/api/ai/ziwei` (Live Qwen) | **PASS** | `HTTP 200`, model `qwen3:4b` (`local-ollama`), `223,171` bytes SSE, `101.5s` (cold load + full 5-section palace reading + RAG citations Trung Dung / Tăng Quảng Hiền Văn + validation) |

## 3. Phase 07–09: Full Report, Temporal, Bát Tự & Synthesis (2026-12-09)
| Command | Result | Details |
|---|---|---|
| `npm.cmd run test:run` | **PASS** | 9 files, **55/55 tests passed** (538ms): thêm `interpretation.test.ts` (2), `temporal.test.ts` (4), `bazi.test.ts` (3) |
| `npm.cmd run typecheck` | **PASS** | `tsc -b --noEmit` — 0 errors |
| `npm.cmd run lint` | **PASS** | ESLint — 0 errors, 0 warnings |
| `npm.cmd run build` | **PASS** | `tsc -b && vite build` thành công |

## 4. Master Prompt V3 — Phase R0, R1, R7 & R8 (2026-12-09)
| Command | Result | Details |
|---|---|---|
| `npm.cmd run test:run` | **PASS** | 10 files, **59/59 tests passed** (534ms): thêm `v3Engines.test.ts` (4: pre-1975 VN TZ Bắc/Nam vĩ tuyến 17, 63↔34 aliases, Canonical ChartIR, Hợp Bàn 3 chế độ + Phi Hóa 2 chiều, Trạch Nhật Kiến Trừ + Giờ Hoàng Đạo) & cập nhật `interpretation.test.ts` (12 chương × 4 tầng) |
| `npm.cmd run typecheck` | **PASS** | `tsc -b --noEmit` — 0 errors |
| `npm.cmd run lint` | **PASS** | ESLint — 0 errors, 0 warnings |
| `npm.cmd run build` | **PASS** | `tsc -b && vite build` thành công |

## 5. Final QA — Phase R9/P10 & Phase R10/P11 (2026-12-09)
| Command | Result | Details |
|---|---|---|
| `npm.cmd run test:run` | **PASS** | 12 files, **63/63 tests passed** (579ms): thêm `meihua.test.ts` (2) & `qimen.test.ts` (2) |
| `npm.cmd run typecheck` | **PASS** | `tsc -b --noEmit` — 0 errors |
| `npm.cmd run lint` | **PASS** | ESLint — 0 errors, 0 warnings |
| `npm.cmd run build` | **PASS** | `tsc -b && vite build` (2.03s) |
| Security & License Scan | **PASS** | `SECRET_LEAKS=0` trong `src/`, `api/`, `dist/assets/*.js`; 0 AGPL deps trong `package.json` |
| Headless Chrome UI (`?tab=chiemnghiem`) | **PASS** | `chiemnghiem-1440.png` & `chiemnghiem-390.png` |


---

## Master Prompt V4 — Full Corpus RAG Expansion Verification (2026-12-10)

| Hạng mục | Lệnh chạy thực tế | Kết quả |
|---|---|---|
| Inventory Scanner | `node scripts/rag-inventory.mjs` | **PASS** — 33 tệp quét, 20 tệp JSON hợp lệ, 13 loại trừ, 16 schemas, 0 lỗi parse |
| Full Ingestion & Validation | `node scripts/rag-cli.mjs ingest --all; node scripts/rag-cli.mjs validate` | **PASS** — `valid: true`, 1,539 raw -> 1,523 canonical docs -> 3,048 chunks (448 Chu Dịch + 2,600 Cổ thư), 16 exact dups merged, 2 editions linked, 0 errors |
| 120-Query Benchmark (Before vs After) | `node scripts/rag-benchmark.mjs` | **PASS** — Recall@5 `35.56% → 88.89%`, Recall@10 `44.44% → 93.33%`, Recall@20 `52.22% → 96.67%`, MRR `0.2775 → 0.8203`, nDCG@10 `0.3165 → 0.8281`, Domain Routing `100%`, Tarot Leakage `0.00%`, Latency P50 `3.61ms` |
| Unit & Regression Tests | `npm.cmd run test:run` | **PASS** — 13/13 files, **72/72 tests passed** (1.62s) |
| TypeScript Check | `npm.cmd run typecheck` | **PASS** — 0 errors |
| ESLint | `npm.cmd run lint` | **PASS** — 0 errors, 0 warnings |
| Production Build | `npm.cmd run build` | **PASS** — 1.63s (`KnowledgeBaseExplorer`: 7.41 kB gzipped) |
| Live RAG HTTP APIs | `GET /api/rag/stats`, `GET /api/rag/search?q=Kinh+Thi`, `GET /api/rag/search?q=Tarot+The+Fool` | **PASS** — `200 OK` (3048 chunks, 371 hits in 13.79ms, Tarot OFF = 0 hits) |


---

## Master Prompt V4.1 — Qwen Recovery, Dense Embeddings, Hybrid Holdout & Batch A/B/D Expansion (2026-12-10)

| Hạng mục | Lệnh chạy thực tế | Kết quả |
|---|---|---|
| Live Qwen 6-Case Acceptance Gate | `verify-qwen-live.mjs` + `/api/rag/explain`, `/api/ai/ziwei`, `/api/ai/interpret` (`qwen3:4b`) | **PASS — 6/6 HTTP 200** (`artifacts/rag/qwen_live_acceptance.json`) |
| Embedding Model Activation & 100-Chunk Pilot | `ollama pull qwen3-embedding:0.6b` + `node scripts/rag-embed-pilot.mjs` | **PASS** — `1024d`, L2-normalized, `0` NaN/zero-norm, `densePilotHitAt5 = 87.5%` |
| 3,048 Full Embedding & Integrity | `node scripts/rag-cli.mjs ingest --all --embed --batch-size 32; validate` | **PASS** — 3,048/3,048 chunks trong `64.3s`, `vectorIntegrityOk: true`, `0` dup/orphan |
| V3 3-Mode Benchmark (3,048 chunks) | `node scripts/rag-eval-v41.mjs` (`artifacts/rag/benchmark_v3_hybrid_3048.json`) | **PASS** — Holdout 50: Lexical `72.22%` / Dense `88.89%` / **Hybrid `97.22%`** Hit@10; Tarot `0%` |
| Batch A/B/D Sparse-Checkout & Ingestion | `git sparse-checkout add ...` + `rag-cli.mjs ingest --all; validate` | **PASS** — 61 JSON files, `34,493` canonical docs, `36,443` chunks (100% lexical), `3,041` vectors preserved, `33,402` pending, `0` failed |
| V4.1 3-Mode Benchmark (36,443 chunks) | `node scripts/rag-eval-v41.mjs` (`artifacts/rag/benchmark_v41_hybrid_holdout.json`) | **PASS** — Holdout 50 Hybrid Hit@10 = **`97.22%`**, Domain Routing `100%`, Tarot `0%`, RSS `1,225.8 MB` |
| Full Automated Regression & Build | `npm.cmd run test:run; typecheck; lint; build` | **PASS** — 13/13 files, **74/74 tests**, 0 TS errors, 0 lint errors |

---

## Master Prompt V5 — Zero Remote API Local AI, 108-Star ZiWei Engine & Offline PWA Verification (2026-12-13)

| Hạng mục | Lệnh chạy / Kịch bản | Kết quả |
|---|---|---|
| Full Unit, Golden & Property Tests | `npm.cmd run test:run` | **PASS** — 18/18 files, **208/208 tests PASS** (`5` `it.todo` trong `FIXTURES_NEEDED.md`): gồm `golden100.test.ts` (**115/115**), `property.test.ts` (**5,110** lá số ngẫu nhiên & biên), `localAi.test.ts` (5/5), `localRag.test.ts` (3/3), `apiHandlers.test.ts` (8/8) |
| ESLint & TypeScript Strict Build | `npm.cmd run lint` & `npm.cmd run build` | **PASS** — 0 errors, 0 warnings; `tsc -b && vite build` trong `2.46s` |
| Static Knowledge Pack Integrity | `node scripts/build-knowledge-packs.mjs` + `localRag.test.ts` | **PASS** — 4 gói tĩnh (`3,097` phân đoạn), khớp 100% SHA-256 (`pack-ziwei-metaphysics` 49 đoạn `DIRECT_RULE_SOURCE`, `pack-iching-core` 448, `pack-confucian-classics` 401, `pack-classical-prose-poetry` 2,199) |
| Chrome CDP Test A (Local AI Center & WebGPU) | `verify-v5-browser.mjs` (`1440×900`, Light/Dark) | **PASS** — WebGPU `nvidia · lovelace` (`FP16`) khả dụng, 4 hồ sơ thích ứng, 4 mô hình Qwen3 MLC, **0** trường nhập API key, Tarot ẩn hoàn toàn |
| Chrome CDP Test B (Zero Remote API Network Audit) | Giám sát CDP `Network.requestWillBeSent` xuyên suốt Home, Tử Vi (click sao + Luận Local + Báo cáo 13 chương), Thư Viện, Kinh Dịch, `?tab=tarot` | **PASS** — **`0` / 314** request vi phạm (0 `/api/ai/*`, 0 `/api/rag/*`, 0 `11434`, 0 OpenAI/Groq/Qwen Cloud); `0` console error; `0` page exception |
| Chrome CDP Test C (Full Offline Mode) | `Network.emulateNetworkConditions({ offline: true })` + reload Service Worker `/sw.js` | **PASS** — `navigator.onLine === false`, nạp lại Thư Viện & tìm kiếm IndexedDB thành công, nạp lại Tử Vi & lập lá số 108 sao hoàn toàn ngoại tuyến |
| Chrome CDP Test F (Responsive Visual Inspection) | Chụp & kiểm tra 8 ảnh PNG (`1440px` Light/Dark, `768px`, `375px`) | **PASS** — 0 tràn ngang trên mọi kích thước; đã sửa triệt để lỗi mép nút theme trên thanh Header `1440px` và xác minh lại qua ảnh chụp |
