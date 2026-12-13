# SESSION HANDOFF & CHECKPOINT — MASTER PROMPT V5 (ZERO REMOTE API, 108-STAR ZIWEI & OFFLINE-FIRST PWA)

## Checkpoint Metadata
- **Timestamp**: 2026-12-13 13:36 (+07:00)
- **Current Phase**: **Master Prompt V5 — Completed & Verified (Local Working Tree — Not Auto-Pushed per Section 40)**
- **Git Branch**: `main` (uncommitted V5 working tree changes on top of `5d3e8d2`; per Section 40 `"Không tự động push hoặc deploy production"`, awaiting explicit user review/commit instruction)

## V5 Completed Architecture & Verification
1. **Zero Remote AI API & On-Device Local Qwen (`src/lib/local-ai/*`)**:
   - Feature flags (`src/config/features.ts`): `FEATURE_LOCAL_AI_ENABLED=true`, `FEATURE_REMOTE_AI_ENABLED=false`, `FEATURE_OLLAMA_HTTP_ENABLED=false`, `FEATURE_OFFLINE_MODE_ENABLED=true`, `FEATURE_TAROT_ENABLED=false`.
   - Legacy HTTP handlers (`api/ai/{health,ziwei,interpret}.ts`, `api/rag/explain.ts`, `api/read-hexagram.ts`) preserved intact for rollback, returning `403 REMOTE_AI_DISABLED` (and `browser://webgpu-local` on `/api/ai/health`) under V5 defaults.
   - Installed `@mlc-ai/web-llm@0.2.89` (`Apache-2.0`, pinned WASM `v0_2_87`) running inside dedicated Web Worker (`webllm.worker.ts`) with 4 verified Qwen3 MLC models (`0.6B`, `1.7B`, `4B` default, `8B`, plus automatic `f32` fallback when `shader-f16` is absent) and 4 Adaptive Device Profiles (`Light`, `Balanced`, `Advanced`, `Rule-only`).
   - Built `ziweiLocalPrompt.ts` (token-budgeted Scoped Context Builder for `4096` ctx, V5 12-rule System Prompt, Post-Generation `validateLocalQwenOutput` checking all 108 stars in `STARS_REGISTRY` + scoped allowlist + `[ID:...]` citations + anti-fake-score/medical guardrails) and `localReportGenerator.ts` (13-section report generator with Pause/Resume/Cancel/Regenerate + offline `localStorage` persistence + honest `Rule-Engine Synthesis`).
2. **Tử Vi 108-Star Engine Audit & Refinement (`src/lib/ziwei/*`, `src/lib/calendar/*`)**:
   - Fixed 9 bugs cataloged in `docs/ZIWEI_BUG_INVENTORY.md` (`ZW-BUG-01..09`), added Zod `NatalChartSchemaV1` (`schema.ts`), `TuViRuleConfig` (`config.ts`), `resolveZiWeiCalendar` (Early Zi `23:00–23:59`, `split_15th` leap month, manual coordinates & `manualUtcOffsetMinutes` offline True Solar Time), explicit `borrowedMajorStars` separation on Vô Chính Diệu palaces, `decadeTuHoa` (Tứ Hóa Đại Hạn), strict `PatternRegistry`, automatic `validateZiWeiChart`, `starKnowledge.ts` (12-palace contextual meanings), `starInteractions.ts`, and 14-section A–N palace reports.
   - Verified via **115/115** independent golden fixtures (`golden100.test.ts`, including 1968 & 1984/1985 VN UTC+7 vs CN UTC+8 lunar divergence) and **5,110** property-based random & boundary charts (`property.test.ts`).
3. **100% Browser-Local RAG & Checksummed Knowledge Packs (`public/knowledge-packs/*`, `src/lib/rag-local/*`)**:
   - Generated 4 SHA-256 checksummed packs (`3,097` total chunks): `pack-ziwei-metaphysics` (`49` `DIRECT_RULE_SOURCE` Nam Phái & Ngũ Thuật chunks), `pack-iching-core` (`448` Chu Dịch chunks), `pack-confucian-classics` (`401` Tứ Thư/Luận Ngữ/Gia Huấn chunks), and `pack-classical-prose-poetry` (`2,199` Cổ Văn/Thi Tuyển chunks).
   - IndexedDB engine (`localRagEngine.ts`) verifies SHA-256 via Web Crypto, executes pure-TS Okapi BM25 + Exact Match + Traditional↔Simplified + Viet–Hán cross-lingual expansion offline, enforces Tarot OFF (`0%` leakage), and honestly reports `Lexical-only Local Mode`.
4. **Full UI/UX Redesign & Offline-First PWA**:
   - `LocalAiCenter.tsx` (hardware WebGPU check, 4 profiles, 4 MLC models, cache delete confirmation, real measured telemetry, JSON Workspace Backup/Restore — **0 API key inputs**).
   - `Header.tsx` (0 `/api/ai/health` calls, live `useLocalAi()` pill), `NatalChartForm.tsx` (manual coordinates & UTC offset offline), `NatalChartGrid.tsx` (every star clickable + explicit VCD borrowed-star card + Tứ Hóa toggle + zoom +/- + fullscreen), `PalaceInspector.tsx` (5 tabs including Interactive Star Inspector & Local Qwen), `AdvancedReportView.tsx` (13-chapter local orchestrator), `KnowledgeBaseExplorer.tsx` (IndexedDB Pack Manager + offline search + Local Qwen translate/explain + favorites), `KinhDichPage.tsx` & `OllamaStatusBar.tsx` (0 `/api/*` or `11434` calls).
   - `public/sw.js`, `public/manifest.webmanifest`, `src/lib/memory/offlineBackup.ts`.

## Verification Evidence
- `npm.cmd run test:run`: **18/18 files, 208/208 tests PASS** (`5` intentional `it.todo` awaiting user fixtures in `FIXTURES_NEEDED.md`).
- `npm.cmd run lint`: **0 errors, 0 warnings**.
- `npm.cmd run build` (`tsc -b && vite build`): **PASS (2.46s)**, clean Web Worker & WebLLM lazy code-splitting.
- **Chrome CDP Browser Verification (`Test A, B, C, F`)**:
  - `testA_setupAndLocalAiCenter`: **PASS** (real `nvidia · lovelace` WebGPU FP16 adapter detected, 0 API key inputs, Tarot hidden).
  - `testB_zeroRemoteApi`: **PASS** (**0** forbidden AI/RAG/Ollama HTTP requests out of `314` observed requests; `0` console errors; `0` uncaught exceptions).
  - `testC_fullOfflineMode`: **PASS** (`swReady: true`, `navigator.onLine === false`, reloaded Library & Tử Vi completely offline, searched IndexedDB packs & built 108-star chart offline).
  - `testF_responsiveAndHardware`: **PASS** (`0` horizontal overflow at `1440px`, `768px`, `375px`; screenshots visually inspected in Light & Dark modes).

## Next Actionable Steps (Awaiting User Approval)
1. Review working tree changes (`git status` / `git diff`) and commit cleanly on a feature branch or `main` when approved by the user.
2. Optional: supply user-verified Nam Phái natal chart fixtures in `FIXTURES_NEEDED.md` to turn the 5 `it.todo` tests in `src/lib/ziwei/fixtures.test.ts` into active assertions.
3. Optional: click **"Tải & Khởi tạo"** inside `Local AI Center` on a WebGPU browser (e.g. Qwen3 4B Balanced on the host RTX 4060) to verify end-to-end on-device token generation speed and warm-cache reload.
