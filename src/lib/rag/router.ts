/**
 * Master Prompt V4 — Section 20:
 * Multi-Domain Router with Tarot-OFF strict exclusion and explicit Evidence Role guidance.
 */
import { isTarotEnabled } from '../../config/features.ts';
import type { EvidenceRole, RagDomain } from '../../types/rag.ts';
import {
  detectQueryLanguage,
  foldTraditionalToSimplified,
  normalizeVietnamese,
} from './normalize.ts';

export interface DomainRouteResult {
  primaryModule:
    | 'iching'
    | 'ziwei'
    | 'bazi'
    | 'meihua'
    | 'qimen'
    | 'philosophy'
    | 'poetry'
    | 'general';
  routedDomains: RagDomain[];
  excludedDomains: RagDomain[];
  preferredRoles: EvidenceRole[];
  knowledgeGapNote: string | null;
  tarotRequestedWhileDisabled: boolean;
}

const TAROT_PATTERNS = /\b(tarot|la bai tarot|major arcana|minor arcana|the fool|the magician|the lovers|rider waite)\b/i;

export function routeRagQuery(
  query: string,
  explicitModule?: string,
): DomainRouteResult {
  const normVi = normalizeVietnamese(query);
  const foldedZh = foldTraditionalToSimplified(query);
  const tarotEnabled = isTarotEnabled();
  const excludedDomains: RagDomain[] = tarotEnabled ? [] : ['tarot_inactive'];
  const tarotRequestedWhileDisabled = !tarotEnabled && TAROT_PATTERNS.test(normVi);

  const hasAny = (viTerms: string[], zhTerms: string[] = []): boolean =>
    viTerms.some((t) => normVi.includes(t)) || zhTerms.some((t) => foldedZh.includes(t));

  // Explicit module override (e.g. from Tử Vi, Bát Tự, Lục Hào, Mai Hoa, Kỳ Môn workspaces)
  if (explicitModule === 'ziwei' || (!explicitModule && hasAny(['tu vi', 'cung menh', 'tu hoa', 'chinh tinh', 'dai han', 'tam phuong'], ['紫微', '命宫', '四化']))) {
    return {
      primaryModule: 'ziwei',
      routedDomains: ['ziwei', 'confucian_classics', 'classical_philosophy', 'self_cultivation', 'ethics', 'cultural_reference'],
      excludedDomains,
      preferredRoles: ['DIRECT_RULE_SOURCE', 'DOCTRINAL_SOURCE', 'CULTURAL_CONTEXT', 'ILLUSTRATIVE_REFERENCE'],
      knowledgeGapNote:
        'Kho cổ thư cục bộ chinese-poetry không chứa nguyên bản Tử Vi Đẩu Số Toàn Thư; các trích dẫn từ Tứ Thư / Mông Học chỉ đóng vai trò DOCTRINAL_SOURCE hoặc CULTURAL_CONTEXT, không dùng làm căn cứ an sao.',
      tarotRequestedWhileDisabled,
    };
  }

  if (explicitModule === 'bazi' || (!explicitModule && hasAny(['bat tu', 'tu tru', 'nhat chu', 'dung than', 'thap than', 'dieu hau'], ['八字', '四柱', '十神', '用神']))) {
    return {
      primaryModule: 'bazi',
      routedDomains: ['bazi', 'confucian_classics', 'classical_philosophy', 'cultural_reference', 'iching'],
      excludedDomains,
      preferredRoles: ['DIRECT_RULE_SOURCE', 'DOCTRINAL_SOURCE', 'CULTURAL_CONTEXT'],
      knowledgeGapNote:
        'Kho cổ thư cục bộ chinese-poetry không chứa nguyên bản Uyên Hải Tử Bình / Trích Thiên Tủy; cổ thư trích xuất chỉ bổ trợ bối cảnh triết lý và văn hóa.',
      tarotRequestedWhileDisabled,
    };
  }

  if (explicitModule === 'meihua' || (!explicitModule && hasAny(['mai hoa', 'mai hoa dich so', 'the dung'], ['梅花易数', '体用']))) {
    return {
      primaryModule: 'meihua',
      routedDomains: ['meihua', 'iching', 'liuyao', 'classical_philosophy'],
      excludedDomains,
      preferredRoles: ['DIRECT_RULE_SOURCE', 'DOCTRINAL_SOURCE', 'CULTURAL_CONTEXT'],
      knowledgeGapNote:
        'Các quẻ văn Chu Dịch cung cấp bối cảnh tượng quái (DIRECT_RULE_SOURCE cho Kinh Dịch); quy tắc Thể Dụng Mai Hoa do engine tất định tính riêng.',
      tarotRequestedWhileDisabled,
    };
  }

  if (explicitModule === 'qimen' || (!explicitModule && hasAny(['ky mon', 'ky mon don giap', 'bat mon', 'cuu tinh', 'bat than'], ['奇门遁甲', '八门', '九宫']))) {
    return {
      primaryModule: 'qimen',
      routedDomains: ['qimen', 'iching', 'classical_philosophy', 'cultural_reference'],
      excludedDomains,
      preferredRoles: ['DIRECT_RULE_SOURCE', 'DOCTRINAL_SOURCE', 'CULTURAL_CONTEXT'],
      knowledgeGapNote:
        'Kho cổ thư cục bộ chinese-poetry không chứa nguyên bản Kỳ Môn Độn Giáp; thuật toán Thời gia Chuyển bàn chạy độc lập, cổ thư chỉ bổ trợ triết lý.',
      tarotRequestedWhileDisabled,
    };
  }

  if (explicitModule === 'iching' || explicitModule === 'liuyao' || (!explicitModule && hasAny(['kinh dich', 'chu dich', 'luc hao', 'que ', 'hao dong', 'thuan can', 'thuan khon', 'tuong truyen', 'quai tu'], ['周易', '易经', '卦', '爻', '彖', '乾', '坤']))) {
    return {
      primaryModule: 'iching',
      routedDomains: ['iching', 'liuyao', 'confucian_classics', 'classical_philosophy'],
      excludedDomains,
      preferredRoles: ['DIRECT_RULE_SOURCE', 'DOCTRINAL_SOURCE', 'CULTURAL_CONTEXT'],
      knowledgeGapNote: null,
      tarotRequestedWhileDisabled,
    };
  }

  if (hasAny(['duong thi', 'tho duong', 'thien gia thi', 'kinh thi', 'so tu', 'ly bach', 'do phu', 'vuong duy', 'bach cu di', 'ly thuong an', 'do muc', 'manh hao nhien', 'khuat nguyen', 'quan thu', 'ly tao'], ['诗经', '楚辞', '唐诗', '千家诗', '李白', '杜甫', '王维', '白居易', '关雎', '离骚', '静夜思', '春晓'])) {
    const domains: RagDomain[] = ['tang_poetry', 'song_poetry', 'shijing', 'chuci', 'cultural_reference'];
    return {
      primaryModule: 'poetry',
      routedDomains: domains,
      excludedDomains,
      preferredRoles: ['ILLUSTRATIVE_REFERENCE', 'CULTURAL_CONTEXT', 'DOCTRINAL_SOURCE'],
      knowledgeGapNote: null,
      tarotRequestedWhileDisabled,
    };
  }

  if (hasAny(['luan ngu', 'dai hoc', 'trung dung', 'manh tu', 'khong tu', 'tu than', 'te gia', 'nhan nghia', 'quan tu', 'de tu quy', 'tam tu kinh', 'chu tu gia huan', 'tang quang hien van', 'co van quan chi', 'u mong anh', 'au hoc quynh lam'], ['论语', '大学', '中庸', '孟子', '弟子规', '三字经', '朱子家训', '增广贤文', '古文观止', '幽梦影', '幼学琼林', '君子', '修身', '仁义'])) {
    return {
      primaryModule: 'philosophy',
      routedDomains: ['confucian_classics', 'classical_philosophy', 'ethics', 'self_cultivation', 'classical_prose', 'cultural_reference'],
      excludedDomains,
      preferredRoles: ['DOCTRINAL_SOURCE', 'CULTURAL_CONTEXT', 'ILLUSTRATIVE_REFERENCE'],
      knowledgeGapNote: null,
      tarotRequestedWhileDisabled,
    };
  }

  // General cross-corpus routing (all active domains except tarot_inactive)
  const lang = detectQueryLanguage(query);
  return {
    primaryModule: 'general',
    routedDomains:
      lang === 'zh'
        ? [
            'confucian_classics',
            'classical_philosophy',
            'shijing',
            'chuci',
            'tang_poetry',
            'song_poetry',
            'classical_prose',
            'ethics',
            'self_cultivation',
            'cultural_reference',
            'iching',
          ]
        : [
            'iching',
            'confucian_classics',
            'classical_philosophy',
            'ethics',
            'self_cultivation',
            'classical_prose',
            'shijing',
            'chuci',
            'tang_poetry',
            'song_poetry',
            'cultural_reference',
          ],
    excludedDomains,
    preferredRoles: ['DIRECT_RULE_SOURCE', 'DOCTRINAL_SOURCE', 'CULTURAL_CONTEXT', 'ILLUSTRATIVE_REFERENCE'],
    knowledgeGapNote: null,
    tarotRequestedWhileDisabled,
  };
}
