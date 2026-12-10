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

export type { TabType };

interface HeaderProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  fontScale: FontScale;
  onCycleFontScale: () => void;
}

const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  theme,
  onToggleTheme,
  fontScale,
  onCycleFontScale,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const navLinks = getVisibleNavLinks();

  const goToTab = (id: TabType) => {
    setActiveTab(id);
    setMenuOpen(false);

    const newUrl = new URL(window.location.href);
    newUrl.searchParams.set('tab', id);
    newUrl.searchParams.delete('mode');
    window.history.pushState({}, '', newUrl.toString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header
      id="siteHeader"
      className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-md transition-colors"
    >
      <div className="mx-auto flex min-h-[72px] w-[min(var(--container),calc(100%-32px))] items-center justify-between gap-4">
        {/* Brand Logo with Cinnabar Seal */}
        <a
          href="#"
          aria-label="Về trang chủ"
          className="inline-flex items-center gap-3 font-heading text-lg font-bold tracking-tight text-foreground"
          onClick={(e) => {
            e.preventDefault();
            goToTab('home');
          }}
        >
          <span className="seal-stamp size-9 text-base">易</span>
          <div className="flex flex-col leading-tight">
            <span>Chu Dịch Thư Viện</span>
            <span className="font-sans text-[0.68rem] font-medium tracking-wider text-muted-foreground uppercase">
              Tử Vi · Lục Hào · Cổ Thư RAG · Qwen AI
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.id}
              href="#"
              onClick={(e) => {
                e.preventDefault();
                goToTab(link.id);
              }}
              className={cn(
                'rounded-xl px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-card-soft hover:text-foreground',
                activeTab === link.id &&
                  'border border-border-gold bg-card-soft font-semibold text-foreground',
              )}
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right Controls: Font Size + Theme Toggle + Mobile Menu */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCycleFontScale}
            aria-label={`Thay đổi cỡ chữ (hiện tại: ${fontScale === 'sm' ? 'Nhỏ' : fontScale === 'lg' ? 'Lớn' : 'Chuẩn'})`}
            title="Thay đổi cỡ chữ hiển thị (Nhỏ / Chuẩn / Lớn)"
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-gold"
          >
            <Type className="size-3.5 text-muted-foreground" />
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
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-gold"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="size-3.5 text-gold" />
                <span className="hidden sm:inline">Giấy Cổ</span>
              </>
            ) : (
              <>
                <Moon className="size-3.5 text-gold-soft" />
                <span className="hidden sm:inline">Huyền Mặc</span>
              </>
            )}
          </button>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
                  className="md:hidden"
                />
              }
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="right" className="border-border bg-background">
              <SheetHeader>
                <SheetTitle className="font-heading">Điều hướng</SheetTitle>
              </SheetHeader>
              <nav aria-label="Điều hướng mobile" className="flex flex-col gap-2 px-4 pb-4">
                {navLinks.map((link) => (
                  <a
                    key={link.id}
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      goToTab(link.id);
                    }}
                    className={cn(
                      'rounded-xl px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-card-soft hover:text-foreground',
                      activeTab === link.id &&
                        'border border-border-gold bg-card-soft font-semibold text-foreground',
                    )}
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};

export default Header;
