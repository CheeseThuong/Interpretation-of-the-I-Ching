import React, { useState } from 'react';
import { ShieldAlert, Trash2 } from 'lucide-react';
import {
  getLocalReadingHistory,
  deleteReadingFromLocalMemory,
  clearLocalReadingHistory,
} from '../../lib/memory/localReadingMemory';
import { clearAllDeviceData } from '@/lib/storage/deviceCache';
import type { SavedReading } from '../../lib/memory/localReadingMemory';
import AIReadingDisplay from '../ui/AIReadingDisplay';
import MarkdownRenderer from '../iching/MarkdownRenderer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import { filterTarotItems, isTarotEnabled } from '@/config/features';

const JournalSection: React.FC = () => {
  const tarotEnabled = isTarotEnabled();
  const [history, setHistory] = useState<SavedReading[]>(getLocalReadingHistory);
  const [filter, setFilter] = useState<'all' | 'tarot' | 'iching'>('all');
  const [search, setSearch] = useState('');
  const [selectedReading, setSelectedReading] = useState<SavedReading | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavedReading | null>(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [wipeDeviceOpen, setWipeDeviceOpen] = useState(false);
  const [wipeNotice, setWipeNotice] = useState<string | null>(null);

  const loadHistory = () => {
    setHistory(getLocalReadingHistory());
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteReadingFromLocalMemory(deleteTarget.id);
    loadHistory();
    if (selectedReading?.id === deleteTarget.id) {
      setSelectedReading(null);
    }
    setDeleteTarget(null);
  };

  const handleClearAll = () => {
    clearLocalReadingHistory();
    loadHistory();
    setSelectedReading(null);
    setClearAllOpen(false);
  };

  const handleWipeAllDeviceData = async () => {
    clearLocalReadingHistory();
    await clearAllDeviceData();
    loadHistory();
    setSelectedReading(null);
    setWipeDeviceOpen(false);
    setWipeNotice(
      'Đã xóa sạch 100% hồ sơ lá số, lịch sử chiêm nghiệm, IndexedDB, localStorage và sessionStorage trên thiết bị này.',
    );
  };

  const visibleHistory = filterTarotItems(history, tarotEnabled);
  const filteredHistory = visibleHistory.filter((h) => {
    if (filter !== 'all' && h.type !== filter) return false;
    if (search && !h.question.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="fade-in mx-auto w-[min(var(--container),calc(100%-32px))] py-10 md:py-14">
      {/* Scholar's Desk Illustrated Header */}
      <div className="oriental-card-gold mb-8 overflow-hidden">
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[1.15fr_0.85fr]">
          <div className="p-6 md:p-8">
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-gold-soft uppercase">
              <span className="seal-stamp size-5 text-[0.65rem]">記</span>
              <span>Thư Phòng Lưu Trữ Riêng Tư</span>
            </div>
            <h1 className="m-0 font-heading text-2xl font-bold text-foreground md:text-3xl">
              {tarotEnabled
                ? 'Nhật Ký Chiêm Nghiệm Quẻ Dịch & Tarot'
                : 'Nhật Ký Chiêm Nghiệm & Nghiên Cứu Mệnh Lý'}
            </h1>
            <p className="mt-2.5 mb-0 text-sm leading-relaxed text-muted-foreground">
              {tarotEnabled
                ? 'Toàn bộ lịch sử gieo quẻ, trải bài và lời luận giải được lưu cục bộ ngay trên trình duyệt của bạn để đối chiếu nghiệm chứng theo thời gian — hoàn toàn riêng tư, không gửi lên máy chủ.'
                : 'Toàn bộ lịch sử lập quẻ Chu Dịch, lá số và lời luận giải được lưu cục bộ ngay trên trình duyệt của bạn để đối chiếu nghiệm chứng theo thời gian — hoàn toàn riêng tư, không gửi lên máy chủ.'}
            </p>
          </div>
          <div className="border-t border-border bg-card-soft/40 md:border-t-0 md:border-l">
            <img
              src="/images/demo/ma-yuan-mountain-path.jpg"
              width={1280}
              height={808}
              loading="lazy"
              decoding="async"
              alt="Sơn Kính Xuân Hành (Mã Viễn, Public Domain) — Văn nhân dạo bước dưới cành liễu bên núi xuân"
              className="h-full max-h-[210px] w-full object-cover dark:brightness-90"
            />
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="oriental-card mb-6 flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={filter === 'all' ? 'default' : 'outline'}
            onClick={() => setFilter('all')}
          >
            Tất cả ({visibleHistory.length})
          </Button>
          <Button
            size="sm"
            variant={filter === 'iching' ? 'default' : 'outline'}
            onClick={() => setFilter('iching')}
          >
            Chu Dịch
          </Button>
          {tarotEnabled && (
            <Button
              size="sm"
              variant={filter === 'tarot' ? 'default' : 'outline'}
              onClick={() => setFilter('tarot')}
            >
              Tarot
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Input
            type="text"
            placeholder="Tìm theo câu hỏi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-auto min-w-[210px]"
          />
          {history.length > 0 && (
            <AlertDialog open={clearAllOpen} onOpenChange={setClearAllOpen}>
              <AlertDialogTrigger
                render={
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  />
                }
              >
                Xóa tất cả nhật ký
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Xóa toàn bộ lịch sử?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Hành động này không thể hoàn tác.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Hủy</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" onClick={handleClearAll}>
                    Xóa tất cả
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          {/* Full Device Privacy Wipe Control (PHẦN 2.3) */}
          <AlertDialog open={wipeDeviceOpen} onOpenChange={setWipeDeviceOpen}>
            <AlertDialogTrigger
              render={
                <Button
                  size="sm"
                  variant="destructive"
                  className="text-xs font-semibold"
                />
              }
            >
              <ShieldAlert className="mr-1.5 size-3.5" />
              Xóa sạch toàn bộ dữ liệu trên thiết bị này
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Xóa sạch 100% dữ liệu riêng tư trên thiết bị này?</AlertDialogTitle>
                <AlertDialogDescription>
                  Thao tác này sẽ xóa vĩnh viễn mọi hồ sơ lá số đã lưu, bài luận giải cache, nhật ký chiêm nghiệm,
                  IndexedDB, localStorage và sessionStorage trên trình duyệt hiện tại. Rất hữu ích khi bạn sử dụng máy tính chung.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Hủy</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => void handleWipeAllDeviceData()}
                >
                  Xác nhận xóa sạch ngay
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {wipeNotice && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-border-gold bg-accent/60 px-4 py-3 text-xs font-semibold text-foreground"
        >
          {wipeNotice}
        </div>
      )}

      {/* Saved Readings Grid */}
      {history.length === 0 ? (
        <div className="oriental-card px-6 py-14 text-center text-muted-foreground">
          <img
            src="/assets/illustrations/scholar-journal-scroll.svg"
            width={240}
            height={128}
            loading="lazy"
            decoding="async"
            alt="Cuộn sách trống"
            className="mx-auto mb-5 h-32 w-auto rounded-xl border border-border object-cover opacity-85"
          />
          <p className="m-0 font-heading text-lg font-semibold text-foreground">
            Chưa có bản ghi chiêm nghiệm nào
          </p>
          <p className="mx-auto mt-1.5 mb-0 max-w-[460px] text-sm">
            {tarotEnabled
              ? 'Khi bạn lập quẻ Chu Dịch hoặc trải bài Tarot và nhận luận giải, kết quả sẽ tự động được lưu giữ tại đây.'
              : 'Khi bạn lập quẻ Chu Dịch hoặc lập lá số và nhận luận giải, kết quả sẽ tự động được lưu giữ tại đây.'}
          </p>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="oriental-card px-5 py-10 text-center text-muted-foreground">
          <p className="m-0">Không tìm thấy kết quả phù hợp với bộ lọc hiện tại.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredHistory.map((item) => (
            <Card
              key={item.id}
              onClick={() => setSelectedReading(item)}
              className={cn(
                'cursor-pointer border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-gold',
                selectedReading?.id === item.id && 'ring-2 ring-[var(--gold)]',
              )}
            >
              <div className="mb-2.5 flex items-start justify-between">
                <span className="text-xs font-bold tracking-wider text-gold-soft uppercase">
                  {item.type === 'tarot' ? 'Tarot' : 'Chu Dịch'}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                </span>
              </div>
              <h4 className="mb-2 line-clamp-2 font-heading text-base font-bold text-foreground">
                {item.question}
              </h4>
              <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                {item.aiAnswer?.quickSummary || item.aiAnswer?.directAnswer || 'Đã luận giải'}
              </p>
              <div className="flex items-center justify-between border-t border-border pt-3">
                <Badge variant="outline" className="font-normal">
                  {item.type === 'tarot'
                    ? item.spreadType
                    : `${item.hexagram?.primary} → ${item.hexagram?.changed}`}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(item);
                  }}
                  title="Xóa"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Per-item delete confirm */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa lượt luận giải này?</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa lượt luận giải này không? Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Detail view */}
      <Dialog
        open={!!selectedReading}
        onOpenChange={(open) => {
          if (!open) setSelectedReading(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          {selectedReading && (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading text-gold-soft">
                  Chi tiết bản ghi chiêm nghiệm
                </DialogTitle>
                <DialogDescription>
                  {new Date(selectedReading.createdAt).toLocaleString('vi-VN')}
                </DialogDescription>
              </DialogHeader>

              <div className="mb-3 rounded-xl border border-border bg-card-soft/50 p-3.5">
                <h4 className="m-0 text-xs font-semibold text-muted-foreground uppercase">
                  Câu hỏi đã vấn đạo
                </h4>
                <p className="mt-1 mb-0 font-heading text-base font-bold text-foreground">
                  &ldquo;{selectedReading.question}&rdquo;
                </p>
              </div>

              {selectedReading.type === 'iching' &&
              selectedReading.aiAnswer?.contextualInterpretation?.includes('###') ? (
                <MarkdownRenderer content={selectedReading.aiAnswer.contextualInterpretation} />
              ) : (
                selectedReading.aiAnswer && (
                  <AIReadingDisplay response={selectedReading.aiAnswer} />
                )
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default JournalSection;
