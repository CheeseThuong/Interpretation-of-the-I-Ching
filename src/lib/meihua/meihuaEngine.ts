/**
 * Mai Hoa Dịch Số (梅花易數 — Thiệu Khang Tiết) Deterministic Calculation Engine (Phase R9 / P10-01).
 *
 * Supports:
 * - Khởi quẻ theo thời gian (Niên–Nguyệt–Nhật–Thời Âm lịch)
 * - Khởi quẻ theo con số (2 hoặc 3 con số)
 * - Quẻ Chủ, Quẻ Hỗ (Nuclear), Quẻ Biến, Hào Động (1..6)
 * - Thể – Dụng & Ngũ Hành Sinh Khắc + Vượng Suy theo Mùa (Nguyệt lệnh)
 * - Phương vị Hậu Thiên Bát Quái & ghi nhận Ngoại Ứng
 */

import { HEXAGRAMS } from '../../data/hexagrams.js';
import { getHexagramFull } from '../../data/hexagramsFull.js';
import type { FiveElement } from '../../types/index.js';
import {
  BRANCHES,
  computeZiWeiPillars,
  hourToBranchIndex,
  solarToLunar,
} from '../calendar/index.js';

export interface TrigramMeta {
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  name: string;
  symbol: string;
  /** Bottom-to-top 3-bit string matching src/data/hexagrams.ts */
  bits: string;
  element: FiveElement;
  directionHauThien: string;
  nature: string;
}

export const TIEN_THIEN_TRIGRAMS: readonly TrigramMeta[] = [
  { number: 1, name: 'Càn', symbol: '☰', bits: '111', element: 'Kim', directionHauThien: 'Tây Bắc', nature: 'Trời · Cương kiện' },
  { number: 2, name: 'Đoài', symbol: '☱', bits: '110', element: 'Kim', directionHauThien: 'Tây', nature: 'Đầm · Hòa duyệt' },
  { number: 3, name: 'Ly', symbol: '☲', bits: '101', element: 'Hỏa', directionHauThien: 'Nam', nature: 'Lửa · Quang minh' },
  { number: 4, name: 'Chấn', symbol: '☳', bits: '100', element: 'Mộc', directionHauThien: 'Đông', nature: 'Sấm · Khởi động' },
  { number: 5, name: 'Tốn', symbol: '☴', bits: '011', element: 'Mộc', directionHauThien: 'Đông Nam', nature: 'Gió · Thẩm thấu' },
  { number: 6, name: 'Khảm', symbol: '☵', bits: '010', element: 'Thủy', directionHauThien: 'Bắc', nature: 'Nước · Hiểm sâu' },
  { number: 7, name: 'Cấn', symbol: '☶', bits: '001', element: 'Thổ', directionHauThien: 'Đông Bắc', nature: 'Núi · Đình chỉ' },
  { number: 8, name: 'Khôn', symbol: '☷', bits: '000', element: 'Thổ', directionHauThien: 'Tây Nam', nature: 'Đất · Nhu thuận' },
] as const;

export type MeiHuaCastMethod = 'time' | 'numbers' | 'manual';

export interface MeiHuaInput {
  method: MeiHuaCastMethod;
  question: string;
  /** Optional topic for contextual interpretation */
  topic?: string;
  /** Solar date/time used for time-method or seasonal evaluation */
  year: number;
  month: number;
  day: number;
  hour: number;
  minute?: number;
  /** Required when method === 'numbers' */
  num1?: number;
  num2?: number;
  num3?: number;
  /** Optional text seed or direct trigram/moving selection when method === 'manual' */
  textSeed?: string;
  manualUpperTrigram?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  manualLowerTrigram?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  manualMovingLine?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Optional Ngoại Ứng (external omen observed) */
  ngoaiUng?: string;
}

export interface HexagramRefSummary {
  no: number;
  name: string;
  chineseName: string;
  symbol: string;
  upper: TrigramMeta;
  lower: TrigramMeta;
  judgment: string;
  image: string;
}

