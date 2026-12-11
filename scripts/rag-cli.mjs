/**
 * Master Prompt V4 — Sections 16, 17, 18:
 * Full Corpus RAG Ingestion CLI & Automation
 *
 * Commands:
 *   node scripts/rag-cli.mjs inventory
 *   node scripts/rag-cli.mjs inspect-schema
 *   node scripts/rag-cli.mjs ingest [--dry-run] [--tier 1|2|3] [--all] [--dataset <name>] [--resume] [--batch-size <n>] [--embed]
 *   node scripts/rag-cli.mjs retry-failed
 *   node scripts/rag-cli.mjs validate
 *   node scripts/rag-cli.mjs coverage
 *   node scripts/rag-cli.mjs status
 *   node scripts/rag-cli.mjs benchmark
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInventory } from './rag-inventory.mjs';
import {
  normalizeClassicalText,
} from '../src/lib/rag/normalize.ts';
import {
  CHUNKING_VERSION,
  PARSER_VERSION,
  chunkCanonicalDocument,
  deduplicateDocuments,
  resolveParser,
} from '../src/lib/rag/parsers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SOURCE_DIR = path.join(ROOT_DIR, 'data_sources', 'chinese-poetry');
const ARTIFACTS_DIR = path.join(ROOT_DIR, 'artifacts', 'rag');
const RAG_DATA_DIR = path.join(ROOT_DIR, 'data', 'rag');

const CORPUS_PATH = path.join(RAG_DATA_DIR, 'corpus.json');
const DOCUMENTS_PATH = path.join(RAG_DATA_DIR, 'documents.json');
const MANIFEST_PATH = path.join(RAG_DATA_DIR, 'manifest.json');
const CHECKPOINT_PATH = path.join(RAG_DATA_DIR, 'checkpoint.json');
const PENDING_EMBED_PATH = path.join(RAG_DATA_DIR, 'pending_embeddings.json');
const FAILED_LOG_PATH = path.join(RAG_DATA_DIR, 'failed_records.jsonl');
const VECTORS_PATH = path.join(RAG_DATA_DIR, 'vectors.bin');
const VECTOR_IDS_PATH = path.join(RAG_DATA_DIR, 'vector_ids.json');

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
const OLLAMA_EMBED_MODEL = process.env.OLLAMA_EMBED_MODEL || 'qwen3-embedding:0.6b';

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function parseCliArgs(argv) {
  const command = argv[0] || 'status';
  const flags = {
    dryRun: false,
    all: false,
    resume: false,
    embed: false,
    tier: null,
    maxTier: null,
    dataset: null,
    batchSize: 64,
    source: SOURCE_DIR,
    embeddingModel: OLLAMA_EMBED_MODEL,
  };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') flags.dryRun = true;
    else if (a === '--all') flags.all = true;
    else if (a === '--resume') flags.resume = true;
    else if (a === '--embed') flags.embed = true;
    else if (a === '--tier' && argv[i + 1]) flags.tier = Number(argv[++i]);
    else if (a === '--max-tier' && argv[i + 1]) flags.maxTier = Number(argv[++i]);
    else if (a === '--dataset' && argv[i + 1]) flags.dataset = argv[++i];
    else if (a === '--batch-size' && argv[i + 1]) flags.batchSize = Math.max(1, Number(argv[++i]));
    else if (a === '--source' && argv[i + 1]) flags.source = path.resolve(argv[++i]);
    else if (a === '--embedding-model' && argv[i + 1]) flags.embeddingModel = argv[++i];
  }
  return { command, flags };
}

/**
 * Load & enrich existing 448 curated `iching_core` chunks so Kinh Dịch Lục Hào
 * remains 100% intact with identical chunk IDs while gaining V4 provenance & evidence_role.
 */
