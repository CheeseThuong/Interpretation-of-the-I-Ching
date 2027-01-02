/**
 * Unified Auxiliary Stars Knowledge Base (`STAR_IN_PALACE_KB`) — 96 entries:
 * - 6 Lục Cát Tinh
 * - 6 Lục Sát Tinh
 * - 4 Tứ Hóa Tinh
 * - 12 Đất Vòng Tràng Sinh
 * - 2 Tuần – Triệt
 * - 12 Vòng Thái Tuế
 * - 13 Lộc Tồn & Vòng Bác Sĩ
 * - 41 Phụ Tinh Đặc Biệt (100% coverage of all 94 non-major stars in `STARS_REGISTRY` + Tuần + Triệt)
 */

import type { PalaceKey } from '../types.js';
import { getPalaceDomainGroup, type PalaceDomainGroup } from './domainGroups.js';
import { AUX_STARS_CORE_KB, type AuxStarCategory, type AuxStarPalaceRecord } from './auxStarsCore.js';
import { AUX_STARS_RINGS_KB } from './auxStarsRings.js';
import { AUX_STARS_SPECIAL_KB } from './auxStarsSpecial.js';
import { getSevereStarRiskRecord } from './severeRiskStarKb.js';

export type { AuxStarCategory, AuxStarPalaceRecord };

export const STAR_IN_PALACE_KB: Readonly<Record<string, AuxStarPalaceRecord>> = {
  ...AUX_STARS_CORE_KB,
  ...AUX_STARS_RINGS_KB,
  ...AUX_STARS_SPECIAL_KB,
};

/**
 * Resolves the real-life meaning of an auxiliary/ring/void star inside a specific palace `palaceKey`,
 * respecting exact `palaceOverrides` first and falling back to its specialized 6-domain-group text.
 * Also attaches candid `severeShadowAndRisk`, `activationCondition`, and `defensiveProtocol`
 * whenever the star is a malefic / hung / bại tinh.
 */
export function getAuxiliaryStarInPalaceMeaning(
  starName: string,
  palaceKey: PalaceKey,
): {
  record: AuxStarPalaceRecord | null;
  domainGroup: PalaceDomainGroup;
  meaning: string;
  severeShadowAndRisk?: string;
  activationCondition?: string;
  defensiveProtocol?: string;
} {
  const cleanName = starName.replace(/\s*\([^)]*\)/g, '').trim();
  const domainGroup = getPalaceDomainGroup(palaceKey);
  const record = STAR_IN_PALACE_KB[cleanName] ?? null;
  const severeRisk = getSevereStarRiskRecord(cleanName);
  if (!record) {
    return {
      record: null,
      domainGroup,
      meaning: '',
      severeShadowAndRisk: severeRisk?.severeShadowAndRisk,
      activationCondition: severeRisk?.activationCondition,
      defensiveProtocol: severeRisk?.defensiveProtocol,
    };
  }
  const meaning = record.palaceOverrides?.[palaceKey] ?? record.byGroup[domainGroup];
  return {
    record,
    domainGroup,
    meaning,
    severeShadowAndRisk: severeRisk?.severeShadowAndRisk,
    activationCondition: severeRisk?.activationCondition,
    defensiveProtocol: severeRisk?.defensiveProtocol,
  };
}

import { getChangShengPalaceMatrixEntry } from './changShengPalaceMatrix.js';

/**
 * Resolves the palace-specific meaning of a Vòng Tràng Sinh stage from the bespoke 144-cell matrix
 * (e.g. `Suy` at `dien_trach` speaks strictly about house/property maintenance, `Mộc Dục` at `tat_ach`
 * speaks strictly about skin/allergies/endocrine sensitivity).
 */
export function getTrangSinhInPalaceMeaning(stageName: string, palaceKey: PalaceKey): string {
  const cell = getChangShengPalaceMatrixEntry(stageName, palaceKey);
  if (cell?.detailedMeaning) return cell.detailedMeaning;
  const res = getAuxiliaryStarInPalaceMeaning(stageName, palaceKey);
  return res.meaning;
}

export function getAuxiliaryKbCoverageCount(): number {
  return Object.keys(STAR_IN_PALACE_KB).length;
}
