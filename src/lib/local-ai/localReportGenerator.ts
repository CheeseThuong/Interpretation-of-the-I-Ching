/**
 * 13-Section In-Browser Local Qwen Report Generator with Pause / Resume / Retry / Cancel
 * & Offline Persistence (Master Prompt V5 — Section 24).
 *
 * ZERO REMOTE / LOCALHOST HTTP CALLS:
 * - Runs section-by-section through `localAiManager` (WebGPU Web Worker) + `localRagEngine` (IndexedDB).
 * - Validates every generated section via `validateLocalQwenOutput` before marking `verified`.
 * - Provides honest, clearly-badged deterministic Rule-Engine synthesis when running in `Rule-only Mode`.
 * - Saves progress after every section to `localStorage` so page reload never loses completed sections.
 */

import type { RagCitation } from '../../types/rag';
import { calculateBaZiChart, synthesizeZiWeiAndBaZi } from '../bazi';
import { localRagEngine } from '../rag-local/localRagEngine';
import { buildFullNatalReport } from '../ziwei/interpretationEngine';
import type { PalaceKey, ZiWeiChart } from '../ziwei/types';
import { localAiManager } from './localAiManager';
import {
  buildScopedLocalZiWeiPrompt,
  validateLocalQwenOutput,
  type LocalQwenValidationReport,
} from './ziweiLocalPrompt';

export type V5ReportSectionId =
  | '01_overview'
  | '02_menh_cuc_than'
  | '03_major_stars'
  | '04_palaces_core'
  | '05_palaces_inner'
  | '06_palaces_social'
  | '07_cross_palace'
  | '08_patterns_tu_hoa'
  | '09_temporal'
  | '10_bazi_harmony'
  | '11_practical_guidance'
  | '12_classical_limits'
  | '13_conclusion';

export interface V5ReportSectionSpec {
  id: V5ReportSectionId;
  index: number;
  title: string;
  subtitle: string;
  ragQueryHint: string;
  focusPalaces?: PalaceKey[];
  instruction: string;
}

