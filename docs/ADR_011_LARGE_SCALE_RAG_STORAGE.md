# ADR-011: Large-Scale RAG Storage & Retrieval Architecture Review (V4.1 Section 13)

> **Status:** Accepted (Staged Scaling Policy)  
> **Date:** 2026-12-10  
> **Context:** Current local corpus has **3,048 chunks** (`7.81 MB` `corpus.json`, `4.93 MB` `documents.json`, `12.5 MB` Float32 `vectors.bin` at `1024d`). Expanding pinned commit `b8594f81a8` adds up to `1,576` more JSON files across Batch A (`元曲`, `曹操诗集`, `纳兰性德`, `五代诗词`), Batch B (`宋词`), Batch C (`全唐诗`, `御定全唐詩` — ~300,000+ Tang/Song poems), and Batch D (`水墨唐诗`).

---

## 1. Scaling Cost Assessment (Measured & Modeled)

| Corpus Scale | Chunks | `corpus.json` Size | Float32 `vectors.bin` (`1024d`) | In-Memory BM25 RAM | Startup Load Time | Brute-Force Dense Scan Latency |
|---|---:|---:|---:|---:|---:|---:|
| **Current Local (Tier 1+2 + Chu Dịch)** | `3,048` | `7.8 MB` | `12.5 MB` | `~45 MB` | `< 350 ms` | `< 3 ms` |
| **+ Batch A + D + B (`元曲`, `曹操`, `纳兰`, `五代`, `水墨唐诗`, `宋词`)** | `~28,000–35,000` | `~45–65 MB` | `~115–145 MB` | `~220 MB` | `~1.5–2.5 s` | `~18–30 ms` |
| **+ Batch C Full (`全唐诗` + `御定全唐詩`)** | `~350,000–450,000` | `~450–650 MB` | `~1.4–1.8 GB` | `> 2.5 GB` (exceeds safe Node/Vercel limits!) | `> 20 s` | `> 250 ms` |

---

## 2. Key Architectural Constraints

1. **Frontend Bundle Isolation:** `data/rag/*` is strictly server-side (loaded only inside Node API handlers); browser bundle size remains constant (`KnowledgeBaseExplorer` = `~7.5 kB` gzipped) regardless of corpus size.
2. **No Per-Request Loading or Index Rebuilding:** `loadRagStoreOnce()` caches store & inverted index in a singleton; never loads corpus per request.
3. **Hardware Envelope (Measured on Host):**
   - CPU/RAM: `16 GB` host RAM (only `~0.7–4 GB` typically free alongside IDE + Ollama).
   - GPU: `NVIDIA RTX 4060 Laptop GPU` (`8,188 MiB` VRAM).
   - Disk: `245 GB` free on `D:`.
4. **Vercel Deployment Limit:** Serverless bundle limit (`250 MB` unzipped) cannot ship a `> 500 MB` JSON corpus directly inside function code.

---

## 3. Staged Architecture Decision

- **Stage 1 (≤ 40,000 chunks — Current 3,048 + Batch A + Batch D + Batch B `宋词`):**
  - Keep **Singleton In-Memory BM25 + Float32 Binary `vectors.bin`** (or incremental pending queue for embeddings) — zero external DB daemon required, `< 3s` cold start, `< 30ms` query latency, 100% compatible with current stack.
  - Keep `documents.json` indexed on disk or lazily loaded if > 60 MB, and write compact JSON (no pretty-print indentation) for `corpus.json` / `documents.json`.
- **Stage 2 (> 50,000 chunks — Batch C `全唐诗` / `御定全唐詩`):**
  - Do **NOT** load 400,000+ JSON chunks into V8 heap RAM!
  - Migrate lexical full-text layer to **SQLite FTS5 (`node:sqlite` built into Node 24 — zero native npm build!)** with CJK bigram pre-tokenization column (`normalized_bigrams`) + disk-backed document store (`rag_store.sqlite`).
  - Keep **Tier 1 + Tier 2 + Core Metaphysics** dense-embedded first (`100%` vector coverage for high-authority collections), while queuing Tier 3 poetry embeddings in `pending_embeddings.json` (or quantized `Int8` vectors reducing vector RAM/disk by **4×**: `1.6 GB -> 400 MB`)!

---

## 4. Consequences

- Prevents OOM crashes on the 16 GB RAM host during Batch C expansion.
- Preserves sub-20ms query latency and zero extra infrastructure dependencies by leveraging Node 24's built-in `node:sqlite` if Stage 2 storage migration is triggered.

