/**
 * Shared RAG & Ollama Streaming Types (Client & Server safe)
 */

export type RagCategory = 'iching_core' | 'classical_reference';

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
}

export interface RagCitation extends ClassicalRagChunk {
  score: number;
  matchReason?: string;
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

