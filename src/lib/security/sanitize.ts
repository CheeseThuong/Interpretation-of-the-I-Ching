/**
 * Client-side & Shared Input Sanitization against XSS, HTML Injection & Prototype Pollution.
 */

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Strips raw HTML tags, script/style payloads, dangerous URI schemes, and ASCII control chars
 * from plain-text user inputs (full name, notes, divination questions, phone/plate strings).
 */
export function sanitizeUserText(input: unknown, maxLength = 300): string {
  if (typeof input !== 'string') return '';
  let text = input
    // Remove zero-width & ASCII control chars (keep tab/newline normalized to space)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    // Strip <script>...</script> and <style>...</style> blocks entirely
    .replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    // Strip any remaining HTML tags
    .replace(/<\/?[a-z][^>]*>/gi, '')
    // Neutralize inline JS/data URI schemes
    .replace(/(?:javascript|vbscript|data)\s*:/gi, '');

  text = text.replace(/\s+/g, ' ').trim();
  if (maxLength > 0 && text.length > maxLength) {
    text = text.slice(0, maxLength).trim();
  }
  return text;
}

/**
 * Sanitizes Markdown content before rendering while preserving safe line breaks (`<br/>`).
 * Strips active HTML tags (`<script>`, `<iframe>`, `<img>`, `<svg>`, inline `on*=` handlers).
 */
export function sanitizeMarkdownForDisplay(markdown: string): string {
  if (typeof markdown !== 'string') return '';
  return markdown
    .replace(/<\s*(script|style|iframe|object|embed|form|svg)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<(?!\/?br\s*\/?>)[a-z][^>]*>/gi, '')
    .replace(/(?:javascript|vbscript)\s*:/gi, '');
}

/**
 * Recursively clones plain JSON objects while rejecting Prototype Pollution keys
 * (`__proto__`, `constructor`, `prototype`).
 */
export function stripPrototypePollution<T>(value: T, depth = 0): T {
  if (depth > 8 || value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripPrototypePollution(item, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    clean[k] = stripPrototypePollution(v, depth + 1);
  }
  return Object.assign({}, clean) as T;
}

