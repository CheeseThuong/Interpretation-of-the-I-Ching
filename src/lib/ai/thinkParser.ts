/**
 * Stateful streaming parser for `<think>...</think>` blocks emitted by Qwen3 / DeepSeek reasoning models.
 * Handles arbitrary chunk boundaries (e.g. `<thi` + `nk>` or `</th` + `ink>`).
 */

export interface ThinkParseOutput {
  thinkingDelta: string;
  contentDelta: string;
}

const OPEN_TAG = '<think>';
const CLOSE_TAG = '</think>';

export class ThinkTagStreamParser {
  private mode: 'initial' | 'thinking' | 'content' = 'initial';
  private pending = '';
  private strippedLeadingAfterThink = false;

  push(chunk: string): ThinkParseOutput {
    if (!chunk) return { thinkingDelta: '', contentDelta: '' };
    this.pending += chunk;

    let thinkingDelta = '';
    let contentDelta = '';

    while (this.pending.length > 0) {
      if (this.mode === 'initial') {
        const trimmedStart = this.pending.trimStart();
        if (trimmedStart.length === 0) {
          // Only whitespace so far — wait to see if <think> follows
          if (this.pending.length > 16) {
            contentDelta += this.pending;
            this.pending = '';
            this.mode = 'content';
          }
          break;
        }

        if (OPEN_TAG.startsWith(trimmedStart)) {
          // Could be a partial `<think>` prefix — wait for more chars unless exact match
          if (trimmedStart === OPEN_TAG) {
            this.pending = '';
            this.mode = 'thinking';
          }
          break;
        }

        if (trimmedStart.startsWith(OPEN_TAG)) {
          const afterOpen = trimmedStart.slice(OPEN_TAG.length);
          this.pending = afterOpen.replace(/^\r?\n/, '');
          this.mode = 'thinking';
          continue;
        }

        // Not starting with <think>; switch to normal content mode
        this.mode = 'content';
        continue;
      }

      if (this.mode === 'thinking') {
        const closeIdx = this.pending.indexOf(CLOSE_TAG);
        if (closeIdx !== -1) {
          thinkingDelta += this.pending.slice(0, closeIdx);
          this.pending = this.pending.slice(closeIdx + CLOSE_TAG.length);
          this.mode = 'content';
          this.strippedLeadingAfterThink = false;
          continue;
        }

        // Check if tail of pending could be a partial `</think>`
        const partialLen = getPartialSuffixMatchLength(this.pending, CLOSE_TAG);
        if (partialLen > 0) {
          const safeLen = this.pending.length - partialLen;
          if (safeLen > 0) {
            thinkingDelta += this.pending.slice(0, safeLen);
            this.pending = this.pending.slice(safeLen);
          }
          break;
        }

        thinkingDelta += this.pending;
        this.pending = '';
        break;
      }

      if (this.mode === 'content') {
        if (!this.strippedLeadingAfterThink) {
          const stripped = this.pending.replace(/^\s+/, '');
          if (stripped.length === 0) {
            this.pending = '';
            break;
          }
          this.pending = stripped;
          this.strippedLeadingAfterThink = true;
        }

        // Also handle mid-stream `<think>` if model emits it after whitespace
        const openIdx = this.pending.indexOf(OPEN_TAG);
        if (openIdx !== -1) {
          contentDelta += this.pending.slice(0, openIdx);
          this.pending = this.pending.slice(openIdx + OPEN_TAG.length);
          this.mode = 'thinking';
          continue;
        }

        const partialLen = getPartialSuffixMatchLength(this.pending, OPEN_TAG);
        if (partialLen > 0) {
          const safeLen = this.pending.length - partialLen;
          if (safeLen > 0) {
            contentDelta += this.pending.slice(0, safeLen);
            this.pending = this.pending.slice(safeLen);
          }
          break;
        }

        contentDelta += this.pending;
        this.pending = '';
        break;
      }
    }

    return { thinkingDelta, contentDelta };
  }

  flush(): ThinkParseOutput {
    if (!this.pending) return { thinkingDelta: '', contentDelta: '' };
    const leftover = this.pending;
    this.pending = '';
    if (this.mode === 'thinking') {
      return { thinkingDelta: leftover, contentDelta: '' };
    }
    return { thinkingDelta: '', contentDelta: leftover };
  }
}

function getPartialSuffixMatchLength(text: string, tag: string): number {
  const maxCheck = Math.min(text.length, tag.length - 1);
  for (let len = maxCheck; len >= 1; len--) {
    if (text.endsWith(tag.slice(0, len))) {
      return len;
    }
  }
  return 0;
}

