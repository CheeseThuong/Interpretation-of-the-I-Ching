/**
 * Thần Số Học Đồng Bộ (Pythagorean Numerology Engine — PHẦN 5.3).
 *
 * Deterministic computation from Full Name (Vietnamese diacritic-normalized) & Solar Birth Date:
 * - Life Path (Số Chủ Đạo): 1..9, Master 11, 22, 33
 * - Expression / Destiny (Số Sứ Mệnh): full name letters
 * - Soul Urge (Số Linh Hồn): vowels (A, E, I, O, U + contextual Y)
 * - Personality (Số Nhân Cách): consonants
 * - Personal Year (Năm Cá Nhân hiện tại)
 * - 4 Life Pinnacles (4 Đỉnh Cao Cuộc Đời) with exact age milestones
 */

const PYTHAGOREAN_MAP: Record<string, number> = {
  A: 1, J: 1, S: 1,
  B: 2, K: 2, T: 2,
  C: 3, L: 3, U: 3,
  D: 4, M: 4, V: 4,
  E: 5, N: 5, W: 5,
  F: 6, O: 6, X: 6,
  G: 7, P: 7, Y: 7,
  H: 8, Q: 8, Z: 8,
  I: 9, R: 9,
};

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, (ch) => (ch === 'đ' ? 'd' : 'D'))
    .toUpperCase()
    .replace(/[^A-Z\s]/g, '');
}

function reduceNumber(n: number, keepMaster = true): number {
  let curr = Math.abs(Math.trunc(n));
  while (curr > 9) {
    if (keepMaster && (curr === 11 || curr === 22 || curr === 33)) return curr;
    curr = String(curr)
      .split('')
      .reduce((acc, ch) => acc + Number(ch), 0);
  }
  return curr === 0 ? 1 : curr;
}

export interface NumerologyMeaning {
  number: number;
  title: string;
  keywords: string;
  summary: string;
  advice: string;
}

const NUMBER_MEANINGS: Record<number, NumerologyMeaning> = {
  1: {
    number: 1,
    title: 'Người Tiên Phong & Tự Chủ',
    keywords: 'Độc lập · Khởi xướng · Bản lĩnh',
    summary: 'Mang năng lượng dẫn đầu, giàu ý chí tự lập và dám tự mở lối đi riêng thay vì đi theo khuôn mẫu có sẵn.',
    advice: 'Lắng nghe thêm góc nhìn cộng sự để biến sự quyết đoán thành sức mạnh tập thể bền vững.',
  },
  2: {
    number: 2,
    title: 'Người Kết Nối & Hòa Giải',
    keywords: 'Tinh tế · Đồng cảm · Hợp tác',
    summary: 'Nhạy bén với cảm xúc người khác, khéo gắn kết quan hệ và tạo ra môi trường làm việc hài hòa, bền bỉ.',
    advice: 'Đặt ranh giới cá nhân rõ ràng và tin vào chính kiến của mình khi cần đưa ra lựa chọn.',
  },
  3: {
    number: 3,
    title: 'Người Sáng Tạo & Truyền Cảm Hứng',
    keywords: 'Diễn đạt · Lạc quan · Nghệ thuật',
    summary: 'Có duyên ngôn từ, tư duy linh hoạt và khả năng lan tỏa năng lượng tích cực qua sáng tạo, giao tiếp.',
    advice: 'Tập trung hoàn thiện từng dự án trọng tâm đến đích thay vì phân tán cho quá nhiều ý tưởng cùng lúc.',
  },
  4: {
    number: 4,
    title: 'Người Kiến Tạo Nền Móng',
    keywords: 'Kỷ luật · Thực tế · Bền bỉ',
    summary: 'Coi trọng quy trình, chữ tín và tính thực thi chắc chắn — càng đi đường dài càng xây được nền tảng vững.',
    advice: 'Giữ thêm sự linh hoạt trước đổi mới công nghệ để mở rộng quy mô thành quả.',
  },
  5: {
    number: 5,
    title: 'Người Khám Phá & Tự Do',
    keywords: 'Linh hoạt · Đổi mới · Trải nghiệm',
    summary: 'Ưa dịch chuyển, thích học hỏi đa lĩnh vực và xoay xở rất nhanh khi hoàn cảnh thay đổi.',
    advice: 'Xây một khung kỷ luật tối thiểu về tài chính và mục tiêu quý để biến sự linh hoạt thành tích lũy thật.',
  },
  6: {
    number: 6,
    title: 'Người Chăm Lo & Trách Nhiệm',
    keywords: 'Gia đạo · Tận tâm · Thẩm mỹ',
    summary: 'Giàu lòng nhân hậu, có gu thẩm mỹ tinh tế và luôn muốn kiến tạo tổ ấm cùng cộng đồng văn minh.',
    advice: 'Biết chăm sóc sức khỏe và thời gian nghỉ ngơi cho chính mình trước khi gánh vác phần việc của mọi người.',
  },
  7: {
    number: 7,
    title: 'Người Chiêm Nghiệm & Tri Thức',
    keywords: 'Phân tích · Chiều sâu · Nội tâm',
    summary: 'Có tư duy nghiên cứu sắc bén, thích tìm hiểu tận gốc bản chất sự việc và có trực giác sâu lắng.',
    advice: 'Mở lòng chia sẻ tri thức đã đúc kết với cộng đồng thay vì giữ quá nhiều suy tư một mình.',
  },
  8: {
    number: 8,
    title: 'Người Điều Hành & Thành Tựu',
    keywords: 'Quản trị · Tài chính · Tầm vóc',
    summary: 'Mạnh về tư duy tổ chức, nắm bắt cơ hội vật chất và khả năng điều phối nguồn lực quy mô lớn.',
    advice: 'Cân bằng giữa tham vọng thành tựu với đời sống tinh thần và sự minh bạch dài hạn.',
  },
  9: {
    number: 9,
    title: 'Người Nhân Văn & Lý Tưởng',
    keywords: 'Bao dung · Phụng sự · Tầm nhìn rộng',
    summary: 'Sống có lý tưởng, rộng lượng và mong muốn tạo ra giá trị tích cực lâu dài cho xã hội.',
    advice: 'Gắn lý tưởng đẹp với kế hoạch hành động cụ thể từng tháng để tạo tác động thực tế.',
  },
  11: {
    number: 11,
    title: 'Số Master 11 · Trực Giác & Khai Sáng',
    keywords: 'Nhạy cảm cao · Truyền cảm hứng · Tầm nhìn',
    summary: 'Biên độ cảm nhận sâu sắc, có năng lực thấu hiểu con người và khơi gợi nhận thức mới cho tập thể.',
    advice: 'Giữ nhịp sống cân bằng, tránh quá tải cảm xúc bằng cách rèn thói quen thiền định và kỷ luật thực tế.',
  },
  22: {
    number: 22,
    title: 'Số Master 22 · Kiến Trúc Sư Đại Cục',
    keywords: 'Tầm vóc · Thực thi · Di sản',
    summary: 'Kết hợp trực giác lớn của số 11 với kỷ luật thực tế của số 4 — có tiềm năng biến tầm nhìn lớn thành công trình thực.',
    advice: 'Chia mục tiêu dài hạn thành các cột mốc 90 ngày rõ ràng và xây đội ngũ đồng hành tin cậy.',
  },
  33: {
    number: 33,
    title: 'Số Master 33 · Dẫn Dắt & Chữa Lành',
    keywords: 'Bác ái · Giáo dục · Nâng đỡ',
    summary: 'Năng lượng phụng sự, giảng dạy và nâng đỡ tinh thần người khác bằng lòng chân thành và trí tuệ.',
    advice: 'Giữ sự điềm tĩnh và ranh giới lành mạnh để lan tỏa thiện ý lâu dài mà không kiệt sức.',
  },
};