export const V5_REPORT_SECTION_SPECS: readonly V5ReportSectionSpec[] = [
  {
    id: '01_overview',
    index: 1,
    title: '01. Tổng Quan Toàn Diện Lá Số',
    subtitle: 'Bức tranh lớn về khí chất, điểm tựa cốt lõi và nhịp vận hành tổng thể',
    ragQueryHint: 'Tử Vi tổng quan Cung Mệnh Tam phương tứ chính',
    instruction:
      'Viết Chương 1 — Tổng Quan Toàn Diện Lá Số: nêu rõ khí chất chủ đạo từ cung Mệnh, vị trí Thân cư, nhóm cách cục chính (Tử Phủ Vũ Tướng / Sát Phá Tham / Cơ Nguyệt Đồng Lương / Cự Nhật...), điểm tựa nổi bật và mặt cần tiết chế.',
  },
  {
    id: '02_menh_cuc_than',
    index: 2,
    title: '02. Cấu Trúc Mệnh – Cục – Thân',
    subtitle: 'Âm Dương thuận nghịch, Nạp Âm Bản Mệnh, Ngũ Hành Cục và Mệnh Chủ – Thân Chủ',
    ragQueryHint: 'Cung Mệnh Cung Thân Thân cư Ngũ Hành Cục',
    instruction:
      'Viết Chương 2 — Cấu Trúc Mệnh – Cục – Thân: phân tích tương quan Ngũ hành giữa Bản Mệnh Nạp Âm và Cục (sinh nhập, sinh xuất, tỷ hòa, khắc), sự chuyển dịch trọng tâm từ tiền vận (Mệnh) sang trung-hậu vận (Thân cư), cùng vai trò Mệnh Chủ – Thân Chủ.',
  },
  {
    id: '03_major_stars',
    index: 3,
    title: '03. Chính Tinh Chủ Đạo & Trạng Thái Sáng Tối',
    subtitle: '14 Chính tinh, Miếu/Vượng/Đắc/Bình/Hãm và các cung Vô Chính Diệu',
    ragQueryHint: 'Chính tinh Tử Vi Thiên Phủ Thái Dương Thái Âm Vô Chính Diệu',
    instruction:
      'Viết Chương 3 — Chính Tinh Chủ Đạo & Độ Sáng: đánh giá các chính tinh Miếu/Vượng tạo lực trụ cột, các chính tinh Bình/Hãm cần cát hóa điều hòa, và chỉ rõ cung nào Vô Chính Diệu (tách biệt sao mượn xung chiếu với sao tọa thủ).',
  },
  {
    id: '04_palaces_core',
    index: 4,
    title: '04. Tam Phương Bản Mệnh: Mệnh – Tài Bạch – Quan Lộc – Thiên Di',
    subtitle: 'Năng lực hành động, quản trị nguồn lực, sự nghiệp và tương tác xã hội',
    ragQueryHint: 'Cung Mệnh Cung Tài Bạch Cung Quan Lộc Cung Thiên Di',
    focusPalaces: ['menh', 'tai_bach', 'quan_loc', 'thien_di'],
    instruction:
      'Viết Chương 4 — Nhóm Cung Trụ Cột Mệnh – Tài Bạch – Quan Lộc – Thiên Di: phân tích từng cung kèm sao tọa thủ, độ sáng, Tứ Hóa, Tuần/Triệt và sự cộng hưởng trong tam giác Mệnh–Tài–Quan cùng trục đối xung Mệnh–Thiên Di.',
  },
  {
    id: '05_palaces_inner',
    index: 5,
    title: '05. Gia Đạo & Nội Tâm: Phu Thê – Phúc Đức – Điền Trạch – Tật Ách',
    subtitle: 'Đồng hành lứa đôi, chiều sâu tinh thần, không gian tích lũy và nhịp dưỡng sinh',
    ragQueryHint: 'Cung Phu Thê Cung Phúc Đức Cung Điền Trạch Cung Tật Ách',
    focusPalaces: ['phu_the', 'phuc_duc', 'dien_trach', 'tat_ach'],
    instruction:
      'Viết Chương 5 — Nhóm Cung Phu Thê – Phúc Đức – Điền Trạch – Tật Ách: phân tích cân bằng hai chiều cho từng cung. Riêng cung Tật Ách chỉ luận nhịp sinh hoạt – quản trị căng thẳng truyền thống, tuyệt đối không chẩn đoán bệnh y khoa.',
  },
  {
    id: '06_palaces_social',
    index: 6,
    title: '06. Nhân Duyên & Mạng Lưới: Phụ Mẫu – Huynh Đệ – Tử Tức – Nô Bộc',
    subtitle: 'Gia đình gốc, anh em bằng hữu, thế hệ kế thừa và quan hệ cộng tác',
    ragQueryHint: 'Cung Phụ Mẫu Cung Huynh Đệ Cung Tử Tức Cung Nô Bộc',
    focusPalaces: ['phu_mau', 'huynh_de', 'tu_tuc', 'no_boc'],
    instruction:
      'Viết Chương 6 — Nhóm Cung Phụ Mẫu – Huynh Đệ – Tử Tức – Nô Bộc: phân tích động lực tương tác với tiền bối, anh em, hậu bối và cộng sự; nêu nguyên tắc giao tiếp minh bạch, không phán đoán tuổi thọ hay số lượng con cứng nhắc.',
  },
  {
    id: '07_cross_palace',
    index: 7,
    title: '07. Các Trục Liên Cung Trọng Yếu',
    subtitle: 'Đối cung xung chiếu, Tam hợp hội chiếu, Nhị hợp ngầm và Giáp cung',
    ragQueryHint: 'Tam phương tứ chính Xung chiếu Nhị hợp Giáp cung',
    instruction:
      'Viết Chương 7 — Phân Tích Các Trục Liên Cung: đối chiếu 3 trục xung chiếu quan trọng nhất (Mệnh–Di, Quan–Phu, Tài–Phúc) và các thế Giáp cung/Nhị hợp nổi bật trên lá số, giải thích cơ chế bù trừ giữa các cung.',
  },
  {
    id: '08_patterns_tu_hoa',
    index: 8,
    title: '08. Cách Cục Đã Kiểm Định, Tuần/Triệt & Tứ Hóa',
    subtitle: 'Mức độ thuần khiết/phá cách và dòng chảy Lộc – Quyền – Khoa – Kỵ',
    ragQueryHint: 'Cách cục Tứ Hóa Hóa Lộc Hóa Quyền Hóa Khoa Hóa Kỵ Tuần Triệt',
    instruction:
      'Viết Chương 8 — Cách Cục & Tứ Hóa: phân tích các cách cục đã được Engine kiểm định (ghi rõ Thành cách hay Bị phá một phần), vị trí Hóa Lộc – Hóa Quyền – Hóa Khoa – Hóa Kỵ bản mệnh và vai trò điều tiết của Tuần/Triệt.',
  },
  {
    id: '09_temporal',
    index: 9,
    title: '09. Vận Hạn Đa Tầng: Đại Hạn, Tiểu Hạn, Lưu Niên & Lưu Nguyệt',
    subtitle: 'Bối cảnh 10 năm hiện tại, điểm kích hoạt năm đang xét và nhịp 12 tháng',
    ragQueryHint: 'Đại Hạn Tiểu Hạn Lưu Niên Lưu Nguyệt Lưu Thái Tuế',
    instruction:
      'Viết Chương 9 — Vận Hạn Đa Tầng: tách rõ nền tảng Bản Mệnh với cung Đại Hạn 10 năm đang xét (kèm Tứ Hóa Đại Hạn), Lưu Thái Tuế, Tiểu Hạn, Lưu Tứ Hóa của năm đang xét và lưu ý nhịp Lưu Nguyệt.',
  },
  {
    id: '10_bazi_harmony',
    index: 10,
    title: '10. Hội Luận Bát Tự – Tứ Trụ × Tử Vi',
    subtitle: 'Đối chiếu Nhật Chủ, Nguyệt Lệnh, Hỷ/Dụng Thần Ngũ Hành với lá số Tử Vi',
    ragQueryHint: 'Bát Tự Tứ Trụ Nhật Chủ Dụng Thần Hỷ Thần Ngũ Hành',
    instruction:
      'Viết Chương 10 — Hội Luận Bát Tự × Tử Vi: sử dụng dữ liệu Tứ Trụ Bát Tự trong CONTEXT để đối chiếu Nhật Chủ, trạng thái Vượng/Nhược theo Nguyệt Lệnh và Hỷ/Dụng Thần tham khảo với cấu trúc Tử Vi, không gộp lẫn Cục với Nhật Chủ.',
  },
  {
    id: '11_practical_guidance',
    index: 11,
    title: '11. Gợi Ý Hành Động & Quản Trị Thực Tế',
    subtitle: 'Chiến lược rèn luyện kỹ năng, kỷ luật nguồn lực và cân bằng đời sống',
    ragQueryHint: 'Tu thân tri túc quân tử quản trị thực tế',
    instruction:
      'Viết Chương 11 — Gợi Ý Thực Tế Có Thể Kiểm Soát: tổng hợp 4 nhóm khuyến nghị hành động cụ thể, lành mạnh (phát triển chuyên môn, kỷ luật tài chính an toàn, giao tiếp gia đạo, nhịp nghỉ ngơi dưỡng tâm) bám sát cấu trúc lá số.',
  },
  {
    id: '12_classical_limits',
    index: 12,
    title: '12. Căn Cứ Cổ Thư Cục Bộ & Giới Hạn Phương Pháp',
    subtitle: 'Truy vết nguồn quy tắc, trích dẫn cổ thư và ranh giới đạo đức nghiên cứu',
    ragQueryHint: 'Tử Vi Đẩu Số Tân Biên Chu Dịch Luận Ngữ quy tắc',
    instruction:
      'Viết Chương 12 — Căn Cứ Cổ Thư & Giới Hạn Luận Giải: liệt kê minh bạch các quy tắc trường phái Nam Phái và mã trích dẫn [ID:...] đã dùng, ghi rõ những mảng cổ thư chỉ đóng vai trò triết lý bổ trợ và nêu giới hạn khoa học/đạo đức.',
  },
  {
    id: '13_conclusion',
    index: 13,
    title: '13. Kết Luận Tổng Hợp',
    subtitle: 'Đúc kết thông điệp cốt lõi dành cho mệnh chủ',
    ragQueryHint: 'Thiên mệnh tu thân quân tử thời vận',
    instruction:
      'Viết Chương 13 — Kết Luận Tổng Hợp: đúc kết ngắn gọn, sâu sắc 3 thế mạnh cốt lõi, 3 điểm cần giữ chừng mực và tâm thế chủ động làm chủ vận trình.',
  },
] as const;

