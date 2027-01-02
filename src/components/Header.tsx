import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Command,
  Compass,
  Home,
  Landmark,
  Menu,
  Moon,
  Sun,
  Type,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { ThemeMode } from '../hooks/useTheme';
import type { FontScale } from '../hooks/useFontScale';
import { cn } from '@/lib/utils';
import { getVisibleNavLinks, type TabType } from '@/config/navigation';
import { useZenAudio } from '@/contexts/AudioContext';
import SoundControlBar from './audio/SoundControlBar';

export type { TabType };

interface HeaderProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  fontScale: FontScale;
  onCycleFontScale: () => void;
  effectsEnabled: boolean;
  onToggleEffects: () => void;
  onOpenCommandPalette?: () => void;
}

const PRIMARY_DESKTOP_IDS = new Set<TabType>(['home', 'tuvi', 'kinhdich', 'tienich', 'library']);

const COMPACT_NAV_LABELS: Partial<Record<TabType, string>> = {
  home: 'Thư Phòng',
  tuvi: 'Tử Vi · Bát Tự',
  kinhdich: 'Kinh Dịch',
  chiemnghiem: 'Mai Hoa · Kỳ Môn',
  tienich: 'Phong Thủy',
  library: 'Cổ Thư',
  journal: 'Nhật Ký',
  tarot: 'Tarot',
};

/** Traditional I-Ching Trigram (Quẻ Ly ☲) icon for Kinh Dịch tab */
const KinhDichTrigramIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
    className={className}
  >
    <line x1="4" y1="6.5" x2="20" y2="6.5" />
    <line x1="4" y1="12" x2="10" y2="12" />
    <line x1="14" y1="12" x2="20" y2="12" />
    <line x1="4" y1="17.5" x2="20" y2="17.5" />
  </svg>
);

const MOBILE_BOTTOM_TABS: ReadonlyArray<{
  id: TabType;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Trang chủ', Icon: Home },
  { id: 'tuvi', label: 'Tử Vi', Icon: Landmark },
  { id: 'kinhdich', label: 'Kinh Dịch', Icon: KinhDichTrigramIcon },
  { id: 'tienich', label: 'Phong Thủy', Icon: Compass },
  { id: 'library', label: 'Cổ Thư', Icon: BookOpen },
];

