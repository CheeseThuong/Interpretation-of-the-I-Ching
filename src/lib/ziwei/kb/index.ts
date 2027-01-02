/**
 * Unified 6-Layer ZiWei Nam Phái Knowledge Base (`src/lib/ziwei/kb/index.ts`).
 *
 * Layer 1: 14 Major Stars × 12 Palaces (168 entries) + 12 Palaces × 4 VCD states (48 entries)
 * Layer 2: 96 Auxiliary Stars (Lục Cát, Lục Sát, Tứ Hóa, Vòng Thái Tuế, Vòng Lộc Tồn–Bác Sĩ,
 *          Vòng Tràng Sinh 12 đất, Tuần–Triệt, 41 special phụ tinh) × 6 Domain Groups
 * Layer 3: 45 Classical Formations & Combinations with strict scope isolation (`detectPalaceFormations`)
 * Layer 4: 12×12 Phi Tinh Tứ Hóa + Tự Hóa + Multi-Arrow natural causal narratives
 * Layer 5: 23 Annual Stars + 18 Song Tinh pairs × 6 Domain Groups
 */

export * from './domainGroups.js';
export * from './majorStarsMatrix.js';
export * from './auxiliaryStarsKb.js';
export * from './formationsLibrary.js';
export * from './flyingStarsKb.js';
export * from './annualAndDoubleStarsKb.js';
export * from './changShengPalaceMatrix.js';
export * from './foundationDictionaries.js';
export * from './severeRiskStarKb.js';

import { MAJOR_STAR_IN_PALACE_KB, VCD_IN_PALACE_KB } from './majorStarsMatrix.js';
import { STAR_IN_PALACE_KB } from './auxiliaryStarsKb.js';
import { CLASSICAL_FORMATIONS_CATALOG } from './formationsLibrary.js';
import { ANNUAL_STARS_KB, DOUBLE_STARS_KB } from './annualAndDoubleStarsKb.js';
import { getChangShengMatrixCoverageCount } from './changShengPalaceMatrix.js';

export interface ZiWeiKbCoverageStats {
  majorStarPalaceEntries: number;
  vcdStateEntries: number;
  auxiliaryStarEntries: number;
  auxiliaryStarDomainCells: number;
  classicalFormations: number;
  annualStarEntries: number;
  doubleStarPairs: number;
  phiTinhMatrixPairs: number;
  changShengPalaceCells: number;
}

export function getZiWeiKbCoverageStats(): ZiWeiKbCoverageStats {
  let majorStarPalaceEntries = 0;
  for (const starMap of Object.values(MAJOR_STAR_IN_PALACE_KB)) {
    majorStarPalaceEntries += Object.keys(starMap).length;
  }
  const vcdStateEntries = Object.keys(VCD_IN_PALACE_KB).length * 4;
  const auxiliaryStarEntries = Object.keys(STAR_IN_PALACE_KB).length;
  return {
    majorStarPalaceEntries,
    vcdStateEntries,
    auxiliaryStarEntries,
    auxiliaryStarDomainCells: auxiliaryStarEntries * 6,
    classicalFormations: CLASSICAL_FORMATIONS_CATALOG.length,
    annualStarEntries: Object.keys(ANNUAL_STARS_KB).length,
    doubleStarPairs: Object.keys(DOUBLE_STARS_KB).length,
    phiTinhMatrixPairs: 12 * 12 * 4,
    changShengPalaceCells: getChangShengMatrixCoverageCount(),
  };
}
