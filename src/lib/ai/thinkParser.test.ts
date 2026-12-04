import { describe, expect, it } from 'vitest';
import { ThinkTagStreamParser } from './thinkParser';
import { buildCrossLingualQuery, extractConceptKeywords } from '../rag/concepts';
import { getHexagramFull, HEXAGRAMS_FULL } from '../../data/hexagramsFull';

describe('ThinkTagStreamParser', () => {
  it('separates <think>...</think> even when tags are split across tiny chunks', () => {
    const parser = new ThinkTagStreamParser();
    const chunks = [
      '<th',
      'ink>\nPhân tích ',
      'quẻ Thuần Càn',
      ' và hào động</thi',
      'nk>\n\n### 1. Tổng Quan\nNội dung chính.',
    ];

    let thinking = '';
    let content = '';
    for (const ch of chunks) {
      const res = parser.push(ch);
      thinking += res.thinkingDelta;
      content += res.contentDelta;
    }
    const last = parser.flush();
    thinking += last.thinkingDelta;
    content += last.contentDelta;

    expect(thinking).toBe('Phân tích quẻ Thuần Càn và hào động');
    expect(content).toBe('### 1. Tổng Quan\nNội dung chính.');
  });

  it('passes plain markdown straight through when no <think> tag exists', () => {
    const parser = new ThinkTagStreamParser();
    let content = '';
    for (const part of ['### 1. Tổng Quan\n', 'Quẻ Địa Thiên Thái ', 'rất hanh thông.']) {
      content += parser.push(part).contentDelta;
    }
    content += parser.flush().contentDelta;
    expect(content).toBe('### 1. Tổng Quan\nQuẻ Địa Thiên Thái rất hanh thông.');
  });
});

describe('Cross-lingual RAG Concepts & 64 Hexagrams Compendium', () => {
  it('populates all 64 King Wen hexagrams with classical Chinese & Vietnamese texts', () => {
    expect(HEXAGRAMS_FULL).toHaveLength(64);
    for (let no = 1; no <= 64; no++) {
      const hex = getHexagramFull(no);
      expect(hex).toBeDefined();
      expect(hex?.chineseName?.length).toBeGreaterThan(0);
      expect(hex?.judgmentZh?.length).toBeGreaterThan(0);
      expect(hex?.judgment?.length).toBeGreaterThan(0);
      expect(hex?.lines).toHaveLength(6);
    }
  });

  it('maps Vietnamese career & timing questions to Chinese philosophical concepts', () => {
    const { expandedQuery, matchedConcepts } = buildCrossLingualQuery({
      question: 'Tôi có nên chuyển công việc trong tháng này không?',
      topic: 'Sự nghiệp',
      primaryHexagramName: 'Thuần Càn',
      primaryChineseName: '乾為天',
    });
    expect(matchedConcepts).toContain('công danh');
    expect(matchedConcepts).toContain('thời vận');
    expect(expandedQuery).toContain('乾為天');
    expect(expandedQuery).toContain('事業');
  });

  it('extracts classical Chinese philosophical tags accurately', () => {
    const tags = extractConceptKeywords('君子居易以俟命，小人行險以徼幸。');
    expect(tags).toContain('đạo đức');
    expect(tags).toContain('thời vận');
  });
});