export type SectionExecutionState =
  | 'pending'
  | 'streaming'
  | 'verified'
  | 'warning'
  | 'rule_only'
  | 'failed';

export interface V5GeneratedSectionRecord {
  sectionId: V5ReportSectionId;
  title: string;
  state: SectionExecutionState;
  sourceMode: 'local_qwen' | 'rule_engine';
  modelId: string | null;
  markdown: string;
  citations: RagCitation[];
  validation: LocalQwenValidationReport | null;
  durationMs: number | null;
  updatedAt: string;
  errorMessage?: string;
}

export interface V5SavedReportBundle {
  chartId: string;
  targetYear: number;
  updatedAt: string;
  orchestratorStatus: 'idle' | 'running' | 'paused' | 'completed' | 'cancelled';
  sections: Record<V5ReportSectionId, V5GeneratedSectionRecord>;
}

const REPORT_STORAGE_KEY = 'chudich_v5_saved_reports';

function createInitialSectionsMap(): Record<V5ReportSectionId, V5GeneratedSectionRecord> {
  const out = {} as Record<V5ReportSectionId, V5GeneratedSectionRecord>;
  for (const spec of V5_REPORT_SECTION_SPECS) {
    out[spec.id] = {
      sectionId: spec.id,
      title: spec.title,
      state: 'pending',
      sourceMode: 'rule_engine',
      modelId: null,
      markdown: '',
      citations: [],
      validation: null,
      durationMs: null,
      updatedAt: new Date().toISOString(),
    };
  }
  return out;
}

