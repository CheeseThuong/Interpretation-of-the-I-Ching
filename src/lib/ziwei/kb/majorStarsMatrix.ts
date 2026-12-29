/**
 * Layer 1 Unified API: Complete 14 Major Stars × 12 Palaces (168 entries) + 12-Palace VCD Matrix (48 variants).
 */

import type { PalaceKey, StarBrightness } from '../types.js';
import {
  MAJOR_STARS_PART1,
  type MajorStarPalaceEntry,
  type TwelvePalaceMajorMap,
} from './majorStarsPart1.js';
import {
  MAJOR_STARS_PART2,
  VCD_IN_PALACE_KB,
  type VcdPalaceVariants,
} from './majorStarsPart2.js';

export type { MajorStarPalaceEntry, TwelvePalaceMajorMap, VcdPalaceVariants };
export { VCD_IN_PALACE_KB };

export const MAJOR_STAR_IN_PALACE_KB: Readonly<Record<string, TwelvePalaceMajorMap>> = {
  ...MAJOR_STARS_PART1,
  ...MAJOR_STARS_PART2,
};

export const FOURTEEN_MAJOR_STAR_NAMES: readonly string[] = Object.keys(MAJOR_STAR_IN_PALACE_KB);

/**
 * Returns the complete, domain-locked, brightness-adapted Vietnamese interpretation
 * of Major Star `starName` inside palace `palaceKey`.
 */
export function getMajorStarInPalaceInterpretation(
  starName: string,
  palaceKey: PalaceKey,
  brightness: StarBrightness,
): {
  coreInPalace: string;
  brightnessNuance: string;
  watchout: string;
  fullText: string;
} | null {
  const starMap = MAJOR_STAR_IN_PALACE_KB[starName];
  if (!starMap) return null;
  const entry = starMap[palaceKey];
  if (!entry) return null;

  const isBright = brightness === 'M' || brightness === 'V' || brightness === 'Đ';
  const brightnessNuance = isBright ? entry.brightNuance : entry.dimNuance;
  const fullText = `${entry.coreInPalace} ${brightnessNuance}`;
  return {
    coreInPalace: entry.coreInPalace,
    brightnessNuance,
    watchout: entry.watchout,
    fullText,
  };
}

/**
 * Resolves the exact Vô Chính Diệu interpretation for palace `palaceKey`.
 */
export function getVcdInPalaceInterpretation(params: {
  palaceKey: PalaceKey;
  hasTuanOrTriet: boolean;
  hasBrightNhatNguyet: boolean;
  hasSoloMalefic: boolean;
}): { variantKey: keyof VcdPalaceVariants; text: string } {
  const record = VCD_IN_PALACE_KB[params.palaceKey];
  if (params.hasBrightNhatNguyet) {
    return { variantKey: 'withBrightNhatNguyet', text: record.withBrightNhatNguyet };
  }
  if (params.hasTuanOrTriet) {
    return { variantKey: 'withTuanTriet', text: record.withTuanTriet };
  }
  if (params.hasSoloMalefic) {
    return { variantKey: 'withSoloMalefic', text: record.withSoloMalefic };
  }
  return { variantKey: 'plainBorrowed', text: record.plainBorrowed };
}
