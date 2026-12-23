/**
 * Canonical Bát Tự (Tứ Trụ / Tử Bình) Tables (Phase 09 — Section 19).
 */

import type { FiveElement } from '../../types/index.js';
import type { BranchName, StemName } from '../calendar/index.js';

export type TenGodName =
  | 'Tỷ Kiên'
  | 'Kiếp Tài'
  | 'Thực Thần'
  | 'Thương Quan'
  | 'Thiên Tài'
  | 'Chính Tài'
  | 'Thất Sát'
  | 'Chính Quan'
  | 'Thiên Ấn'
  | 'Chính Ấn';

export interface HiddenStemEntry {
  stem: StemName;
  stemIdx: number;
  role: 'Bản khí' | 'Trung khí' | 'Dư khí';
}

/** Tàng Can (Hidden Stems) chuẩn Tử Bình cho 12 Địa Chi (0=Tý .. 11=Hợi). */
export const HIDDEN_STEMS_BY_BRANCH: Record<BranchName, readonly HiddenStemEntry[]> = {
  Tý: [{ stem: 'Quý', stemIdx: 9, role: 'Bản khí' }],
  Sửu: [
    { stem: 'Kỷ', stemIdx: 5, role: 'Bản khí' },
    { stem: 'Quý', stemIdx: 9, role: 'Trung khí' },
    { stem: 'Tân', stemIdx: 7, role: 'Dư khí' },
  ],
  Dần: [
    { stem: 'Giáp', stemIdx: 0, role: 'Bản khí' },
    { stem: 'Bính', stemIdx: 2, role: 'Trung khí' },
    { stem: 'Mậu', stemIdx: 4, role: 'Dư khí' },
  ],
  Mão: [{ stem: 'Ất', stemIdx: 1, role: 'Bản khí' }],
  Thìn: [
    { stem: 'Mậu', stemIdx: 4, role: 'Bản khí' },
    { stem: 'Ất', stemIdx: 1, role: 'Trung khí' },
    { stem: 'Quý', stemIdx: 9, role: 'Dư khí' },
  ],
  Tỵ: [
    { stem: 'Bính', stemIdx: 2, role: 'Bản khí' },
    { stem: 'Canh', stemIdx: 6, role: 'Trung khí' },
    { stem: 'Mậu', stemIdx: 4, role: 'Dư khí' },
  ],
  Ngọ: [
    { stem: 'Đinh', stemIdx: 3, role: 'Bản khí' },
    { stem: 'Kỷ', stemIdx: 5, role: 'Trung khí' },
  ],
  Mùi: [
    { stem: 'Kỷ', stemIdx: 5, role: 'Bản khí' },
    { stem: 'Đinh', stemIdx: 3, role: 'Trung khí' },
    { stem: 'Ất', stemIdx: 1, role: 'Dư khí' },
  ],
  Thân: [
    { stem: 'Canh', stemIdx: 6, role: 'Bản khí' },
    { stem: 'Nhâm', stemIdx: 8, role: 'Trung khí' },
    { stem: 'Mậu', stemIdx: 4, role: 'Dư khí' },
  ],
  Dậu: [{ stem: 'Tân', stemIdx: 7, role: 'Bản khí' }],
  Tuất: [
    { stem: 'Mậu', stemIdx: 4, role: 'Bản khí' },
    { stem: 'Tân', stemIdx: 7, role: 'Trung khí' },
    { stem: 'Đinh', stemIdx: 3, role: 'Dư khí' },
  ],
  Hợi: [
    { stem: 'Nhâm', stemIdx: 8, role: 'Bản khí' },
    { stem: 'Giáp', stemIdx: 0, role: 'Trung khí' },
  ],
};

const ELEMENT_ORDER: readonly FiveElement[] = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'];
const STEM_ELEMENT_IDX = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4] as const;

/** Computes Ten God (Thập Thần) of `targetStemIdx` relative to Day Master (`dayStemIdx`). */
export function computeTenGod(dayStemIdx: number, targetStemIdx: number): TenGodName {
  const dmEl = STEM_ELEMENT_IDX[dayStemIdx % 10];
  const tgEl = STEM_ELEMENT_IDX[targetStemIdx % 10];
  const samePolarity = dayStemIdx % 2 === targetStemIdx % 2;
  const rel = (tgEl - dmEl + 5) % 5; // 0: same, 1: DM generates, 2: DM controls, 3: controls DM, 4: generates DM

  if (rel === 0) return samePolarity ? 'Tỷ Kiên' : 'Kiếp Tài';
  if (rel === 1) return samePolarity ? 'Thực Thần' : 'Thương Quan';
  if (rel === 2) return samePolarity ? 'Thiên Tài' : 'Chính Tài';
  if (rel === 3) return samePolarity ? 'Thất Sát' : 'Chính Quan';
  return samePolarity ? 'Thiên Ấn' : 'Chính Ấn';
}

export function getElementGenerating(el: FiveElement): FiveElement {
  const idx = ELEMENT_ORDER.indexOf(el);
  return ELEMENT_ORDER[(idx + 4) % 5];
}

export function getElementGeneratedBy(el: FiveElement): FiveElement {
  const idx = ELEMENT_ORDER.indexOf(el);
  return ELEMENT_ORDER[(idx + 1) % 5];
}

export function getElementControlling(el: FiveElement): FiveElement {
  const idx = ELEMENT_ORDER.indexOf(el);
  return ELEMENT_ORDER[(idx + 3) % 5];
}

export function getElementControlledBy(el: FiveElement): FiveElement {
  const idx = ELEMENT_ORDER.indexOf(el);
  return ELEMENT_ORDER[(idx + 2) % 5];
}

export const BRANCH_CLASH_PAIRS: ReadonlyArray<[BranchName, BranchName]> = [
  ['Tý', 'Ngọ'], ['Sửu', 'Mùi'], ['Dần', 'Thân'],
  ['Mão', 'Dậu'], ['Thìn', 'Tuất'], ['Tỵ', 'Hợi'],
];

export const BRANCH_SIX_HARMONY_PAIRS: ReadonlyArray<[BranchName, BranchName, FiveElement]> = [
  ['Tý', 'Sửu', 'Thổ'], ['Dần', 'Hợi', 'Mộc'], ['Mão', 'Tuất', 'Hỏa'],
  ['Thìn', 'Dậu', 'Kim'], ['Tỵ', 'Thân', 'Thủy'], ['Ngọ', 'Mùi', 'Hỏa'],
];

export const BRANCH_HARM_PAIRS: ReadonlyArray<[BranchName, BranchName]> = [
  ['Tý', 'Mùi'], ['Sửu', 'Ngọ'], ['Dần', 'Tỵ'],
  ['Mão', 'Thìn'], ['Thân', 'Hợi'], ['Dậu', 'Tuất'],
];

export const BRANCH_PUNISHMENT_GROUPS: ReadonlyArray<{ label: string; branches: BranchName[] }> = [
  { label: 'Tam hình vô ân (Dần–Tỵ–Thân)', branches: ['Dần', 'Tỵ', 'Thân'] },
  { label: 'Tam hình ỷ thế (Sửu–Tuất–Mùi)', branches: ['Sửu', 'Tuất', 'Mùi'] },
  { label: 'Hình vô lễ (Tý–Mão)', branches: ['Tý', 'Mão'] },
];