export function loadSavedV5Report(chartId: string, targetYear: number): V5SavedReportBundle {
  const fallback: V5SavedReportBundle = {
    chartId,
    targetYear,
    updatedAt: new Date().toISOString(),
    orchestratorStatus: 'idle',
    sections: createInitialSectionsMap(),
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(REPORT_STORAGE_KEY);
    if (!raw) return fallback;
    const map = JSON.parse(raw) as Record<string, V5SavedReportBundle>;
    const key = `${chartId}::${targetYear}`;
    const found = map[key];
    if (!found) return fallback;
    const mergedSections = createInitialSectionsMap();
    for (const spec of V5_REPORT_SECTION_SPECS) {
      const savedSec = found.sections?.[spec.id];
      if (savedSec) {
        // Any mid-stream interruption on reload becomes pending/retryable
        mergedSections[spec.id] =
          savedSec.state === 'streaming'
            ? { ...savedSec, state: 'pending' }
            : savedSec;
      }
    }
    return {
      ...found,
      orchestratorStatus:
        found.orchestratorStatus === 'running' ? 'paused' : found.orchestratorStatus,
      sections: mergedSections,
    };
  } catch {
    return fallback;
  }
}

export function saveV5ReportBundle(bundle: V5SavedReportBundle): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(REPORT_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, V5SavedReportBundle>) : {};
    const key = `${bundle.chartId}::${bundle.targetYear}`;
    map[key] = { ...bundle, updatedAt: new Date().toISOString() };
    // Keep most recent 12 chart reports to respect localStorage quota
    const entries = Object.entries(map).sort(
      (a, b) => new Date(b[1].updatedAt).getTime() - new Date(a[1].updatedAt).getTime(),
    );
    const trimmed = Object.fromEntries(entries.slice(0, 12));
    localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
}

function palaceNameAt(chart: ZiWeiChart, branchIdx: number): string {
  return chart.palaces.find((p) => p.branchIdx === branchIdx)?.palaceName ?? '—';
}

function buildBaziContextBlock(chart: ZiWeiChart): string {
  try {
    const bazi = calculateBaZiChart({
      gender: chart.input.gender,
      calendarType: 'solar',
      year: chart.solarDate.year,
      month: chart.solarDate.month,
      day: chart.solarDate.day,
      hour: chart.input.hour,
      minute: chart.input.minute,
      latitude: chart.input.latitude,
      longitude: chart.input.longitude,
      timeZone: chart.input.timeZone,
      timeStandard: chart.input.timeStandard,
      targetYear: chart.annualLayer.targetYear,
    });
    const syn = synthesizeZiWeiAndBaZi(chart, bazi);
    return [
      `[DỮ KIỆN BÁT TỰ – TỨ TRỤ ĐÃ TÍNH TOÁN]`,
      `Tứ Trụ: Năm ${bazi.pillars.year.pillar.label} (${bazi.pillars.year.stemTenGod}) | Tháng ${bazi.pillars.month.pillar.label} (${bazi.pillars.month.stemTenGod}, Tiết khí: ${bazi.currentSolarTerm}) | Ngày ${bazi.pillars.day.pillar.label} (Nhật Chủ ${bazi.dayMaster.stem} ${bazi.dayMaster.element}) | Giờ ${bazi.pillars.hour.pillar.label} (${bazi.pillars.hour.stemTenGod})`,
      `Đánh giá thân mệnh (tham khảo phương pháp): ${bazi.strengthAssessment.verdict} — ${bazi.strengthAssessment.rationale}`,
      `Hành gợi ý tham khảo: ${bazi.strengthAssessment.favorableElementsHint.join(', ') || '—'} (${bazi.strengthAssessment.climateNote})`,
      ...syn.axes.slice(0, 3).map((ax) => `- ${ax.topicTitle}: ${ax.synthesis} (Khác biệt hệ quy chiếu: ${ax.differences})`),
    ].join('\n');
  } catch (err) {
    return `[DỮ KIỆN BÁT TỰ]: Không tính được Tứ Trụ cho dữ liệu đầu vào này (${err instanceof Error ? err.message : String(err)}).`;
  }
}

