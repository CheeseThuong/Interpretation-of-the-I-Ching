/**
 * Thời Gia Kỳ Môn Độn Giáp – Chuyển Bàn (Sách Bổ / 拆補法) Deterministic Engine (Phase R9 / P10-01).
 *
 * Independent clean-room implementation (`qimen_chaibu_zhuanpan_v1`) — NOT from SOVANA
 * (verified in Phase R0 audit that SOVANA v0.2.0 does not include Qi Men Dun Jia).
 *
 * Implements:
 * - Âm Dương Độn (Đông Chí..Hạ Chí = Dương Độn; Hạ Chí..Đông Chí = Âm Độn)
 * - Tam Nguyên (Thượng / Trung / Hạ Nguyên via Phù Đầu Can Chi ngày)
 * - Cục số (1..9) theo 24 Tiết khí × Tam Nguyên (*Kỳ Môn Độn Giáp Thống Tông*)
 * - Địa Bàn Tam Kỳ Lục Nghi
 * - Tuần Thủ Giờ (Lục Giáp ẩn Lục Nghi) → Trực Phù (Cửu Tinh) & Trực Sử (Bát Môn)
 * - Thiên Bàn Chuyển Bàn (Lạc Thư 8 cung ngoài, Trung cung 5 ký gửi Khôn 2)
 * - Nhân Bàn (Bát Môn) & Thần Bàn (Bát Thần)
 * - Cửu Cung Phương Vị & Phát hiện Cách cục cơ bản (Phục Ngâm, Phản Ngâm, Tam Kỳ)
 */

import {
  BRANCHES,
  STEMS,
  computeBaZiPillarsFromUtc,
  resolveLocalWallClock,
  type StemName,
} from '../calendar/index.js';

export const QIMEN_RULE_PROFILE = {
  id: 'qimen_chaibu_zhuanpan_v1',
  name: 'Thời Gia Kỳ Môn Độn Giáp · Chuyển Bàn (Sách Bổ Pháp)',
  version: '1.0.0',
  reference: 'Kỳ Môn Độn Giáp Thống Tông (Định Cục 24 Tiết Khí × Tam Nguyên, Trung Cung ký Khôn 2)',
};

/** 24 Solar Terms → [Thượng Nguyên, Trung Nguyên, Hạ Nguyên] Cục numbers + Dương/Âm Độn. */
const SOLAR_TERM_JU_TABLE: Record<string, { dun: 'Dương Độn' | 'Âm Độn'; ju: [number, number, number] }> = {
  'Đông Chí': { dun: 'Dương Độn', ju: [1, 7, 4] },
  'Tiểu Hàn': { dun: 'Dương Độn', ju: [2, 8, 5] },
  'Đại Hàn': { dun: 'Dương Độn', ju: [3, 9, 6] },
  'Lập Xuân': { dun: 'Dương Độn', ju: [8, 5, 2] },
  'Vũ Thủy': { dun: 'Dương Độn', ju: [9, 6, 3] },
  'Kinh Trập': { dun: 'Dương Độn', ju: [1, 7, 4] },
  'Xuân Phân': { dun: 'Dương Độn', ju: [3, 9, 6] },
  'Thanh Minh': { dun: 'Dương Độn', ju: [4, 1, 7] },
  'Cốc Vũ': { dun: 'Dương Độn', ju: [5, 2, 8] },
  'Lập Hạ': { dun: 'Dương Độn', ju: [4, 1, 7] },
  'Tiểu Mãn': { dun: 'Dương Độn', ju: [5, 2, 8] },
  'Mang Chủng': { dun: 'Dương Độn', ju: [6, 3, 9] },
  'Hạ Chí': { dun: 'Âm Độn', ju: [9, 3, 6] },
  'Tiểu Thử': { dun: 'Âm Độn', ju: [8, 2, 5] },
  'Đại Thử': { dun: 'Âm Độn', ju: [7, 1, 4] },
  'Lập Thu': { dun: 'Âm Độn', ju: [2, 5, 8] },
  'Xử Thử': { dun: 'Âm Độn', ju: [1, 4, 7] },
  'Bạch Lộ': { dun: 'Âm Độn', ju: [9, 3, 6] },
  'Thu Phân': { dun: 'Âm Độn', ju: [7, 1, 4] },
  'Hàn Lộ': { dun: 'Âm Độn', ju: [6, 9, 3] },
  'Sương Giáng': { dun: 'Âm Độn', ju: [5, 8, 2] },
  'Lập Đông': { dun: 'Âm Độn', ju: [6, 9, 3] },
  'Tiểu Tuyết': { dun: 'Âm Độn', ju: [5, 8, 2] },
  'Đại Tuyết': { dun: 'Âm Độn', ju: [4, 7, 1] },
};

