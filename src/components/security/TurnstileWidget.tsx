import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        },
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

interface TurnstileWidgetProps {
  onTokenChange: (token: string | null) => void;
  resetSeq?: number;
}

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-api-script';

/**
 * Renders Cloudflare Turnstile widget automatically when `VITE_TURNSTILE_SITE_KEY` is configured.
 * If not configured, renders nothing so the form operates cleanly with Rate Limit + CSRF + Honeypot.
 */
export const TurnstileWidget: React.FC<TurnstileWidgetProps> = ({
  onTokenChange,
  resetSeq = 0,
}) => {
  const siteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!siteKey) return;
    let alive = true;

    const mountWidget = () => {
      if (!alive || !containerRef.current || !window.turnstile) return;
      if (widgetIdRef.current) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
        widgetIdRef.current = null;
      }
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: 'auto',
        callback: (token) => onTokenChange(token),
        'expired-callback': () => onTokenChange(null),
        'error-callback': () => {
          onTokenChange(null);
          setLoadError(true);
        },
      });
    };

    if (window.turnstile) {
      mountWidget();
    } else {
      let script = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = TURNSTILE_SCRIPT_ID;
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.onerror = () => setLoadError(true);
        document.head.appendChild(script);
      }
      const onLoad = () => mountWidget();
      script.addEventListener('load', onLoad);
      return () => {
        alive = false;
        script?.removeEventListener('load', onLoad);
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // ignore
          }
          widgetIdRef.current = null;
        }
      };
    }

    return () => {
      alive = false;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, onTokenChange]);

  useEffect(() => {
    if (!siteKey || resetSeq === 0) return;
    onTokenChange(null);
    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // ignore
      }
    }
  }, [resetSeq, siteKey, onTokenChange]);

  if (!siteKey) return null;

  return (
    <div className="space-y-1.5">
      <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        <ShieldCheck className="size-3.5 text-primary" />
        <span>Xác minh bảo mật Cloudflare Turnstile</span>
      </div>
      <div ref={containerRef} className="min-h-[65px]" />
      {loadError && (
        <p className="m-0 text-[11px] text-destructive">
          Không tải được Cloudflare Turnstile. Vui lòng kiểm tra kết nối mạng và tải lại.
        </p>
      )}
    </div>
  );
};

export default TurnstileWidget;