/**
 * Deterministic Rule-Engine synthesis fallback for a specific V5 section (used in `Rule-only Mode`).
 * Reads exclusively from `buildFullNatalReport` (no language model involved).
 */
export function buildRuleBaselineSectionMarkdown(
  chart: ZiWeiChart,
  spec: V5ReportSectionSpec,
  citations: RagCitation[],
): string {
  const full = buildFullNatalReport(chart);
  const lines: string[] = [
    `> **[Rule-Engine Synthesis]** Phần này được tổng hợp tất định từ Tử Vi Engine (${chart.engineVersion}) & gói cổ thư cục bộ, không dùng mô hình ngôn ngữ.`,
    '',
  ];

  const renderPalaceGroup = (keys: PalaceKey[]) => {
    for (const k of keys) {
      const rep = full.part3TwelvePalaces.find((p) => p.palaceKey === k);
      if (!rep) continue;
      lines.push(`### Cung ${rep.palaceName} (${rep.stem} ${rep.branch}) — ${rep.statusLabel}`);
      lines.push(`- **Tổng quan:** ${rep.sectionsV5.A_overview}`);
      lines.push(`- **Chính tinh:** ${rep.sectionsV5.B_majorStars.join(' ') || '—'}`);
      lines.push(`- **Phụ tinh:** ${rep.sectionsV5.C_auxiliaryStars.join(' ') || '—'}`);
      lines.push(`- **Tam hợp:** ${rep.sectionsV5.E_trinePalaces.map((t) => t.summary).join(' ')}`);
      lines.push(`- **Xung chiếu:** ${rep.sectionsV5.F_oppositePalace}`);
      if (rep.sectionsV5.I_favorablePoints.length) {
        lines.push(`- **Thuận lợi:** ${rep.sectionsV5.I_favorablePoints.join(' ')}`);
      }
      if (rep.sectionsV5.J_cautionPoints.length) {
        lines.push(`- **Lưu tâm:** ${rep.sectionsV5.J_cautionPoints.join(' ')}`);
      }
      lines.push(`- **Tổng hợp:** ${rep.sectionsV5.L_logicalSynthesis}`);
      lines.push('');
    }
  };

  switch (spec.id) {
    case '01_overview':
      lines.push(
        `- **Định vị:** ${full.part1Overview.coreIdentity}`,
        `- **Chính tinh chủ đạo tại Mệnh:** ${full.part1Overview.dominantStars.join(', ')}`,
        `- **Trục liên cung chính:** ${full.part1Overview.keyAxesSummary}`,
        `- **Điểm tựa:** ${full.part1Overview.anchors.join(' | ') || '—'}`,
        `- **Cần tiết chế:** ${full.part1Overview.watchouts.join(' | ') || '—'}`,
        `- **Vận trình:** ${full.part1Overview.activeMajorPeriodSummary}`,
      );
      break;
    case '02_menh_cuc_than':
      lines.push(
        `- **Âm Dương:** ${chart.yinYangGender} · Bản Mệnh **${chart.banMenh.name}** · Cục **${chart.cuc.name}** (${chart.cuc.element}).`,
        `- **Tương quan Mệnh – Cục:** ${chart.menhCucRelation}`,
        `- **Mệnh Chủ / Thân Chủ:** ${chart.menhChu} / ${chart.thanChu}.`,
        `- **Cung Thân (${full.part3ThanPalace.thanPalaceName}):** ${full.part3ThanPalace.menhThanRelation} ${full.part3ThanPalace.developmentalFocus}`,
      );
      break;
    case '03_major_stars':
      for (const p of chart.palaces) {
        const majors = p.stars.filter((s) => s.category === 'chinh_tinh');
        if (majors.length > 0) {
          lines.push(
            `- **${p.palaceName} (${p.branch}):** ${majors.map((m) => `${m.name} (${m.brightness || '—'}, ${m.element})`).join(', ')}.`,
          );
        } else {
          const borrowed = (p.borrowedMajorStars ?? []).map((b) => `${b.name}(${b.brightness || '—'})`).join(', ');
          lines.push(
            `- **${p.palaceName} (${p.branch}):** Vô Chính Diệu — mượn xung chiếu từ ${p.borrowedMajorStars?.[0]?.fromPalaceName ?? 'đối cung'}: ${borrowed || '—'} (không phải tọa thủ).`,
          );
        }
      }
      break;
    case '04_palaces_core':
      renderPalaceGroup(['menh', 'tai_bach', 'quan_loc', 'thien_di']);
      break;
    case '05_palaces_inner':
      renderPalaceGroup(['phu_the', 'phuc_duc', 'dien_trach', 'tat_ach']);
      break;
    case '06_palaces_social':
      renderPalaceGroup(['phu_mau', 'huynh_de', 'tu_tuc', 'no_boc']);
      break;
    case '07_cross_palace':
      for (const ax of full.part4Axes) {
        lines.push(`### ${ax.title} (${ax.palaceNames.join(' ↔ ')})`);
        lines.push(`- ${ax.interPalaceSynthesis}`);
        if (ax.supportingFactors.length) lines.push(`- **Hỗ trợ:** ${ax.supportingFactors.join(' ')}`);
        if (ax.conflictingFactors.length) lines.push(`- **Giới hạn:** ${ax.conflictingFactors.join(' ')}`);
        lines.push('');
      }
      break;
    case '08_patterns_tu_hoa': {
      const pats = [...full.part5Patterns.qualified, ...full.part5Patterns.partialOrConstrained];
      if (pats.length > 0) {
        for (const pat of pats) {
          lines.push(`- **${pat.name}** [${pat.statusLabel}]: ${pat.summary}`);
        }
      } else {
        lines.push('- Engine không xác nhận cách cục cổ điển nào thành lập đủ điều kiện trên lá số này.');
      }
      lines.push('');
      for (const p of chart.palaces) {
        for (const s of p.stars) {
          for (const t of s.transformations.filter((x) => x.layer === 'natal')) {
            lines.push(`- **${t.type} (Bản mệnh):** ${s.name} tại cung ${p.palaceName} (Can ${t.sourceStem}, ${t.ruleId}).`);
          }
        }
      }
      const tuan = chart.tuanBranches.map((b) => palaceNameAt(chart, b)).join(', ');
      const triet = chart.trietBranches.map((b) => palaceNameAt(chart, b)).join(', ');
      lines.push(`- **Tuần:** ${tuan} · **Triệt:** ${triet}.`);
      break;
    }
    case '09_temporal': {
      const al = chart.annualLayer;
      const tieuHan = chart.palaces.find((p) => p.tieuHan && p.tieuHan.includes(al.yearPillar.branch));
      lines.push(
        `- **Đại Hạn hiện tại:** ${al.activeMajorPeriod ? `Cung **${al.activeMajorPeriod.palaceName}** (${al.activeMajorPeriod.startAge}–${al.activeMajorPeriod.endAge} tuổi)` : 'Chưa vào Đại Hạn đầu tiên'}.`,
        al.decadeTuHoa?.length
          ? `- **Tứ Hóa Đại Hạn:** ${al.decadeTuHoa.map((d) => `${d.type} (${d.starName} tại ${palaceNameAt(chart, d.branchIdx)})`).join(', ')}.`
          : '- **Tứ Hóa Đại Hạn:** Chưa kích hoạt.',
        `- **Lưu Niên ${al.targetYear} (${al.yearPillar.label} · ${al.lunarAge} tuổi âm):** Lưu Thái Tuế tại **${al.luuThaiTuePalaceName}**${tieuHan ? `, Tiểu Hạn tại **${tieuHan.palaceName}**` : ''}.`,
        `- **Lưu Tứ Hóa:** ${al.luuTuHoa.map((x) => `${x.type} (${x.starName} tại ${palaceNameAt(chart, x.branchIdx)})`).join(', ')}.`,
        '- Bản Mệnh là nền; Đại Hạn và Lưu Niên chỉ phản ánh bối cảnh thời gian, không phải dự báo chắc chắn.',
      );
      break;
    }
    case '10_bazi_harmony':
      lines.push(buildBaziContextBlock(chart));
      break;
    case '11_practical_guidance':
      for (const ch of full.part4Chapters.slice(0, 8)) {
        const acts = ch.tier1Practical.actionSuggestions.slice(0, 2).join(' ');
        lines.push(`- **${ch.title}:** ${acts || ch.tier1Practical.overview}`);
      }
      break;
    case '12_classical_limits':
      lines.push(`- **Chuẩn quy tắc:** ${chart.ruleProfile.name} (${chart.ruleProfile.version}).`);
      if (citations.length > 0) {
        lines.push('- **Nguồn đối chiếu trong gói tri thức cục bộ:**');
        for (const c of citations) {
          lines.push(`  - \`[ID:${c.id}]\` *${c.source_book}* (${c.chapter}) — vai trò ${c.evidence_role ?? 'CULTURAL_CONTEXT'}.`);
        }
      } else {
        lines.push('- Chưa có đoạn trích trực tiếp trong gói tri thức đã cài.');
      }
      for (const lim of [...chart.ruleProfile.knownLimitations, ...full.part6Summary.missingEvidenceNotes]) {
        lines.push(`- **Giới hạn:** ${lim}`);
      }
      break;
    case '13_conclusion':
      lines.push('### Chủ đề chính');
      for (const s of full.part6Summary.keyThemes) lines.push(`- ${s}`);
      if (full.part6Summary.consistentFindings.length) {
        lines.push('', '### Điểm nhất quán');
        for (const s of full.part6Summary.consistentFindings.slice(0, 4)) lines.push(`- ${s}`);
      }
      if (full.part6Summary.conditionalFindings.length) {
        lines.push('', '### Điểm phụ thuộc điều kiện');
        for (const s of full.part6Summary.conditionalFindings.slice(0, 4)) lines.push(`- ${s}`);
      }
      lines.push('', '### Ưu tiên thực tế');
      for (const s of full.part6Summary.practicalPriorities.filter(Boolean)) lines.push(`- ${s}`);
      break;
  }

  return lines.join('\n');
}