/** 9-step Tam Kỳ Lục Nghi sequence placed onto Earth Plate. */
const SAN_QI_LIU_YI: readonly StemName[] = [
  'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý', 'Đinh', 'Bính', 'Ất',
];

/** Clockwise Luo Shu outer ring (8 palaces, skipping 5 which is hosted at Khôn 2). */
const LUO_SHU_RING = [1, 8, 3, 4, 9, 2, 7, 6] as const;

const BASE_STAR_BY_RING_IDX = [
  'Thiên Bồng', 'Thiên Nhậm', 'Thiên Xung', 'Thiên Phụ',
  'Thiên Anh', 'Thiên Nhuế', 'Thiên Trụ', 'Thiên Tâm',
] as const;

const BASE_DOOR_BY_RING_IDX = [
  'Hưu Môn', 'Sinh Môn', 'Thương Môn', 'Đỗ Môn',
  'Cảnh Môn', 'Tử Môn', 'Kinh Môn', 'Khai Môn',
] as const;

const EIGHT_DEITIES = [
  'Trực Phù', 'Đằng Xà', 'Thái Âm', 'Lục Hợp',
  'Bạch Hổ', 'Huyền Vũ', 'Cửu Địa', 'Cửu Thiên',
] as const;

const PALACE_META: Record<number, { trigram: string; direction: string; element: string }> = {
  1: { trigram: 'Khảm', direction: 'Bắc', element: 'Thủy' },
  2: { trigram: 'Khôn', direction: 'Tây Nam', element: 'Thổ' },
  3: { trigram: 'Chấn', direction: 'Đông', element: 'Mộc' },
  4: { trigram: 'Tốn', direction: 'Đông Nam', element: 'Mộc' },
  5: { trigram: 'Trung Cung', direction: 'Trung Tâm', element: 'Thổ' },
  6: { trigram: 'Càn', direction: 'Tây Bắc', element: 'Kim' },
  7: { trigram: 'Đoài', direction: 'Tây', element: 'Kim' },
  8: { trigram: 'Cấn', direction: 'Đông Bắc', element: 'Thổ' },
  9: { trigram: 'Ly', direction: 'Nam', element: 'Hỏa' },
};

/** Lục Giáp Tuần Thủ -> Hidden Lục Nghi Stem. */
const XUN_SHOU_TO_STEM: Record<string, StemName> = {
  'Giáp Tý': 'Mậu',
  'Giáp Tuất': 'Kỷ',
  'Giáp Thân': 'Canh',
  'Giáp Ngọ': 'Tân',
  'Giáp Thìn': 'Nhâm',
  'Giáp Dần': 'Quý',
};

export interface QiMenPalaceCell {
  palaceNumber: number; // 1..9
  trigram: string;
  direction: string;
  element: string;
  earthStem: StemName;
  heavenStem: StemName | null;
  star: string;
  door: string;
  deity: string;
  isZhiFuPalace: boolean;
  isZhiShiPalace: boolean;
  hasSanQi: boolean;
}

export interface QiMenBoardResult {
  ruleProfile: typeof QIMEN_RULE_PROFILE;
  timestampLabel: string;
  solarTerm: string;
  pillars: { year: string; month: string; day: string; hour: string };
  dunType: 'Dương Độn' | 'Âm Độn';
  yuanName: 'Thượng Nguyên' | 'Trung Nguyên' | 'Hạ Nguyên';
  juNumber: number;
  xunShou: string;
  xunShouHiddenStem: StemName;
  zhiFuStar: string;
  zhiShiDoor: string;
  zhiFuPalaceNumber: number;
  zhiShiPalaceNumber: number;
  palaces: QiMenPalaceCell[]; // ordered 1..9
  detectedPatterns: string[];
  ruleIds: string[];
}