const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  theme,
  onToggleTheme,
  fontScale,
  onCycleFontScale,
  effectsEnabled,
  onToggleEffects,
  onOpenCommandPalette,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const { playSfx } = useZenAudio();
  const navLinks = getVisibleNavLinks();

  const primaryLinks = navLinks.filter((l) => PRIMARY_DESKTOP_IDS.has(l.id));
  const secondaryLinks = navLinks.filter((l) => !PRIMARY_DESKTOP_IDS.has(l.id));
  const isSecondaryActive = secondaryLinks.some((l) => l.id === activeTab);

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (ev: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(ev.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);

  const goToTab = (id: TabType) => {
    playSfx('click');
    setActiveTab(id);
    setMenuOpen(false);
    setMoreOpen(false);

    if (typeof window !== 'undefined') {
      const newUrl = new URL(window.location.href);
      newUrl.searchParams.set('tab', id);
      newUrl.searchParams.delete('mode');
      window.history.pushState({}, '', newUrl.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const triggerCommandPalette = () => {
    playSfx('click');
    if (onOpenCommandPalette) {
      onOpenCommandPalette();
      return;
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('chudich:open-command-palette'));
    }
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        Chuyển tới nội dung chính
      </a>

      {/* TIER 1 — Single-row compact Header (<= 56px, non-sticky so it never stacks or covers Thiên Bàn) */}
      <header
        id="siteHeader"
        className="relative z-40 border-b border-border/90 bg-background/95 transition-colors"
      >
        <div className="mx-auto flex h-14 w-[min(1600px,calc(100%-20px))] items-center justify-between gap-2 sm:w-[min(1600px,calc(100%-32px))] sm:gap-3">
          {/* Left: Compact Brand Seal + Title */}
          <a
            href="?tab=home"
            aria-label="Về trang chủ Chu Dịch Thư Viện"
            className="inline-flex min-w-0 shrink-0 items-center gap-2 font-heading text-[0.95rem] font-bold tracking-tight text-foreground sm:text-base"
            onClick={(e) => {
              e.preventDefault();
              goToTab('home');
            }}
          >
            <span className="seal-stamp size-8 shrink-0 text-sm" aria-hidden="true">
              易
            </span>
            <span className="truncate whitespace-nowrap">Chu Dịch Thư Viện</span>
          </a>

          {/* Center: Clean single-row Desktop Nav (overflow secondary links cleanly grouped into "Thêm") */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden min-w-0 items-center gap-1 lg:flex"
          >
            {primaryLinks.map((link) => (
              <a
                key={link.id}
                href={`?tab=${link.id}`}
                aria-current={activeTab === link.id ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  goToTab(link.id);
                }}
                className={cn(
                  'shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[0.82rem] font-medium text-muted-foreground transition-colors hover:bg-card-soft hover:text-foreground xl:px-3',
                  activeTab === link.id &&
                    'border border-border-gold bg-card font-semibold text-foreground shadow-2xs',
                )}
              >
                {COMPACT_NAV_LABELS[link.id] ?? link.label}
              </a>
            ))}

            {secondaryLinks.length > 0 && (
              <div ref={moreMenuRef} className="relative">
                <button
                  type="button"
                  aria-expanded={moreOpen}
                  aria-haspopup="menu"
                  onClick={() => setMoreOpen((v) => !v)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[0.82rem] font-medium text-muted-foreground transition-colors hover:bg-card-soft hover:text-foreground',
                    isSecondaryActive &&
                      'border border-border-gold bg-card font-semibold text-foreground shadow-2xs',
                  )}
                >
                  <span>Thêm</span>
                  <ChevronDown
                    className={cn('size-3.5 transition-transform duration-150', moreOpen && 'rotate-180')}
                    aria-hidden="true"
                  />
                </button>

                {moreOpen && (
                  <div
                    role="menu"
                    className="absolute left-0 top-[calc(100%+6px)] z-50 w-52 rounded-xl border border-border-gold bg-card p-1.5 shadow-xl"
                  >
                    {secondaryLinks.map((link) => (
                      <a
                        key={link.id}
                        role="menuitem"
                        href={`?tab=${link.id}`}
                        aria-current={activeTab === link.id ? 'page' : undefined}
                        onClick={(e) => {
                          e.preventDefault();
                          goToTab(link.id);
                        }}
                        className={cn(
                          'flex min-h-[40px] items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                          activeTab === link.id && 'bg-accent/70 font-semibold text-foreground',
                        )}
                      >
                        <span>{link.label}</span>
                      </a>
                    ))}
                    <div className="my-1 border-t border-border/70" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onCycleFontScale();
                        playSfx('click');
                      }}
                      className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Type className="size-3.5" aria-hidden="true" />
                        Cỡ chữ
                      </span>
                      <span className="font-semibold text-foreground">
                        {fontScale === 'sm' ? 'Nhỏ (A-)' : fontScale === 'lg' ? 'Lớn (A+)' : 'Chuẩn (A)'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Right Controls: YouTube Zen Audio + Theme Toggle + Quick Command (⌘K) + Mobile Sheet */}
          <div className="flex shrink-0 items-center gap-1.5">
            <SoundControlBar
              effectsEnabled={effectsEnabled}
              onToggleEffects={onToggleEffects}
            />

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Chuyển sang giao diện sáng (Giấy Dó)'
                  : 'Chuyển sang giao diện tối (Huyền Mặc)'
              }
              title={
                theme === 'dark'
                  ? 'Chuyển sang Giấy Dó (Light Mode)'
                  : 'Chuyển sang Huyền Mặc (Dark Mode)'
              }
              className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-card text-xs font-medium text-foreground transition-colors hover:border-gold sm:size-9"
            >
              {theme === 'dark' ? (
                <Sun className="size-4 text-gold" aria-hidden="true" />
              ) : (
                <Moon className="size-4 text-gold-soft" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={triggerCommandPalette}
              aria-label="Mở bảng lệnh nhanh (Ctrl+K)"
              title="Lệnh nhanh (Ctrl+K / ⌘K)"
              className="hidden h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-gold hover:text-foreground sm:inline-flex"
            >
              <Command className="size-3.5 text-primary" aria-hidden="true" />
              <span className="hidden xl:inline">Lệnh nhanh</span>
              <kbd className="rounded border border-border bg-card-soft px-1 py-0.5 font-mono text-[10px] text-muted-foreground">
                ⌘K
              </kbd>
            </button>

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={menuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
                    className="size-11 rounded-xl lg:hidden"
                  />
                }
              >
                <Menu className="size-5" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] border-border bg-background sm:w-[340px]">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2 font-heading">
                    <span className="seal-stamp size-7 text-xs" aria-hidden="true">
                      易
                    </span>
                    Chu Dịch Thư Viện
                  </SheetTitle>
                </SheetHeader>
                <nav aria-label="Điều hướng di động" className="flex flex-col gap-1.5 px-4 pb-6">
                  {navLinks.map((link) => (
                    <a
                      key={link.id}
                      href={`?tab=${link.id}`}
                      aria-current={activeTab === link.id ? 'page' : undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        goToTab(link.id);
                      }}
                      className={cn(
                        'flex min-h-[44px] items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-card-soft hover:text-foreground',
                        activeTab === link.id &&
                          'border border-border-gold bg-card font-semibold text-foreground',
                      )}
                    >
                      <span>{link.label}</span>
                      <span className="text-[10px] tracking-wider text-muted-foreground/80 uppercase">
                        {link.group}
                      </span>
                    </a>
                  ))}
                  <div className="mt-3 space-y-2 border-t border-border pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        triggerCommandPalette();
                      }}
                      className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Command className="size-4 text-primary" aria-hidden="true" />
                        Bảng lệnh nhanh
                      </span>
                      <kbd className="font-mono text-[10px] text-muted-foreground">Ctrl+K</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={onCycleFontScale}
                      className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Type className="size-4 text-muted-foreground" aria-hidden="true" />
                        Cỡ chữ hiển thị
                      </span>
                      <span className="font-semibold">
                        {fontScale === 'sm' ? 'Nhỏ (A-)' : fontScale === 'lg' ? 'Lớn (A+)' : 'Chuẩn (A)'}
                      </span>
                    </button>
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar (< 768px) with safe-area-inset-bottom */}
      <nav
        aria-label="Thanh điều hướng nhanh di động"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border-gold/75 bg-background/95 backdrop-blur-md md:hidden print:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5">
          {MOBILE_BOTTOM_TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => goToTab(id)}
                className={cn(
                  'flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-medium transition-colors',
                  active ? 'font-bold text-primary' : 'text-muted-foreground',
                )}
              >
                <Icon className={cn('size-4', active && 'text-primary')} aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export default Header;