function loadPreservedIChingCore() {
  if (!fs.existsSync(CORPUS_PATH)) {
    return { docs: [], chunks: [] };
  }
  const existing = JSON.parse(fs.readFileSync(CORPUS_PATH, 'utf8'));
  const coreChunks = existing
    .filter((c) => c.category === 'iching_core')
    .map((c) => {
      const hexNo = c.hexagram_no ?? 0;
      const parentId = `doc_iching_hex_${String(hexNo).padStart(2, '0')}`;
      const norm = normalizeClassicalText(`${c.content_zh || ''} ${c.content_vi || ''}`);
      return {
        ...c,
        parent_doc_id: parentId,
        dataset_id: 'iching-core-curated',
        collection: '周易',
        collection_vi: 'Chu Dịch Kinh Văn & Tượng Truyện',
        tier: 1,
        author: 'Chu Văn Vương / Khổng Tử (truyền thống)',
        dynasty: 'Tây Chu — Xuân Thu',
        section: c.line_no ? `Hào ${c.line_no}` : 'Quái Từ & Tượng Truyện',
        genre: 'iching_classic',
        domains: ['iching', 'liuyao'],
        evidence_role: 'DIRECT_RULE_SOURCE',
        normalized_text: norm,
        chunk_index: c.line_no ? c.line_no : 0,
        total_chunks: 7,
        source_repository: 'local://src/data/hexagramContent.ts',
        source_commit: 'workspace-curated',
        source_path: 'src/data/hexagramContent.ts',
        source_record_pointer: c.line_no ? `hexagram[${hexNo}].lines[${c.line_no}]` : `hexagram[${hexNo}]`,
        source_url: 'local://src/data/hexagramContent.ts',
        source_edition: 'chu_dich_thu_vien_curated',
        content_hash: sha256(norm || c.id),
        parser_version: PARSER_VERSION,
        chunking_version: CHUNKING_VERSION,
        license: 'Project MIT / Classical Public Domain',
        verification_status: 'curated_core',
        translation_status: 'verified_curated',
      };
    });

  // Group into 64 canonical parent documents (one per hexagram)
  const byHex = new Map();
  for (const ch of coreChunks) {
    const pid = ch.parent_doc_id;
    if (!byHex.has(pid)) byHex.set(pid, []);
    byHex.get(pid).push(ch);
  }
  const coreDocs = [];
  for (const [pid, list] of byHex.entries()) {
    list.sort((a, b) => (a.line_no ?? 0) - (b.line_no ?? 0));
    const head = list[0];
    const combinedZh = list.map((c) => `${c.title}\n${c.content_zh}`).join('\n\n');
    const combinedVi = list.map((c) => (c.content_vi ? `${c.title}: ${c.content_vi}` : '')).filter(Boolean).join('\n');
    coreDocs.push({
      document_id: pid,
      dataset_id: 'iching-core-curated',
      collection: '周易',
      collection_vi: 'Chu Dịch Kinh Văn & Tượng Truyện',
      tier: 1,
      work_title_original: head.chapter || head.title,
      work_title_vi: head.title,
      author_original: '周文王 / 孔子',
      author_vi: 'Chu Văn Vương & Tượng Truyện',
      dynasty: 'Tây Chu — Xuân Thu',
      chapter: head.chapter,
      section: null,
      paragraph_count: list.length,
      original_text: combinedZh,
      normalized_text: normalizeClassicalText(combinedZh),
      sino_vietnamese: null,
      translation_vi: combinedVi || null,
      translation_status: 'verified_curated',
      language: 'bilingual',
      genre: 'iching_classic',
      domains: ['iching', 'liuyao'],
      topics: ['chu dịch', 'kinh dịch', 'lục hào', head.title],
      evidence_role: 'DIRECT_RULE_SOURCE',
      source_repository: 'local://src/data/hexagramContent.ts',
      source_commit: 'workspace-curated',
      source_path: 'src/data/hexagramContent.ts',
      source_record_pointer: `hexagram[${head.hexagram_no ?? 0}]`,
      source_url: 'local://src/data/hexagramContent.ts',
      source_edition: 'chu_dich_thu_vien_curated',
      edition_group: null,
      source_aliases: [],
      license: 'Project MIT / Classical Public Domain',
      verification_status: 'curated_core',
      content_hash: sha256(combinedZh),
      parser_version: PARSER_VERSION,
      chunk_ids: list.map((c) => c.id),
    });
  }

  return { docs: coreDocs, chunks: coreChunks };
}

async function checkOllamaEmbedModel(modelName) {
  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, { signal: AbortSignal.timeout(2500) });
    if (!res.ok) return { available: false, reason: `HTTP ${res.status}` };
    const data = await res.json();
    const models = (data.models || []).map((m) => m.name);
    const found = models.some((n) => n === modelName || n.startsWith(`${modelName}:`));
    return {
      available: found,
      reason: found ? 'ready' : `Model ${modelName} not pulled in local Ollama (installed: ${models.join(', ') || 'none'})`,
    };
  } catch (err) {
    return { available: false, reason: `Ollama unreachable: ${err instanceof Error ? err.message : String(err)}` };
  }
}

