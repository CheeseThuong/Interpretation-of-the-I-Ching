/**
 * Dynamic Upcoming Cultural & Buddhist Calendar Events Engine (30–90 Days Window).
 *
 * Uses the canonical `solarToLunar` module to compute exact Solar ↔ Lunar conversions,
 * automatically bridging December → January of the next year and accurately handling
 * 29-day vs 30-day lunar months (Tất Niên, Vía Địa Tạng, Vía Dược Sư, Lục/Thập Trai).
 */

import { solarToLunar } from '@/lib/calendar';

export type CalendarEventGroup = 'holiday' | 'buddhist' | 'fasting';
export type FastingCalendarMode = 'none' | 'luc_trai' | 'thap_trai';

export interface UpcomingCalendarEvent {
  id: string;
  title: string;
  group: CalendarEventGroup;
  subLabel: string;
  solarDate: { year: number; month: number; day: number };
  lunarDate: { year: number; month: number; day: number; isLeap: boolean };
  solarLabel: string;
  lunarLabel: string;
  daysRemaining: number;
  countdownLabel: string;
  meaning: string;
  suggestedPractice: string;
  isMajor: boolean;
}

interface EventTemplate {
  idSuffix: string;
  title: string;
  group: CalendarEventGroup;
  subLabel: string;
  meaning: string;
  suggestedPractice: string;
  isMajor: boolean;
}

const SOLAR_HOLIDAYS: Record<string, EventTemplate> = {
  '1-1': {
    idSuffix: 'tet_duong',
    title: 'Tết Dương Lịch',
    group: 'holiday',
    subLabel: 'Lễ Tết VN',
    meaning: 'Khởi đầu năm Dương lịch mới, dịp tổng kết mục tiêu và khởi động kế hoạch mới.',
    suggestedPractice: 'Viết mục tiêu năm mới, họp mặt gia đình và giữ tâm thế tích cực.',
    isMajor: true,
  },
  '4-30': {
    idSuffix: 'giai_phong',
    title: 'Ngày Giải Phóng Miền Nam (30/4)',
    group: 'holiday',
    subLabel: 'Ngày Lễ Lớn',
    meaning: 'Kỷ niệm ngày thống nhất đất nước 30/4, tưởng nhớ công ơn các thế hệ đi trước.',
    suggestedPractice: 'Sum họp gia đình, nghỉ ngơi tái tạo năng lượng và tri ân cội nguồn.',
    isMajor: true,
  },
  '5-1': {
    idSuffix: 'quoc_te_ld',
    title: 'Ngày Quốc Tế Lao Động (1/5)',
    group: 'holiday',
    subLabel: 'Ngày Lễ Lớn',
    meaning: 'Tôn vinh giá trị lao động sáng tạo và đóng góp của mọi ngành nghề trong xã hội.',
    suggestedPractice: 'Dành thời gian nghỉ ngơi cân bằng giữa công việc và sức khỏe.',
    isMajor: true,
  },
  '9-2': {
    idSuffix: 'quoc_khanh',
    title: 'Quốc Khánh Việt Nam (2/9)',
    group: 'holiday',
    subLabel: 'Ngày Lễ Lớn',
    meaning: 'Kỷ niệm ngày Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập (2/9/1945).',
    suggestedPractice: 'Tưởng nhớ cội nguồn dân tộc, quây quần cùng người thân.',
    isMajor: true,
  },
};

function getVietnamTodayStart(baseDate = new Date()): { year: number; month: number; day: number } {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const [y, m, d] = fmt.format(baseDate).split('-').map(Number);
    if (Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d)) {
      return { year: y, month: m, day: d };
    }
  } catch {
    // ignore
  }
  return {
    year: baseDate.getFullYear(),
    month: baseDate.getMonth() + 1,
    day: baseDate.getDate(),
  };
}

function formatCountdown(days: number): string {
  if (days === 0) return 'Hôm nay';
  if (days === 1) return 'Ngày mai';
  return `Còn ${days} ngày`;
}

