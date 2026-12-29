/**
 * Shared RAG & Ollama Streaming Types (Client & Server safe)
 */

export type RagCategory = 'iching_core' | 'classical_reference';

export type EvidenceRole =
  | 'DIRECT_RULE_SOURCE'
  | 'DOCTRINAL_SOURCE'
  | 'CULTURAL_CONTEXT'
  | 'ILLUSTRATIVE_REFERENCE'
  | 'UNVERIFIED_SOURCE';

export type RagDomain =
  | 'iching'
  | 'liuyao'
  | 'ziwei'
  | 'bazi'
  | 'meihua'
  | 'qimen'
  | 'tarot_inactive'
  | 'confucian_classics'
  | 'classical_philosophy'
  | 'ethics'
  | 'self_cultivation'
  | 'classical_prose'
  | 'shijing'
  | 'chuci'
  | 'tang_poetry'
  | 'song_poetry'
  | 'song_ci'
  | 'yuanqu'
  | 'five_dynasties'
  | 'literary_commentary'
  | 'author_reference'
  | 'cultural_reference';

export interface RagSourceAlias {
  source_path: string;
  source_record_pointer: string;
  work_title_original: string;
  collection: string;
  content_hash: string;
}

export interface CanonicalRagDocument {
  document_id: string;
  dataset_id: string;
  collection: string;
  collection_vi: string;
  tier: 1 | 2 | 3 | 4;
  work_title_original: string;
  work_title_vi: string | null;
  author_original: string | null;
  author_vi: string | null;
  dynasty: string | null;
  chapter: string | null;
  section: string | null;
  paragraph_count: number;
  original_text: string;
  normalized_text: string;
  sino_vietnamese: string | null;
  translation_vi: string | null;
  translation_status: 'verified_curated' | 'ai_generated_cached' | 'untranslated';
  language: 'zh' | 'vi' | 'bilingual';
  genre: string;
  domains: RagDomain[];
  topics: string[];
  evidence_role: EvidenceRole;
  source_repository: string;
  source_commit: string;
  source_path: string;
  source_record_pointer: string;
  source_url: string;
  source_edition: string | null;
  edition_group?: string | null;
  source_aliases?: RagSourceAlias[];
  license: string;
  verification_status: 'verified_local_snapshot' | 'curated_core' | 'unverified';
  content_hash: string;
  parser_version: string;
  chunk_ids: string[];
}

export interface ClassicalRagChunk {
  id: string;
  source_book: string;
  chapter: string;
  title: string;
  content_zh: string;
  content_vi?: string;
  keywords: string[];
  category: RagCategory;
  hexagram_no?: number;
  line_no?: number;
  // V4 Extended Canonical Provenance & Hierarchy (optional for v1 backward compatibility)
  parent_doc_id?: string;
  dataset_id?: string;
  collection?: string;
  collection_vi?: string;
  tier?: 1 | 2 | 3 | 4;
  author?: string | null;
  dynasty?: string | null;
  section?: string | null;
  genre?: string;
  domains?: RagDomain[];
  evidence_role?: EvidenceRole;
  normalized_text?: string;
  chunk_index?: number;
  total_chunks?: number;
  prev_chunk_id?: string | null;
  next_chunk_id?: string | null;
  paragraph_range?: [number, number];
  source_repository?: string;
  source_commit?: string;
  source_path?: string;
  source_record_pointer?: string;
  source_url?: string;
  source_edition?: string | null;
  edition_group?: string | null;
  source_aliases?: RagSourceAlias[];
  content_hash?: string;
  parser_version?: string;
  chunking_version?: string;
  license?: string;
  verification_status?: 'verified_local_snapshot' | 'curated_core' | 'unverified';
  translation_status?: 'verified_curated' | 'ai_generated_cached' | 'untranslated';
  // Structured ZiWei deep knowledge filter metadata
  topic?: string;
  star?: string;
  stars?: string[];
  palace?: string;
  brightness?: string;
  ziwei_category?: string;
  formation?: string;
  flying_star?: string;
  annual_star?: string;
  domain_group?: string;
  knowledge_type?: string;
}

export interface RagCitation extends ClassicalRagChunk {
  score: number;
  matchReason?: string;
  retrievalChannels?: string[];
  parentContext?: string;
}

export interface RagDatasetCoverageRow {
  dataset: string;
  collection_vi: string;
  tier: 1 | 2 | 3 | 4;
  files_scanned: number;
  eligible_files: number;
  raw_records: number;
  canonical_documents: number;
  exact_duplicates_merged: number;
  edition_variants_linked: number;
  chunks_created: number;
  lexical_indexed: number;
  vector_embedded: number;
  pending_embeddings: number;
  failed_records: number;
}

