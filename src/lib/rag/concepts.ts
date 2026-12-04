/**
 * Cross-lingual Classical Chinese <-> Vietnamese Concept & Domain Mapper
 * Maps classical philosophical motifs to the 7 core I Ching consultation domains:
 * âm dương, ngũ hành, đạo đức, thời vận, nhân sự, công danh, gia đạo (+ tài lộc, tình duyên, tiến thoái).
 */

export interface ConceptRule {
  tag: string;
  zhPatterns: RegExp;
  viPatterns: RegExp;
  zhExpansion: string;
}

export const CLASSICAL_CONCEPT_RULES: ConceptRule[] = [
  {
    tag: 'âm dương',
    zhPatterns: /[陰陽阴阳乾坤剛柔刚柔天地動靜动静盈虛盈虚消息往來往来寒暑日月]/,
    viPatterns: /\b(am duong|can khon|cuong nhu|dong tinh|troi dat|bien doi|chuyen hoa)\b/,
    zhExpansion: '陰陽 剛柔 乾坤 動靜 變化',
  },
  {
    tag: 'ngũ hành',
    zhPatterns: /[五行金木水火土相生相剋相克四時四时東南西北春夏秋冬]/,
    viPatterns: /\b(ngu hanh|kim|moc|thuy|hoa|tho|tuong sinh|tuong khac|bon mua)\b/,
    zhExpansion: '五行 金木水火土 四時 順應',
  },
  {
    tag: 'đạo đức',
    zhPatterns: /[仁義禮智信诚誠敬謙谦德善惡恶君子小人修身慎獨慎独中庸忠恕廉恥耻正心]/,
    viPatterns: /\b(dao duc|nhan nghia|le tri tin|thanh tam|khiem ton|quan tu|tu than|chinh truc|trung dung)\b/,
    zhExpansion: '君子 修身 仁義 誠信 謙德 中庸 慎獨',
  },
  {
    tag: 'thời vận',
    zhPatterns: /[時时命運运勢势機机吉凶禍福祸福悔吝興亡兴亡盛衰否泰窮通穷通進退进退行藏待時待时未雨綢繆]/,
    viPatterns: /\b(thoi van|thoi co|co hoi|may rui|cat hung|thinh suy|tien lui|cho doi|bat dau|thang nay|nam nay|khi nao)\b/,
    zhExpansion: '時命 氣運 進退 待時 窮通 盛衰 吉凶 居易俟命',
  },
  {
    tag: 'nhân sự',
    zhPatterns: /[人友朋知己群眾众民賢贤才交際际和同爭争訟讼信讒谗言聽听容人用人合作]/,
    viPatterns: /\b(nhan su|dong nghiep|doi tac|ban be|quan he|hop tac|tranh chap|mau thuan|ung xu|long nguoi|sep|cap tren|nhan vien)\b/,
    zhExpansion: '知人 交友 合作 群己 和而不同 舉賢 處世',
  },
  {
    tag: 'công danh',
    zhPatterns: /[政仕官爵祿禄功名事業业國国治平王侯將相學学立志立功謀谋職职任大夫]/,
    viPatterns: /\b(cong danh|su nghiep|cong viec|di lam|nhay viec|chuyen viec|thang tien|du an|kinh doanh|khoi nghiep|hoc tap|thi cu)\b/,
    zhExpansion: '事業 功名 仕進 立志 謀事 治事 敬事而信',
  },
  {
    tag: 'gia đạo',
    zhPatterns: /[家父母孝悌兄弟夫婦夫妇妻妾婚姻子孫孙女歸归室宗族睦倫伦親亲]/,
    viPatterns: /\b(gia dao|gia dinh|cha me|vo chong|hon nhan|con cai|anh em|tinh yeu|tinh cam|nguoi ay|chia tay|ket hon|nha cua)\b/,
    zhExpansion: '齊家 夫婦 孝悌 婚姻 室家 和睦 倫常',
  },
  {
    tag: 'tài lộc',
    zhPatterns: /[財财利富貧贫貴賤贵贱金玉貨货食儉俭奢用度生財蓄積积]/,
    viPatterns: /\b(tai chinh|tien bac|dau tu|mua ban|loi nhuan|thua lo|no nan|tiet kiem|giau ngheo|kinh te|von)\b/,
    zhExpansion: '生財 義利 節用 富貴 貧賤 儉德',
  },
  {
    tag: 'ẩn nhẫn',
    zhPatterns: /[潛潜隱隐遯遁藏忍困憂患忧患難难險险危惕戒止靜静守]/,
    viPatterns: /\b(an nhan|kien nhan|kho khan|be tac|ap luc|rui ro|nguy hiem|can trong|dung lai|lui buoc)\b/,
    zhExpansion: '潛藏 忍耐 憂患 戒慎 知止 守正 處困',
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
 * Extracts normalized philosophical domain keywords from Chinese and/or Vietnamese text.
 */
export function extractConceptKeywords(textZh: string, textVi = '', fallbackTag = 'đạo đức'): string[] {
  const normVi = stripVietnameseAccents(textVi);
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
 * Builds a bilingual (Vietnamese + Classical Chinese) semantic query string
 * so cross-lingual embeddings (`qwen3-embedding` / `bge-m3`) align user Vietnamese questions
 * with Classical Chinese texts in `chinese-poetry`.
 */
export function buildCrossLingualQuery(params: {
  question: string;
  topic?: string;
  primaryHexagramName?: string;
  primaryChineseName?: string;
  changedHexagramName?: string;
  hexagramKeywords?: string[];
}): { expandedQuery: string; matchedConcepts: string[] } {
  const combinedVi = `${params.topic ?? ''} ${params.question} ${(params.hexagramKeywords ?? []).join(' ')}`;
  const normVi = stripVietnameseAccents(combinedVi);

  const matchedConcepts: string[] = [];
  const zhTerms: string[] = [];

  for (const rule of CLASSICAL_CONCEPT_RULES) {
    if (rule.viPatterns.test(normVi)) {
      matchedConcepts.push(rule.tag);
      zhTerms.push(rule.zhExpansion);
    }
  }

  if (params.primaryChineseName) {
    zhTerms.push(params.primaryChineseName);
  }

  const expandedQuery = [
    `Câu hỏi luận quẻ Kinh Dịch (${params.topic ?? 'nhân sinh'}): ${params.question}`,
    params.primaryHexagramName
      ? `Quẻ Chủ: ${params.primaryHexagramName}${params.primaryChineseName ? ` (${params.primaryChineseName})` : ''}${params.changedHexagramName ? ` → Quẻ Biến: ${params.changedHexagramName}` : ''}`
      : '',
    matchedConcepts.length > 0 ? `Khái niệm: ${matchedConcepts.join(', ')}` : '',
    zhTerms.length > 0 ? `古典主題：${zhTerms.join(' ')}` : '古典哲理：君子 修身 時命 進退',
  ]
    .filter(Boolean)
    .join('\n');

  return { expandedQuery, matchedConcepts };
}

