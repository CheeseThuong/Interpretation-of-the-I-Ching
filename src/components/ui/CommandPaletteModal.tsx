import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Compass,
  Keyboard,
  LayoutGrid,
  MessageSquare,
  Search,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { PalaceKey, ZiWeiChart } from '@/lib/ziwei';
import type { StoredProfileRecord } from '@/lib/storage/deviceCache';
import { cn } from '@/lib/utils';

export interface CommandPaletteAction {
  id: string;
  group: 'Cung Lá Số' | 'Thời Gian & Lớp Hiển Thị' | 'Hồ Sơ Đã Lưu' | 'Chuyển Phân Hệ';
  label: string;
  hint?: string;
  shortcut?: string;
  keywords?: string;
  onSelect: () => void;
}

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  chart?: ZiWeiChart | null;
  profiles?: StoredProfileRecord[];
  activeProfileId?: string | null;
  onSelectPalace?: (key: PalaceKey) => void;
  onChangeTargetYear?: (year: number) => void;
  onPrevYear?: () => void;
  onNextYear?: () => void;
  onToday?: () => void;
  onOpenScorePanel?: () => void;
  onFocusChat?: () => void;
  onSelectProfile?: (profile: StoredProfileRecord) => void;
  onNavigateAppPage?: (target: 'tuvi' | 'fengshui' | 'battrach' | 'haircut' | 'kinhdich' | 'library') => void;
}