export class LocalReportSessionController {
  private bundle: V5SavedReportBundle;
  private chart: ZiWeiChart;
  private listeners = new Set<(b: V5SavedReportBundle) => void>();
  private pauseRequested = false;
  private activeAbort: AbortController | null = null;
  private isLooping = false;

  constructor(chart: ZiWeiChart) {
    this.chart = chart;
    this.bundle = loadSavedV5Report(chart.chartId, chart.annualLayer.targetYear);
  }

  getBundle(): V5SavedReportBundle {
    return this.bundle;
  }

  subscribe(fn: (b: V5SavedReportBundle) => void): () => void {
    this.listeners.add(fn);
    fn(this.bundle);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(next: V5SavedReportBundle, persist = true) {
    this.bundle = next;
    if (persist) saveV5ReportBundle(next);
    for (const fn of this.listeners) fn(this.bundle);
  }

  pause(): void {
    this.pauseRequested = true;
    this.activeAbort?.abort();
    localAiManager.cancelGeneration();
    this.emit({ ...this.bundle, orchestratorStatus: 'paused' });
  }

  cancel(): void {
    this.pauseRequested = true;
    this.activeAbort?.abort();
    localAiManager.cancelGeneration();
    const cleaned = { ...this.bundle.sections };
    for (const spec of V5_REPORT_SECTION_SPECS) {
      if (cleaned[spec.id].state === 'streaming') {
        cleaned[spec.id] = { ...cleaned[spec.id], state: 'pending', markdown: '' };
      }
    }
    this.emit({
      ...this.bundle,
      orchestratorStatus: 'cancelled',
      sections: cleaned,
    });
  }

  /** Instant 13-section deterministic Rule-Engine synthesis (for `Rule-only Mode`). */
  async generateAllRuleBaseline(): Promise<void> {
    await localRagEngine.ensureInitialized();
    const nextSections = { ...this.bundle.sections };

    for (const spec of V5_REPORT_SECTION_SPECS) {
      const t0 = performance.now();
      const citations = await localRagEngine.retrieveForZiWei({
        chart: this.chart,
        question: spec.ragQueryHint,
        topK: 4,
      });
      const md = buildRuleBaselineSectionMarkdown(this.chart, spec, citations);
      nextSections[spec.id] = {
        sectionId: spec.id,
        title: spec.title,
        state: 'rule_only',
        sourceMode: 'rule_engine',
        modelId: null,
        markdown: md,
        citations,
        validation: null,
        durationMs: Math.round(performance.now() - t0),
        updatedAt: new Date().toISOString(),
      };
    }

    this.emit({
      ...this.bundle,
      orchestratorStatus: 'completed',
      sections: nextSections,
    });
  }

  async runAllPending(): Promise<void> {
    if (this.isLooping) return;
    const aiState = localAiManager.getState();
    if (aiState.activeProfile === 'rule_only' || aiState.status !== 'ready') {
      await this.generateAllRuleBaseline();
      return;
    }

    this.isLooping = true;
    this.pauseRequested = false;
    this.emit({ ...this.bundle, orchestratorStatus: 'running' });

    try {
      for (const spec of V5_REPORT_SECTION_SPECS) {
        if (this.pauseRequested) break;
        const cur = this.bundle.sections[spec.id];
        if (cur.state === 'verified' || cur.state === 'warning') continue;
        await this.executeOneLocalQwenSection(spec);
      }

      if (!this.pauseRequested) {
        const allDone = V5_REPORT_SECTION_SPECS.every((s) => {
          const st = this.bundle.sections[s.id].state;
          return st === 'verified' || st === 'warning' || st === 'rule_only';
        });
        this.emit({
          ...this.bundle,
          orchestratorStatus: allDone ? 'completed' : 'paused',
        });
      }
    } finally {
      this.isLooping = false;
    }
  }

  async regenerateSingleSection(sectionId: V5ReportSectionId): Promise<void> {
    const spec = V5_REPORT_SECTION_SPECS.find((s) => s.id === sectionId);
    if (!spec) return;

    const aiState = localAiManager.getState();
    if (aiState.activeProfile === 'rule_only' || aiState.status !== 'ready') {
      await localRagEngine.ensureInitialized();
      const t0 = performance.now();
      const citations = await localRagEngine.retrieveForZiWei({
        chart: this.chart,
        question: spec.ragQueryHint,
        topK: 4,
      });
      const md = buildRuleBaselineSectionMarkdown(this.chart, spec, citations);
      this.emit({
        ...this.bundle,
        sections: {
          ...this.bundle.sections,
          [spec.id]: {
            sectionId: spec.id,
            title: spec.title,
            state: 'rule_only',
            sourceMode: 'rule_engine',
            modelId: null,
            markdown: md,
            citations,
            validation: null,
            durationMs: Math.round(performance.now() - t0),
            updatedAt: new Date().toISOString(),
          },
        },
      });
      return;
    }

    await this.executeOneLocalQwenSection(spec);
  }

  private async executeOneLocalQwenSection(spec: V5ReportSectionSpec): Promise<void> {
    await localRagEngine.ensureInitialized();
    const citations = await localRagEngine.retrieveForZiWei({
      chart: this.chart,
      question: spec.ragQueryHint,
      topK: 4,
    });

    const extraContextBlock =
      spec.id === '10_bazi_harmony' ? buildBaziContextBlock(this.chart) : undefined;

    const built = buildScopedLocalZiWeiPrompt({
      chart: this.chart,
      mode: 'report_section',
      sectionInstruction: spec.instruction,
      extraContextBlock,
      citations,
      reservedOutputTokens: 950,
    });

    const abortController = new AbortController();
    this.activeAbort = abortController;

    this.emit(
      {
        ...this.bundle,
        sections: {
          ...this.bundle.sections,
          [spec.id]: {
            ...this.bundle.sections[spec.id],
            state: 'streaming',
            sourceMode: 'local_qwen',
            markdown: '',
            citations,
            errorMessage: undefined,
            updatedAt: new Date().toISOString(),
          },
        },
      },
      false,
    );

    try {
      const res = await localAiManager.streamGenerate({
        systemPrompt: built.systemPrompt,
        userPrompt: built.userPrompt,
        maxTokens: 950,
        temperature: 0.22,
        signal: abortController.signal,
        onDraftDelta: (_delta, fullSoFar) => {
          this.emit(
            {
              ...this.bundle,
              sections: {
                ...this.bundle.sections,
                [spec.id]: {
                  ...this.bundle.sections[spec.id],
                  state: 'streaming',
                  markdown: fullSoFar,
                },
              },
            },
            false,
          );
        },
      });

      const validation = validateLocalQwenOutput({
        content: res.content,
        chart: this.chart,
        allowedStarNames: built.allowedStarNames,
        suppliedCitationIds: built.includedCitationIds,
      });

      this.emit({
        ...this.bundle,
        sections: {
          ...this.bundle.sections,
          [spec.id]: {
            sectionId: spec.id,
            title: spec.title,
            state: validation.status === 'verified' ? 'verified' : 'warning',
            sourceMode: 'local_qwen',
            modelId: res.modelId,
            markdown: res.content,
            citations,
            validation,
            durationMs: res.totalDurationMs,
            updatedAt: new Date().toISOString(),
          },
        },
      });
    } catch (err) {
      const isAbort = (err as Error)?.name === 'AbortError' || abortController.signal.aborted;
      const msg = err instanceof Error ? err.message : String(err);
      this.emit({
        ...this.bundle,
        sections: {
          ...this.bundle.sections,
          [spec.id]: {
            ...this.bundle.sections[spec.id],
            state: isAbort ? 'pending' : 'failed',
            errorMessage: isAbort ? undefined : msg,
            updatedAt: new Date().toISOString(),
          },
        },
      });
    } finally {
      if (this.activeAbort === abortController) {
        this.activeAbort = null;
      }
    }
  }
}

