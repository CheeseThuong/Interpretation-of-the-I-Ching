/**
 * Cross-lingual Classical Chinese <-> Vietnamese Concept & Domain Mapper
 * Maps classical philosophical motifs to the core I Ching consultation domains:
 * âm dương, ngũ hành, đạo đức, thời vận, nhân sự, công danh, gia đạo, tài lộc, ẩn nhẫn.
 */

export interface ConceptRule {
  tag: string;
  zhPatterns: RegExp;
  viPatterns: RegExp;
  zhTerms: string[];
}

export const CLASSICAL_CONCEPT_RULES: ConceptRule[] = [
  {
    tag: 'âm dương',
    zhPatterns: /(陰陽|阴阳|乾坤|剛柔|刚柔|動靜|动静|盈虛|盈虚|消息|寒暑|天地交|太極|太极)/,
    viPatterns: /\b(am duong|can khon|cuong nhu|dong tinh|troi dat|bien doi|chuyen hoa)\b/,
    zhTerms: ['陰陽', '剛柔', '乾坤', '動靜', '變化', '消息', '天地'],
  },
  {
    tag: 'ngũ hành',
    zhPatterns: /(五行|相生|相剋|相克|四時|四时|春夏秋冬|金木水火土|水火|風雷|风雷|山澤|山泽)/,
    viPatterns: /\b(ngu hanh|kim|moc|thuy|hoa|tho|tuong sinh|tuong khac|bon mua)\b/,
    zhTerms: ['五行', '四時', '春夏秋冬', '風雷', '水火'],
  },
  {
    tag: 'đạo đức',
    zhPatterns: /(仁義|仁义|禮義|礼义|誠信|诚信|君子|小人|修身|慎獨|慎独|中庸|忠恕|明德|厚德|謙|谦|至誠|至诚|正心)/,
    viPatterns: /\b(dao duc|nhan nghia|thanh tam|khiem ton|quan tu|tu than|chinh truc|trung dung|noi tam)\b/,
    zhTerms: ['君子', '修身', '仁義', '誠信', '謙', '中庸', '慎獨', '明德', '正心'],
  },
  {
    tag: 'thời vận',
    zhPatterns: /(天命|時命|时命|氣運|气运|吉凶|禍福|祸福|悔吝|盛衰|否泰|窮通|穷通|進退|进退|行藏|待時|待时|未雨綢繆|未雨绸缪|時來|運去|俟命)/,
    viPatterns: /\b(thoi van|thoi co|co hoi|may rui|cat hung|thinh suy|tien lui|cho doi|bat dau|thang nay|nam nay|khi nao|giai doan)\b/,
    zhTerms: ['天命', '時', '運', '進退', '待時', '盛衰', '吉凶', '俟命', '未雨綢繆'],
  },
  {
    tag: 'nhân sự',
    zhPatterns: /(朋友|知己|知心|知人|交友|群眾|百姓|賢才|贤者|舉賢|和而不同|同人|爭訟|争讼|讒言|谗|信人|待人|將心比心)/,
    viPatterns: /\b(nhan su|dong nghiep|doi tac|ban be|quan he|hop tac|tranh chap|mau thuan|ung xu|long nguoi|sep|cap tren|nhan vien)\b/,
    zhTerms: ['知人', '朋友', '知己', '賢', '和', '信', '將心比心', '同人'],
  },
  {
    tag: 'công danh',
    zhPatterns: /(為政|为政|仕進|爵祿|爵禄|功名|事業|事业|治國|治国|平天下|立志|立功|謀事|谋事|敬事|大夫|朝廷|社稷|經綸|经纶)/,
    viPatterns: /\b(cong danh|su nghiep|cong viec|di lam|nhay viec|chuyen viec|thang tien|du an|kinh doanh|khoi nghiep|hoc tap|thi cu|vi tri)\b/,
    zhTerms: ['為政', '事業', '功名', '治國', '立志', '敬事', '謀', '學'],
  },
  {
    tag: 'gia đạo',
    zhPatterns: /(齊家|齐家|父母|孝悌|孝弟|兄弟|夫婦|夫妇|妻子|婚姻|好逑|琴瑟|子孫|子孙|女歸|室家|宗族|和睦|倫常|伦常|治家)/,
    viPatterns: /\b(gia dao|gia dinh|cha me|vo chong|hon nhan|con cai|anh em|tinh yeu|tinh cam|tinh duyen|nguoi ay|chia tay|ket hon|nha cua)\b/,
    zhTerms: ['齊家', '夫婦', '孝悌', '婚姻', '好逑', '琴瑟', '室家', '兄弟', '父母', '治家'],
  },
  {
    tag: 'tài lộc',
    zhPatterns: /(生財|生财|錢財|钱财|財聚|財散|富貴|富贵|貧賤|贫贱|金玉|節用|节用|儉約|俭约|義利|何必曰利|貨財|利吾|車馬|车马|器用)/,
    viPatterns: /\b(tai chinh|tai loc|tien bac|dau tu|mua ban|mua xe|xe may|oto|nha dat|tai san|loi nhuan|thua lo|no nan|tiet kiem|giau ngheo|kinh te|von|chi tieu)\b/,
    zhTerms: ['生財', '錢財', '富貴', '貧賤', '節用', '儉約', '器用', '未雨綢繆', '量力'],
  },
  {
    tag: 'ẩn nhẫn',
    zhPatterns: /(潛龍|潜龙|隱居|遯世|遁世|括囊|忍耐|憂患|忧患|艱貞|艰贞|險阻|险阻|恐懼|恐惧|戒慎|知止|守正|處困)/,
    viPatterns: /\b(an nhan|kien nhan|kho khan|be tac|ap luc|rui ro|nguy hiem|can trong|dung lai|lui buoc|quan sat)\b/,
    zhTerms: ['潛', '遯', '憂患', '戒慎', '知止', '守正', '困', '險'],
  },
];

