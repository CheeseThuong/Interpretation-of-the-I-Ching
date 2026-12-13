/**
 * Dedicated Web Worker for In-Browser WebLLM Qwen Inference (V5 — Section 18).
 *
 * Keeps model compilation, KV-cache allocations, and token generation completely off
 * the browser UI main thread so the 4×4 Natal Chart Studio remains 60fps responsive.
 */

import { WebWorkerMLCEngineHandler } from '@mlc-ai/web-llm';

const handler = new WebWorkerMLCEngineHandler();

self.onmessage = (msg: MessageEvent) => {
  handler.onmessage(msg);
};

