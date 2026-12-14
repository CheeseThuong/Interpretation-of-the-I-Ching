import React, { useState } from 'react';
import { Cpu, Menu, Moon, Sun, Type } from 'lucide-react';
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
import { useLocalAi } from '@/lib/local-ai';
import { zenAudioManager } from '@/lib/audio/zenAudioManager';
import LocalAiCenter from './local-ai/LocalAiCenter';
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
  const [aiCenterOpen, setAiCenterOpen] = useState(false);
  const localAi = useLocalAi();
  const navLinks = getVisibleNavLinks();

  const goToTab = (id: TabType) => {
    zenAudioManager.playSfx('click');
    setActiveTab(id);
    setMenuOpen(false);

    const newUrl = new URL(window.location.href);
    newUrl.searchParams.set('tab', id);
    newUrl.searchParams.delete('mode');
    window.history.pushState({}, '', newUrl.toString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const aiDotClass =
    localAi.status === 'ready' || localAi.status === 'generating'
      ? 'bg-gold'
      : localAi.status === 'downloading' || localAi.status === 'initializing'
        ? 'bg-cinnabar animate-pulse'
        : localAi.status === 'cached'
          ? 'bg-primary'
          : 'bg-gold';

  const aiLabel =
    localAi.activeMode === 'webgpu_local' && localAi.loadedModelId
      ? 'AI WebGPU'
      : localAi.activeMode === 'wasm_cpu' && localAi.loadedModelId
        ? 'AI CPU/WASM'
        : localAi.status === 'downloading'
          ? `Tải ${Math.round(localAi.downloadProgress * 100)}%`
          : localAi.status === 'initializing'
            ? 'Đang nạp...'
            : 'Trung tâm AI';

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

          {/* Desktop Nav (lg+ so 768px tablets never wrap or clip) */}
          <nav aria-label="Điều hướng chính" className="hidden items-center gap-0.5 lg:flex xl:gap-1">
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
                  'whitespace-nowrap rounded-xl px-2 py-1.5 text-[0.8rem] font-medium text-muted-foreground transition-colors hover:bg-card-soft hover:text-foreground xl:px-2.5',
                  activeTab === link.id &&
                    'border border-border-gold bg-card font-semibold text-foreground shadow-[0_2px_10px_rgba(32,46,41,0.06)]',
                )}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right Controls: Sound/Effects + Free Local AI Center + Font Size + Theme Toggle + Mobile Menu */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <SoundControlBar
              effectsEnabled={effectsEnabled}
              onToggleEffects={onToggleEffects}
            />

            <button
              type="button"
              onClick={() => {
                zenAudioManager.playSfx('click');
                setAiCenterOpen(true);
              }}
              aria-label={`Mở Trung tâm AI Miễn Phí (${aiLabel})`}
              title="Trung tâm AI 100% Miễn Phí & Chẩn đoán phần cứng thiết bị"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-gold sm:px-3"
            >
              <span className={cn('size-2 shrink-0 rounded-full', aiDotClass)} aria-hidden="true" />
              <Cpu className="size-3.5 text-primary" aria-hidden="true" />
              <span className="hidden 2xl:inline">{aiLabel}</span>
              <span className="hidden xl:inline 2xl:hidden">AI</span>
            </button>

            <button
              type="button"
              onClick={onCycleFontScale}
              aria-label={`Thay đổi cỡ chữ (hiện tại: ${fontScale === 'sm' ? 'Nhỏ' : fontScale === 'lg' ? 'Lớn' : 'Chuẩn'})`}
              title="Thay đổi cỡ chữ hiển thị (Nhỏ / Chuẩn / Lớn)"
              className="hidden h-10 items-center gap-1 rounded-xl border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-gold sm:inline-flex"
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
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-gold sm:px-3"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="size-4 text-gold" aria-hidden="true" />
                  <span className="hidden 2xl:inline">Giấy Cổ</span>
                </>
              ) : (
                <>
                  <Moon className="size-4 text-gold-soft" aria-hidden="true" />
                  <span className="hidden 2xl:inline">Huyền Mặc</span>
                </>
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
                      onClick={() => {
                        setMenuOpen(false);
                        setAiCenterOpen(true);
                      }}
                      className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Cpu className="size-4 text-primary" aria-hidden="true" />
                        Local Qwen AI ({aiLabel})
                      </span>
                      <span className={cn('size-2 rounded-full', aiDotClass)} aria-hidden="true" />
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

      {aiCenterOpen && (
        <LocalAiCenter open={aiCenterOpen} onClose={() => setAiCenterOpen(false)} />
      )}
    </>
  );
};

export default Header;