function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  chart,
  profiles = [],
  activeProfileId,
  onSelectPalace,
  onChangeTargetYear,
  onPrevYear,
  onNextYear,
  onToday,
  onOpenScorePanel,
  onFocusChat,
  onSelectProfile,
  onNavigateAppPage,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const actions = useMemo<CommandPaletteAction[]>(() => {
    const items: CommandPaletteAction[] = [];

    // Direct jump to typed year (e.g. "2029", "2035")
    const trimmed = query.trim();
    const typedYearMatch = trimmed.match(/^(19\d{2}|20\d{2}|2100)$/);
    if (typedYearMatch && onChangeTargetYear) {
      const yr = Number(typedYearMatch[1]);
      items.push({
        id: `jump-year-${yr}`,
        group: 'Thời Gian & Lớp Hiển Thị',
        label: `Chuyển nhanh sang năm xem hạn ${yr}`,
        hint: 'Tính lại Đại Vận, Lưu Niên, Tiểu Vận & Lưu Nguyệt',
        onSelect: () => {
          onChangeTargetYear(yr);
          onClose();
        },
      });
    }

    // 1. 12 Palaces
    if (chart && onSelectPalace) {
      chart.palaces.forEach((p, idx) => {
        const keyHint = idx < 9 ? String(idx + 1) : idx === 9 ? '0' : idx === 10 ? '-' : '=';
        items.push({
          id: `palace-${p.palaceKey}`,
          group: 'Cung Lá Số',
          label: `Cung ${p.palaceName} (${p.stem} ${p.branch})`,
          hint: `${p.layeredMeta.zodiacAnimal} · ĐV ${p.layeredMeta.majorPeriodRange} · ${p.layeredMeta.changShengStage.name}`,
          shortcut: keyHint,
          keywords: `${p.palaceName} ${p.stem} ${p.branch} ${p.layeredMeta.zodiacAnimal} ${p.layeredMeta.annualPalaceName}`,
          onSelect: () => {
            onSelectPalace(p.palaceKey);
            onClose();
          },
        });
      });
    }

    // 2. Time & Workspace Actions
    if (onToday) {
      items.push({
        id: 'time-today',
        group: 'Thời Gian & Lớp Hiển Thị',
        label: 'Quay về Năm & Tháng hiện tại',
        hint: 'Đồng bộ theo múi giờ Việt Nam',
        shortcut: 'T',
        keywords: 'hom nay nam hien tai reset today',
        onSelect: () => {
          onToday();
          onClose();
        },
      });
    }
    if (onPrevYear) {
      items.push({
        id: 'time-prev-year',
        group: 'Thời Gian & Lớp Hiển Thị',
        label: 'Lùi 1 Năm xem hạn',
        shortcut: '[',
        keywords: 'lui nam truoc prev year',
        onSelect: () => {
          onPrevYear();
          onClose();
        },
      });
    }
    if (onNextYear) {
      items.push({
        id: 'time-next-year',
        group: 'Thời Gian & Lớp Hiển Thị',
        label: 'Tiến 1 Năm xem hạn',
        shortcut: ']',
        keywords: 'tien nam sau next year',
        onSelect: () => {
          onNextYear();
          onClose();
        },
      });
    }
    if (onOpenScorePanel) {
      items.push({
        id: 'workspace-scores',
        group: 'Thời Gian & Lớp Hiển Thị',
        label: 'Mở Bảng Chấm Điểm Lá Số & 12 Cung',
        hint: 'Biểu đồ 5 trụ cột + Xếp hạng cung đẹp/cần lưu tâm',
        shortcut: 'S',
        keywords: 'cham diem xep hang cung dep xau radar',
        onSelect: () => {
          onOpenScorePanel();
          onClose();
        },
      });
    }
    if (onFocusChat) {
      items.push({
        id: 'workspace-chat',
        group: 'Thời Gian & Lớp Hiển Thị',
        label: 'Đặt câu hỏi trong Hỏi Đáp Lá Số',
        hint: 'Mở Cố vấn Tử Vi và đặt con trỏ vào ô nhập',
        shortcut: '/',
        keywords: 'hoi dap co van tu vi chat cau hoi',
        onSelect: () => {
          onClose();
          onFocusChat();
        },
      });
    }

    // 3. Saved Profiles
    if (onSelectProfile && profiles.length > 0) {
      for (const prof of profiles) {
        items.push({
          id: `profile-${prof.id}`,
          group: 'Hồ Sơ Đã Lưu',
          label: prof.label,
          hint: prof.id === activeProfileId ? 'Đang mở' : prof.summary?.canChiYear ?? 'Chuyển hồ sơ',
          keywords: `${prof.label} ${prof.summary?.canChiYear ?? ''} ${prof.summary?.banMenh ?? ''}`,
          onSelect: () => {
            onSelectProfile(prof);
            onClose();
          },
        });
      }
    }

    // 4. App Pages
    if (onNavigateAppPage) {
      const pages: Array<{
        id: 'tuvi' | 'fengshui' | 'battrach' | 'haircut' | 'kinhdich' | 'library';
        label: string;
        hint: string;
        keywords: string;
      }> = [
        {
          id: 'tuvi',
          label: 'Trang Tử Vi 12 Cung',
          hint: 'Lập lá số, chấm điểm & luận giải đa niên',
          keywords: 'tu vi la so 12 cung',
        },
        {
          id: 'fengshui',
          label: 'Phong Thủy Đa Niên & Hợp Tuổi',
          hint: 'Phi Tinh Cửu Cung, Hà Đồ chung cư, hạn làm nhà & hợp lá số',
          keywords: 'phong thuy phi tinh ha do tam tai kim lau hoang oc hop tuoi',
        },
        {
          id: 'battrach',
          label: 'La Bàn Bát Trạch & Chấm Điểm Hướng Nhà',
          hint: 'Cung Phi, 4 hướng cát/hung & hóa giải hướng nhà',
          keywords: 'la ban bat trach huong nha hoa giai',
        },
        {
          id: 'haircut',
          label: 'Lịch Ngày Đẹp & Cắt Tóc',
          hint: 'Xem ngày tốt cắt tóc & lịch Trạch Nhật',
          keywords: 'lich ngay dep cat toc trach nhat',
        },
        {
          id: 'kinhdich',
          label: 'Gieo Quẻ Kinh Dịch',
          hint: 'Chu Dịch 64 Quẻ & luận biến hào',
          keywords: 'kinh dich chu dich gieo que 64 que',
        },
        {
          id: 'library',
          label: 'Thư Viện Cổ Thư',
          hint: 'Tra cứu tri thức Tử Vi & Dịch học',
          keywords: 'thu vien co thu tra cuu',
        },
      ];
      for (const pg of pages) {
        items.push({
          id: `nav-${pg.id}`,
          group: 'Chuyển Phân Hệ',
          label: pg.label,
          hint: pg.hint,
          keywords: pg.keywords,
          onSelect: () => {
            onNavigateAppPage(pg.id);
            onClose();
          },
        });
      }
    }

    return items;
  }, [
    query,
    chart,
    profiles,
    activeProfileId,
    onSelectPalace,
    onChangeTargetYear,
    onPrevYear,
    onNextYear,
    onToday,
    onOpenScorePanel,
    onFocusChat,
    onSelectProfile,
    onNavigateAppPage,
    onClose,
  ]);

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    if (!q) return actions;
    return actions.filter((a) => {
      const hay = normalizeSearch(`${a.label} ${a.hint ?? ''} ${a.keywords ?? ''} ${a.group}`);
      return hay.includes(q);
    });
  }, [actions, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const groups: CommandPaletteAction['group'][] = [
    'Thời Gian & Lớp Hiển Thị',
    'Cung Lá Số',
    'Hồ Sơ Đã Lưu',
    'Chuyển Phân Hệ',
  ];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filtered[activeIndex];
      if (target) target.onSelect();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bảng lệnh nhanh"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-3 pt-16 backdrop-blur-xs sm:pt-24"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border-gold bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 border-b border-border bg-card-soft/75 px-3.5 py-3">
          <Search className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm cung (Mệnh, Tài Bạch...), gõ năm (2029), đổi hồ sơ hoặc chuyển trang..."
            aria-label="Tìm lệnh nhanh"
            className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng lệnh nhanh"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-card hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 text-xs">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              Không tìm thấy mục khớp với “{query}”. Bạn có thể gõ tên cung hoặc một năm cụ thể (VD: 2030).
            </div>
          ) : (
            groups.map((grp) => {
              const groupItems = filtered.filter((it) => it.group === grp);
              if (groupItems.length === 0) return null;
              return (
                <div key={grp} className="mb-2 last:mb-0">
                  <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-gold-soft uppercase">
                    {grp}
                  </div>
                  <div className="space-y-0.5">
                    {groupItems.map((item) => {
                      const flatIdx = filtered.indexOf(item);
                      const isActive = flatIdx === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(flatIdx)}
                          onClick={item.onSelect}
                          className={cn(
                            'flex min-h-[40px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors',
                            isActive
                              ? 'bg-primary text-primary-foreground'
                              : 'text-foreground hover:bg-accent/60',
                          )}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{item.label}</div>
                            {item.hint && (
                              <div
                                className={cn(
                                  'truncate text-[11px]',
                                  isActive ? 'text-primary-foreground/80' : 'text-muted-foreground',
                                )}
                              >
                                {item.hint}
                              </div>
                            )}
                          </div>
                          {item.shortcut && (
                            <kbd
                              className={cn(
                                'shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                                isActive
                                  ? 'border-primary-foreground/40 bg-primary-foreground/15 text-primary-foreground'
                                  : 'border-border bg-card-soft text-muted-foreground',
                              )}
                            >
                              {item.shortcut}
                            </kbd>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card-soft/60 px-3.5 py-2 text-[11px] text-muted-foreground">
          <span>↑↓ di chuyển · Enter chọn · Esc đóng</span>
          <span>Mẹo: Nhấn ? để xem toàn bộ phím tắt</span>
        </div>
      </div>
    </div>
  );
};

interface KeyboardShortcutsHelpModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS: ReadonlyArray<{
  title: string;
  icon: React.FC<{ className?: string }>;
  items: ReadonlyArray<{ keys: string; desc: string }>;
}> = [
  {
    title: 'Bảng Lệnh & Tra Cứu Nhanh',
    icon: Sparkles,
    items: [
      { keys: 'Ctrl + K / ⌘K', desc: 'Mở Bảng Lệnh Nhanh (nhảy cung, đổi năm, chuyển trang)' },
      { keys: '/', desc: 'Đặt con trỏ vào ô Hỏi Đáp Lá Số' },
      { keys: 'S', desc: 'Mở nhanh Bảng Chấm Điểm Lá Số & 12 Cung' },
      { keys: '?', desc: 'Mở / đóng bảng tra cứu Phím tắt' },
      { keys: 'Esc', desc: 'Đóng hộp thoại hoặc Bảng Lệnh đang mở' },
    ],
  },
  {
    title: 'Điều Khiển Thời Gian Đa Niên',
    icon: Calendar,
    items: [
      { keys: '[  /  ]', desc: 'Lùi / tiến 1 Năm xem hạn (hoặc Alt + ← / →)' },
      { keys: 'Shift + [  /  ]', desc: 'Lùi / tiến 1 Tháng Âm lịch xem hạn' },
      { keys: 'T', desc: 'Quay ngay về Năm & Tháng hiện tại' },
    ],
  },
  {
    title: 'Điều Hướng 12 Cung Trên Lá Số',
    icon: LayoutGrid,
    items: [
      { keys: '← ↑ → ↓', desc: 'Di chuyển focus quanh vòng 12 cung' },
      { keys: '1–9, 0, -, =', desc: 'Nhảy trực tiếp tới từng cung trong 12 cung' },
    ],
  },
  {
    title: 'Bật / Tắt Nhanh 5 Lớp Vận Hạn',
    icon: Compass,
    items: [
      { keys: 'D', desc: 'Bật / tắt lớp Đại Vận (ĐV.)' },
      { keys: 'N', desc: 'Bật / tắt lớp Lưu Niên (LN.)' },
      { keys: 'V', desc: 'Bật / tắt lớp Tiểu Vận (TV.)' },
      { keys: 'M', desc: 'Bật / tắt lớp Lưu Nguyệt (LNg.)' },
      { keys: 'P', desc: 'Bật / tắt lớp Phi Hóa 4 chiều trên ô cung' },
    ],
  },
];

export const KeyboardShortcutsHelpModal: React.FC<KeyboardShortcutsHelpModalProps> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Danh sách phím tắt"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-3 py-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border-gold bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border bg-card-soft/75 px-4 py-3">
          <div className="inline-flex items-center gap-2 font-heading text-base font-bold text-foreground">
            <Keyboard className="size-4 text-primary" />
            Danh Sách Phím Tắt Toàn Cục
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng phím tắt"
            className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-card hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="grid max-h-[72vh] grid-cols-1 gap-3 overflow-y-auto p-4 text-xs sm:grid-cols-2">
          {SHORTCUT_GROUPS.map(({ title, icon: Icon, items }) => (
            <div key={title} className="rounded-xl border border-border bg-card-soft/45 p-3 space-y-2">
              <div className="inline-flex items-center gap-1.5 font-semibold text-gold-soft">
                <Icon className="size-3.5 text-primary" />
                {title}
              </div>
              <div className="space-y-1.5">
                {items.map((it) => (
                  <div key={it.keys} className="flex items-start justify-between gap-2">
                    <span className="text-muted-foreground">{it.desc}</span>
                    <kbd className="shrink-0 rounded-md border border-border-gold bg-card px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                      {it.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card-soft/60 px-4 py-2.5 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Award className="size-3.5 text-primary" />
            Tự động tạm tắt phím tắt khi bạn đang nhập liệu trong ô văn bản.
          </span>
          <span className="inline-flex items-center gap-2">
            <BookOpen className="size-3" />
            <MessageSquare className="size-3" />
            <UserCheck className="size-3" />
          </span>
        </div>
      </div>
    </div>
  );
};
