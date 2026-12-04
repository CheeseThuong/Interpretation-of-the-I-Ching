import React from 'react';

const Footer: React.FC = () => (
  <footer className="border-t border-border bg-background transition-colors">
    <div className="mx-auto flex w-[min(var(--container),calc(100%-32px))] flex-col justify-between gap-3 py-9 text-xs leading-relaxed text-muted-foreground md:flex-row md:items-center">
      <div className="flex items-center gap-2.5">
        <span className="seal-stamp size-6 text-[0.7rem]">易</span>
        <span className="font-heading font-semibold text-foreground">
          Chu Dịch Thư Viện · Kinh Dịch AI & Cổ Thư RAG
        </span>
      </div>
      <p className="m-0 max-w-[680px]">
        Công cụ tra cứu văn hóa cổ điển, phản tư triết học và tham khảo ra quyết định tỉnh thức.
        Không thay thế tư vấn chuyên môn về y tế, pháp lý hay tài chính.
      </p>
    </div>
  </footer>
);

export default Footer;