function l2NormalizeVec(vec) {
  let sum = 0;
  for (let i = 0; i < vec.length; i++) sum += vec[i] * vec[i];
  const norm = Math.sqrt(sum) || 1;
  const out = new Float32Array(vec.length);
  for (let i = 0; i < vec.length; i++) out[i] = vec[i] / norm;
  return out;
}

function formatChunkForEmbedding(c) {
  const header = [c.source_book, c.title, c.author].filter(Boolean).join(' · ');
  return `${header}\n${c.content_zh}${c.content_vi ? `\n${c.content_vi}` : ''}`.slice(0, 1200);
}

async function embedBatches(chunks, modelName, batchSize) {
  const vectors = [];
  const vectorIds = [];
  const failedIds = [];
  let dims = 0;
  const totalBatches = Math.ceil(chunks.length / batchSize);
  const t0 = Date.now();

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batchNum = Math.floor(i / batchSize) + 1;
    const slice = chunks.slice(i, i + batchSize);
    const inputs = slice.map(formatChunkForEmbedding);

    let embs = null;
    let lastErr = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(`${OLLAMA_BASE_URL}/api/embed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: modelName, input: inputs }),
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${await res.text()}`);
        }
        const payload = await res.json();
        embs = payload.embeddings || [];
        if (embs.length !== slice.length) {
          throw new Error(`Batch count mismatch: expected ${slice.length}, got ${embs.length}`);
        }
        break;
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }

    if (!embs) {
      for (const c of slice) failedIds.push({ id: c.id, error: String(lastErr) });
      throw new Error(`Batch ${batchNum}/${totalBatches} failed after 3 retries: ${lastErr}`);
    }

    for (let k = 0; k < embs.length; k++) {
      const vec = embs[k];
      if (!dims) dims = vec.length;
      if (vec.length !== dims || !vec.every(Number.isFinite)) {
        throw new Error(`Invalid embedding vector for chunk ${slice[k].id}`);
      }
      vectors.push(l2NormalizeVec(vec));
      vectorIds.push(slice[k].id);
    }

    if (batchNum === 1 || batchNum % 10 === 0 || batchNum === totalBatches) {
      const elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(
        `[rag-cli] Embedded batch ${batchNum}/${totalBatches} (${vectors.length}/${chunks.length} chunks, ${dims}d, ${elapsedSec}s)`,
      );
    }
  }
  return { vectors, vectorIds, dims, failedIds };
}

