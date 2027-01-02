import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import Header, { type TabType } from './components/Header';
import HeroSection from './components/sections/HeroSection';
import Footer from './components/Footer';
import type { ExtensionToolTab } from './components/tools/ExtensionsHubPage';
import { TooltipProvider } from './components/ui/tooltip';
import { Skeleton } from './components/ui/skeleton';
import { useScrollReveal } from './hooks/useScrollEffects';
import { useTheme } from './hooks/useTheme';
import { useFontScale } from './hooks/useFontScale';
import { useMotionPrefs } from './hooks/useMotionPrefs';
import { useGlobalConfig } from './hooks/useGlobalConfig';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { CommandPaletteModal } from './components/ui/CommandPaletteModal';
import { AudioProvider } from './contexts/AudioContext';
import { isTarotEnabled } from './config/features';
import GoldenAmbientEffect from './components/effects/GoldenAmbientEffect';
import { RoyalPageBackdropWatermark } from './components/ui/RoyalWatermarks';

const HomeDailySection = lazy(() => import('./components/sections/HomeDailySection'));
const GallerySection = lazy(() => import('./components/sections/GallerySection'));
const ZiWeiWorkspacePage = lazy(() => import('./components/ziwei/ZiWeiWorkspacePage'));
const KinhDichPage = lazy(() => import('./components/KinhDichPage'));
const DivinationExpansionPage = lazy(
  () => import('./components/divination/DivinationExpansionPage'),
);
const TarotSection = lazy(() => import('./components/sections/TarotSection'));
const DecisionSection = lazy(() => import('./components/sections/DecisionSection'));
const JournalSection = lazy(() => import('./components/sections/JournalSection'));
const KnowledgeBaseExplorer = lazy(() => import('./components/rag/KnowledgeBaseExplorer'));
const ExtensionsHubPage = lazy(() => import('./components/tools/ExtensionsHubPage'));

