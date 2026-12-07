import React from 'react';
import '../../styles/tarot.css';

interface TarotLandingPageProps {
  onStart: () => void;
  onSelectSpread: (spreadId: string) => void;
}

const TarotLandingPage: React.FC<TarotLandingPageProps> = ({ onStart, onSelectSpread }) => {
  const spreads = [
    {
      id: 'daily',
      title: 'Lá Bài Hôm Nay',
      text: 'Rút một lá để nhận thông điệp, năng lượng và điều nên chú ý trong ngày.',
      cards: 1,
    },
    {
      id: 'one-card',
      title: 'Một Lá Bài Trọng Tâm',
      text: 'Câu trả lời sắc gọn cho một vấn đề đang hiện diện rõ trong tâm trí.',
      cards: 1,
    },
    {
      id: 'three-cards',
      title: 'Quá Khứ – Hiện Tại – Tương Lai',
      text: 'Nhìn dòng chảy của tình huống từ nguyên nhân đến xu hướng tiếp theo.',
      cards: 3,
    },
    {
      id: 'love',
      title: 'Tình Cảm & Kết Nối',
      text: 'Đọc năng lượng giữa bạn, người kia và sợi dây liên kết đang hình thành.',
      cards: 3,
    },
    {
      id: 'yes-no',
      title: 'Định Hướng Có / Không',
      text: 'Dành cho câu hỏi cần một tín hiệu quyết định tỉnh táo, khách quan.',
      cards: 1,
    },
    {
      id: 'five-cards',
      title: 'Trải Bài 5 Lá Chuyên Sâu',
      text: 'Phân tích hiện trạng, trở ngại, điều ẩn giấu, lời khuyên và xu hướng kết quả.',
      cards: 5,
    },
  ];

  const scrollToSpreads = () => {
    document.getElementById('tarot-spread-preview')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="tarot-landing fade-in mx-auto w-[min(var(--container),calc(100%-32px))] py-10 md:py-14">
      {/* SECTION 1 — Illustrated Celestial East-West Hero */}
      <section className="oriental-card-gold overflow-hidden p-6 md:p-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border-gold bg-card-soft px-3.5 py-1 text-xs font-bold tracking-[0.18em] text-gold-soft uppercase">
              <span className="seal-stamp size-5 text-[0.65rem]">星</span>
              <span>Chiêm Tinh & Biểu Tượng Học Tarot</span>
            </div>

            <h1 className="m-0 font-heading text-[clamp(2rem,4.4vw,3.3rem)] leading-[1.16] font-bold text-foreground">
              Rút bài Tarot soi chiếu theo đúng câu hỏi thực tế của bạn.
            </h1>

            <p className="mt-4 text-base leading-[1.8] text-muted-foreground">
              Kết nối 78 lá bài Rider-Waite-Smith, vị trí trải bài, lăng kính hoàng đạo cá nhân và
              bối cảnh câu hỏi để tạo nên bản phân tích tâm lý & định hướng rõ ràng.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" onClick={onStart} className="button primary-button">
                Bắt đầu trải bài
              </button>
              <button type="button" onClick={() => onSelectSpread('daily')} className="button secondary-button">
                Lá bài hôm nay
              </button>
              <button type="button" onClick={scrollToSpreads} className="button secondary-button">
                Xem 6 kiểu trải bài
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border-gold/60 bg-card-soft shadow-[var(--shadow-card)]">
            <img
              src="/images/demo/dunhuang-star-chart.jpg"
              width={1317}
              height={1476}
              loading="lazy"
              decoding="async"
              alt="Đôn Hoàng Tinh Đồ thời Đường (Or.8210/S.3326, CC0 — British Library)"
              className="aspect-[16/10] w-full object-cover dark:brightness-95"
            />
          </div>
        </div>
      </section>

      {/* SECTION 2 — Core Pillars */}
      <section className="mt-14 text-center">
        <h2 className="m-0 font-heading text-2xl font-bold text-foreground md:text-3xl">
          Không chỉ rút bài — mà là đọc đúng cấu trúc vấn đề
        </h2>
        <p className="mx-auto mt-3 max-w-[680px] text-sm leading-relaxed text-muted-foreground md:text-base">
          Hệ thống kết hợp câu hỏi, vị trí từng lá, chiều xuôi/ngược và cung hoàng đạo (nếu nhập ngày sinh) để luận giải sát thực tế.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="oriental-card p-6 text-left">
            <h3 className="m-0 font-heading text-lg font-bold text-gold-soft">1. Phân tích ngữ cảnh</h3>
            <p className="mt-2 mb-0 text-sm leading-relaxed text-muted-foreground">
              Nhận diện rõ nhóm vấn đề: tình cảm, công danh, tài chính, quyết định cá nhân hoặc thông điệp trong ngày.
            </p>
          </div>
          <div className="oriental-card p-6 text-left">
            <h3 className="m-0 font-heading text-lg font-bold text-gold-soft">2. Đọc theo vị trí</h3>
            <p className="mt-2 mb-0 text-sm leading-relaxed text-muted-foreground">
              Mỗi lá bài được giải mã đúng vai trò trong trải bài (hiện trạng, điểm nghẽn, điều ẩn giấu, lời khuyên).
            </p>
          </div>
          <div className="oriental-card p-6 text-left">
            <h3 className="m-0 font-heading text-lg font-bold text-gold-soft">3. Hành động tỉnh thức</h3>
            <p className="mt-2 mb-0 text-sm leading-relaxed text-muted-foreground">
              Tổng hợp tín hiệu chính, checklist tự kiểm chứng, việc nên làm và rủi ro cần tránh.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 3 — Spread Preview */}
      <section id="tarot-spread-preview" className="mt-16">
        <div className="mb-8 text-center">
          <p className="eyebrow">Sáu Phép Trải Bài</p>
          <h2 className="m-0 font-heading text-2xl font-bold text-foreground md:text-3xl">
            Chọn kiểu trải bài phù hợp
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {spreads.map((spread) => (
            <div
              key={spread.id}
              onClick={() => onSelectSpread(spread.id)}
              className="oriental-card group flex cursor-pointer flex-col justify-between p-6 transition-all hover:-translate-y-1 hover:border-gold"
            >
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="rounded-md border border-border-gold bg-card-soft px-2.5 py-0.5 text-xs font-semibold text-gold-soft">
                    {spread.cards} lá bài
                  </span>
                </div>
                <h3 className="m-0 font-heading text-lg font-bold text-foreground group-hover:text-gold-soft">
                  {spread.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{spread.text}</p>
              </div>
              <div className="mt-4 border-t border-border pt-3 text-right">
                <span className="text-xs font-semibold text-gold-soft">Chọn trải bài →</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default TarotLandingPage;
