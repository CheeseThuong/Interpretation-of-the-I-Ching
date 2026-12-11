# SESSION HANDOFF & CHECKPOINT (V4.2 VERCEL CLOUD AI & UI/UX PRO MAX RELEASE)

## Checkpoint Metadata
- **Timestamp**: 2026-12-11 21:30 (+07:00)
- **Current Phase**: **Production Release Ready — UI/UX Pro Max Elevation + Vercel Cloud Qwen AI + Git Push to `main`**
- **Git Branch**: `feature/chu-dich-advanced-natal-chart` merged into `main` & pushed to `origin` (triggers Vercel automatic production deployment)

## Production Architecture & Verification
- **Cloud Qwen AI Runtime (Vercel Serverless)**:
  - Unified provider adapter `src/lib/ai/cloudProvider.ts` powering all 5 endpoints (`api/ai/health.ts`, `api/ai/ziwei.ts`, `api/ai/interpret.ts`, `api/rag/explain.ts`, `api/rag/stats.ts`).
  - Supports Vercel Env (`GROQ_API_KEY` → `qwen/qwen3-32b`, `QWEN_API_KEY`/`DASHSCOPE_API_KEY` → `qwen-plus`, `OPENROUTER_API_KEY` → `qwen/qwen3-32b`, or custom `AI_API_BASE_URL` + `AI_API_KEY` + `AI_MODEL`), local Ollama (`qwen3:4b`/`qwen3:8b`), optional HTTPS BYOK headers via `CloudAiSettingsDialog.tsx`, and zero-failure Algorithmic RAG fallback.
- **Vercel-Safe RAG Bundle**:
  - Committed production bundle in `data/rag/{corpus.json (7.45 MB), documents.json (4.70 MB), manifest.json}` contains **3,048 chunks / 1,523 canonical docs** (Tier 1 + Tier 2 + Chu Dịch; `< 400ms` cold start, `~320 MB` RSS — safe for Vercel 1024 MB serverless functions and GitHub file limits).
  - Full local Batch A/B/D expanded dataset (`36,443` chunks) & local `vectors.bin` (`11.88 MB`) are preserved locally and gitignored (`data/rag/expanded/`, `data/rag/vectors.bin`, `data/rag/vector_ids.json`). `retriever.ts` checks actual `vectors.bin` presence on disk and cleanly runs BM25 + Exact Match on Vercel.
- **UI/UX Pro Max Polish & Visual QA**:
  - Fixed Vietnamese serif diacritics via explicit `--font-serif: "Noto Serif", "Be Vietnam Pro", "Noto Serif SC", Georgia, serif` in `@theme inline` (`src/styles/index.css`).
  - Moved form element styles into `@layer base`, added WCAG skip-link, `lg:flex` nav breakpoint (fixing `768px` tablet squeeze), `overflow-x: clip`, 44px mobile touch targets, Light (**Giấy Cổ**) & Dark (**Huyền Mặc**) high-contrast gallery & explorer tokens.
  - Verified in headless Chrome across 13 viewport/route combinations (`375px`, `390px`, `768px`, `1024px`, `1440px`, `1920px`, Light & Dark): **0 horizontal overflows, 0 JS/console errors, 0 Tarot presence (`FEATURE_TAROT_ENABLED=false`)**.
- **Automated Gate**: `vitest run` **75/75 PASS** (13/13 files), `tsc -b --noEmit` **0 errors**, `eslint .` **0 errors / 0 warnings**, `vite build` **PASS**, secret scan **`SECRET_LEAKS=0`**.

## Runtime & Corpus State
- **Ollama Version**: `0.40.21` (RTX 4060 Laptop GPU `8,188 MiB` VRAM, 16 GB Host RAM, 245 GB free on `D:`)
- **Qwen Generation Model**: `qwen3:4b` — **VERIFIED LIVE (`6/6` HTTP 200)** at `artifacts/rag/qwen_live_acceptance.json`
- **Qwen Embedding Model**: `qwen3-embedding:0.6b` (`ac6da0dfba84`, `1024d`, L2-normalized) — **PULLED & ACTIVE**
- **Current Retrieval Mode**: **Hybrid Active** (`Exact + BM25 + Dense Cosine + RRF k=60`, with automatic lexical fallback if Ollama offline)
- **Processed Files**: `61` eligible local `chinese-poetry` JSON files (+ `1` Chu Dịch core) across `12` materialized directories at pinned commit `b8594f81a89752241442f2ce267d6f66f96704ee`
- **Processed Records / Canonical Docs**: `34,790` raw records → **`34,493` canonical documents** (`297` exact duplicates merged into `source_aliases`, `2` editions linked)
- **Indexed Chunks**: **`36,443` lexical BM25 chunks (100%)**
- **Embedded Vectors**: **`3,041` (`1024d`, 100% of Tier 1 + Tier 2 + Chu Dịch)** — `0` duplicates, `0` orphans
- **Pending Embeddings**: **`33,402` Tier 3 chunks** (`data/rag/pending_embeddings.json`) — resumable via `node scripts/rag-cli.mjs ingest --all --embed`
- **Failed Records**: **`0`**
- **Unmaterialized Batch C**: `全唐诗` (633 JSON) & `御定全唐詩` (900 JSON) — intentionally held until Stage 2 SQLite FTS5 migration per `docs/ADR_011_LARGE_SCALE_RAG_STORAGE.md` (36K chunks already uses `1.23 GB` RSS)

## Benchmark Summary (Production `searchRagCorpus`)
- **Holdout 50 Unseen Queries (36,443 chunks)**:
  - Lexical Only: Hit@5 `72.22%`, Hit@10 `75.00%`, MRR `0.5753`, nDCG@10 `0.6115`
  - Dense Only: Hit@5 `86.11%`, Hit@10 `88.89%`, MRR `0.6850`, nDCG@10 `0.7149`
  - **Hybrid RRF**: **Hit@5 `91.67%`**, **Hit@10 `97.22%`**, **MRR `0.6853`**, **nDCG@10 `0.7674`**, Domain Routing `100%`, Tarot Leakage `0%`

## Pending / Next Actionable Tasks
1. **Batch C (`全唐诗` + `御定全唐詩` = ~300K+ poems)**: Implement Stage 2 disk-backed SQLite FTS5 (`node:sqlite` built into Node 24) per `docs/ADR_011_LARGE_SCALE_RAG_STORAGE.md` before materializing Batch C so host RAM stays < 400 MB.
2. **Tier 3 Pending Embeddings (`33,402` chunks)**: Optionally run `node scripts/rag-cli.mjs ingest --all --embed --batch-size 32` (~12–15 min on RTX 4060 at ~47 chunks/s) to bring `Song Ci`, `Yuan Qu`, `Wudai`, `Nalan`, `Cao Cao`, `Shuimo` to 100% vector coverage.
3. **Specialized Metaphysics Classics**: Per `docs/SPECIALIZED_KNOWLEDGE_GAP.md`, obtain user approval before fetching Public Domain / CC BY-SA 4.0 Wikisource texts (*Tử Vi Đẩu Số Toàn Thư*, *Uyên Hải Tử Bình*, *Tăng San Bốc Dịch*, *Mai Hoa Dịch Số*, *Kỳ Môn Độn Giáp Thống Tông*, *Hiệp Kỷ Biện Phương Thư*).
