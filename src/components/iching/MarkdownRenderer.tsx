import React from 'react';
import { sanitizeMarkdownForDisplay } from '@/lib/security/sanitize';

interface MarkdownRendererProps {
  content: string;
  streaming?: boolean;
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(<br\s*\/?>|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/gi);
  return parts.map((tok, i) => {
    if (/^<br\s*\/?>$/i.test(tok)) {
      return <br key={i} />;
    }
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return <strong key={i}>{tok.slice(2, -2)}</strong>;
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={i}
          className="rounded bg-card-soft px-1.5 py-0.5 font-mono text-[0.86em] text-foreground"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return <em key={i}>{tok.slice(1, -1)}</em>;
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function parseTableCells(row: string): string[] {
  return row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());
}

function renderEditorialH2(rawHeading: string): React.ReactNode {
  const match = rawHeading.match(/^([^(]+?)\s*\(([^)]{6,})\)\s*$/);
  if (!match) {
    return renderInline(rawHeading);
  }
  const [, mainTitle, tagLine] = match;
  return (
    <span className="kd-h2-composite">
      <span className="kd-h2-title">{renderInline(mainTitle.trim())}</span>
      <span className="kd-headline-tag">{renderInline(tagLine.trim())}</span>
    </span>
  );
}

function isBranchSubheading(text: string): boolean {
  return /^nếu\s+đương\s+số/i.test(text.trim());
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  streaming = false,
}) => {
  const safeContent = sanitizeMarkdownForDisplay(content);
  const lines = safeContent.replace(/\r\n/g, '\n').split('\n');
  const h2Count = lines.filter((l) => /^##\s+/.test(l.trim())).length;
  const useSectionCards = h2Count >= 2;

  interface BlockItem {
    isH2: boolean;
    node: React.ReactNode;
    key: number;
  }
  const rawBlocks: BlockItem[] = [];

  let i = 0;
  let keySeq = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      rawBlocks.push({
        isH2: false,
        key: keySeq,
        node: <hr key={keySeq++} className="my-5 border-border-gold/50" />,
      });
      i++;
      continue;
    }

    if (/^#{4,6}\s+/.test(trimmed)) {
      const headingText = trimmed.replace(/^#{4,6}\s+/, '');
      rawBlocks.push({
        isH2: false,
        key: keySeq,
        node: (
          <h4
            key={keySeq++}
            className={isBranchSubheading(headingText) ? 'kd-branch-heading' : undefined}
          >
            {renderInline(headingText)}
          </h4>
        ),
      });
      i++;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      rawBlocks.push({
        isH2: false,
        key: keySeq,
        node: <h3 key={keySeq++}>{renderInline(trimmed.slice(4))}</h3>,
      });
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      rawBlocks.push({
        isH2: true,
        key: keySeq,
        node: <h2 key={keySeq++}>{renderEditorialH2(trimmed.slice(3))}</h2>,
      });
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      rawBlocks.push({
        isH2: false,
        key: keySeq,
        node: (
          <h2 key={keySeq++} className="kd-doc-title">
            {renderEditorialH2(trimmed.slice(2))}
          </h2>
        ),
      });
      i++;
      continue;
    }

    // GFM Markdown Table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1].trim())
    ) {
      const headers = parseTableCells(trimmed);
      i += 2; // skip header & separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseTableCells(lines[i]));
        i++;
      }
      rawBlocks.push({
        isH2: false,
        key: keySeq,
        node: (
          <div key={keySeq++} className="my-4 overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-card-soft text-xs font-semibold text-foreground">
                <tr>
                  {headers.map((h, hi) => (
                    <th key={hi} className="px-3.5 py-2.5">
                      {renderInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {rows.map((r, ri) => (
                  <tr key={ri} className="bg-background/50">
                    {r.map((cell, ci) => (
                      <td key={ci} className="px-3.5 py-2.5 align-top leading-relaxed">
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
      });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      rawBlocks.push({
        isH2: false,
        key: keySeq,
        node: (
          <blockquote key={keySeq++}>
            {quoteLines.map((ql, qi) => (
              <p key={qi} className="my-1 leading-relaxed">
                {renderInline(ql)}
              </p>
            ))}
          </blockquote>
        ),
      });
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      rawBlocks.push({
        isH2: false,
        key: keySeq,
        node: (
          <ul key={keySeq++} className="list-disc">
            {items.map((item, idx) => (
              <li key={idx}>{renderInline(item)}</li>
            ))}
          </ul>
        ),
      });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      rawBlocks.push({
        isH2: false,
        key: keySeq,
        node: (
          <ol key={keySeq++} className="list-decimal">
            {items.map((item, idx) => (
              <li key={idx}>{renderInline(item)}</li>
            ))}
          </ol>
        ),
      });
      continue;
    }

    // Normal paragraph (always consume at least the current line so partial streaming
    // tables like `| A | B |` before the separator line can NEVER trigger an infinite loop)
    const paraLines: string[] = [lines[i].trim()];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,6}\s|>|[-*•]\s|\d+\.\s|---+$|\|)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    const isLastBlock = i >= lines.length;
    rawBlocks.push({
      isH2: false,
      key: keySeq,
      node: (
        <p key={keySeq++}>
          {renderInline(paraLines.join(' '))}
          {streaming && isLastBlock && <span className="ink-cursor" />}
        </p>
      ),
    });
  }

  // Group multi-section essays cleanly into Royal Heritage editorial cards per `##` section
  const renderedBlocks: React.ReactNode[] = [];
  if (useSectionCards) {
    let currentCardNodes: React.ReactNode[] = [];
    let cardIndex = 0;
    const flushCard = () => {
      if (currentCardNodes.length > 0) {
        renderedBlocks.push(
          <section key={`sec-${cardIndex++}`} className="kd-section-card">
            {currentCardNodes}
          </section>,
        );
        currentCardNodes = [];
      }
    };
    for (const item of rawBlocks) {
      if (item.isH2) {
        flushCard();
        currentCardNodes.push(item.node);
      } else if (currentCardNodes.length > 0) {
        currentCardNodes.push(item.node);
      } else {
        renderedBlocks.push(item.node);
      }
    }
    flushCard();
  } else {
    for (const item of rawBlocks) renderedBlocks.push(item.node);
  }

  return (
    <div className="kd-markdown">
      {renderedBlocks}
      {streaming && renderedBlocks.length === 0 && <span className="ink-cursor" />}
    </div>
  );
};

export default React.memo(MarkdownRenderer);