function PageFallback() {
  return (
    <div className="mx-auto w-[min(var(--container),calc(100%-32px))] space-y-5 py-10">
      <Skeleton className="h-9 w-72" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <div className="grid grid-cols-1 gap-6 pt-2 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}

const getInitialNavigation = (): {
  activeTab: TabType;
  kinhDichMode: 'casting' | 'manual' | 'ai-reading';
} => {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const tab = params.get('tab');

  if ((tab === 'tarot' || mode === 'tarot') && isTarotEnabled()) {
    return { activeTab: 'tarot', kinhDichMode: 'casting' };
  }
  if (tab === 'tarot' || mode === 'tarot') {
    return { activeTab: 'home', kinhDichMode: 'casting' };
  }
  if (tab === 'tuvi') return { activeTab: 'tuvi', kinhDichMode: 'casting' };
  if (tab === 'chiemnghiem') return { activeTab: 'chiemnghiem', kinhDichMode: 'casting' };
  if (tab === 'tienich') return { activeTab: 'tienich', kinhDichMode: 'casting' };
  if (tab === 'library') return { activeTab: 'library', kinhDichMode: 'casting' };
  if (tab === 'journal') return { activeTab: 'journal', kinhDichMode: 'casting' };
  if (mode === 'manual' || mode === 'ai-reading' || mode === 'casting') {
    return { activeTab: 'kinhdich', kinhDichMode: mode };
  }
  if (tab === 'kinhdich') return { activeTab: 'kinhdich', kinhDichMode: 'casting' };
  return { activeTab: 'home', kinhDichMode: 'casting' };
};

const App: React.FC = () => {
  useScrollReveal();
  const { theme, toggleTheme } = useTheme();
  const { fontScale, cycleFontScale } = useFontScale();
  const { effectsEnabled, toggleEffects } = useMotionPrefs();
  const globalConfig = useGlobalConfig();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [initialNavigation] = useState(getInitialNavigation);
  const [activeTab, setActiveTab] = useState<TabType>(initialNavigation.activeTab);
  const [kinhDichMode, setKinhDichMode] = useState<'casting' | 'manual' | 'ai-reading'>(
    initialNavigation.kinhDichMode,
  );
  const [extensionTool, setExtensionTool] = useState<ExtensionToolTab>(() => {
    const t = new URLSearchParams(window.location.search).get('tool') as ExtensionToolTab | null;
    if (
      t &&
      [
        'daily',
        'fengshui',
        'trachnhat',
        'haircut',
        'events',
        'numbers',
        'battrach',
        'numerology',
        'oracle',
      ].includes(t)
    ) {
      return t;
    }
    return 'trachnhat';
  });
  const [ziweiMountSeq, setZiweiMountSeq] = useState(0);
  const [globalPaletteOpen, setGlobalPaletteOpen] = useState(false);

  useEffect(() => {
    const onPopState = () => {
      const next = getInitialNavigation();
      setActiveTab(next.activeTab);
      setKinhDichMode(next.kinhDichMode);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleTuViClick = () => {
    setActiveTab('tuvi');
    window.history.pushState({}, '', '?tab=tuvi');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCastingClick = () => {
    setKinhDichMode('casting');
    setActiveTab('kinhdich');
    window.history.pushState({}, '', '?tab=kinhdich&mode=casting');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleManualClick = () => {
    setKinhDichMode('manual');
    setActiveTab('kinhdich');
    window.history.pushState({}, '', '?tab=kinhdich&mode=manual');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLibraryClick = () => {
    setActiveTab('library');
    window.history.pushState({}, '', '?tab=library');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChiemNghiemClick = () => {
    setActiveTab('chiemnghiem');
    window.history.pushState({}, '', '?tab=chiemnghiem');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenExtensionTool = (tool: ExtensionToolTab) => {
    setExtensionTool(tool);
    setActiveTab('tienich');
    window.history.pushState({}, '', `?tab=tienich&tool=${tool}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateAppPage = (
    target: 'tuvi' | 'fengshui' | 'battrach' | 'haircut' | 'kinhdich' | 'library',
  ) => {
    if (target === 'tuvi') return handleTuViClick();
    if (target === 'fengshui') return handleOpenExtensionTool('fengshui');
    if (target === 'battrach') return handleOpenExtensionTool('battrach');
    if (target === 'haircut') return handleOpenExtensionTool('haircut');
    if (target === 'kinhdich') return handleCastingClick();
    if (target === 'library') return handleLibraryClick();
  };

  useKeyboardShortcuts(
    {
      onOpenCommandPalette: () => setGlobalPaletteOpen((v) => !v),
      onEscape: () => setGlobalPaletteOpen(false),
    },
    activeTab !== 'tuvi',
  );

  const handleOpenChartFromAdmin = () => {
    setZiweiMountSeq((n) => n + 1);
    setActiveTab('tuvi');
    window.history.pushState({}, '', '?tab=tuvi');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AudioProvider>
    <TooltipProvider>
      <RoyalPageBackdropWatermark />
      <GoldenAmbientEffect enabled={effectsEnabled} />
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        onToggleTheme={toggleTheme}
        fontScale={fontScale}
        onCycleFontScale={cycleFontScale}
        effectsEnabled={effectsEnabled}
        onToggleEffects={toggleEffects}
        onOpenCommandPalette={() => {
          if (activeTab === 'tuvi') {
            window.dispatchEvent(new CustomEvent('chudich:open-command-palette'));
          } else {
            setGlobalPaletteOpen(true);
          }
        }}
      />

      {(() => {
        const customGreeting =
          globalConfig.greeting && !/^hello\s+world!?$/i.test(globalConfig.greeting.trim())
            ? globalConfig.greeting.trim()
            : '';
        const bannerText = (globalConfig.announcement || '').trim() || customGreeting;
        if (bannerDismissed || !bannerText) return null;
        return (
          <div
            role="status"
            className="border-b border-border-gold/60 bg-accent/55 px-4 py-1.5 text-xs text-foreground"
          >
            <div className="mx-auto flex w-[min(1600px,100%)] items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Bell className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate font-medium">{bannerText}</span>
              </div>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Đóng thông báo"
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        );
      })()}

      <main id="main-content" className="relative z-[1] min-h-[82dvh] pb-16 md:pb-0">
        {activeTab === 'home' && (
          <div className="fade-in">
            <HeroSection
              onTuViClick={handleTuViClick}
              onCastingClick={handleCastingClick}
              onManualClick={handleManualClick}
              onLibraryClick={handleLibraryClick}
              onChiemNghiemClick={handleChiemNghiemClick}
            />
            <Suspense fallback={<PageFallback />}>
              <HomeDailySection onOpenExtensionTool={handleOpenExtensionTool} />
              <GallerySection />
            </Suspense>
          </div>
        )}

        <Suspense fallback={<PageFallback />}>
          {activeTab === 'tuvi' && (
            <ZiWeiWorkspacePage
              key={ziweiMountSeq}
              onNavigateAppPage={handleNavigateAppPage}
            />
          )}

          {activeTab === 'kinhdich' && (
            <KinhDichPage
              key={kinhDichMode}
              defaultMode={kinhDichMode}
              onModeChange={setKinhDichMode}
            />
          )}

          {activeTab === 'chiemnghiem' && <DivinationExpansionPage />}

          {activeTab === 'tienich' && (
            <ExtensionsHubPage
              key={extensionTool}
              initialTool={extensionTool}
              onGoToZiWei={handleTuViClick}
            />
          )}

          {activeTab === 'tarot' && isTarotEnabled() && (
            <div className="fade-in tarot-page-shell">
              <TarotSection />
              <DecisionSection />
            </div>
          )}

          {activeTab === 'library' && <KnowledgeBaseExplorer />}

          {activeTab === 'journal' && <JournalSection />}
        </Suspense>
      </main>

      <CommandPaletteModal
        open={globalPaletteOpen}
        onClose={() => setGlobalPaletteOpen(false)}
        onNavigateAppPage={handleNavigateAppPage}
      />

      <div className="pb-16 md:pb-0">
        <Footer onOpenAdminChart={handleOpenChartFromAdmin} />
      </div>
    </TooltipProvider>
    </AudioProvider>
  );
};

export default App;
