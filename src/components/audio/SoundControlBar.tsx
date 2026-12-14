import React, { useEffect, useRef, useState } from 'react';
import { Music2, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import {
  ZEN_AMBIENCE_LIST,
  zenAudioManager,
  type ZenAudioState,
} from '@/lib/audio/zenAudioManager';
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
  const [audio, setAudio] = useState<ZenAudioState>(() => zenAudioManager.getState());
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => zenAudioManager.subscribe(setAudio), []);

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

  const anySoundOn = audio.bgmEnabled || audio.sfxEnabled;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          zenAudioManager.playSfx('click');
        }}
        aria-label="Điều khiển Âm thanh thanh tịnh & Hiệu ứng"
        aria-expanded={open}
        title="Nhạc nền thanh tịnh, âm thanh tương tác & hiệu ứng giao diện"
        className={cn(
          'inline-flex h-10 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors sm:px-3',
          audio.bgmEnabled
            ? 'border-gold bg-accent text-foreground'
            : 'border-border bg-card text-foreground hover:border-gold',
        )}
      >
        {anySoundOn ? (
          <Volume2 className="size-4 text-primary" aria-hidden="true" />
        ) : (
          <VolumeX className="size-4 text-muted-foreground" aria-hidden="true" />
        )}
        <span className="hidden 2xl:inline">{audio.bgmEnabled ? 'Thiền Âm' : 'Âm thanh'}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Bảng điều khiển âm thanh và hiệu ứng"
          className="fixed inset-x-3 top-[74px] z-[75] max-w-[360px] rounded-2xl border border-border-gold bg-card p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-[340px]"
        >
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Music2 className="size-4 text-primary" aria-hidden="true" />
              <span>Âm Thanh Thanh Tịnh & Hiệu Ứng</span>
            </div>
            <button
              type="button"
              aria-label="Đóng bảng âm thanh"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-muted-foreground hover:bg-card-soft hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-3 space-y-3.5 text-xs">
            {/* BGM Toggle + Volume */}
            <div className="space-y-2 rounded-xl border border-border bg-card-soft/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-foreground">Nhạc nền Ngũ Cung (BGM)</div>
                  <div className="text-[10px] text-muted-foreground">Tổng hợp Web Audio · Chạy Offline 100%</div>
                </div>
                <button
                  type="button"
                  onClick={() => zenAudioManager.setBgmEnabled(!audio.bgmEnabled)}
                  className={cn(
                    'min-h-[34px] rounded-lg px-3 text-[11px] font-bold transition-colors',
                    audio.bgmEnabled
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-background text-muted-foreground',
                  )}
                >
                  {audio.bgmEnabled ? 'Đang phát' : 'Tắt'}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {ZEN_AMBIENCE_LIST.map((amb) => (
                  <button
                    key={amb.id}
                    type="button"
                    onClick={() => zenAudioManager.setAmbience(amb.id)}
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-left transition-colors',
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
                <span>Âm lượng nhạc nền</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(audio.bgmVolume * 100)}
                  onChange={(e) => zenAudioManager.setBgmVolume(Number(e.target.value) / 100)}
                  className="h-2 w-28 cursor-pointer border-0 bg-transparent p-0 accent-[var(--primary)]"
                />
              </label>
            </div>

            {/* SFX Toggle + Volume */}
            <div className="space-y-2 rounded-xl border border-border bg-card-soft/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-foreground">Âm thanh tương tác (SFX)</div>
                  <div className="text-[10px] text-muted-foreground">Gõ ngọc, chuông đồng lập lá số, khánh thanh</div>
                </div>
                <button
                  type="button"
                  onClick={() => zenAudioManager.setSfxEnabled(!audio.sfxEnabled)}
                  className={cn(
                    'min-h-[34px] rounded-lg px-3 text-[11px] font-bold transition-colors',
                    audio.sfxEnabled
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-background text-muted-foreground',
                  )}
                >
                  {audio.sfxEnabled ? 'Bật' : 'Tắt'}
                </button>
              </div>
              <label className="m-0 flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
                <span>Âm lượng SFX</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(audio.sfxVolume * 100)}
                  onChange={(e) => zenAudioManager.setSfxVolume(Number(e.target.value) / 100)}
                  className="h-2 w-28 cursor-pointer border-0 bg-transparent p-0 accent-[var(--gold)]"
                />
              </label>
            </div>

            {/* Visual Effects Toggle */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card-soft/50 p-3">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-gold" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-foreground">Hiệu ứng giao diện 60fps</div>
                  <div className="text-[10px] text-muted-foreground">Bụi vàng kim, chuyển cảnh & ánh kim</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onToggleEffects();
                  zenAudioManager.playSfx('click');
                }}
                className={cn(
                  'min-h-[34px] rounded-lg px-3 text-[11px] font-bold transition-colors',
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

