/**
 * Hợp Bàn — Two-Chart Synastry Engine (V3 Section 20).
 *
 * Supports 3 relationship modes:
 * - HON_NHAN (Tình cảm & Hôn nhân)
 * - HOP_TAC (Hợp tác & Cộng sự)
 * - CHA_ME_CON_CAI (Gia đình & Thế hệ)
 *
 * Strictly qualitative-first: analyzes both Tử Vi (palace axes + asymmetric cross-chart Phi Hóa
 * from each person's Mệnh palace stem) and Bát Tự (Day Master interaction, branch harmony/clash,
 * complementary climate/favorable elements) WITHOUT inventing compatibility percentages or fatalistic verdicts.
 */

import { calculateZiWeiChart, TRANSFORMATION_TYPES, TU_HOA_BY_STEM, type PalaceKey, type TransformationType, type ZiWeiChart, type ZiWeiChartInput } from '../ziwei/index.js';
import { calculateBaZiChart, BRANCH_CLASH_PAIRS, BRANCH_SIX_HARMONY_PAIRS, type BaZiChartResult } from '../bazi/index.js';

export type HopBanMode = 'HON_NHAN' | 'HOP_TAC' | 'CHA_ME_CON_CAI';

export interface CrossPhiHoaFlight {
  direction: 'A_TO_B' | 'B_TO_A';
  fromLabel: string;
  toLabel: string;
  sourceStem: string;
  transform: TransformationType;
  targetStar: string;
  landingPalaceName: string;
  interpretationNote: string;
}

export interface HopBanAxisComparison {
  axisId: string;
  title: string;
  personAFact: string;
  personBFact: string;
  qualitativeStatus: 'Bổ trợ rõ nét' | 'Đan xen cần điều tiết' | 'Khác biệt nhịp điệu';
  analysis: string;
  practicalBoundary: string;
  ruleIds: string[];
}

export interface HopBanReport {
  mode: HopBanMode;
  modeLabel: string;
  personA: { label: string; ziwei: ZiWeiChart; bazi: BaZiChartResult };
  personB: { label: string; ziwei: ZiWeiChart; bazi: BaZiChartResult };
  crossPhiHoa: CrossPhiHoaFlight[];
  axes: HopBanAxisComparison[];
  elementSynergySummary?: string;
  menhCrossPalaceHighlights?: string[];
  disclaimer: string;
}

const MODE_LABELS: Record<HopBanMode, string> = {
  HON_NHAN: 'Hợp Bàn Tình Cảm & Hôn Nhân',
  HOP_TAC: 'Hợp Bàn Hợp Tác & Cộng Sự',
  CHA_ME_CON_CAI: 'Hợp Bàn Gia Đình & Thế Hệ',
};

function computeCrossPhiHoa(
  fromLabel: string,
  fromChart: ZiWeiChart,
  toLabel: string,
  toChart: ZiWeiChart,
  direction: 'A_TO_B' | 'B_TO_A',
): CrossPhiHoaFlight[] {
  const fromMenh = fromChart.palaces.find((p) => p.isMenh)!;
  const tuple = TU_HOA_BY_STEM[fromMenh.stemIdx];
  return tuple.map((starName, idx) => {
    const transform = TRANSFORMATION_TYPES[idx];
    const targetPalace = toChart.palaces.find((p) =>
      p.stars.some((s) => s.name === starName && s.temporalLayer === 'natal'),
    );
    const landingPalaceName = targetPalace?.palaceName ?? '—';
    const note =
      transform === 'Hóa Lộc'
        ? `Can cung Mệnh ${fromLabel} (${fromMenh.stem}) phi Hóa Lộc vào cung ${landingPalaceName} của ${toLabel} — gợi mở sự nâng đỡ và thiện cảm ở lĩnh vực này.`
        : transform === 'Hóa Quyền'
          ? `Phi Hóa Quyền nhập cung ${landingPalaceName} của ${toLabel} — tạo động lực thúc đẩy, nhưng cần thống nhất ranh giới để tránh cảm giác áp đặt.`
          : transform === 'Hóa Khoa'
            ? `Phi Hóa Khoa nhập cung ${landingPalaceName} của ${toLabel} — hỗ trợ giao tiếp lý tính, minh bạch và tôn trọng chuyên môn.`
            : `Phi Hóa Kỵ nhập cung ${landingPalaceName} của ${toLabel} — khu vực dễ phát sinh bận tâm hoặc kỳ vọng nhạy cảm, cần đối thoại thẳng thắn.`;

    return {
      direction,
      fromLabel,
      toLabel,
      sourceStem: fromMenh.stem,
      transform,
      targetStar: starName,
      landingPalaceName,
      interpretationNote: note,
    };
  });
}