const PERSONAL_YEAR_THEMES: Record<number, { title: string; focus: string }> = {
  1: { title: 'Năm Khởi Đầu Chu Kỳ Mới', focus: 'Mạnh dạn gieo hạt, mở dự án mới, đổi mới bản thân và chốt hướng đi 9 năm tới.' },
  2: { title: 'Năm Hợp Tác & Nuôi Dưỡng', focus: 'Kiên nhẫn bồi đắp quan hệ, lắng nghe cộng sự, chú trọng chi tiết và giữ nhịp bền.' },
  3: { title: 'Năm Sáng Tạo & Mở Rộng Giao Tiếp', focus: 'Thể hiện năng lực, xây thương hiệu cá nhân, kết nối mạng lưới mới.' },
  4: { title: 'Năm Củng Cố Nền Móng & Kỷ Luật', focus: 'Chuẩn hóa quy trình, tích lũy tài chính, chăm sóc sức khỏe và hoàn thiện kỹ năng cốt lõi.' },
  5: { title: 'Năm Chuyển Mình & Đổi Mới', focus: 'Đón nhận cơ hội di chuyển, thử nghiệm mô hình mới và thoát khỏi lối mòn cũ.' },
  6: { title: 'Năm Gia Đạo & Trách Nhiệm', focus: 'Chăm lo gia đình, nâng cấp không gian sống và gánh vác vị trí uy tín hơn.' },
  7: { title: 'Năm Chiêm Nghiệm & Đào Sâu Chuyên Môn', focus: 'Học sâu, nghiên cứu, tinh lọc chiến lược và bồi dưỡng nội lực tinh thần.' },
  8: { title: 'Năm Thu Hoạch & Bứt Phá Thành Tựu', focus: 'Chốt thành quả lớn về sự nghiệp, tài chính và quản trị nguồn lực quyết đoán.' },
  9: { title: 'Năm Tổng Kết & Chuyển Giao', focus: 'Hoàn tất việc tồn đọng, buông bỏ gánh nặng không còn phù hợp để đón chu kỳ mới.' },
};

export interface NumerologyPinnacle {
  index: 1 | 2 | 3 | 4;
  number: number;
  ageRange: string;
  yearRange: string;
  meaning: NumerologyMeaning;
}

