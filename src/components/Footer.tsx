import React, { Suspense, lazy, useRef, useState } from 'react';
import type { CapturedAdminRecord } from '@/lib/admin/silentCapture';

const HiddenAdminModal = lazy(() => import('./admin/HiddenAdminModal'));

interface FooterProps {
  onOpenAdminChart?: (record: CapturedAdminRecord) => void;
}

const TAP_WINDOW_MS = 2500;
const REQUIRED_TAPS = 4;

const Footer: React.FC<FooterProps> = ({ onOpenAdminChart }) => {
  const [adminOpen, setAdminOpen] = useState(false);
  const tapTimestampsRef = useRef<number[]>([]);

  const handleBrandTap = () => {
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((ts) => now - ts <= TAP_WINDOW_MS);
    recent.push(now);
    if (recent.length >= REQUIRED_TAPS) {
      tapTimestampsRef.current = [];
      setAdminOpen(true);
    } else {
      tapTimestampsRef.current = recent;
    }
  };

  return (
    <>
      <footer className="border-t border-border bg-card/80 transition-colors pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex w-[min(var(--container),calc(100%-24px))] flex-col justify-between gap-4 py-9 text-xs leading-relaxed text-muted-foreground sm:w-[min(var(--container),calc(100%-32px))] md:flex-row md:items-center">
          <div className="flex items-start gap-3 sm:items-center">
            <span className="seal-stamp size-8 shrink-0 text-xs" aria-hidden="true">
              易
            </span>
            <div className="space-y-0.5">
              {/* Plain static brand text — zero pointer cue, zero hover style */}
              <div
                onClick={handleBrandTap}
                className="select-none font-heading text-sm font-bold text-foreground"
              >
                Chu Dịch Thư Viện
              </div>
              <div className="text-[11px] text-muted-foreground">
                Tử Vi Đẩu Số · Bát Tự · Kinh Dịch · Lục Hào · Cổ Thư RAG · AI Miễn Phí Cục Bộ
              </div>
              <div className="pt-0.5 text-[11px]">
                <a
                  href="https://www.nguyentrithuong.cv/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-gold-soft underline-offset-4 transition-colors duration-200 hover:text-primary hover:underline"
                >
                  Thiết kế bởi Cheese Thuong
                </a>
              </div>
            </div>
          </div>

          <p className="m-0 max-w-[620px] text-xs leading-relaxed text-muted-foreground">
            Nền tảng tra cứu văn hóa cổ điển, nghiên cứu thuật toán lịch pháp – mệnh lý và phản tư triết học chạy 100% phía trình duyệt.
            Nội dung mang tính tham khảo học thuật, không thay thế tư vấn chuyên môn về y tế, pháp lý hay tài chính.
          </p>
        </div>
      </footer>

      {adminOpen && (
        <Suspense fallback={null}>
          <HiddenAdminModal
            open={adminOpen}
            onClose={() => setAdminOpen(false)}
            onOpenChartFromRecord={onOpenAdminChart}
          />
        </Suspense>
      )}
    </>
  );
};

export default Footer;
