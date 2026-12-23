import { SUPPORTED_YEAR_MAX, SUPPORTED_YEAR_MIN } from './lunar.js';

export function getDaysInSolarMonth(year: number, month: number): number {
  if (month === 2) {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeap ? 29 : 28;
  }
  if ([4, 6, 9, 11].includes(month)) return 30;
  return 31;
}

export interface HybridDateValidation {
  valid: boolean;
  error: string | null;
}

export function validateBirthDateFields(params: {
  dayStr: string;
  monthStr: string;
  yearStr: string;
  calendarType: 'solar' | 'lunar';
  hourStr?: string;
  minuteStr?: string;
  includeTime?: boolean;
}): HybridDateValidation {
  const y = Number(params.yearStr);
  const m = Number(params.monthStr);
  const d = Number(params.dayStr);

  if (!params.dayStr.trim() || !params.monthStr.trim() || !params.yearStr.trim()) {
    return { valid: false, error: 'Vui lòng nhập đầy đủ Ngày, Tháng, Năm sinh.' };
  }
  if (!Number.isInteger(y) || y < SUPPORTED_YEAR_MIN || y > SUPPORTED_YEAR_MAX) {
    return {
      valid: false,
      error: `Năm sinh cần nằm trong khoảng ${SUPPORTED_YEAR_MIN}–${SUPPORTED_YEAR_MAX}.`,
    };
  }
  if (!Number.isInteger(m) || m < 1 || m > 12) {
    return { valid: false, error: 'Tháng sinh cần nằm trong khoảng 01–12.' };
  }
  const maxDay = params.calendarType === 'lunar' ? 30 : getDaysInSolarMonth(y, m);
  if (!Number.isInteger(d) || d < 1 || d > maxDay) {
    return {
      valid: false,
      error:
        params.calendarType === 'lunar'
          ? `Ngày âm lịch tháng ${m} cần nằm trong khoảng 01–30.`
          : `Tháng ${m}/${y} dương lịch chỉ có tối đa ${maxDay} ngày.`,
    };
  }
  if (params.includeTime) {
    const h = Number(params.hourStr ?? '');
    const mi = Number(params.minuteStr ?? '');
    if (params.hourStr === '' || !Number.isInteger(h) || h < 0 || h > 23) {
      return { valid: false, error: 'Giờ sinh cần từ 00 đến 23.' };
    }
    if (params.minuteStr === '' || !Number.isInteger(mi) || mi < 0 || mi > 59) {
      return { valid: false, error: 'Phút sinh cần từ 00 đến 59.' };
    }
  }
  return { valid: true, error: null };
}
