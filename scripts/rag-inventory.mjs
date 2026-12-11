/**
 * Master Prompt V4 — Section 05: Full Recursive Data Inventory Scanner
 * Recursively scans local `data_sources/chinese-poetry` (read-only, never mutates clone)
 * and outputs 5 inventory artifacts under `artifacts/rag/`:
 *   - corpus_inventory.json
 *   - corpus_inventory.csv
 *   - dataset_summary.json
 *   - schema_inventory.json
 *   - parse_errors.jsonl
 */
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_SOURCE_DIR = path.join(ROOT_DIR, 'data_sources', 'chinese-poetry');
const DEFAULT_OUTPUT_DIR = path.join(ROOT_DIR, 'artifacts', 'rag');

const EXCLUDED_DIRS = new Set(['.git', 'node_modules', '__pycache__', '.github', '.vscode']);
const NON_CONTENT_FILENAMES = new Set([
  '.gitignore',
  '.travis.yml',
  '_config.yml',
  'license',
  'readme.md',
  'requirements.txt',
  'log.log',
  'package.json',
  'package-lock.json',
  'dockerfile',
  'makefile',
]);
const NON_CONTENT_EXTS = new Set([
  '.py',
  '.js',
  '.ts',
  '.sh',
  '.yml',
  '.yaml',
  '.log',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.ico',
  '.pdf',
  '.zip',
  '.tar',
  '.gz',
  '.pyc',
  '.db-journal',
]);

const TIER_MAP = {
  '四书五经': { tier: 1, collectionVi: 'Tứ Thư Ngũ Kinh (bản cục bộ)' },
  '论语': { tier: 1, collectionVi: 'Luận Ngữ' },
  '诗经': { tier: 1, collectionVi: 'Kinh Thi' },
  '楚辞': { tier: 1, collectionVi: 'Sở Từ' },
  '蒙学': { tier: 2, collectionVi: 'Mông Học & Cổ Văn' },
  '幽梦影': { tier: 2, collectionVi: 'U Mộng Ảnh' },
  '全唐诗': { tier: 3, collectionVi: 'Toàn Đường Thi' },
  '御定全唐詩': { tier: 3, collectionVi: 'Ngự Định Toàn Đường Thi' },
  '宋词': { tier: 3, collectionVi: 'Tống Từ' },
  '五代诗词': { tier: 3, collectionVi: 'Ngũ Đại Thi Từ' },
  '元曲': { tier: 3, collectionVi: 'Nguyên Khúc' },
  '曹操诗集': { tier: 3, collectionVi: 'Tào Tháo Thi Tập' },
  '纳兰性德': { tier: 3, collectionVi: 'Nạp Lan Tính Đức' },
  '水墨唐诗': { tier: 3, collectionVi: 'Thủy Mặc Đường Thi' },
};

function safeGit(sourceDir, args) {
  try {
    return execFileSync('git', ['-C', sourceDir, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

function detectEncoding(buf) {
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return 'utf-8-bom';
  }
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return 'utf-16le';
  }
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    return 'utf-16be';
  }
  // Check NUL bytes (true binary like SQLite .db)
  const sampleLen = Math.min(buf.length, 4096);
  for (let i = 0; i < sampleLen; i++) {
    if (buf[i] === 0x00) return 'non-utf8-or-binary';
  }
  const text = buf.toString('utf8');
  return text.includes('\uFFFD') ? 'utf-8-with-replacement-char' : 'utf-8';
}

function isGitLfsPointer(text) {
  return text.startsWith('version https://git-lfs.github.com/spec/v1');
}

function describeValueShape(value, depth = 0) {
  if (value === null) return 'null';
  if (Array.isArray(value)) {
    if (value.length === 0) return 'array<empty>';
    if (depth >= 3) return `array<${typeof value[0]}>`;
    const sample = value[0];
    return `array<${describeValueShape(sample, depth + 1)}>`;
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value).sort();
    if (depth >= 3) return `object{${keys.join(',')}}`;
    const entries = keys.map((k) => {
      const child = value[k];
      if (Array.isArray(child)) {
        const inner = child.length > 0 ? describeValueShape(child[0], depth + 1) : 'empty';
        return `${k}:array<${inner}>`;
      }
      if (child && typeof child === 'object') {
        return `${k}:${describeValueShape(child, depth + 1)}`;
      }
      return `${k}:${typeof child}`;
    });
    return `{${entries.join(';')}}`;
  }
  return typeof value;
}