export interface MeiHuaResult {
  engineVersion: string;
  ruleProfile: string;
  method: MeiHuaCastMethod;
  question: string;
  calendarContext: {
    solarLabel: string;
    lunarLabel: string;
    yearBranch: string;
    hourBranch: string;
    seasonElement: FiveElement;
    seasonLabel: string;
  };
  numbersUsed: {
    upperSeed: number;
    lowerSeed: number;
    movingSeed: number;
  };
  movingLine: number; // 1..6 (bottom to top)
  primary: HexagramRefSummary;
  nuclear: HexagramRefSummary;
  changed: HexagramRefSummary;
  theDung: {
    thePosition: 'upper' | 'lower';
    dungPosition: 'upper' | 'lower';
    theTrigram: TrigramMeta;
    dungTrigram: TrigramMeta;
    changedDungTrigram: TrigramMeta;
    primaryRelation: string;
    changedRelation: string;
    theSeasonalStrength: 'Vượng' | 'Tướng' | 'Hưu' | 'Tù' | 'Tử';
    qualitativeAssessment: string;
  };
  ngoaiUngNote?: string;
  ruleIds: string[];
}

function trigramFromNumber(n: number): TrigramMeta {
  const mod = (((Math.abs(Math.floor(n)) - 1) % 8) + 8) % 8;
  return TIEN_THIEN_TRIGRAMS[mod];
}

function trigramFromBits(bits: string): TrigramMeta {
  return TIEN_THIEN_TRIGRAMS.find((t) => t.bits === bits) ?? TIEN_THIEN_TRIGRAMS[0];
}

function lookupHexagram(upper: TrigramMeta, lower: TrigramMeta): HexagramRefSummary {
  const base = HEXAGRAMS.find((h) => h.upper === upper.bits && h.lower === lower.bits) ?? HEXAGRAMS[0];
  const full = getHexagramFull(base.no);
  return {
    no: base.no,
    name: base.name,
    chineseName: full?.chineseName ?? base.name,
    symbol: full?.symbol ?? `${upper.symbol}${lower.symbol}`,
    upper,
    lower,
    judgment: full?.judgment ?? '',
    image: full?.image ?? '',
  };
}

const GENERATES: Record<FiveElement, FiveElement> = {
  Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim', Kim: 'Thủy', Thủy: 'Mộc',
};
const CONTROLS: Record<FiveElement, FiveElement> = {
  Mộc: 'Thổ', Thổ: 'Thủy', Thủy: 'Hỏa', Hỏa: 'Kim', Kim: 'Mộc',
};

function describeTheDungRelation(theEl: FiveElement, dungEl: FiveElement): {
  label: string;
  polarity: 'favorable' | 'neutral' | 'challenging';
} {
  if (theEl === dungEl) {
    return { label: `Tỷ Hòa (${dungEl} đồng hành ${theEl}): thuận lợi, dễ hợp tác và đồng điệu.`, polarity: 'favorable' };
  }
  if (GENERATES[dungEl] === theEl) {
    return { label: `Dụng sinh Thể (${dungEl} sinh ${theEl}): hoàn cảnh trợ lực, ít tốn công vẫn có thành quả.`, polarity: 'favorable' };
  }
  if (CONTROLS[theEl] === dungEl) {
    return { label: `Thể khắc Dụng (${theEl} khắc ${dungEl}): chủ động kiểm soát được việc nhưng cần nỗ lực bền bỉ.`, polarity: 'neutral' };
  }
  if (GENERATES[theEl] === dungEl) {
    return { label: `Thể sinh Dụng (${theEl} sinh ${dungEl}): dễ tiêu hao sức lực/nguồn lực, cần cân nhắc chi phí cơ hội.`, polarity: 'challenging' };
  }
  return { label: `Dụng khắc Thể (${dungEl} khắc ${theEl}): gặp lực cản hoặc áp lực từ bối cảnh, nên thận trọng thủ thế.`, polarity: 'challenging' };
}

