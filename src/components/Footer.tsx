import React from 'react';

const Footer: React.FC = () => (
  <footer className="border-t border-border bg-card/70 transition-colors">
    <div className="mx-auto flex w-[min(var(--container),calc(100%-24px))] flex-col justify-between gap-4 py-10 text-xs leading-relaxed text-muted-foreground sm:w-[min(var(--container),calc(100%-32px))] md:flex-row md:items-center">
      <div className="flex items-center gap-3">
        <span className="seal-stamp size-7 shrink-0 text-xs" aria-hidden="true">
          易
        </span>
        <div>
          <div className="font-heading text-sm font-bold text-foreground">
            Chu Dịch Thư Viện
          </div>
          <div className="text-[11px] text-muted-foreground">
            Tử Vi Đẩu Số · Bát Tự · Kinh Dịch Lục Hào · Cổ Thư RAG · Qwen Cloud AI
          </div>
        </div>
      </div>
      <p className="m-0 max-w-[660px] text-xs leading-relaxed text-muted-foreground">
        Nền tảng tra cứu văn hóa cổ điển, nghiên cứu thuật toán lịch pháp – mệnh lý và phản tư triết học.
        Nội dung mang tính tham khảo học thuật, không thay thế tư vấn chuyên môn về y tế, pháp lý hay tài chính.
      </p>
    </div>
  </footer>
);

export default Footer;
