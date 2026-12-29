/**
 * Output Sanitizer & Anti-Leak Guard for AI Interpretation Markdown.
 *
 * Guarantees 0 internal debug labels, RAG metadata tags, or model identifiers
 * ever reach the user's screen (e.g. `[ID:...]`, `(DIRECT_RULE_SOURCE)`,
 * `[Dữ kiện lá số]`, `[Quy tắc truyền thống]`, `[Diễn giải Local Qwen]`, `<think>`).
 */

import { cleanZiWeiDisplayText } from '../ziwei/formattingAndAllowlist.js';

const FORBIDDEN_INLINE_PATTERNS: ReadonlyArray<RegExp> = [
  /<think>[\s\S]*?<\/think>/gi,
  /<\/?think>/gi,
  /\[ID:\s*[^\]]+\]/gi,
  /\[RULE:\s*[^\]]+\]/gi,
  /\[CLAIM:\s*[^\]]+\]/gi,
  /\(\s*(?:DIRECT_RULE_SOURCE|DOCTRINAL_SOURCE|CULTURAL_CONTEXT|ILLUSTRATIVE_REFERENCE|UNVERIFIED_SOURCE|REFERENCE)\s*\)/gi,
  /\b(?:DIRECT_RULE_SOURCE|DOCTRINAL_SOURCE|CULTURAL_CONTEXT|ILLUSTRATIVE_REFERENCE|UNVERIFIED_SOURCE)\b/g,
  /\[(?:Dữ kiện lá số|Quy tắc truyền thống|Căn cứ cổ thư|Diễn giải Local Qwen|Diễn giải AI|Gợi ý thực tế|Rule-Engine Synthesis|Chế độ Quy Tắc Thuần Túy[^\]]*)\]\s*:?/gi,
  /\*\*\[(?:Dữ kiện lá số|Quy tắc truyền thống|Căn cứ cổ thư|Diễn giải Local Qwen|Diễn giải AI|Gợi ý thực tế|Rule-Engine Synthesis|Chế độ Quy Tắc Thuần Túy[^\]]*)\]\*\*\s*:?/gi,
  /\/no_think\b/gi,
  /\/think\b/gi,
];

/**
 * Strips any accidental system/RAG tags while preserving clean Markdown formatting
 * (headings, bold, lists, blockquotes, tables, paragraphs).
 */
export function sanitizeAiDisplayMarkdown(raw: string): string {
  if (!raw) return '';
  let text = raw.replace(/\r\n?/g, '\n');

  for (const re of FORBIDDEN_INLINE_PATTERNS) {
    text = text.replace(re, '');
  }

  // Clean ZiWei capitalization/boilerplate glitches & strip empty parens / double spaces
  text = cleanZiWeiDisplayText(text)
    .replace(/\s*\(\s*\)/g, '')
    .replace(/^>\s*$/gm, '')
    // Collapse accidental double spaces inside lines (keep markdown indentation)
    .replace(/([^\n ]) {2,}/g, '$1 ')
    // Clean orphaned spaces before punctuation
    .replace(/\s+([.,;:!?])/g, '$1')
    // Normalize excessive blank lines
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text;
}

/**
 * Checks if any forbidden debug/RAG token leaked into rendered output (used in QA & tests).
 */
export function detectForbiddenDebugTokens(text: string): string[] {
  const hits: string[] = [];
  const checks: Array<[string, RegExp]> = [
    ['[ID:...]', /\[ID:\s*[^\]]+\]/i],
    ['(DIRECT_RULE_SOURCE)', /DIRECT_RULE_SOURCE|DOCTRINAL_SOURCE|CULTURAL_CONTEXT|ILLUSTRATIVE_REFERENCE/],
    ['[Dữ kiện lá số]', /\[Dữ kiện lá số\]/i],
    ['[Quy tắc truyền thống]', /\[Quy tắc truyền thống\]/i],
    ['[Căn cứ cổ thư]', /\[Căn cứ cổ thư\]/i],
    ['[Diễn giải Local Qwen]', /\[Diễn giải Local Qwen\]/i],
    ['[Rule-Engine Synthesis]', /\[Rule-Engine Synthesis\]/i],
    ['<think>', /<\/?think>/i],
  ];
  for (const [label, re] of checks) {
    if (re.test(text)) hits.push(label);
  }
  return hits;
}

/**
 * Heuristic check detecting mid-sentence truncation (e.g., ending with `...Phong C`, `khai phá; (`).
 */
export function looksTruncated(text: string): boolean {
  const t = text.trim();
  if (t.length < 40) return true;
  const lastLine = t.split('\n').pop()?.trim() ?? '';
  if (!lastLine) return false;
  // Ends with unclosed parenthesis/bracket/semicolon/comma/colon or dangling short partial word without terminal punctuation
  if (/[([{,;:–—-]$/.test(lastLine)) return true;
  if (!/[.!?…”"»)\]*`]$/.test(lastLine) && !/^\|.*\|$/.test(lastLine)) {
    return true;
  }
  return false;
}