export interface RagIndexManifest {
  version: string;
  createdAt: string;
  embedModel: string;
  dimensions: number;
  chunkCount: number;
  ichingCoreCount: number;
  classicalRefCount: number;
  hasVectors: boolean;
  // V4 Granular Coverage Accounting (never conflate files/records/docs/chunks/vectors)
  sourceCommit?: string;
  sourceRepository?: string;
  parserVersion?: string;
  chunkingVersion?: string;
  totalFilesScanned?: number;
  eligibleContentFiles?: number;
  excludedFiles?: number;
  rawRecordsParsed?: number;
  canonicalDocumentCount?: number;
  exactDuplicatesMerged?: number;
  editionVariantsLinked?: number;
  lexicalIndexedChunks?: number;
  vectorEmbeddedChunks?: number;
  pendingEmbeddingChunks?: number;
  failedRecordCount?: number;
  unmaterializedUpstreamCollections?: string[];
  datasets?: RagDatasetCoverageRow[];
}

export interface RagRetrievalTrace {
  queryOriginal: string;
  queryNormalized: string;
  detectedLanguage: 'vi' | 'zh' | 'mixed';
  routedDomains: RagDomain[];
  excludedDomains: RagDomain[];
  expandedTerms: string[];
  channelsUsed: string[];
  profile: 'quick' | 'deep' | 'natal_chart';
  candidateCounts: {
    exact: number;
    lexical: number;
    dense: number;
    fused: number;
    deduped: number;
    returned: number;
  };
  vectorSearchActive: boolean;
  latencyMs: number;
}

export interface RagSearchResponse {
  query: string;
  totalMatches: number;
  page: number;
  pageSize: number;
  totalPages: number;
  items: RagCitation[];
  trace: RagRetrievalTrace;
  facets: {
    collections: Array<{ key: string; label: string; count: number }>;
    domains: Array<{ key: string; count: number }>;
    evidenceRoles: Array<{ key: EvidenceRole; count: number }>;
    dynasties: Array<{ key: string; count: number }>;
  };
}

export interface OllamaModelInfo {
  name: string;
  size: number;
  parameterSize?: string;
  quantizationLevel?: string;
  modifiedAt?: string;
  isEmbedding?: boolean;
}

export interface OllamaHealthResponse {
  online: boolean;
  mode?: 'local-ollama' | 'browser-ollama' | 'cloud-ai' | 'algorithmic-rag';
  baseUrl: string;
  configuredChatModel: string;
  configuredEmbedModel: string;
  numCtx: number;
  models: OllamaModelInfo[];
  chatModels: string[];
  embedModels: string[];
  hasConfiguredChatModel: boolean;
  hasConfiguredEmbedModel: boolean;
  ragIndex: {
    ready: boolean;
    chunkCount: number;
    hasVectors: boolean;
    embedModel?: string;
  };
  guideLine?: string;
  error?: string;
}

export interface InterpretHexagramPayload {
  question: string;
  topic: string;
  notes?: string;
  model?: string;
  enableThinking?: boolean;
  dayStem?: string;
  dayCanChi?: string;
  monthCanChi?: string;
  monthElement?: 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';
  voidBranches?: [string, string];
  castingTime?: string;
  primaryHexagram: {
    no: number;
    name: string;
    chineseName?: string;
    symbol?: string;
    palace?: string;
    palaceStage?: string;
    palaceElement?: string;
    judgmentZh?: string;
    judgment?: string;
    imageZh?: string;
    image?: string;
  };
  changedHexagram: {
    no: number;
    name: string;
    chineseName?: string;
    symbol?: string;
    judgmentZh?: string;
    judgment?: string;
    imageZh?: string;
    image?: string;
  };
  nuclearHexagram?: {
    no: number;
    name: string;
    chineseName?: string;
  };
  movingLines: number[];
  movingLineTexts?: Array<{
    lineNo: number;
    originalText?: string;
    translationVi?: string;
    modernAdvice?: string;
  }>;
  lineDetails?: Array<{
    lineNo: number;
    lineType: 'yang' | 'yin';
    moving: boolean;
    selfOrResponse: string;
    lucThan: string;
    canChi: string;
    lucThu: string;
  }>;
}

export type InterpretStreamEvent =
  | {
      type: 'meta';
      model: string;
      numCtx: number;
      engine?: 'local-ollama' | 'browser-ollama' | 'cloud-ai' | 'algorithmic-rag';
    }
  | { type: 'citations'; citations: RagCitation[] }
  | { type: 'thinking'; delta: string }
  | { type: 'delta'; delta: string }
  | { type: 'done'; durationMs?: number; evalCount?: number }
  | { type: 'error'; message: string; guideLine?: string };