async function cmdIngest(flags) {
  fs.mkdirSync(RAG_DATA_DIR, { recursive: true });
  const invResult = runInventory({ sourceDir: flags.source, outputDir: ARTIFACTS_DIR });
  const invData = JSON.parse(fs.readFileSync(path.join(ARTIFACTS_DIR, 'corpus_inventory.json'), 'utf8'));

  const eligibleFiles = invData.files.filter((f) => {
    if (f.eligibility_status !== 'eligible') return false;
    if (flags.tier && f.tier !== flags.tier) return false;
    if (flags.maxTier && f.tier > flags.maxTier) return false;
    if (flags.dataset && f.dataset !== flags.dataset) return false;
    return true;
  });

  // Load checkpoint when resuming
  let completedFiles = new Set();
  if (flags.resume && fs.existsSync(CHECKPOINT_PATH)) {
    const cp = JSON.parse(fs.readFileSync(CHECKPOINT_PATH, 'utf8'));
    completedFiles = new Set(cp.completed_files || []);
  }

  const parsedDocs = [];
  const failedRecords = [];
  const datasetRawCounts = new Map();

  for (const fileMeta of eligibleFiles) {
    const rel = fileMeta.relative_path;
    const parser = resolveParser(rel);
    if (!parser) {
      failedRecords.push({
        relative_path: rel,
        stage: 'parser_resolution',
        error: 'No dataset-specific parser registered',
        timestamp: new Date().toISOString(),
      });
      continue;
    }

    const fullPath = path.join(flags.source, ...rel.split('/'));
    try {
      const raw = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      const docs = parser.parse(raw, {
        sourceRepository: invResult.metadata.source_repository,
        sourceCommit: invResult.metadata.local_commit_sha,
        sourcePath: rel,
        hashFn: sha256,
      });
      parsedDocs.push(...docs);
      datasetRawCounts.set(fileMeta.dataset, (datasetRawCounts.get(fileMeta.dataset) || 0) + docs.length);
      completedFiles.add(rel);
    } catch (err) {
      failedRecords.push({
        relative_path: rel,
        stage: 'parse',
        error: err instanceof Error ? err.message : String(err),
        timestamp: new Date().toISOString(),
      });
    }
  }

  // Exact deduplication + edition linking
  const { canonicalDocuments, exactDuplicatesMerged, editionVariantsLinked } =
    deduplicateDocuments(parsedDocs);

  // Hierarchical chunking
  const classicalChunks = [];
  for (const doc of canonicalDocuments) {
    classicalChunks.push(...chunkCanonicalDocument(doc));
  }

  // Preserve verified iching_core
  const { docs: ichingDocs, chunks: ichingChunks } = loadPreservedIChingCore();

  const allDocuments = [...ichingDocs, ...canonicalDocuments];
  const allChunks = [...ichingChunks, ...classicalChunks];

  // Build per-dataset granular coverage metrics (never conflating files/records/docs/chunks/vectors)
  const datasetRowsMap = new Map();
  // Add iching_core row first
  datasetRowsMap.set('周易', {
    dataset: '周易',
    collection_vi: 'Chu Dịch Kinh Văn & Tượng Truyện',
    tier: 1,
    files_scanned: 1,
    eligible_files: 1,
    raw_records: ichingDocs.length,
    canonical_documents: ichingDocs.length,
    exact_duplicates_merged: 0,
    edition_variants_linked: 0,
    chunks_created: ichingChunks.length,
    lexical_indexed: ichingChunks.length,
    vector_embedded: 0,
    pending_embeddings: ichingChunks.length,
    failed_records: 0,
  });

  for (const ds of invResult.datasets) {
    if (ds.eligible_files === 0) continue;
    if (flags.tier && ds.tier !== flags.tier) continue;
    if (flags.maxTier && ds.tier > flags.maxTier) continue;
    if (flags.dataset && ds.dataset !== flags.dataset) continue;
    const docsForDs = canonicalDocuments.filter((d) => d.collection === ds.dataset);
    const chunksForDs = classicalChunks.filter((c) => c.collection === ds.dataset);
    const rawCount = datasetRawCounts.get(ds.dataset) || 0;
    const mergedCount = Math.max(0, rawCount - docsForDs.length);
    const edGroups = new Map();
    for (const d of docsForDs) {
      if (d.edition_group) edGroups.set(d.edition_group, (edGroups.get(d.edition_group) || 0) + 1);
    }
    let edLinked = 0;
    for (const c of edGroups.values()) if (c > 1) edLinked += c;

    datasetRowsMap.set(ds.dataset, {
      dataset: ds.dataset,
      collection_vi: ds.collection_vi,
      tier: ds.tier,
      files_scanned: ds.total_files,
      eligible_files: ds.eligible_files,
      raw_records: rawCount,
      canonical_documents: docsForDs.length,
      exact_duplicates_merged: mergedCount,
      edition_variants_linked: edLinked,
      chunks_created: chunksForDs.length,
      lexical_indexed: chunksForDs.length,
      vector_embedded: 0,
      pending_embeddings: chunksForDs.length,
      failed_records: failedRecords.filter((f) => f.relative_path.startsWith(`${ds.dataset}/`)).length,
    });
  }

  // Load any previously computed vectors so expanding Tier 3 NEVER wipes existing Tier 1+2 embeddings!
  const existingVecMap = new Map();
  let existingDims = 0;
  let existingEmbedModel = flags.embeddingModel;
  if (fs.existsSync(VECTORS_PATH) && fs.existsSync(VECTOR_IDS_PATH)) {
    try {
      const meta = JSON.parse(fs.readFileSync(VECTOR_IDS_PATH, 'utf8'));
      const rawBuf = fs.readFileSync(VECTORS_PATH);
      const aligned = new Uint8Array(rawBuf.byteLength);
      aligned.set(rawBuf);
      const floats = new Float32Array(aligned.buffer);
      const d = Number(meta.dimensions) || 0;
      const ids = Array.isArray(meta.ids) ? meta.ids : [];
      if (d > 0 && floats.length === ids.length * d) {
        existingDims = d;
        existingEmbedModel = meta.model || flags.embeddingModel;
        for (let i = 0; i < ids.length; i++) {
          existingVecMap.set(ids[i], floats.subarray(i * d, (i + 1) * d));
        }
      }
    } catch {
      existingVecMap.clear();
    }
  }

  // Optional real local Ollama incremental embedding (embeds only missing chunks if --embed is set)
  let hasVectors = false;
  let dimensions = existingDims;
  let embeddedCount = 0;
  let finalVectorIds = [];
  let embedNote =
    existingVecMap.size > 0
      ? `Preserved ${existingVecMap.size} existing L2-normalized vectors (${existingDims}d); newly added chunks queued in pending_embeddings.json`
      : 'Embedding skipped (lexical full-text index 100% active; run with --embed once Ollama embedding model is pulled)';

  const chunksMissingVectors = allChunks.filter((c) => !existingVecMap.has(c.id));

  if (flags.embed && !flags.dryRun && chunksMissingVectors.length > 0) {
    const check = await checkOllamaEmbedModel(flags.embeddingModel);
    if (check.available) {
      console.log(
        `[rag-cli] Incrementally embedding ${chunksMissingVectors.length} pending chunks (${existingVecMap.size} preserved) using ${flags.embeddingModel}...`,
      );
      const { vectors: newVecs, vectorIds: newIds, dims } = await embedBatches(
        chunksMissingVectors,
        flags.embeddingModel,
        flags.batchSize,
      );
      if (existingDims > 0 && dims !== existingDims) {
        throw new Error(`Embedding dimension mismatch: existing=${existingDims}, new=${dims}`);
      }
      dimensions = dims;
      existingEmbedModel = flags.embeddingModel;
      for (let i = 0; i < newIds.length; i++) {
        existingVecMap.set(newIds[i], newVecs[i]);
      }
      embedNote = `Embedded ${newIds.length} new chunks + preserved ${existingVecMap.size - newIds.length} (${dims}d, L2-normalized)`;
    } else {
      embedNote = check.reason;
      console.warn(`[rag-cli] ⚠ ${check.reason}. Preserving existing vectors & 100% lexical coverage.`);
    }
  }

  // Re-pack preserved + newly generated vectors in exact corpus order (zero orphans, zero duplicates)
  const keptVectors = [];
  const keptIds = [];
  const embeddedIdSet = new Set();
  for (const ch of allChunks) {
    const v = existingVecMap.get(ch.id);
    if (v && dimensions > 0 && v.length === dimensions) {
      keptVectors.push(v);
      keptIds.push(ch.id);
      embeddedIdSet.add(ch.id);
    }
  }

  embeddedCount = keptIds.length;
  finalVectorIds = keptIds;
  hasVectors = embeddedCount > 0 && dimensions > 0;

  if (!flags.dryRun && hasVectors) {
    const flat = new Float32Array(embeddedCount * dimensions);
    keptVectors.forEach((v, idx) => flat.set(v, idx * dimensions));
    const tmpVec = `${VECTORS_PATH}.tmp`;
    fs.writeFileSync(tmpVec, Buffer.from(flat.buffer));
    fs.renameSync(tmpVec, VECTORS_PATH);
    const tmpIds = `${VECTOR_IDS_PATH}.tmp`;
    fs.writeFileSync(
      tmpIds,
      JSON.stringify({
        model: existingEmbedModel,
        dimensions,
        count: finalVectorIds.length,
        ids: finalVectorIds,
      }),
      'utf8',
    );
    fs.renameSync(tmpIds, VECTOR_IDS_PATH);
  }

  // Recompute accurate per-dataset embedded vs pending counts
  for (const [dsKey, row] of datasetRowsMap.entries()) {
    const dsChunks =
      dsKey === '周易'
        ? ichingChunks
        : classicalChunks.filter((c) => c.collection === dsKey);
    let dsEmb = 0;
    for (const c of dsChunks) {
      if (embeddedIdSet.has(c.id)) dsEmb++;
    }
    row.vector_embedded = dsEmb;
    row.pending_embeddings = Math.max(0, dsChunks.length - dsEmb);
  }

  const pendingIds = allChunks.filter((c) => !embeddedIdSet.has(c.id)).map((c) => c.id);

  const manifest = {
    version: '2.0.0',
    createdAt: new Date().toISOString(),
    embedModel: flags.embeddingModel,
    dimensions,
    chunkCount: allChunks.length,
    ichingCoreCount: ichingChunks.length,
    classicalRefCount: classicalChunks.length,
    hasVectors,
    sourceCommit: invResult.metadata.local_commit_sha,
    sourceRepository: invResult.metadata.source_repository,
    parserVersion: PARSER_VERSION,
    chunkingVersion: CHUNKING_VERSION,
    totalFilesScanned: invResult.metadata.total_files_scanned,
    eligibleContentFiles: eligibleFiles.length,
    excludedFiles: invResult.metadata.excluded_files,
    rawRecordsParsed: ichingDocs.length + parsedDocs.length,
    canonicalDocumentCount: allDocuments.length,
    exactDuplicatesMerged,
    editionVariantsLinked,
    lexicalIndexedChunks: allChunks.length,
    vectorEmbeddedChunks: embeddedCount,
    pendingEmbeddingChunks: Math.max(0, allChunks.length - embeddedCount),
    failedRecordCount: failedRecords.length,
    unmaterializedUpstreamCollections: invResult.metadata.unmaterialized_upstream_collections,
    datasets: [...datasetRowsMap.values()],
  };

  if (flags.dryRun) {
    console.log(JSON.stringify({ mode: 'dry-run', embedNote, manifest }, null, 2));
    return manifest;
  }

  // Atomic write via temp files (transaction-safe indexing)
  const writeAtomic = (targetPath, content) => {
    const tmp = `${targetPath}.tmp`;
    fs.writeFileSync(tmp, content, 'utf8');
    fs.renameSync(tmp, targetPath);
  };

  writeAtomic(CORPUS_PATH, JSON.stringify(allChunks));
  writeAtomic(DOCUMENTS_PATH, JSON.stringify(allDocuments));
  writeAtomic(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  writeAtomic(
    CHECKPOINT_PATH,
    JSON.stringify(
      {
        updated_at: new Date().toISOString(),
        tier_filter: flags.tier,
        dataset_filter: flags.dataset,
        source_commit: invResult.metadata.local_commit_sha,
        completed_files: [...completedFiles].sort(),
        total_canonical_documents: allDocuments.length,
        total_chunks: allChunks.length,
        failed_records: failedRecords.length,
      },
      null,
      2,
    ),
  );
  writeAtomic(
    PENDING_EMBED_PATH,
    JSON.stringify(
      {
        updated_at: new Date().toISOString(),
        embed_model: flags.embeddingModel,
        status: pendingIds.length === 0 ? 'complete' : 'partial_tier1_tier2_embedded',
        note: embedNote,
        pending_count: pendingIds.length,
        pending_chunk_ids: pendingIds,
      },
      null,
      2,
    ),
  );
  writeAtomic(
    FAILED_LOG_PATH,
    failedRecords.map((r) => JSON.stringify(r)).join('\n') + (failedRecords.length ? '\n' : ''),
  );

  console.log(JSON.stringify({ status: 'ok', embedNote, manifest }, null, 2));
  return manifest;
}

function cmdValidate() {
  if (!fs.existsSync(CORPUS_PATH) || !fs.existsSync(MANIFEST_PATH) || !fs.existsSync(DOCUMENTS_PATH)) {
    console.error('[rag-cli] Missing corpus.json, documents.json, or manifest.json');
    process.exit(1);
  }
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const chunks = JSON.parse(fs.readFileSync(CORPUS_PATH, 'utf8'));
  const docs = JSON.parse(fs.readFileSync(DOCUMENTS_PATH, 'utf8'));

  const chunkIds = new Set();
  const duplicateChunkIds = [];
  let missingProvenance = 0;
  let invalidRuleRole = 0;

  for (const ch of chunks) {
    if (chunkIds.has(ch.id)) duplicateChunkIds.push(ch.id);
    chunkIds.add(ch.id);
    if (!ch.source_path || !ch.source_record_pointer || !ch.content_hash) missingProvenance += 1;
    if (ch.dataset_id === 'chinese-poetry' && ch.evidence_role === 'DIRECT_RULE_SOURCE') invalidRuleRole += 1;
  }

  const docIds = new Set(docs.map((d) => d.document_id));
  let orphanChunks = 0;
  for (const ch of chunks) {
    if (ch.parent_doc_id && !docIds.has(ch.parent_doc_id)) orphanChunks += 1;
  }

  let vectorIntegrityOk = true;
  let duplicateVectorIds = 0;
  let orphanVectors = 0;
  if (manifest.hasVectors) {
    if (!fs.existsSync(VECTORS_PATH) || !fs.existsSync(VECTOR_IDS_PATH)) {
      vectorIntegrityOk = false;
    } else {
      const vecStat = fs.statSync(VECTORS_PATH);
      const expectedBytes = manifest.vectorEmbeddedChunks * manifest.dimensions * 4;
      const vecIdsJson = JSON.parse(fs.readFileSync(VECTOR_IDS_PATH, 'utf8'));
      const seenVecIds = new Set();
      for (const vid of vecIdsJson.ids || []) {
        if (seenVecIds.has(vid)) duplicateVectorIds++;
        seenVecIds.add(vid);
        if (!chunkIds.has(vid)) orphanVectors++;
      }
      if (vecStat.size !== expectedBytes || duplicateVectorIds > 0 || orphanVectors > 0) {
        vectorIntegrityOk = false;
      }
    }
  }

  const ok =
    chunks.length === manifest.chunkCount &&
    docs.length === manifest.canonicalDocumentCount &&
    duplicateChunkIds.length === 0 &&
    missingProvenance === 0 &&
    invalidRuleRole === 0 &&
    orphanChunks === 0 &&
    vectorIntegrityOk;

  const report = {
    valid: ok,
    manifestVersion: manifest.version,
    chunkCount: chunks.length,
    documentCount: docs.length,
    duplicateChunkIds: duplicateChunkIds.length,
    missingProvenance,
    invalidRuleRole,
    orphanChunks,
    hasVectors: manifest.hasVectors,
    dimensions: manifest.dimensions,
    vectorIntegrityOk,
    duplicateVectorIds,
    orphanVectors,
    lexicalIndexedChunks: manifest.lexicalIndexedChunks,
    vectorEmbeddedChunks: manifest.vectorEmbeddedChunks,
    pendingEmbeddingChunks: manifest.pendingEmbeddingChunks,
  };
  console.log(JSON.stringify(report, null, 2));
  if (!ok) process.exit(1);
}

function cmdCoverage() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    console.error('[rag-cli] manifest.json not found. Run `ingest` first.');
    process.exit(1);
  }
  const m = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  console.log(
    JSON.stringify(
      {
        version: m.version,
        sourceCommit: m.sourceCommit,
        totalFilesScanned: m.totalFilesScanned,
        eligibleContentFiles: m.eligibleContentFiles,
        rawRecordsParsed: m.rawRecordsParsed,
        canonicalDocumentCount: m.canonicalDocumentCount,
        exactDuplicatesMerged: m.exactDuplicatesMerged,
        editionVariantsLinked: m.editionVariantsLinked,
        chunkCount: m.chunkCount,
        lexicalIndexedChunks: m.lexicalIndexedChunks,
        vectorEmbeddedChunks: m.vectorEmbeddedChunks,
        pendingEmbeddingChunks: m.pendingEmbeddingChunks,
        failedRecordCount: m.failedRecordCount,
        unmaterializedUpstreamCollections: m.unmaterializedUpstreamCollections,
        datasets: m.datasets,
      },
      null,
      2,
    ),
  );
}