/**
 * Count true semantic records (works/chapters/aphorisms/poems) inside a parsed JSON file
 * without truncating or dropping nested arrays.
 */
function inspectJsonRecords(data, relPath) {
  const normRel = relPath.replace(/\\/g, '/');
  if (Array.isArray(data)) {
    return {
      recordCount: data.length,
      recordUnit: normRel.includes('youmengying')
        ? 'aphorism'
        : normRel.includes('shijing') || normRel.includes('chuci')
          ? 'poem'
          : 'chapter',
      topLevelType: 'array',
    };
  }
  if (data && typeof data === 'object') {
    if (Array.isArray(data.content)) {
      // Nested 2-level structure (guwenguanzhi, tangshisanbaishou, qianjiashi, youxueqionglin, shenglvqimeng)
      const first = data.content[0];
      if (first && typeof first === 'object' && Array.isArray(first.content)) {
        let total = 0;
        for (const section of data.content) {
          if (Array.isArray(section.content)) {
            total += section.content.length;
          }
        }
        return {
          recordCount: total,
          recordUnit: 'nested_section_entry',
          topLevelType: 'object_nested_content',
        };
      }
      // 1-level chapter array inside content (dizigui, zengguangxianwen, wenzimengqiu)
      return {
        recordCount: data.content.length,
        recordUnit: 'chapter_entry',
        topLevelType: 'object_content_array',
      };
    }
    if (Array.isArray(data.paragraphs)) {
      return {
        recordCount: 1,
        paragraphCount: data.paragraphs.length,
        recordUnit: 'single_work_paragraphs',
        topLevelType: 'object_paragraphs',
      };
    }
    return {
      recordCount: 1,
      recordUnit: 'object',
      topLevelType: 'object',
    };
  }
  return { recordCount: 0, recordUnit: 'unknown', topLevelType: typeof data };
}

function classifyFile(relPath, ext, sizeBytes, encoding, textPreview) {
  const norm = relPath.replace(/\\/g, '/');
  const baseLower = path.basename(norm).toLowerCase();

  if (NON_CONTENT_FILENAMES.has(baseLower)) {
    return { eligible: false, exclusionReason: 'repository_metadata_or_docs' };
  }
  if (NON_CONTENT_EXTS.has(ext.toLowerCase())) {
    return { eligible: false, exclusionReason: `non_corpus_extension:${ext.toLowerCase()}` };
  }
  if (baseLower.endsWith('.md')) {
    return { eligible: false, exclusionReason: 'documentation_markdown' };
  }
  if (textPreview && isGitLfsPointer(textPreview)) {
    return { eligible: false, exclusionReason: 'git_lfs_pointer_unmaterialized' };
  }
  if (sizeBytes === 0) {
    return { eligible: false, exclusionReason: 'empty_file' };
  }
  if (ext.toLowerCase() === '.db' || ext.toLowerCase() === '.sqlite') {
    return { eligible: false, exclusionReason: 'sqlite_duplicate_of_json_shards' };
  }
  if (encoding === 'non-utf8-or-binary') {
    return { eligible: false, exclusionReason: 'binary_or_non_utf8' };
  }
  if (
    norm.includes('rank/') ||
    norm.includes('strains/') ||
    baseLower.startsWith('authors.') ||
    baseLower.startsWith('author.') ||
    baseLower === 'authors.json'
  ) {
    return { eligible: false, exclusionReason: 'ranking_or_author_auxiliary_metadata' };
  }
  if (ext.toLowerCase() === '.json' || ext.toLowerCase() === '.jsonl') {
    return { eligible: true, exclusionReason: null };
  }
  return { eligible: false, exclusionReason: `unsupported_extension:${ext || 'none'}` };
}