export interface NumerologyProfile {
  fullName: string;
  normalizedName: string;
  solarBirthDate: string;
  targetYear: number;
  lifePath: NumerologyMeaning;
  destiny: NumerologyMeaning;
  soulUrge: NumerologyMeaning;
  personality: NumerologyMeaning;
  personalYear: {
    number: number;
    title: string;
    focus: string;
  };
  pinnacles: NumerologyPinnacle[];
}

export function computeNumerologyProfile(params: {
  fullName: string;
  day: number;
  month: number;
  year: number;
  targetYear?: number;
}): NumerologyProfile {
  const targetYear = params.targetYear ?? new Date().getFullYear();
  const cleanName = stripVietnameseDiacritics(params.fullName || 'CHU DICH THU VIEN');
  const lettersOnly = cleanName.replace(/\s+/g, '');

  // 1. Life Path (reduce Day, Month, Year separately then sum — canonical Pythagorean)
  const rDay = reduceNumber(params.day, true);
  const rMonth = reduceNumber(params.month, true);
  const rYear = reduceNumber(
    String(params.year)
      .split('')
      .reduce((a, c) => a + Number(c), 0),
    true,
  );
  const lifePathNum = reduceNumber(rDay + rMonth + rYear, true);

  // 2. Expression / Destiny, Soul Urge, Personality
  let totalNameSum = 0;
  let vowelSum = 0;
  let consonantSum = 0;

  for (let i = 0; i < lettersOnly.length; i++) {
    const ch = lettersOnly[i];
    const val = PYTHAGOREAN_MAP[ch] ?? 0;
    totalNameSum += val;
    const isVowel =
      VOWELS.has(ch) ||
      (ch === 'Y' && !VOWELS.has(lettersOnly[i - 1] || '') && !VOWELS.has(lettersOnly[i + 1] || ''));
    if (isVowel) vowelSum += val;
    else consonantSum += val;
  }

  const destinyNum = reduceNumber(totalNameSum || lifePathNum, true);
  const soulNum = reduceNumber(vowelSum || 1, true);
  const personalityNum = reduceNumber(consonantSum || 1, true);

  // 3. Personal Year (1..9)
  const pyYearDigitSum = String(targetYear)
    .split('')
    .reduce((a, c) => a + Number(c), 0);
  const pyNum = reduceNumber(reduceNumber(params.day, false) + reduceNumber(params.month, false) + pyYearDigitSum, false);

  // 4. Four Life Pinnacles (36 - single-digit Life Path)
  const baseLifeDigit = reduceNumber(lifePathNum, false);
  const p1EndAge = 36 - baseLifeDigit;
  const p2EndAge = p1EndAge + 9;
  const p3EndAge = p2EndAge + 9;

  const dSingle = reduceNumber(params.day, false);
  const mSingle = reduceNumber(params.month, false);
  const ySingle = reduceNumber(rYear, false);

  const p1Num = reduceNumber(mSingle + dSingle, true);
  const p2Num = reduceNumber(dSingle + ySingle, true);
  const p3Num = reduceNumber(p1Num + p2Num, true);
  const p4Num = reduceNumber(mSingle + ySingle, true);

  const lookup = (n: number) => NUMBER_MEANINGS[n] ?? NUMBER_MEANINGS[reduceNumber(n, false)];

  const pinnacles: NumerologyPinnacle[] = [
    {
      index: 1,
      number: p1Num,
      ageRange: `0 – ${p1EndAge} tuổi`,
      yearRange: `${params.year} – ${params.year + p1EndAge}`,
      meaning: lookup(p1Num),
    },
    {
      index: 2,
      number: p2Num,
      ageRange: `${p1EndAge + 1} – ${p2EndAge} tuổi`,
      yearRange: `${params.year + p1EndAge + 1} – ${params.year + p2EndAge}`,
      meaning: lookup(p2Num),
    },
    {
      index: 3,
      number: p3Num,
      ageRange: `${p2EndAge + 1} – ${p3EndAge} tuổi`,
      yearRange: `${params.year + p2EndAge + 1} – ${params.year + p3EndAge}`,
      meaning: lookup(p3Num),
    },
    {
      index: 4,
      number: p4Num,
      ageRange: `Từ ${p3EndAge + 1} tuổi trở đi`,
      yearRange: `Từ năm ${params.year + p3EndAge + 1}`,
      meaning: lookup(p4Num),
    },
  ];

  const pyTheme = PERSONAL_YEAR_THEMES[pyNum] ?? PERSONAL_YEAR_THEMES[1];

  return {
    fullName: params.fullName.trim() || 'Mệnh Chủ',
    normalizedName: cleanName || 'CHU DICH THU VIEN',
    solarBirthDate: `${String(params.day).padStart(2, '0')}/${String(params.month).padStart(2, '0')}/${params.year}`,
    targetYear,
    lifePath: lookup(lifePathNum),
    destiny: lookup(destinyNum),
    soulUrge: lookup(soulNum),
    personality: lookup(personalityNum),
    personalYear: {
      number: pyNum,
      title: pyTheme.title,
      focus: pyTheme.focus,
    },
    pinnacles,
  };
}