function getPalaceMajorsLabel(chart: ZiWeiChart, key: PalaceKey): string {
  const p = chart.palaces.find((x) => x.palaceKey === key)!;
  const list = p.stars
    .filter((s) => s.category === 'chinh_tinh')
    .map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`);
  return `${p.palaceName} (${p.branch}): ${list.length ? list.join(' – ') : 'Vô Chính Diệu'}`;
}

export function evaluateHopBan(params: {
  personAInput: ZiWeiChartInput;
  personBInput: ZiWeiChartInput;
  mode: HopBanMode;
}): HopBanReport {
  const ziweiA = calculateZiWeiChart(params.personAInput);
  const ziweiB = calculateZiWeiChart(params.personBInput);
  const baziA = calculateBaZiChart({
    gender: params.personAInput.gender,
    calendarType: params.personAInput.calendarType,
    year: params.personAInput.year,
    month: params.personAInput.month,
    day: params.personAInput.day,
    isLeapMonth: params.personAInput.isLeapMonth,
    hour: params.personAInput.hour,
    minute: params.personAInput.minute,
    latitude: params.personAInput.latitude,
    longitude: params.personAInput.longitude,
    timeZone: params.personAInput.timeZone,
    timeStandard: params.personAInput.timeStandard,
    targetYear: params.personAInput.targetYear,
  });
  const baziB = calculateBaZiChart({
    gender: params.personBInput.gender,
    calendarType: params.personBInput.calendarType,
    year: params.personBInput.year,
    month: params.personBInput.month,
    day: params.personBInput.day,
    isLeapMonth: params.personBInput.isLeapMonth,
    hour: params.personBInput.hour,
    minute: params.personBInput.minute,
    latitude: params.personBInput.latitude,
    longitude: params.personBInput.longitude,
    timeZone: params.personBInput.timeZone,
    timeStandard: params.personBInput.timeStandard,
    targetYear: params.personBInput.targetYear,
  });

  const labelA = params.personAInput.fullName?.trim() || 'Mệnh chủ A';
  const labelB = params.personBInput.fullName?.trim() || 'Mệnh chủ B';

  const crossPhiHoa: CrossPhiHoaFlight[] = [
    ...computeCrossPhiHoa(labelA, ziweiA, labelB, ziweiB, 'A_TO_B'),
    ...computeCrossPhiHoa(labelB, ziweiB, labelA, ziweiA, 'B_TO_A'),
  ];

  // Mode-focused primary palace axis
  const primaryPalaceKey: PalaceKey =
    params.mode === 'HON_NHAN' ? 'phu_the' : params.mode === 'HOP_TAC' ? 'quan_loc' : 'tu_tuc';
  const secondaryPalaceKey: PalaceKey =
    params.mode === 'HON_NHAN' ? 'phuc_duc' : params.mode === 'HOP_TAC' ? 'no_boc' : 'phu_mau';

  const dmA = baziA.dayMaster;
  const dmB = baziB.dayMaster;
  const aHelpsB = baziB.strengthAssessment.favorableElementsHint.includes(dmA.element);
  const bHelpsA = baziA.strengthAssessment.favorableElementsHint.includes(dmB.element);

  const dayBranchA = baziA.pillars.day.pillar.branch;
  const dayBranchB = baziB.pillars.day.pillar.branch;
  const dayHarmony = BRANCH_SIX_HARMONY_PAIRS.some(
    ([x, y]) => (x === dayBranchA && y === dayBranchB) || (x === dayBranchB && y === dayBranchA),
  );
  const dayClash = BRANCH_CLASH_PAIRS.some(
    ([x, y]) => (x === dayBranchA && y === dayBranchB) || (x === dayBranchB && y === dayBranchA),
  );

  const axes: HopBanAxisComparison[] = [
    {
      axisId: 'hb_menh_temperament',
      title: '1. Tương Quan Cốt Cách (Cung Mệnh & Thân)',
      personAFact: `${labelA}: ${getPalaceMajorsLabel(ziweiA, 'menh')} · Thân cư ${ziweiA.thanCuPalaceName}`,
      personBFact: `${labelB}: ${getPalaceMajorsLabel(ziweiB, 'menh')} · Thân cư ${ziweiB.thanCuPalaceName}`,
      qualitativeStatus: ziweiA.banMenh.element === ziweiB.banMenh.element ? 'Bổ trợ rõ nét' : 'Đan xen cần điều tiết',
      analysis: `Mệnh ${labelA} (${ziweiA.banMenh.name}) và ${labelB} (${ziweiB.banMenh.name}) phản ánh hai phong cách xử lý vấn đề khác nhau; cần tôn trọng nhịp quyết định riêng thay vì ép giống nhau.`,
      practicalBoundary: 'Thống nhất nguyên tắc giao tiếp khi bất đồng quan điểm trước khi quyết định việc chung.',
      ruleIds: ['HB_MENH_COMPARE', 'ZW_AN_MENH_THAN'],
    },
    {
      axisId: 'hb_primary_domain',
      title:
        params.mode === 'HON_NHAN'
          ? '2. Trục Tình Cảm & Gia Đạo (Phu Thê · Phúc Đức)'
          : params.mode === 'HOP_TAC'
            ? '2. Trục Công Việc & Cộng Tác (Quan Lộc · Nô Bộc)'
            : '2. Trục Gia Đình & Thế Hệ (Phụ Mẫu · Tử Tức)',
      personAFact: `${getPalaceMajorsLabel(ziweiA, primaryPalaceKey)} | ${getPalaceMajorsLabel(ziweiA, secondaryPalaceKey)}`,
      personBFact: `${getPalaceMajorsLabel(ziweiB, primaryPalaceKey)} | ${getPalaceMajorsLabel(ziweiB, secondaryPalaceKey)}`,
      qualitativeStatus: 'Đan xen cần điều tiết',
      analysis: `So sánh trực tiếp các cung chủ đề trọng yếu của chế độ ${MODE_LABELS[params.mode]} cho thấy cách mỗi bên thể hiện trách nhiệm và kỳ vọng với đối phương.`,
      practicalBoundary:
        params.mode === 'HOP_TAC'
          ? 'Phân định rõ vai trò quyết định, quyền lợi tài chính và cơ chế giải quyết tranh chấp bằng văn bản.'
          : 'Dành thời gian trao đổi định kỳ về kỳ vọng chung và không gian riêng của mỗi người.',
      ruleIds: ['HB_PALACE_DOMAIN_PAIR'],
    },
    {
      axisId: 'hb_bazi_complement',
      title: '3. Đối Chiếu Bát Tự (Nhật Chủ · Chi Ngày · Hành Điều Hòa)',
      personAFact: `Nhật Chủ ${dmA.stem} (${dmA.element}, ${baziA.strengthAssessment.verdict}) · Chi ngày ${dayBranchA} · Hành điều hòa: ${baziA.strengthAssessment.favorableElementsHint.join(', ')}`,
      personBFact: `Nhật Chủ ${dmB.stem} (${dmB.element}, ${baziB.strengthAssessment.verdict}) · Chi ngày ${dayBranchB} · Hành điều hòa: ${baziB.strengthAssessment.favorableElementsHint.join(', ')}`,
      qualitativeStatus:
        aHelpsB && bHelpsA && !dayClash
          ? 'Bổ trợ rõ nét'
          : dayClash
            ? 'Khác biệt nhịp điệu'
            : 'Đan xen cần điều tiết',
      analysis: [
        aHelpsB ? `Hành Nhật Chủ ${labelA} (${dmA.element}) trùng nhóm hành điều hòa của ${labelB}.` : '',
        bHelpsA ? `Hành Nhật Chủ ${labelB} (${dmB.element}) trùng nhóm hành điều hòa của ${labelA}.` : '',
        dayHarmony ? `Chi Ngày ${dayBranchA} – ${dayBranchB} tạo thế Lục Hợp (dễ đồng điệu nhịp sinh hoạt).` : '',
        dayClash ? `Chi Ngày ${dayBranchA} – ${dayBranchB} tạo thế Lục Xung (khác biệt thói quen, cần nhường nhịn khi tranh luận).` : '',
        !dayHarmony && !dayClash ? `Chi Ngày ${dayBranchA} – ${dayBranchB} ở thế bình hòa (không lục hợp, không lục xung trực diện).` : '',
      ]
        .filter(Boolean)
        .join(' '),
      practicalBoundary: 'Không sử dụng định kiến dân gian "Tứ hành xung" đơn lẻ để kết luận xấu/tốt cho mối quan hệ.',
      ruleIds: ['HB_BAZI_DAY_MASTER', 'HB_BAZI_BRANCH_INTERACTION'],
    },
    {
      axisId: 'hb_temporal_sync',
      title: `4. Đồng Bộ Vận Trình Năm ${ziweiA.annualLayer.targetYear}`,
      personAFact: `${labelA}: ĐH ${ziweiA.annualLayer.activeMajorPeriod?.palaceName ?? '—'} · Lưu Thái Tuế ${ziweiA.annualLayer.luuThaiTuePalaceName}`,
      personBFact: `${labelB}: ĐH ${ziweiB.annualLayer.activeMajorPeriod?.palaceName ?? '—'} · Lưu Thái Tuế ${ziweiB.annualLayer.luuThaiTuePalaceName}`,
      qualitativeStatus: 'Đan xen cần điều tiết',
      analysis: 'Khi hai người cùng bước vào giai đoạn chuyển vận khác nhịp (một bên thiên về mở rộng, một bên cần củng cố), việc minh bạch kế hoạch chung giúp tránh lệch pha kỳ vọng.',
      practicalBoundary: 'Điều chỉnh tốc độ các quyết định lớn (tài chính, chuyển chỗ ở, khởi dự án) theo sức chịu tải của cả hai bên.',
      ruleIds: ['HB_TEMPORAL_WINDOW'],
    },
  ];

  const elementSynergySummary =
    aHelpsB && bHelpsA
      ? `Hai bản mệnh hỗ trợ Ngũ Hành hai chiều (${dmA.element} ↔ ${dmB.element}) giúp bổ khuyết khí lực bền bỉ.`
      : aHelpsB
        ? `Hành của ${labelA} (${dmA.element}) hỗ trợ tốt cho hành điều hòa của ${labelB}.`
        : bHelpsA
          ? `Hành của ${labelB} (${dmB.element}) hỗ trợ tốt cho hành điều hòa của ${labelA}.`
          : `Nạp Âm ${ziweiA.banMenh.name} (${ziweiA.banMenh.element}) và ${ziweiB.banMenh.name} (${ziweiB.banMenh.element}) vận hành độc lập — cần chủ động điều tiết nhịp điệu.`;

  const targetComparePalace: PalaceKey = params.mode === 'HOP_TAC' ? 'no_boc' : 'phu_the';
  const menhA = ziweiA.palaces.find((p) => p.isMenh)!;
  const menhB = ziweiB.palaces.find((p) => p.isMenh)!;
  const domA = ziweiA.palaces.find((p) => p.palaceKey === targetComparePalace)!;
  const domB = ziweiB.palaces.find((p) => p.palaceKey === targetComparePalace)!;

  const menhCrossPalaceHighlights = [
    `Đối chiếu Mệnh ${labelA} (${menhA.branch}) ↔ ${domB.palaceName} ${labelB} (${domB.branch}): ${
      menhA.branchIdx === domB.branchIdx
        ? 'Đồng cung trực tiếp — duyên tương tác rất sâu và dễ nhận ra nhau ngay.'
        : (menhA.branchIdx + 6) % 12 === domB.branchIdx
          ? 'Xung chiếu đối trục — sức hút mạnh nhưng cần nhường nhịn khi trái quan điểm.'
          : menhA.trineBranchIndices.includes(domB.branchIdx)
            ? 'Tam hợp cộng hưởng — nhịp sống và cách nhìn dễ đồng điệu.'
            : 'Vận hành linh hoạt theo tương tác Phi Hóa chéo cung.'
    }`,
    `Đối chiếu Mệnh ${labelB} (${menhB.branch}) ↔ ${domA.palaceName} ${labelA} (${domA.branch}): ${
      menhB.branchIdx === domA.branchIdx
        ? 'Đồng cung trực tiếp — tạo độ gắn kết rõ nét.'
        : (menhB.branchIdx + 6) % 12 === domA.branchIdx
          ? 'Xung chiếu đối trục — tạo động lực thay đổi lẫn nhau.'
          : menhB.trineBranchIndices.includes(domA.branchIdx)
            ? 'Tam hợp cộng hưởng — hỗ trợ nhau bền vững.'
            : 'Bổ trợ qua trục Ngũ Hành và các mũi tên Phi Hóa chéo.'
    }`,
  ];

  return {
    mode: params.mode,
    modeLabel: MODE_LABELS[params.mode],
    personA: { label: labelA, ziwei: ziweiA, bazi: baziA },
    personB: { label: labelB, ziwei: ziweiB, bazi: baziB },
    crossPhiHoa,
    axes,
    elementSynergySummary,
    menhCrossPalaceHighlights,
    disclaimer:
      'Hợp Bàn chỉ mang tính tham chiếu cấu trúc truyền thống (Tử Vi & Bát Tự). Hệ thống KHÔNG gán tỷ lệ % tương hợp thiếu căn cứ và KHÔNG đưa ra kết luận chắc chắn về ly hôn hay thành bại kinh doanh.',
  };
}