function walkFiles(dir, baseDir, out = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, baseDir, out);
    } else if (entry.isFile()) {
      out.push({ full, rel: path.relative(baseDir, full).replace(/\\/g, '/') });
    }
  }
  return out;
}

function csvEscape(val) {
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function runInventory({
  sourceDir = DEFAULT_SOURCE_DIR,
  outputDir = DEFAULT_OUTPUT_DIR,
} = {}) {
  if (!fs.existsSync(sourceDir)) {
    throw new Error(`Local corpus directory not found: ${sourceDir}`);
  }
  fs.mkdirSync(outputDir, { recursive: true });

  const commitSha = safeGit(sourceDir, ['rev-parse', 'HEAD']) || 'unknown';
  const remoteUrl =
    safeGit(sourceDir, ['config', '--get', 'remote.origin.url']) ||
    'https://github.com/chinese-poetry/chinese-poetry';
  const sparseRaw = safeGit(sourceDir, ['-c', 'core.quotepath=false', 'sparse-checkout', 'list']);
  const sparseDirs = sparseRaw ? sparseRaw.split(/\r?\n/).filter(Boolean) : [];

  const allFiles = walkFiles(sourceDir, sourceDir).sort((a, b) => a.rel.localeCompare(b.rel));

  const inventory = [];
  const parseErrors = [];
  const schemaMap = new Map();
  const datasetMap = new Map();

  let totalBytes = 0;

  for (const { full, rel } of allFiles) {
    const stat = fs.statSync(full);
    const buf = fs.readFileSync(full);
    totalBytes += stat.size;

    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    const ext = path.extname(rel).toLowerCase();
    const encoding = detectEncoding(buf);
    const text = encoding === 'non-utf8-or-binary' ? '' : buf.toString('utf8').replace(/^\uFEFF/, '');
    const topFolder = rel.includes('/') ? rel.split('/')[0] : '_root';
    const tierInfo = TIER_MAP[topFolder] || { tier: 4, collectionVi: topFolder };

    const { eligible, exclusionReason } = classifyFile(rel, ext, stat.size, encoding, text.slice(0, 128));

    let parseStatus = eligible ? 'pending' : 'skipped';
    let schemaSignature = null;
    let recordCount = 0;
    let paragraphCount = null;
    let recordUnit = null;
    let topLevelType = null;

    if (eligible && ext === '.json') {
      try {
        const parsed = JSON.parse(text);
        schemaSignature = describeValueShape(parsed);
        const recInfo = inspectJsonRecords(parsed, rel);
        recordCount = recInfo.recordCount;
        paragraphCount = recInfo.paragraphCount ?? null;
        recordUnit = recInfo.recordUnit;
        topLevelType = recInfo.topLevelType;
        parseStatus = 'ok';

        if (!schemaMap.has(schemaSignature)) {
          schemaMap.set(schemaSignature, {
            schema_signature: schemaSignature,
            top_level_type: topLevelType,
            files: [],
            total_records: 0,
          });
        }
        const entry = schemaMap.get(schemaSignature);
        entry.files.push(rel);
        entry.total_records += recordCount;
      } catch (err) {
        parseStatus = 'error';
        parseErrors.push({
          relative_path: rel,
          error: err instanceof Error ? err.message : String(err),
          timestamp: new Date().toISOString(),
        });
      }
    }

    const row = {
      relative_path: rel,
      extension: ext || '(none)',
      file_size_bytes: stat.size,
      encoding,
      sha256,
      dataset: topFolder,
      collection_vi: tierInfo.collectionVi,
      tier: tierInfo.tier,
      schema_signature: schemaSignature,
      record_count: recordCount,
      paragraph_count: paragraphCount,
      record_unit: recordUnit,
      parse_status: parseStatus,
      eligibility_status: eligible ? 'eligible' : 'excluded',
      exclusion_reason: exclusionReason,
    };
    inventory.push(row);

    if (!datasetMap.has(topFolder)) {
      datasetMap.set(topFolder, {
        dataset: topFolder,
        collection_vi: tierInfo.collectionVi,
        tier: tierInfo.tier,
        total_files: 0,
        eligible_files: 0,
        excluded_files: 0,
        total_bytes: 0,
        eligible_bytes: 0,
        total_records: 0,
        parse_errors: 0,
        files: [],
      });
    }
    const ds = datasetMap.get(topFolder);
    ds.total_files += 1;
    ds.total_bytes += stat.size;
    if (eligible) {
      ds.eligible_files += 1;
      ds.eligible_bytes += stat.size;
      ds.total_records += recordCount;
      ds.files.push(rel);
    } else {
      ds.excluded_files += 1;
    }
    if (parseStatus === 'error') {
      ds.parse_errors += 1;
    }
  }

  const eligibleFiles = inventory.filter((f) => f.eligibility_status === 'eligible');
  const excludedFiles = inventory.filter((f) => f.eligibility_status === 'excluded');

  const unmaterializedKnownUpstream = [
    '全唐诗',
    '御定全唐詩',
    '宋词',
    '五代诗词',
    '元曲',
    '曹操诗集',
    '纳兰性德',
    '水墨唐诗',
  ].filter((folder) => !datasetMap.has(folder));

  const metadata = {
    generated_at: new Date().toISOString(),
    dataset_root: sourceDir,
    source_repository: remoteUrl,
    local_commit_sha: commitSha,
    sparse_checkout_dirs: sparseDirs,
    unmaterialized_upstream_collections: unmaterializedKnownUpstream,
    total_files_scanned: inventory.length,
    eligible_content_files: eligibleFiles.length,
    excluded_files: excludedFiles.length,
    total_disk_bytes: totalBytes,
    eligible_disk_bytes: eligibleFiles.reduce((s, f) => s + f.file_size_bytes, 0),
    total_eligible_records: eligibleFiles.reduce((s, f) => s + f.record_count, 0),
    parse_error_count: parseErrors.length,
    unique_schema_signatures: schemaMap.size,
  };

  // 1. corpus_inventory.json
  fs.writeFileSync(
    path.join(outputDir, 'corpus_inventory.json'),
    JSON.stringify({ metadata, files: inventory }, null, 2),
    'utf8',
  );

  // 2. corpus_inventory.csv
  const csvHeaders = [
    'relative_path',
    'extension',
    'file_size_bytes',
    'encoding',
    'sha256',
    'dataset',
    'tier',
    'record_count',
    'record_unit',
    'parse_status',
    'eligibility_status',
    'exclusion_reason',
  ];
  const csvLines = [
    csvHeaders.join(','),
    ...inventory.map((r) => csvHeaders.map((h) => csvEscape(r[h])).join(',')),
  ];
  fs.writeFileSync(path.join(outputDir, 'corpus_inventory.csv'), csvLines.join('\n') + '\n', 'utf8');

  // 3. dataset_summary.json
  const datasets = [...datasetMap.values()].sort((a, b) => a.tier - b.tier || a.dataset.localeCompare(b.dataset));
  fs.writeFileSync(
    path.join(outputDir, 'dataset_summary.json'),
    JSON.stringify({ metadata, datasets }, null, 2),
    'utf8',
  );

  // 4. schema_inventory.json
  const schemas = [...schemaMap.values()].sort((a, b) => b.total_records - a.total_records);
  fs.writeFileSync(
    path.join(outputDir, 'schema_inventory.json'),
    JSON.stringify({ metadata: { generated_at: metadata.generated_at, unique_schemas: schemas.length }, schemas }, null, 2),
    'utf8',
  );

  // 5. parse_errors.jsonl
  const errContent = parseErrors.map((e) => JSON.stringify(e)).join('\n') + (parseErrors.length ? '\n' : '');
  fs.writeFileSync(path.join(outputDir, 'parse_errors.jsonl'), errContent, 'utf8');

  return { metadata, datasets, schemas, parseErrors };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const result = runInventory();
  console.log(JSON.stringify(result.metadata, null, 2));
}