function getSeasonByLunarMonth(lunarMonth: number): { element: FiveElement; label: string } {
  if (lunarMonth === 1 || lunarMonth === 2) return { element: 'Mộc', label: 'Mùa Xuân (Mộc vượng)' };
  if (lunarMonth === 4 || lunarMonth === 5) return { element: 'Hỏa', label: 'Mùa Hạ (Hỏa vượng)' };
  if (lunarMonth === 7 || lunarMonth === 8) return { element: 'Kim', label: 'Mùa Thu (Kim vượng)' };
  if (lunarMonth === 10 || lunarMonth === 11) return { element: 'Thủy', label: 'Mùa Đông (Thủy vượng)' };
  return { element: 'Thổ', label: 'Tứ Quý giao mùa (Thổ vượng)' };
}

function evaluateSeasonalStrength(el: FiveElement, seasonEl: FiveElement): 'Vượng' | 'Tướng' | 'Hưu' | 'Tù' | 'Tử' {
  if (el === seasonEl) return 'Vượng';
  if (GENERATES[seasonEl] === el) return 'Tướng';
  if (GENERATES[el] === seasonEl) return 'Hưu';
  if (CONTROLS[el] === seasonEl) return 'Tù';
  return 'Tử';
}

export function castMeiHua(input: MeiHuaInput): MeiHuaResult {
  const lunar = solarToLunar(input.day, input.month, input.year);
  const pillars = computeZiWeiPillars({
    lunarYear: lunar.year,
    lunarMonth: lunar.month,
    solarJdn: lunar.jdn,
    hour: input.hour,
  });
  const yearNum = pillars.year.branchIdx + 1; // Tý=1 .. Hợi=12
  const hourNum = hourToBranchIndex(input.hour) + 1;

  let upperSeed: number;
  let lowerSeed: number;
  let movingSeed: number;

  if (input.method === 'manual') {
    const cleanText = (input.textSeed || '').trim();
    if (input.manualUpperTrigram && input.manualLowerTrigram && input.manualMovingLine) {
      upperSeed = input.manualUpperTrigram;
      lowerSeed = input.manualLowerTrigram;
      movingSeed = input.manualMovingLine;
    } else if (cleanText.length > 0) {
      const words = cleanText.split(/\s+/).filter(Boolean);
      const mid = Math.max(1, Math.floor(words.length / 2));
      const firstHalf = words.slice(0, mid).join('');
      const secondHalf = words.slice(mid).join('') || firstHalf;
      upperSeed = Math.max(1, firstHalf.length);
      lowerSeed = Math.max(1, secondHalf.length);
      movingSeed = upperSeed + lowerSeed + hourNum;
    } else {
      upperSeed = input.manualUpperTrigram ?? 1;
      lowerSeed = input.manualLowerTrigram ?? 8;
      movingSeed = input.manualMovingLine ?? 1;
    }
  } else if (input.method === 'numbers') {
    const n1 = Math.max(1, Math.floor(input.num1 ?? 1));
    const n2 = Math.max(1, Math.floor(input.num2 ?? 1));
    const n3 = input.num3 !== undefined ? Math.max(1, Math.floor(input.num3)) : hourNum;
    upperSeed = n1;
    lowerSeed = n2;
    movingSeed = n1 + n2 + n3;
  } else {
    upperSeed = yearNum + lunar.month + lunar.day;
    lowerSeed = upperSeed + hourNum;
    movingSeed = lowerSeed;
  }

  const upperTrigram = trigramFromNumber(upperSeed);
  const lowerTrigram = trigramFromNumber(lowerSeed);
  const movingLine = (((movingSeed - 1) % 6) + 6) % 6 + 1; // 1..6

  const primary = lookupHexagram(upperTrigram, lowerTrigram);

  // 6-bit array bottom-to-top: [line1, line2, line3, line4, line5, line6]
  const bits = `${lowerTrigram.bits}${upperTrigram.bits}`.split('');

  // Quẻ Hỗ (Nuclear): lower = lines 2-3-4 (idx 1,2,3), upper = lines 3-4-5 (idx 2,3,4)
  const nucLower = trigramFromBits(`${bits[1]}${bits[2]}${bits[3]}`);
  const nucUpper = trigramFromBits(`${bits[2]}${bits[3]}${bits[4]}`);
  const nuclear = lookupHexagram(nucUpper, nucLower);

  // Quẻ Biến: flip movingLine (1-based)
  const changedBits = [...bits];
  changedBits[movingLine - 1] = changedBits[movingLine - 1] === '1' ? '0' : '1';
  const chLower = trigramFromBits(changedBits.slice(0, 3).join(''));
  const chUpper = trigramFromBits(changedBits.slice(3, 6).join(''));
  const changed = lookupHexagram(chUpper, chLower);

  // Thể – Dụng: movingLine in 1..3 -> upper is Thể, lower is Dụng; movingLine in 4..6 -> lower is Thể, upper is Dụng
  const isLowerMoving = movingLine <= 3;
  const thePosition: 'upper' | 'lower' = isLowerMoving ? 'upper' : 'lower';
  const dungPosition: 'upper' | 'lower' = isLowerMoving ? 'lower' : 'upper';
  const theTrigram = isLowerMoving ? upperTrigram : lowerTrigram;
  const dungTrigram = isLowerMoving ? lowerTrigram : upperTrigram;
  const changedDungTrigram = isLowerMoving ? chLower : chUpper;

  const season = getSeasonByLunarMonth(lunar.month);
  const theSeasonalStrength = evaluateSeasonalStrength(theTrigram.element, season.element);
  const primaryRel = describeTheDungRelation(theTrigram.element, dungTrigram.element);
  const changedRel = describeTheDungRelation(theTrigram.element, changedDungTrigram.element);

  return {
    engineVersion: '1.0.0-meihua',
    ruleProfile: 'Thiệu Khang Tiết · Tiên Thiên Bát Quái Số & Thể Dụng',
    method: input.method,
    question: input.question.trim() || 'Chiêm nghiệm Mai Hoa Dịch Số',
    calendarContext: {
      solarLabel: `${input.day}/${input.month}/${input.year} ${String(input.hour).padStart(2, '0')}:${String(input.minute ?? 0).padStart(2, '0')}`,
      lunarLabel: `${lunar.day}/${lunar.month}${lunar.isLeap ? ' nhuận' : ''}/${lunar.year} ÂL`,
      yearBranch: BRANCHES[pillars.year.branchIdx],
      hourBranch: BRANCHES[pillars.hour.branchIdx],
      seasonElement: season.element,
      seasonLabel: season.label,
    },
    numbersUsed: { upperSeed, lowerSeed, movingSeed },
    movingLine,
    primary,
    nuclear,
    changed,
    theDung: {
      thePosition,
      dungPosition,
      theTrigram,
      dungTrigram,
      changedDungTrigram,
      primaryRelation: primaryRel.label,
      changedRelation: changedRel.label,
      theSeasonalStrength,
      qualitativeAssessment: `Quẻ Thể (${theTrigram.name} – ${theTrigram.element}) ở trạng thái ${theSeasonalStrength} trong ${season.label}. Khởi đầu (Quẻ Chủ): ${primaryRel.label} Diễn tiến (Quẻ Biến): ${changedRel.label}`,
    },
    ngoaiUngNote: input.ngoaiUng?.trim() || undefined,
    ruleIds: [
      input.method === 'time' ? 'MH_TIME_CAST_NIEN_NGUYET_NHAT_THOI' : 'MH_NUMBER_CAST',
      'MH_NUCLEAR_HEXAGRAM',
      'MH_THE_DUNG_NGU_HANH',
      'MH_SEASONAL_STRENGTH',
    ],
  };
}

