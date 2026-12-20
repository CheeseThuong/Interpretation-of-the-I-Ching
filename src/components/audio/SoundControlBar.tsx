import React, { useEffect, useRef, useState } from 'react';
import { Music2, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { ZEN_AMBIENCE_LIST } from '@/lib/audio/zenAudioManager';
import { useZenAudio } from '@/contexts/AudioContext';
import { cn } from '@/lib/utils';

interface SoundControlBarProps {
  effectsEnabled: boolean;
  onToggleEffects: () => void;
}

export const SoundControlBar: React.FC<SoundControlBarProps> = ({
  effectsEnabled,
  onToggleEffects,
}) => {
  const [open, setOpen] = useState(false);
  const {
    audio,
    setBgmEnabled,
    setSfxEnabled,
    setAmbience,
    setBgmVolume,
    setSfxVolume,
    playSfx,
  } = useZenAudio();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const anySoundOn = audio.audioSupported && (audio.bgmEnabled || audio.sfxEnabled);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          playSfx('click');
        }}
        aria-label="Điều khiển nhạc nền và hiệu ứng"
        aria-expanded={open}
        title="Nhạc nền thiền tĩnh, âm thanh tương tác & hiệu ứng giao diện"
        className={cn(
          'inline-flex size-10 items-center justify-center rounded-xl border text-xs font-medium transition-colors sm:size-11',
          audio.isPlaying
            ? 'border-gold bg-accent text-foreground'
            : 'border-border bg-card text-foreground hover:border-gold',
        )}
      >
        {anySoundOn ? (
          <Volume2 className="size-4 text-primary" aria-hidden="true" />
        ) : (
          <VolumeX className="size-4 text-muted-foreground" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Bảng điều khiển nhạc nền và hiệu ứng"
          className="fixed inset-x-3 top-[74px] z-[75] max-w-[360px] rounded-2xl border border-border-gold bg-card p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-[348px]"
        >
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Music2 className="size-4 text-primary" aria-hidden="true" />
              <span>Nhạc Nền &amp; Hiệu Ứng Thư Phòng</span>
            </div>
            <button
              type="button"
              aria-label="Đóng bảng âm thanh"
              onClick={() => setOpen(false)}
              className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-card-soft hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-3 space-y-3.5 text-xs">
            {/* BGM Toggle + 3 Curated Tracks + Volume */}
            <div className="space-y-2.5 rounded-xl border border-border bg-card-soft/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-foreground">Nhạc nền không lời</div>
                  <div className="text-[10px] text-muted-foreground">
                    {!audio.audioSupported
                      ? 'Trình duyệt hiện chưa hỗ trợ phát âm thanh'
                      : audio.pendingResume
                        ? 'Chạm nút Bật để tiếp tục phát mượt mà'
                        : 'Phát liên tục khi chuyển trang · Chuyển bài êm ái'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!audio.audioSupported}
                  onClick={() => setBgmEnabled(!audio.bgmEnabled || audio.pendingResume)}
                  className={cn(
                    'min-h-[38px] rounded-lg px-3.5 text-[11px] font-bold transition-colors disabled:opacity-45',
                    audio.isPlaying
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-background text-muted-foreground hover:border-gold',
                  )}
                >
                  {audio.isPlaying ? 'Đang phát' : audio.pendingResume ? 'Tiếp tục' : 'Tắt'}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {ZEN_AMBIENCE_LIST.map((amb) => (
                  <button
                    key={amb.id}
                    type="button"
                    disabled={!audio.audioSupported}
                    onClick={() => {
                      setAmbience(amb.id);
                      if (!audio.bgmEnabled) setBgmEnabled(true);
                    }}
                    className={cn(
                      'min-h-[44px] rounded-lg border px-3 py-2 text-left transition-colors disabled:opacity-45',
                      audio.ambience === amb.id
                        ? 'border-gold bg-accent/60 font-semibold text-foreground'
                        : 'border-border bg-background/70 text-muted-foreground hover:border-gold',
                    )}
                  >
                    <div className="text-[11px]">{amb.label}</div>
                    <div className="text-[10px] opacity-80">{amb.desc}</div>
                  </button>
                ))}
              </div>

              <label className="m-0 flex items-center justify-between gap-3 pt-1 text-[11px] text-muted-foreground">
                <span>Âm lượng nhạc nền ({Math.round(audio.bgmVolume * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  disabled={!audio.audioSupported}
                  value={Math.round(audio.bgmVolume * 100)}
                  onChange={(e) => setBgmVolume(Number(e.target.value) / 100)}
                  className="h-2 w-28 cursor-pointer border-0 bg-transparent p-0 accent-[var(--primary)]"
                />
              </label>
            </div>

            {/* SFX Toggle + Volume */}
            <div className="space-y-2 rounded-xl border border-border bg-card-soft/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-foreground">Âm thanh tương tác</div>
                  <div className="text-[10px] text-muted-foreground">
                    Gõ ngọc, chuông đồng lập lá số, khánh thanh
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!audio.audioSupported}
                  onClick={() => setSfxEnabled(!audio.sfxEnabled)}
                  className={cn(
                    'min-h-[38px] rounded-lg px-3.5 text-[11px] font-bold transition-colors disabled:opacity-45',
                    audio.sfxEnabled
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-background text-muted-foreground',
                  )}
                >
                  {audio.sfxEnabled ? 'Bật' : 'Tắt'}
                </button>
              </div>
              <label className="m-0 flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
                <span>Âm lượng tương tác ({Math.round(audio.sfxVolume * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  disabled={!audio.audioSupported}
                  value={Math.round(audio.sfxVolume * 100)}
                  onChange={(e) => setSfxVolume(Number(e.target.value) / 100)}
                  className="h-2 w-28 cursor-pointer border-0 bg-transparent p-0 accent-[var(--gold)]"
                />
              </label>
            </div>

            {/* Visual Effects Toggle */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card-soft/50 p-3">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-gold" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-foreground">Hiệu ứng ánh kim</div>
                  <div className="text-[10px] text-muted-foreground">
                    Bụi vàng kim nhẹ và chuyển cảnh mượt
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onToggleEffects();
                  playSfx('click');
                }}
                className={cn(
                  'min-h-[38px] rounded-lg px-3.5 text-[11px] font-bold transition-colors',
                  effectsEnabled
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-background text-muted-foreground',
                )}
              >
                {effectsEnabled ? 'Bật' : 'Tắt'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SoundControlBar;