export function stripVietnameseAccents(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/**
 * Extracts accurate philosophical domain keywords from Chinese and/or Vietnamese text.
 */
export function extractConceptKeywords(textZh: string, textVi = '', fallbackTag = 'đạo đức'): string[] {
  const normVi = textVi ? stripVietnameseAccents(textVi) : '';
  const matched: string[] = [];

  for (const rule of CLASSICAL_CONCEPT_RULES) {
    if (rule.zhPatterns.test(textZh) || (normVi && rule.viPatterns.test(normVi))) {
      matched.push(rule.tag);
    }
  }

  if (matched.length === 0) {
    matched.push(fallbackTag);
  }

  return Array.from(new Set(matched));
}

/**
 * Builds a bilingual (Vietnamese + Classical Chinese) semantic query and Chinese term list
 * so both Dense Embeddings (`qwen3-embedding` / `bge-m3`) and Cross-lingual BM25 work accurately.
 */
export function buildCrossLingualQuery(params: {
  question: string;
  topic?: string;
  primaryHexagramName?: string;
  primaryChineseName?: string;
  changedHexagramName?: string;
  hexagramKeywords?: string[];
}): { expandedQuery: string; matchedConcepts: string[]; zhSearchTerms: string[] } {
  const combinedVi = `${params.topic ?? ''} ${params.question} ${(params.hexagramKeywords ?? []).slice(0, 3).join(' ')}`;
  const normVi = stripVietnameseAccents(combinedVi);

  const matchedConcepts: string[] = [];
  const zhSearchTerms: string[] = [];

  for (const rule of CLASSICAL_CONCEPT_RULES) {
    if (rule.viPatterns.test(normVi)) {
      matchedConcepts.push(rule.tag);
      zhSearchTerms.push(...rule.zhTerms);
    }
  }

  if (params.primaryChineseName) {
    zhSearchTerms.push(params.primaryChineseName);
  }

  const uniqueZh = Array.from(new Set(zhSearchTerms));

  const expandedQuery = [
    `Câu hỏi luận quẻ Kinh Dịch (${params.topic ?? 'nhân sinh'}): ${params.question}`,
    params.primaryHexagramName
      ? `Quẻ Chủ: ${params.primaryHexagramName}${params.primaryChineseName ? ` (${params.primaryChineseName})` : ''}${params.changedHexagramName ? ` → Quẻ Biến: ${params.changedHexagramName}` : ''}`
      : '',
    matchedConcepts.length > 0 ? `Khái niệm: ${matchedConcepts.join(', ')}` : '',
    uniqueZh.length > 0 ? `古典主題：${uniqueZh.join(' ')}` : '古典哲理：君子 修身 時命 進退',
  ]
    .filter(Boolean)
    .join('\n');

  return { expandedQuery, matchedConcepts, zhSearchTerms: uniqueZh };
}

/**
 * Okapi BM25-inspired Cross-lingual Scorer (k1 = 1.5, b = 0.75, avgdl = 180 chars)
 * Combines Classical Chinese compound term TF saturation, domain concept specificity, and Vietnamese token hits.
 */
export function scoreCrossLingualLexical(params: {
  contentZh: string;
  searchableVi: string;
  chunkKeywords: string[];
  matchedConcepts: string[];
  zhSearchTerms: string[];
  viTokens: string[];
}): number {
  const k1 = 1.5;
  const b = 0.75;
  const avgDl = 180;
  const docLen = Math.max(24, params.contentZh.length);
  const normFactor = 1 - b + b * (docLen / avgDl);

  // 1. Okapi BM25 term saturation on Classical Chinese expanded terms
  let bm25Zh = 0;
  for (const term of params.zhSearchTerms) {
    if (!term) continue;
    let tf = 0;
    let pos = params.contentZh.indexOf(term);
    while (pos !== -1) {
      tf++;
      pos = params.contentZh.indexOf(term, pos + term.length);
    }
    if (tf > 0) {
      const idfWeight = term.length >= 3 ? 2.1 : term.length === 2 ? 1.45 : 0.75;
      const saturated = (tf * (k1 + 1)) / (tf + k1 * normFactor);
      bm25Zh += idfWeight * saturated;
    }
  }
  const normalizedZhScore = Math.min(0.58, bm25Zh * 0.12);

  // 2. Domain concept precision overlap
  let conceptHits = 0;
  for (const c of params.matchedConcepts) {
    if (params.chunkKeywords.includes(c)) conceptHits++;
  }
  const specificity = 1 / Math.max(1, Math.sqrt(params.chunkKeywords.length));
  const conceptScore =
    conceptHits > 0 ? Math.min(0.28, conceptHits * 0.15 * specificity * 1.55) : 0;

  // 3. Vietnamese token BM25 match in title/summary
  const normDocVi = stripVietnameseAccents(params.searchableVi);
  let viHits = 0;
  for (const tok of params.viTokens) {
    if (tok.length >= 3 && normDocVi.includes(tok)) viHits++;
  }
  const viScore = Math.min(0.14, viHits * 0.045);

  return Number(Math.min(0.98, normalizedZhScore + conceptScore + viScore).toFixed(4));
}
