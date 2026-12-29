/**
 * Shared Palace Domain Groups, Helpers & Vietnamese Anti-Boilerplate Post-Processor
 * for the 6-layer ZiWei Nam Phái Knowledge Base (`src/lib/ziwei/kb/`).
 */

import type { PalaceKey } from '../types.js';

/**
 * 6 specialized life-domain groups across all 12 palaces:
 * - `menh_phuc`: Mệnh – Phúc Đức (Bản ngã, tâm lý, tinh thần)
 * - `quan_di`: Quan Lộc – Thiên Di (Sự nghiệp, vị thế, xã hội bên ngoài)
 * - `tai_dien_huynh`: Tài Bạch – Điền Trạch – Huynh Đệ khố vị (Tiền bạc, nhà đất, tích sản)
 * - `phu_the`: Phu Thê (Tình cảm, người phối ngẫu, hôn nhân)
 * - `phu_tu_no`: Phụ Mẫu – Tử Tức – Nô Bộc (Gia đình gốc, con cái, bạn bè/đối tác)
 * - `tat_ach`: Tật Ách (Sức khỏe thể chất, hệ cơ quan, tâm lý kín đáo)
 */
export type PalaceDomainGroup =
  | 'menh_phuc'
  | 'quan_di'
  | 'tai_dien_huynh'
  | 'phu_the'
  | 'phu_tu_no'
  | 'tat_ach';

export const ALL_PALACE_DOMAIN_GROUPS: readonly PalaceDomainGroup[] = [
  'menh_phuc',
  'quan_di',
  'tai_dien_huynh',
  'phu_the',
  'phu_tu_no',
  'tat_ach',
];

export const PALACE_TO_DOMAIN_GROUP: Record<PalaceKey, PalaceDomainGroup> = {
  menh: 'menh_phuc',
  phuc_duc: 'menh_phuc',
  quan_loc: 'quan_di',
  thien_di: 'quan_di',
  tai_bach: 'tai_dien_huynh',
  dien_trach: 'tai_dien_huynh',
  huynh_de: 'tai_dien_huynh',
  phu_the: 'phu_the',
  phu_mau: 'phu_tu_no',
  tu_tuc: 'phu_tu_no',
  no_boc: 'phu_tu_no',
  tat_ach: 'tat_ach',
};

export const DOMAIN_GROUP_LABEL_VI: Record<PalaceDomainGroup, string> = {
  menh_phuc: 'Bản ngã, tâm lý & tinh thần (Mệnh – Phúc Đức)',
  quan_di: 'Sự nghiệp, vị thế & xã hội bên ngoài (Quan Lộc – Thiên Di)',
  tai_dien_huynh: 'Tiền bạc, nhà đất & tích sản (Tài Bạch – Điền Trạch – Huynh Đệ)',
  phu_the: 'Tình cảm, người phối ngẫu & hôn nhân (Phu Thê)',
  phu_tu_no: 'Gia đình gốc, con cái & đối tác (Phụ Mẫu – Tử Tức – Nô Bộc)',
  tat_ach: 'Sức khỏe thể chất, dưỡng sinh & tâm lý kín đáo (Tật Ách)',
};

export function getPalaceDomainGroup(palaceKey: PalaceKey): PalaceDomainGroup {
  return PALACE_TO_DOMAIN_GROUP[palaceKey];
}

export type SixGroupTextMap = Record<PalaceDomainGroup, string>;
