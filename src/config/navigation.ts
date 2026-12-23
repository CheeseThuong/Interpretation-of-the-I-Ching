/**
 * Information Architecture & Navigation Configuration for Chu Dịch Thư Viện.
 */
import { isTarotEnabled } from './features.js';

export type TabType = 'home' | 'tuvi' | 'kinhdich' | 'chiemnghiem' | 'tienich' | 'library' | 'tarot' | 'journal';

export interface NavLinkItem {
  id: TabType;
  label: string;
  group: 'THƯ PHÒNG' | 'MỆNH LÝ' | 'CHIÊM NGHIỆM' | 'NGHIÊN CỨU' | 'HỆ THỐNG';
  badge?: string;
}

export const ALL_NAV_LINKS: NavLinkItem[] = [
  { id: 'home', label: 'Thư Phòng', group: 'THƯ PHÒNG' },
  { id: 'tuvi', label: 'Tử Vi · Bát Tự', group: 'MỆNH LÝ' },
  { id: 'kinhdich', label: 'Chu Dịch · Lục Hào', group: 'CHIÊM NGHIỆM' },
  { id: 'chiemnghiem', label: 'Mai Hoa · Kỳ Môn', group: 'CHIÊM NGHIỆM' },
  { id: 'tienich', label: 'Phong Thủy', group: 'MỆNH LÝ' },
  { id: 'tarot', label: 'Tarot', group: 'CHIÊM NGHIỆM' },
  { id: 'library', label: 'Thư Viện Cổ Thư', group: 'NGHIÊN CỨU' },
  { id: 'journal', label: 'Nhật Ký', group: 'NGHIÊN CỨU' },
];

export function getVisibleNavLinks(tarotEnabled: boolean = isTarotEnabled()): NavLinkItem[] {
  return ALL_NAV_LINKS.filter((link) => tarotEnabled || link.id !== 'tarot');
}