async function main() {
  const { command, flags } = parseCliArgs(process.argv.slice(2));
  switch (command) {
    case 'inventory': {
      const res = runInventory({ sourceDir: flags.source, outputDir: ARTIFACTS_DIR });
      console.log(JSON.stringify(res.metadata, null, 2));
      break;
    }
    case 'inspect-schema': {
      runInventory({ sourceDir: flags.source, outputDir: ARTIFACTS_DIR });
      const schemaInv = JSON.parse(fs.readFileSync(path.join(ARTIFACTS_DIR, 'schema_inventory.json'), 'utf8'));
      console.log(JSON.stringify(schemaInv, null, 2));
      break;
    }
    case 'ingest': {
      await cmdIngest(flags);
      break;
    }
    case 'retry-failed': {
      if (!fs.existsSync(FAILED_LOG_PATH) || fs.readFileSync(FAILED_LOG_PATH, 'utf8').trim() === '') {
        console.log(JSON.stringify({ status: 'ok', message: 'No failed records to retry.' }));
      } else {
        await cmdIngest({ ...flags, resume: true });
      }
      break;
    }
    case 'validate': {
      cmdValidate();
      break;
    }
    case 'coverage':
    case 'status': {
      cmdCoverage();
      break;
    }
    default: {
      console.error(`Unknown command: ${command}`);
      process.exit(1);
    }
  }
}

main().catch((err) => {
  console.error('[rag-cli] Fatal error:', err);
  process.exit(1);
});