export function castQiMenBoard(params: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute?: number;
  timeZone?: string;
}): QiMenBoardResult {
  const tz = params.timeZone || 'Asia/Ho_Chi_Minh';
  const wall = resolveLocalWallClock({
    year: params.year,
    month: params.month,
    day: params.day,
    hour: params.hour,
    minute: params.minute ?? 0,
    timeZone: tz,
  });
  const bazi = computeBaZiPillarsFromUtc({
    utcMs: wall.utcMs,
    localSolarYear: params.year,
    localSolarMonth: params.month,
    localSolarDay: params.day,
    localHour: params.hour,
  });

  // 1. Determine Tam Nguyên via Phù Đầu of Day Pillar
  const fuTouBranchIdx = (bazi.day.branchIdx - (bazi.day.stemIdx % 5) + 12) % 12;
  let yuanIdx: 0 | 1 | 2;
  let yuanName: 'Thượng Nguyên' | 'Trung Nguyên' | 'Hạ Nguyên';
  if (fuTouBranchIdx === 0 || fuTouBranchIdx === 3 || fuTouBranchIdx === 6 || fuTouBranchIdx === 9) {
    yuanIdx = 0;
    yuanName = 'Thượng Nguyên';
  } else if (fuTouBranchIdx === 2 || fuTouBranchIdx === 5 || fuTouBranchIdx === 8 || fuTouBranchIdx === 11) {
    yuanIdx = 1;
    yuanName = 'Trung Nguyên';
  } else {
    yuanIdx = 2;
    yuanName = 'Hạ Nguyên';
  }

  // 2. Solar Term → Âm/Dương Độn & Cục số (1..9)
  const termInfo = SOLAR_TERM_JU_TABLE[bazi.currentSolarTerm] ?? SOLAR_TERM_JU_TABLE['Đông Chí'];
  const dunType = termInfo.dun;
  const isYang = dunType === 'Dương Độn';
  const juNumber = termInfo.ju[yuanIdx];

  // 3. Địa Bàn Tam Kỳ Lục Nghi (palace 1..9)
  const earthPlate: Record<number, StemName> = {};
  for (let step = 0; step < 9; step++) {
    const palaceNum = isYang
      ? ((juNumber - 1 + step) % 9) + 1
      : ((juNumber - 1 - step + 18) % 9) + 1;
    earthPlate[palaceNum] = SAN_QI_LIU_YI[step];
  }

  // 4. Hour Tuần Thủ → Hidden Stem → Original Palace of Trực Phù & Trực Sử
  const hourStepInXun = bazi.hour.stemIdx; // 0 for Giáp .. 9 for Quý
  const xunShouBranchIdx = (bazi.hour.branchIdx - hourStepInXun + 12) % 12;
  const xunShou = `Giáp ${BRANCHES[xunShouBranchIdx]}`;
  const xunShouHiddenStem = XUN_SHOU_TO_STEM[xunShou] ?? 'Mậu';

  const findPalaceOfEarthStem = (stem: StemName): number => {
    for (let p = 1; p <= 9; p++) {
      if (earthPlate[p] === stem) return p;
    }
    return 1;
  };

  const xunOriginPalaceRaw = findPalaceOfEarthStem(xunShouHiddenStem);
  const xunOriginRingPalace = xunOriginPalaceRaw === 5 ? 2 : xunOriginPalaceRaw;
  const originRingIdx = LUO_SHU_RING.indexOf(xunOriginRingPalace as (typeof LUO_SHU_RING)[number]);

  const zhiFuStar = xunOriginPalaceRaw === 5 ? 'Thiên Cầm (Ký Khôn 2)' : BASE_STAR_BY_RING_IDX[originRingIdx];
  const zhiShiDoor = BASE_DOOR_BY_RING_IDX[originRingIdx];

  // 5. Heaven Plate (Chuyển Bàn): Trực Phù moves to Earth palace containing Hour Stem (if Giáp -> hidden stem)
  const effectiveHourStem: StemName =
    STEMS[bazi.hour.stemIdx] === 'Giáp' ? xunShouHiddenStem : STEMS[bazi.hour.stemIdx];
  const zhiFuTargetRaw = findPalaceOfEarthStem(effectiveHourStem);
  const zhiFuTargetRingPalace = zhiFuTargetRaw === 5 ? 2 : zhiFuTargetRaw;
  const zhiFuTargetRingIdx = LUO_SHU_RING.indexOf(zhiFuTargetRingPalace as (typeof LUO_SHU_RING)[number]);

  const starAtPalace: Record<number, string> = { 5: 'Thiên Cầm (Ký Khôn 2)' };
  const heavenStemAtPalace: Record<number, StemName | null> = { 5: null };

  for (let i = 0; i < 8; i++) {
    const srcRingIdx = (originRingIdx + i) % 8;
    const dstRingIdx = (zhiFuTargetRingIdx + i) % 8;
    const srcPalace = LUO_SHU_RING[srcRingIdx];
    const dstPalace = LUO_SHU_RING[dstRingIdx];
    starAtPalace[dstPalace] = BASE_STAR_BY_RING_IDX[srcRingIdx];
    heavenStemAtPalace[dstPalace] = earthPlate[srcPalace];
  }

  // 6. Human Plate (Bát Môn): Trực Sử steps `hourStepInXun` palaces in 1..9 order (Yang +, Yin -)
  const zhiShiTargetRaw = isYang
    ? ((xunOriginPalaceRaw - 1 + hourStepInXun) % 9) + 1
    : ((xunOriginPalaceRaw - 1 - hourStepInXun + 27) % 9) + 1;
  const zhiShiTargetRingPalace = zhiShiTargetRaw === 5 ? 2 : zhiShiTargetRaw;
  const zhiShiTargetRingIdx = LUO_SHU_RING.indexOf(zhiShiTargetRingPalace as (typeof LUO_SHU_RING)[number]);

  const doorAtPalace: Record<number, string> = { 5: 'Trung Cung (không môn)' };
  for (let i = 0; i < 8; i++) {
    const srcRingIdx = (originRingIdx + i) % 8;
    const dstRingIdx = (zhiShiTargetRingIdx + i) % 8;
    const dstPalace = LUO_SHU_RING[dstRingIdx];
    doorAtPalace[dstPalace] = BASE_DOOR_BY_RING_IDX[srcRingIdx];
  }

  // 7. Deity Plate (Bát Thần): starts at Trực Phù target palace, clockwise for Yang, counter-clockwise for Yin
  const deityAtPalace: Record<number, string> = { 5: '—' };
  for (let i = 0; i < 8; i++) {
    const dstRingIdx = isYang
      ? (zhiFuTargetRingIdx + i) % 8
      : (zhiFuTargetRingIdx - i + 8) % 8;
    deityAtPalace[LUO_SHU_RING[dstRingIdx]] = EIGHT_DEITIES[i];
  }

  const palaces: QiMenPalaceCell[] = [];
  for (let p = 1; p <= 9; p++) {
    const meta = PALACE_META[p];
    const hs = heavenStemAtPalace[p];
    const es = earthPlate[p];
    const hasSanQi =
      hs === 'Ất' || hs === 'Bính' || hs === 'Đinh' || es === 'Ất' || es === 'Bính' || es === 'Đinh';
    palaces.push({
      palaceNumber: p,
      trigram: meta.trigram,
      direction: meta.direction,
      element: meta.element,
      earthStem: es,
      heavenStem: hs,
      star: starAtPalace[p],
      door: doorAtPalace[p],
      deity: deityAtPalace[p],
      isZhiFuPalace: p === zhiFuTargetRingPalace,
      isZhiShiPalace: p === zhiShiTargetRingPalace,
      hasSanQi,
    });
  }

  // 8. Basic verifiable patterns (Phục Ngâm / Phản Ngâm / Tam Kỳ)
  const detectedPatterns: string[] = [];
  if (zhiFuTargetRingIdx === originRingIdx) {
    detectedPatterns.push('Tinh Bàn Phục Ngâm (Cửu Tinh hồi bản cung — nên thủ tĩnh, tránh vội vàng).');
  } else if ((zhiFuTargetRingIdx + 4) % 8 === originRingIdx) {
    detectedPatterns.push('Tinh Bàn Phản Ngâm (Cửu Tinh đối xung bản cung — biến động nhanh, cần linh hoạt).');
  }
  if (zhiShiTargetRingIdx === originRingIdx) {
    detectedPatterns.push('Môn Bàn Phục Ngâm (Bát Môn hồi bản cung).');
  }
  const sanQiDoor = palaces.find(
    (c) =>
      (c.heavenStem === 'Ất' || c.heavenStem === 'Bính' || c.heavenStem === 'Đinh') &&
      (c.door === 'Khai Môn' || c.door === 'Hưu Môn' || c.door === 'Sinh Môn'),
  );
  if (sanQiDoor) {
    detectedPatterns.push(
      `Tam Kỳ (${sanQiDoor.heavenStem}) hội Cát Môn (${sanQiDoor.door}) tại cung ${sanQiDoor.trigram} (${sanQiDoor.direction}).`,
    );
  }

  return {
    ruleProfile: QIMEN_RULE_PROFILE,
    timestampLabel: `${params.day}/${params.month}/${params.year} ${String(params.hour).padStart(2, '0')}:${String(params.minute ?? 0).padStart(2, '0')}`,
    solarTerm: bazi.currentSolarTerm,
    pillars: {
      year: bazi.year.label,
      month: bazi.month.label,
      day: bazi.day.label,
      hour: bazi.hour.label,
    },
    dunType,
    yuanName,
    juNumber,
    xunShou,
    xunShouHiddenStem,
    zhiFuStar,
    zhiShiDoor,
    zhiFuPalaceNumber: zhiFuTargetRingPalace,
    zhiShiPalaceNumber: zhiShiTargetRingPalace,
    palaces,
    detectedPatterns,
    ruleIds: [
      'QM_CHAIBU_YUAN_FUTOU',
      'QM_SOLAR_TERM_JU',
      'QM_EARTH_SANQI_LIUYI',
      'QM_ZHUANPAN_HEAVEN_DOOR_DEITY',
    ],
  };
}

