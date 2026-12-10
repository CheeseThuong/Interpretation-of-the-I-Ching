# SESSION HANDOFF & CHECKPOINT (V4 FULL CORPUS RAG EXPANSION COMPLETED)

## Checkpoint Metadata
- **Timestamp**: 2026-12-10 01:22 (+07:00)
- **Current Phase**: **MASTER PROMPT V2 + V3 + V4 (`V4-RAG-00`..`V4-RAG-08`) COMPLETED**
- **Git Branch**: `feature/chu-dich-advanced-natal-chart` (base `main` @ `5ca8fae`, uncommitted changes preserved pending user review/commit)

## Task Summary
- **Completed Tasks**:
  - Master Prompt V2: `P00-01..05`, `P01-01..03`, `P02-01..04`, `P03-01..02`, `P04-01..02`, `P05-01`, `P06-01..02`, `P07-01`, `P08-01`, `P09-01`, `P10-01`, `P11-01`
  - Master Prompt V3: `V3-R0`, `V3-R1`, `V3-R7`, `V3-R8`
  - Master Prompt V4: `V4-RAG-00`, `V4-RAG-01`, `V4-RAG-02`, `V4-RAG-03`, `V4-RAG-04`, `V4-RAG-05`, `V4-RAG-06`, `V4-RAG-07`, `V4-RAG-08`

## Key Files Created / Modified in Master Prompt V4
- **Inventory & CLI & Benchmark**:
  - `scripts/rag-inventory.mjs` → `artifacts/rag/{corpus_inventory.json,corpus_inventory.csv,dataset_summary.json,schema_inventory.json,parse_errors.jsonl}`
  - `scripts/rag-cli.mjs` (commands: `inventory`, `inspect-schema`, `ingest`, `retry-failed`, `validate`, `coverage`, `status`)
  - `scripts/rag-benchmark.mjs` → `data/rag/eval_dataset_120.json`, `artifacts/rag/benchmark_before_after.json`
- **RAG Core Engine**:
  - `src/types/rag.ts` (extended canonical schema, provenance, evidence roles, coverage stats, observability trace)
  - `src/lib/rag/normalize.ts` (Unicode NFC, Trad→Simp folding preserving `original_text`, hybrid CJK bigram + Vi tokenizer, Vi↔Zh dictionary)
  - `src/lib/rag/parsers.ts` (20+1 dataset-specific parsers, nested subpoem support, exact dedup aliases, edition linking, hierarchical parent-child chunking)
  - `src/lib/rag/router.ts` (8-module domain router + strict Tarot-OFF exclusion)
  - `src/lib/rag/citationValidator.ts` (Evidence-Role-separated Qwen Context Builder + backend citation/role validator)
  - `src/lib/rag/retriever.ts` (Okapi BM25 inverted index + Exact Title/Author/Phrase + optional Dense Cosine + RRF k=60 + Multi-Hop + Lục Hào O(1) preserved)
  - `src/lib/rag/ragPipeline.test.ts` (9 unit & integration tests)
- **API & UI**:
  - `api/ai/ziwei.ts` (upgraded to `retrieveMultiHop` + `buildStructuredQwenRagContext` + `validateRagCitations`)
  - `api/rag/{stats,search,explain}.ts` (mounted in `vite.config.ts`)
  - `src/components/rag/KnowledgeBaseExplorer.tsx` (wired into `src/config/navigation.ts` & `src/App.tsx` at `?tab=library`)
- **Documentation**:
  - `docs/RAG_{CORPUS_AUDIT,DATASET_REGISTRY,SCHEMA_SPEC,HYBRID_RETRIEVAL,COVERAGE_REPORT,EVALUATION_REPORT}.md`

## Actual Verification Results
- `node scripts/rag-cli.mjs validate`: **`valid: true`** (`3,048` chunks, `1,523` canonical docs, `0` duplicates/orphans/missing provenance/invalid rule roles)
- `node scripts/rag-benchmark.mjs` (120 queries):
  - Recall@5: `35.56% → 88.89%` | Recall@10: `44.44% → 93.33%` | Recall@20: `52.22% → 96.67%`
  - MRR: `0.2775 → 0.8203` | nDCG@10: `0.3165 → 0.8281`
  - Exact Match@5 (Group A): `0% → 90%` | Cross-Lingual@10 (Group B): `35% → 95%` | Domain Routing: `0% → 100%` | Tarot Leakage: `70% → 0%`
  - Latency P50: `5.39ms → 3.61ms`
- `npm.cmd run test:run`: **PASS** — 13 files, **72/72 tests passed** (1.62s)
- `npm.cmd run typecheck`: **PASS** — 0 errors
- `npm.cmd run lint`: **PASS** — 0 errors, 0 warnings
- `npm.cmd run build`: **PASS** — 1.63s
- Live API: `/api/rag/stats` (`200 OK`, 3048 chunks), `/api/rag/search?q=Kinh+Thi` (`200 OK`, 371 hits, 13.79ms), `/api/rag/search?q=Tarot+The+Fool` (`200 OK`, 0 hits)
- UI Screenshots: `screenshots/rag_v4/library-1440.png` & `screenshots/rag_v4/library-390.png`

## Honest Environment Notes / Remaining Optional Actions
1. Local `data_sources/chinese-poetry` is a sparse-checkout of 6 directories (20 JSON files, 100% ingested). Upstream Tier 3 folders (`全唐诗`, `宋词`, `元曲`, etc.) are not checked out locally; `tier3_generic_poetry_array` parser is pre-registered if the user expands the checkout later.
2. Local Ollama does not have `qwen3-embedding:0.6b` pulled (`vectorEmbeddedChunks = 0`, `pendingEmbeddingChunks = 3,048` tracked honestly in `data/rag/pending_embeddings.json`). Run `ollama pull qwen3-embedding:0.6b && node scripts/rag-cli.mjs ingest --all --embed` when ready to add dense vectors alongside 100% BM25 lexical search.
3. No commits/pushes made automatically; review `git status` before committing.
