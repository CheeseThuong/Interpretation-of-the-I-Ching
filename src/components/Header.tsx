import React, { useState } from 'react';
import { Menu, Moon, Sun, Type } from 'lucide-react';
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
}

const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  theme,
  onToggleTheme,
  fontScale,
  onCycleFontScale,
  effectsEnabled,
  onToggleEffects,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { playSfx } = useZenAudio();
  const navLinks = getVisibleNavLinks();

  const goToTab = (id: TabType) => {
    playSfx('click');
    setActiveTab(id);
    setMenuOpen(false);

    const newUrl = new URL(window.location.href);
    newUrl.searchParams.set('tab', id);
    newUrl.searchParams.delete('mode');
    window.history.pushState({}, '', newUrl.toString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        Chuyển tới nội dung chính
      </a>

      <header
        id="siteHeader"
        className="sticky top-0 z-50 border-b border-border/90 bg-background/92 backdrop-blur-md transition-colors"
      >
        <div className="mx-auto flex min-h-[68px] w-[min(var(--container),calc(100%-24px))] items-center justify-between gap-2 sm:min-h-[74px] sm:w-[min(var(--container),calc(100%-32px))] sm:gap-3">
          {/* Brand Logo with Cinnabar Seal */}
          <a
            href="?tab=home"
            aria-label="Về trang chủ Chu Dịch Thư Viện"
            className="inline-flex min-w-0 shrink items-center gap-2.5 font-heading text-base font-bold tracking-tight text-foreground sm:gap-3 sm:text-lg xl:shrink-0"
            onClick={(e) => {
              e.preventDefault();
              goToTab('home');
            }}
          >
            <span className="seal-stamp size-9 shrink-0 text-base" aria-hidden="true">
              易
            </span>
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="truncate">Chu Dịch Thư Viện</span>
              <span className="hidden truncate font-sans text-[0.65rem] font-medium tracking-[0.14em] text-muted-foreground uppercase sm:block">
                Tử Vi · Bát Tự · Kinh Dịch · Cổ Thư
              </span>
            </div>
          </a>

          {/* Desktop Nav */}
          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex xl:gap-1.5">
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
                  'whitespace-nowrap rounded-xl px-2.5 py-2 text-[0.82rem] font-medium text-muted-foreground transition-colors hover:bg-card-soft hover:text-foreground xl:px-3',
                  activeTab === link.id &&
                    'border border-border-gold bg-card font-semibold text-foreground shadow-[0_2px_10px_rgba(32,46,41,0.06)]',
                )}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right Controls: Sound/Effects + Font Size + Theme Toggle + Mobile Menu */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <SoundControlBar
              effectsEnabled={effectsEnabled}
              onToggleEffects={onToggleEffects}
            />

            <button
              type="button"
              onClick={onCycleFontScale}
              aria-label={`Thay đổi cỡ chữ (hiện tại: ${fontScale === 'sm' ? 'Nhỏ' : fontScale === 'lg' ? 'Lớn' : 'Chuẩn'})`}
              title="Thay đổi cỡ chữ hiển thị (Nhỏ / Chuẩn / Lớn)"
              className="hidden size-11 items-center justify-center gap-0.5 rounded-xl border border-border bg-card text-xs font-medium text-foreground transition-colors hover:border-gold sm:inline-flex"
            >
              <Type className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>{fontScale === 'sm' ? 'A-' : fontScale === 'lg' ? 'A+' : 'A'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Chuyển sang giao diện sáng (Giấy Cổ)'
                  : 'Chuyển sang giao diện tối (Huyền Mặc)'
              }
              title={
                theme === 'dark'
                  ? 'Chuyển sang Giấy Cổ (Light Mode)'
                  : 'Chuyển sang Huyền Mặc (Dark Mode)'
              }
              className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-card text-xs font-medium text-foreground transition-colors hover:border-gold sm:size-11"
            >
              {theme === 'dark' ? (
                <Sun className="size-4 text-gold" aria-hidden="true" />
              ) : (
                <Moon className="size-4 text-gold-soft" aria-hidden="true" />
              )}
            </button>

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={menuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
                    className="size-10 rounded-xl lg:hidden"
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
                <nav aria-label="Điều hướng di động" className="flex flex-col gap-1.5 px-4 pb-4">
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
                  <div className="mt-4 space-y-2 border-t border-border pt-4">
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
    </>
  );
};

export default Header;