export function getUpcomingCalendarEvents(options?: {
  fromDate?: Date;
  windowDays?: number;
  filter?: 'all' | CalendarEventGroup;
  fastingMode?: FastingCalendarMode;
}): UpcomingCalendarEvent[] {
  const windowDays = Math.max(7, Math.min(180, options?.windowDays ?? 60));
  const filter = options?.filter ?? 'all';
  const fastingMode = options?.fastingMode ?? 'none';

  const start = getVietnamTodayStart(options?.fromDate ?? new Date());
  const startUtc = Date.UTC(start.year, start.month - 1, start.day);
  const events: UpcomingCalendarEvent[] = [];

  for (let offset = 0; offset <= windowDays; offset++) {
    const cur = new Date(startUtc + offset * 86_400_000);
    const y = cur.getUTCFullYear();
    const m = cur.getUTCMonth() + 1;
    const d = cur.getUTCDate();

    const next = new Date(startUtc + (offset + 1) * 86_400_000);
    let lunar: ReturnType<typeof solarToLunar>;
    let nextLunar: ReturnType<typeof solarToLunar>;
    try {
      lunar = solarToLunar(d, m, y);
      nextLunar = solarToLunar(next.getUTCDate(), next.getUTCMonth() + 1, next.getUTCFullYear());
    } catch {
      continue;
    }

    const isMonthEnd = nextLunar.day === 1;
    const isDayBeforeMonthEnd =
      (isMonthEnd === false && nextLunar.day === 30) ||
      (lunar.day === 28 && !isMonthEnd && (() => {
        try {
          const dayAfterNext = new Date(startUtc + (offset + 2) * 86_400_000);
          return solarToLunar(
            dayAfterNext.getUTCDate(),
            dayAfterNext.getUTCMonth() + 1,
            dayAfterNext.getUTCFullYear(),
          ).day === 1;
        } catch {
          return false;
        }
      })());

    const solarLabel = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
    const lunarLabel = `${String(lunar.day).padStart(2, '0')}/${String(lunar.month).padStart(2, '0')}${lunar.isLeap ? ' nhuận' : ''} ÂL`;
    const countdownLabel = formatCountdown(offset);

    const pushEvent = (tpl: EventTemplate) => {
      if (filter !== 'all' && tpl.group !== filter) return;
      events.push({
        id: `${y}-${m}-${d}_${tpl.idSuffix}`,
        title: tpl.title,
        group: tpl.group,
        subLabel: tpl.subLabel,
        solarDate: { year: y, month: m, day: d },
        lunarDate: { year: lunar.year, month: lunar.month, day: lunar.day, isLeap: lunar.isLeap },
        solarLabel,
        lunarLabel,
        daysRemaining: offset,
        countdownLabel,
        meaning: tpl.meaning,
        suggestedPractice: tpl.suggestedPractice,
        isMajor: tpl.isMajor,
      });
    };

    // 1. Solar Vietnam Holidays
    const solarHit = SOLAR_HOLIDAYS[`${m}-${d}`];
    if (solarHit) pushEvent(solarHit);

    // 2. Lunar Traditional Vietnam Festivals (non-leap month)
    if (!lunar.isLeap) {
      if (lunar.month === 1 && lunar.day === 1) {
        pushEvent({
          idSuffix: 'tet_m1',
          title: 'Mùng 1 Tết Nguyên Đán',
          group: 'holiday',
          subLabel: 'Tết Cổ Truyền',
          meaning: 'Ngày đầu năm mới Âm lịch — lễ đoàn viên thiêng liêng nhất của người Việt.',
          suggestedPractice: 'Thắp hương gia tiên, chúc Tết ông bà cha mẹ, giữ lời nói cát lành.',
          isMajor: true,
        });
        pushEvent({
          idSuffix: 'via_dilac',
          title: 'Vía Đức Phật Di Lặc',
          group: 'buddhist',
          subLabel: 'Ngày Vía Phật Giáo',
          meaning: 'Kỷ niệm ngày Đản sanh Đức Phật Di Lặc — biểu tượng của hỷ xả, bao dung và an vui.',
          suggestedPractice: 'Ăn chay, niệm danh hiệu Phật, gieo niềm vui và lòng hoan hỷ đầu năm.',
          isMajor: true,
        });
      } else if (lunar.month === 1 && lunar.day === 2) {
        pushEvent({
          idSuffix: 'tet_m2',
          title: 'Mùng 2 Tết Nguyên Đán',
          group: 'holiday',
          subLabel: 'Tết Cổ Truyền',
          meaning: 'Ngày thăm hỏi bên ngoại, sum họp họ hàng và gắn kết tình thân.',
          suggestedPractice: 'Chúc Tết họ hàng, du xuân nhẹ nhàng và giữ hòa khí.',
          isMajor: true,
        });
      } else if (lunar.month === 1 && lunar.day === 3) {
        pushEvent({
          idSuffix: 'tet_m3',
          title: 'Mùng 3 Tết Nguyên Đán',
          group: 'holiday',
          subLabel: 'Tết Cổ Truyền',
          meaning: 'Ngày “Mùng ba Tết Thầy”, tri ân thầy cô và hóa vàng tiễn tổ tiên.',
          suggestedPractice: 'Thăm hỏi thầy cô, hóa vàng lễ tạ và chuẩn bị khai xuân.',
          isMajor: true,
        });
      } else if (lunar.month === 1 && lunar.day === 15) {
        pushEvent({
          idSuffix: 'nguyen_tieu',
          title: 'Tết Nguyên Tiêu (Rằm Tháng Giêng)',
          group: 'holiday',
          subLabel: 'Lễ Tết VN',
          meaning: 'Đêm trăng tròn đầu tiên của năm mới — lễ Thượng Nguyên cầu bình an cả năm.',
          suggestedPractice: 'Lễ Phật cầu an, ăn chay thanh đạm và sum họp gia đình.',
          isMajor: true,
        });
      } else if (lunar.month === 2 && lunar.day === 8) {
        pushEvent({
          idSuffix: 'phat_xuat_gia',
          title: 'Kỷ Niệm Đức Phật Xuất Gia',
          group: 'buddhist',
          subLabel: 'Ngày Vía Phật Giáo',
          meaning: 'Tưởng nhớ ngày Thái tử Tất Đạt Đa rời hoàng cung tầm đạo giải thoát khổ đau.',
          suggestedPractice: 'Tụng kinh, tọa thiền và buông bớt phiền não chấp niệm.',
          isMajor: true,
        });
      } else if (lunar.month === 2 && lunar.day === 15) {
        pushEvent({
          idSuffix: 'phat_niet_ban',
          title: 'Kỷ Niệm Đức Phật Nhập Niết Bàn',
          group: 'buddhist',
          subLabel: 'Ngày Vía Phật Giáo',
          meaning: 'Tưởng niệm Đức Phật Thích Ca nhập Đại Niết Bàn, nhắc nhở tinh tấn tu tập.',
          suggestedPractice: 'Ăn chay, trì niệm và sống tỉnh thức trong từng việc hàng ngày.',
          isMajor: true,
        });
      } else if (lunar.month === 2 && lunar.day === 19) {
        pushEvent({
          idSuffix: 'via_qta_1',
          title: 'Vía Bồ Tát Quán Thế Âm Đản Sanh',
          group: 'buddhist',
          subLabel: 'Ngày Vía Phật Giáo',
          meaning: 'Ngày vía đức Quán Thế Âm — biểu trưng của tâm đại bi lắng nghe và cứu khổ.',
          suggestedPractice: 'Ăn chay, niệm danh hiệu Quán Thế Âm, thực hành lắng nghe yêu thương.',
          isMajor: true,
        });
      } else if (lunar.month === 3 && lunar.day === 3) {
        pushEvent({
          idSuffix: 'han_thuc',
          title: 'Tết Hàn Thực (3/3 ÂL)',
          group: 'holiday',
          subLabel: 'Lễ Tết VN',
          meaning: 'Tết bánh trôi bánh chay truyền thống, tưởng nhớ tổ tiên và nét đẹp thuần Việt.',
          suggestedPractice: 'Dâng bánh trôi bánh chay cúng gia tiên, sum vầy cùng người thân.',
          isMajor: true,
        });
      } else if (lunar.month === 3 && lunar.day === 10) {
        pushEvent({
          idSuffix: 'gio_to',
          title: 'Giỗ Tổ Hùng Vương (10/3 ÂL)',
          group: 'holiday',
          subLabel: 'Ngày Lễ Lớn',
          meaning: 'Quốc lễ tưởng nhớ công ơn các Vua Hùng dựng nước Văn Lang.',
          suggestedPractice: 'Hướng về cội nguồn dân tộc, thắp hương tri ân tổ tiên.',
          isMajor: true,
        });
      } else if (lunar.month === 4 && lunar.day === 15) {
        pushEvent({
          idSuffix: 'phat_dan',
          title: 'Đại Lễ Phật Đản (Vesak · 15/4 ÂL)',
          group: 'buddhist',
          subLabel: 'Đại Lễ Phật Giáo',
          meaning: 'Kỷ niệm ngày Đản sanh Đức Phật Thích Ca Mâu Ni — đại lễ thiêng liêng toàn cầu.',
          suggestedPractice: 'Tắm Phật, ăn chay, làm việc thiện và lan tỏa tâm từ bi.',
          isMajor: true,
        });
      } else if (lunar.month === 5 && lunar.day === 5) {
        pushEvent({
          idSuffix: 'doan_ngo',
          title: 'Tết Đoan Ngọ (5/5 ÂL)',
          group: 'holiday',
          subLabel: 'Lễ Tết VN',
          meaning: 'Tết giữa năm (Tết giết sâu bọ), chăm sóc sức khỏe mùa hạ và cúng tổ tiên.',
          suggestedPractice: 'Dùng cơm rượu nếp, trái cây mùa hè và giữ gìn vệ sinh thân tâm.',
          isMajor: true,
        });
      } else if (lunar.month === 6 && lunar.day === 19) {
        pushEvent({
          idSuffix: 'via_qta_2',
          title: 'Vía Bồ Tát Quán Thế Âm Thành Đạo',
          group: 'buddhist',
          subLabel: 'Ngày Vía Phật Giáo',
          meaning: 'Kỷ niệm ngày Bồ Tát Quán Thế Âm chứng đắc đạo quả, soi sáng hạnh từ bi.',
          suggestedPractice: 'Ăn chay, tụng Phẩm Phổ Môn và làm việc thiện lành.',
          isMajor: true,
        });
      } else if (lunar.month === 7 && lunar.day === 15) {
        pushEvent({
          idSuffix: 'vu_lan',
          title: 'Đại Lễ Vu Lan Báo Hiếu (15/7 ÂL)',
          group: 'buddhist',
          subLabel: 'Đại Lễ & Truyền Thống',
          meaning: 'Mùa báo hiếu cha mẹ hiện tiền và cầu siêu cửu huyền thất tổ.',
          suggestedPractice: 'Cài hoa hồng tưởng nhớ song thân, thăm nom cha mẹ, ăn chay bố thí.',
          isMajor: true,
        });
      } else if (lunar.month === 7 && isMonthEnd) {
        pushEvent({
          idSuffix: 'via_diatang',
          title: 'Vía Bồ Tát Địa Tạng Vương',
          group: 'buddhist',
          subLabel: 'Ngày Vía Phật Giáo',
          meaning: 'Tưởng nhớ đại nguyện độ sanh và hạnh hiếu sâu dày của Bồ Tát Địa Tạng.',
          suggestedPractice: 'Ăn chay, tụng kinh Địa Tạng và hồi hướng công đức cho gia quyến.',
          isMajor: true,
        });
      } else if (lunar.month === 8 && lunar.day === 15) {
        pushEvent({
          idSuffix: 'trung_thu',
          title: 'Tết Trung Thu (15/8 ÂL)',
          group: 'holiday',
          subLabel: 'Tết Cổ Truyền',
          meaning: 'Tết trông trăng đoàn viên, chúc mừng mùa màng và dành niềm vui cho thiếu nhi.',
          suggestedPractice: 'Thưởng trà bánh Trung Thu, phá cỗ đoàn viên cùng gia đình.',
          isMajor: true,
        });
      } else if (lunar.month === 9 && lunar.day === 9) {
        pushEvent({
          idSuffix: 'trung_cuu',
          title: 'Tết Trùng Cửu (9/9 ÂL)',
          group: 'holiday',
          subLabel: 'Lễ Truyền Thống',
          meaning: 'Ngày kính lão trường thọ, thưởng cúc và đăng cao cầu bình an.',
          suggestedPractice: 'Thăm hỏi người cao tuổi trong nhà, uống trà hoa cúc dưỡng sinh.',
          isMajor: false,
        });
      } else if (lunar.month === 9 && lunar.day === 19) {
        pushEvent({
          idSuffix: 'via_qta_3',
          title: 'Vía Bồ Tát Quán Thế Âm Xuất Gia',
          group: 'buddhist',
          subLabel: 'Ngày Vía Phật Giáo',
          meaning: 'Kỷ niệm ngày Bồ Tát Quán Thế Âm phát nguyện xuất gia hành Bồ Tát đạo.',
          suggestedPractice: 'Ăn chay, niệm Phật và thực hành nhẫn nhục, từ ái.',
          isMajor: true,
        });
      } else if (lunar.month === 9 && isMonthEnd) {
        pushEvent({
          idSuffix: 'via_duocsu',
          title: 'Vía Đức Phật Dược Sư',
          group: 'buddhist',
          subLabel: 'Ngày Vía Phật Giáo',
          meaning: 'Kỷ niệm ngày Vía Đức Phật Dược Sư Lưu Ly Quang — biểu tượng chữa lành thân tâm.',
          suggestedPractice: 'Cầu sức khỏe an khang, chăm sóc giấc ngủ và gieo nhân lành cứu giúp người đau yếu.',
          isMajor: true,
        });
      } else if (lunar.month === 11 && lunar.day === 17) {
        pushEvent({
          idSuffix: 'via_adida',
          title: 'Vía Đức Phật A Di Đà (17/11 ÂL)',
          group: 'buddhist',
          subLabel: 'Ngày Vía Phật Giáo',
          meaning: 'Ngày vía Đức Phật A Di Đà (Vô Lượng Quang, Vô Lượng Thọ).',
          suggestedPractice: 'Ăn chay, niệm Phật nhất tâm và gieo duyên thiện lành.',
          isMajor: true,
        });
      } else if (lunar.month === 12 && lunar.day === 8) {
        pushEvent({
          idSuffix: 'phat_thanh_dao',
          title: 'Lễ Đức Phật Thích Ca Thành Đạo (8/12 ÂL)',
          group: 'buddhist',
          subLabel: 'Ngày Vía Phật Giáo',
          meaning: 'Kỷ niệm ngày Đức Phật giác ngộ hoàn toàn dưới cội Bồ Đề.',
          suggestedPractice: 'Tọa thiền quán chiếu, ăn chay và nuôi dưỡng trí tuệ tỉnh thức.',
          isMajor: true,
        });
      } else if (lunar.month === 12 && lunar.day === 23) {
        pushEvent({
          idSuffix: 'ong_tao',
          title: 'Lễ Tiễn Ông Công Ông Táo (23/12 ÂL)',
          group: 'holiday',
          subLabel: 'Tết Cổ Truyền',
          meaning: 'Nghi lễ truyền thống tiễn Táo Quân chầu trời, mở đầu không khí chuẩn bị đón Tết.',
          suggestedPractice: 'Dọn dẹp gian bếp sạch sẽ, làm lễ cúng gọn gàng ấm cúng.',
          isMajor: true,
        });
      } else if (lunar.month === 12 && isMonthEnd) {
        pushEvent({
          idSuffix: 'tat_nien',
          title: `Tất Niên · Giao Thừa (${lunar.day}/12 ÂL)`,
          group: 'holiday',
          subLabel: 'Tết Cổ Truyền',
          meaning: 'Ngày cuối năm Âm lịch — sum họp bữa cơm Tất Niên và đón thời khắc Giao Thừa.',
          suggestedPractice: 'Hoàn tất việc cũ, tạ ơn năm qua và quây quần cùng gia đình đón xuân.',
          isMajor: true,
        });
      }
    }

    // 3. Periodic Buddhist Mùng 1 (Sóc) & Rằm (Vọng) — avoid duplicating Tết M1 / Nguyên Tiêu / Phật Đản / Vu Lan
    const alreadyHasMajorBuddhistToday = events.some(
      (ev) => ev.solarLabel === solarLabel && ev.group === 'buddhist',
    );
    if (lunar.day === 1 && !alreadyHasMajorBuddhistToday) {
      pushEvent({
        idSuffix: 'mung1_soc',
        title: `Mùng 1 Tháng ${lunar.month}${lunar.isLeap ? ' Nhuận' : ''} (Ngày Sóc)`,
        group: 'buddhist',
        subLabel: 'Định kỳ Phật Giáo',
        meaning: 'Ngày đầu tháng Âm lịch — dịp khởi tâm thiện lành, lễ Phật và thắp hương gia tiên.',
        suggestedPractice: 'Ăn chay, giữ lời nói ôn hòa, dọn gọn không gian sống và lập kế hoạch tháng mới.',
        isMajor: false,
      });
    } else if (lunar.day === 15 && !alreadyHasMajorBuddhistToday) {
      pushEvent({
        idSuffix: 'ram_vong',
        title: `Ngày Rằm Tháng ${lunar.month}${lunar.isLeap ? ' Nhuận' : ''} (Ngày Vọng)`,
        group: 'buddhist',
        subLabel: 'Định kỳ Phật Giáo',
        meaning: 'Ngày trăng tròn giữa tháng Âm lịch — thời điểm quán chiếu thân tâm và tu tập thanh tịnh.',
        suggestedPractice: 'Ăn chay thanh đạm, tụng kinh/thiền định và làm một việc thiện nhỏ.',
        isMajor: false,
      });
    }

    // 4. Optional Fasting Calendar (Lục Trai / Thập Trai)
    if (fastingMode !== 'none') {
      const isLucTrai =
        lunar.day === 8 ||
        lunar.day === 14 ||
        lunar.day === 15 ||
        lunar.day === 23 ||
        isDayBeforeMonthEnd ||
        isMonthEnd;
      const isThapTrai =
        isLucTrai ||
        lunar.day === 1 ||
        lunar.day === 18 ||
        lunar.day === 24 ||
        lunar.day === 28;

      const matchedFasting = fastingMode === 'luc_trai' ? isLucTrai : isThapTrai;
      if (matchedFasting) {
        pushEvent({
          idSuffix: `fasting_${fastingMode}`,
          title:
            fastingMode === 'luc_trai'
              ? `Ngày Ăn Chay Lục Trai (${lunar.day}/${lunar.month} ÂL)`
              : `Ngày Ăn Chay Thập Trai (${lunar.day}/${lunar.month} ÂL)`,
          group: 'fasting',
          subLabel: fastingMode === 'luc_trai' ? 'Lục Trai (6 ngày/tháng)' : 'Thập Trai (10 ngày/tháng)',
          meaning: 'Ngày trai giới truyền thống giúp thanh lọc thân thể, nuôi dưỡng tâm từ và sự tỉnh táo.',
          suggestedPractice: 'Dùng bữa chay thanh đạm, giảm sát sinh, hạn chế nóng giận và tĩnh tâm.',
          isMajor: false,
        });
      }
    }
  }

  return events;
}

