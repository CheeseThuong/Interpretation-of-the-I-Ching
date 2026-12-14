/**
 * Phong Thủy Số — Deterministic Phone Number & Vietnam License Plate Evaluator (0–100%) (PHẦN 3).
 *
 * ZERO Math.random() — every single score is transparently calculated from documented rules:
 * - Phone Number (6 criteria):
 *   1. Ngũ Hành dãy số & 4 số cuối vs Bản Mệnh / Dụng Thần
 *   2. Cân bằng Âm – Dương (tỷ lệ chẵn/lẻ phối hợp Âm/Dương mệnh chủ)
 *   3. Quẻ Kinh Dịch (chia 8 / chia 6 → Quẻ Chủ, Quẻ Hỗ, Quẻ Biến)
 *   4. Du Niên Bát Du trên các cặp số liền kề (4 Cát vs 4 Hung)
 *   5. Tổng nút (0–9) & Vận khí Cửu Tinh (Vận 9: số 8, số 9)
 *   6. Độ khớp Mục đích sử dụng (Công danh · Kinh doanh · Tình duyên · Bình an)
 *
 * - Vietnam License Plate (4-digit & 5-digit Smart Parser + 5 criteria):
 *   1. Tổng nút biển số & ý nghĩa dân gian chuẩn
 *   2. Ngũ Hành dãy số biển vs Bản Mệnh & Dụng Thần
 *   3. Cân bằng Âm – Dương
 *   4. Quẻ Kinh Dịch & Du Niên Bát Du
 *   5. Độ hợp Màu Xe + Top màu xe hợp mệnh nhất
 */

import { getYearPillar } from '../calendar';
import { HEXAGRAMS_FULL } from '../../data/hexagramsFull';
import type { FiveElement } from '../../types';
import type { ZiWeiChart } from '../ziwei';
import { computeBatTrachProfile } from './batTrachEngine';

export type PhonePurpose = 'cong_danh' | 'kinh_doanh' | 'tinh_duyen' | 'binh_an';

export const PHONE_PURPOSES: Record<PhonePurpose, { label: string; preferredStars: string[] }> = {
  cong_danh: {
    label: 'Công danh · Sự nghiệp · Thăng tiến',
    preferredStars: ['Diên Niên', 'Sinh Khí'],
  },
  kinh_doanh: {
    label: 'Kinh doanh · Tài lộc · Giao thương',
    preferredStars: ['Thiên Y', 'Sinh Khí'],
  },
  tinh_duyen: {
    label: 'Tình duyên · Gia đạo · Hòa hợp',
    preferredStars: ['Thiên Y', 'Diên Niên'],
  },
  binh_an: {
    label: 'Bình an · Ổn định · Học thuật',
    preferredStars: ['Phục Vị', 'Thiên Y'],
  },
};

export type VehicleColorKey =
  | 'trang_bac'
  | 'den_xanh_dam'
  | 'do_cam_hong'
  | 'vang_nau_kem'
  | 'xanh_la_reu';

export const VEHICLE_COLORS: Record<
  VehicleColorKey,
  { label: string; element: FiveElement; displaySwatches: string }
> = {
  trang_bac: { label: 'Trắng / Bạc / Xám ghi', element: 'Kim', displaySwatches: 'Hành Kim' },
  den_xanh_dam: { label: 'Đen / Xanh đen / Xanh lam đậm', element: 'Thủy', displaySwatches: 'Hành Thủy' },
  do_cam_hong: { label: 'Đỏ / Đỏ đô / Cam / Tím', element: 'Hỏa', displaySwatches: 'Hành Hỏa' },
  vang_nau_kem: { label: 'Vàng cát / Nâu đất / Vàng đồng / Kem', element: 'Thổ', displaySwatches: 'Hành Thổ' },
  xanh_la_reu: { label: 'Nâu gỗ / Xanh ô-liu trầm (Hành Mộc)', element: 'Mộc', displaySwatches: 'Hành Mộc' },
};

export interface OwnerFengShuiMeta {
  fullName: string;
  birthYear: number;
  gender: 'male' | 'female';
  canChiYear: string;
  napAmName: string;
  element: FiveElement;
  polarity: 'Dương' | 'Âm';
  cungPhiName: string;
  favorableElements: FiveElement[];
  fromActiveChart: boolean;
}

const ELEMENT_GENERATES: Record<FiveElement, FiveElement> = {
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
  Kim: 'Thủy',
  Thủy: 'Mộc',
};

const ELEMENT_CONTROLS: Record<FiveElement, FiveElement> = {
  Mộc: 'Thổ',
  Thổ: 'Thủy',
  Thủy: 'Hỏa',
  Hỏa: 'Kim',
  Kim: 'Mộc',
};

/** Hà Đồ / Ngũ Hành chữ số chuẩn */
const DIGIT_ELEMENT: Record<number, FiveElement> = {
  1: 'Thủy',
  6: 'Thủy',
  2: 'Hỏa',
  7: 'Hỏa',
  3: 'Mộc',
  8: 'Mộc',
  4: 'Kim',
  9: 'Kim',
  5: 'Thổ',
  0: 'Thổ',
};

/** Bát Cực Linh Số (Du Niên Bát Du) pair map */
const DU_NIEN_MAP: Record<string, { star: string; isGood: boolean; note: string }> = {
  '14': { star: 'Sinh Khí', isGood: true, note: 'Quý nhân phù trợ, cơ hội mở rộng, tinh thần lạc quan' },
  '41': { star: 'Sinh Khí', isGood: true, note: 'Quý nhân phù trợ, cơ hội mở rộng, tinh thần lạc quan' },
  '67': { star: 'Sinh Khí', isGood: true, note: 'Nhân duyên tốt, dễ gặp người nâng đỡ trong công việc' },
  '76': { star: 'Sinh Khí', isGood: true, note: 'Nhân duyên tốt, dễ gặp người nâng đỡ trong công việc' },
  '39': { star: 'Sinh Khí', isGood: true, note: 'Sinh khí dồi dào, năng lượng tích cực thu hút thiện chí' },
  '93': { star: 'Sinh Khí', isGood: true, note: 'Sinh khí dồi dào, năng lượng tích cực thu hút thiện chí' },
  '28': { star: 'Sinh Khí', isGood: true, note: 'Cát khí nhẹ nhàng, thuận giao tiếp và kết nối' },
  '82': { star: 'Sinh Khí', isGood: true, note: 'Cát khí nhẹ nhàng, thuận giao tiếp và kết nối' },

  '13': { star: 'Thiên Y', isGood: true, note: 'Tài lộc chính đáng, tình cảm chân thành, sáng suốt' },
  '31': { star: 'Thiên Y', isGood: true, note: 'Tài lộc chính đáng, tình cảm chân thành, sáng suốt' },
  '68': { star: 'Thiên Y', isGood: true, note: 'Lộc phát hanh thông, thuận kinh doanh và tích lũy' },
  '86': { star: 'Thiên Y', isGood: true, note: 'Lộc phát hanh thông, thuận kinh doanh và tích lũy' },
  '49': { star: 'Thiên Y', isGood: true, note: 'Tài vận ổn định, duyên lành trong hợp tác' },
  '94': { star: 'Thiên Y', isGood: true, note: 'Tài vận ổn định, duyên lành trong hợp tác' },
  '27': { star: 'Thiên Y', isGood: true, note: 'Thuận tài lộc nhỏ bền bỉ và chăm sóc sức khỏe' },
  '72': { star: 'Thiên Y', isGood: true, note: 'Thuận tài lộc nhỏ bền bỉ và chăm sóc sức khỏe' },

  '19': { star: 'Diên Niên', isGood: true, note: 'Năng lực lãnh đạo, chuyên môn vững, bản lĩnh tự chủ' },
  '91': { star: 'Diên Niên', isGood: true, note: 'Năng lực lãnh đạo, chuyên môn vững, bản lĩnh tự chủ' },
  '78': { star: 'Diên Niên', isGood: true, note: 'Trách nhiệm cao, giữ tài sản tốt và uy tín vững' },
  '87': { star: 'Diên Niên', isGood: true, note: 'Trách nhiệm cao, giữ tài sản tốt và uy tín vững' },
  '34': { star: 'Diên Niên', isGood: true, note: 'Kiên định, quản trị nhịp sống điều độ' },
  '43': { star: 'Diên Niên', isGood: true, note: 'Kiên định, quản trị nhịp sống điều độ' },
  '26': { star: 'Diên Niên', isGood: true, note: 'Cẩn trọng, giữ nhịp ổn định lâu dài' },
  '62': { star: 'Diên Niên', isGood: true, note: 'Cẩn trọng, giữ nhịp ổn định lâu dài' },

  '11': { star: 'Phục Vị', isGood: true, note: 'Điềm tĩnh, kiên trì tích lũy, hợp nghiên cứu & ổn định' },
  '22': { star: 'Phục Vị', isGood: true, note: 'Điềm tĩnh, kiên trì tích lũy, hợp nghiên cứu & ổn định' },
  '33': { star: 'Phục Vị', isGood: true, note: 'Ổn định nội lực, giữ nếp kỷ luật vững' },
  '44': { star: 'Phục Vị', isGood: true, note: 'Bền bỉ âm thầm, thận trọng trước biến động' },
  '66': { star: 'Phục Vị', isGood: true, note: 'Lộc bền vững, nhịp phát triển êm thuận' },
  '77': { star: 'Phục Vị', isGood: true, note: 'Chắc chắn, biết bảo toàn nguồn lực' },
  '88': { star: 'Phục Vị', isGood: true, note: 'Vượng khí ổn định, tích sản chắc tay' },
  '99': { star: 'Phục Vị', isGood: true, note: 'Trường cửu bền bỉ, vượng khí Vận 9' },

  '12': { star: 'Tuyệt Mệnh', isGood: false, note: 'Quyết đoán mạnh nhưng biên độ rủi ro cao, tránh đầu tư liều' },
  '21': { star: 'Tuyệt Mệnh', isGood: false, note: 'Quyết đoán mạnh nhưng biên độ rủi ro cao, tránh đầu tư liều' },
  '69': { star: 'Tuyệt Mệnh', isGood: false, note: 'Dễ dốc sức mạnh tay, cần kiểm soát ngân sách chặt' },
  '96': { star: 'Tuyệt Mệnh', isGood: false, note: 'Dễ dốc sức mạnh tay, cần kiểm soát ngân sách chặt' },
  '48': { star: 'Tuyệt Mệnh', isGood: false, note: 'Biến động nhanh, cần chuẩn bị phương án dự phòng' },
  '84': { star: 'Tuyệt Mệnh', isGood: false, note: 'Biến động nhanh, cần chuẩn bị phương án dự phòng' },
  '37': { star: 'Tuyệt Mệnh', isGood: false, note: 'Tính thẳng thắn mạnh, tránh vội vàng chốt việc lớn' },
  '73': { star: 'Tuyệt Mệnh', isGood: false, note: 'Tính thẳng thắn mạnh, tránh vội vàng chốt việc lớn' },

  '18': { star: 'Ngũ Quỷ', isGood: false, note: 'Nhiều ý tưởng đột phá nhưng dễ đổi hướng bất ngờ' },
  '81': { star: 'Ngũ Quỷ', isGood: false, note: 'Nhiều ý tưởng đột phá nhưng dễ đổi hướng bất ngờ' },
  '79': { star: 'Ngũ Quỷ', isGood: false, note: 'Nhạy bén tư duy, cần giữ ổn định kế hoạch dài hạn' },
  '97': { star: 'Ngũ Quỷ', isGood: false, note: 'Nhạy bén tư duy, cần giữ ổn định kế hoạch dài hạn' },
  '36': { star: 'Ngũ Quỷ', isGood: false, note: 'Thay đổi nhịp làm việc nhanh, tránh thức khuya quá sức' },
  '63': { star: 'Ngũ Quỷ', isGood: false, note: 'Thay đổi nhịp làm việc nhanh, tránh thức khuya quá sức' },
  '24': { star: 'Ngũ Quỷ', isGood: false, note: 'Đa phương án, cần tập trung một mục tiêu cốt lõi' },
  '42': { star: 'Ngũ Quỷ', isGood: false, note: 'Đa phương án, cần tập trung một mục tiêu cốt lõi' },

  '16': { star: 'Lục Sát', isGood: false, note: 'Khéo giao tiếp nhưng dễ vướng bận cảm xúc cá nhân' },
  '61': { star: 'Lục Sát', isGood: false, note: 'Khéo giao tiếp nhưng dễ vướng bận cảm xúc cá nhân' },
  '47': { star: 'Lục Sát', isGood: false, note: 'Nhạy cảm tinh tế, cần giữ ranh giới rõ trong hợp tác' },
  '74': { star: 'Lục Sát', isGood: false, note: 'Nhạy cảm tinh tế, cần giữ ranh giới rõ trong hợp tác' },
  '38': { star: 'Lục Sát', isGood: false, note: 'Dễ phân tâm vì chuyện bên lề, nên ưu tiên việc trọng tâm' },
  '83': { star: 'Lục Sát', isGood: false, note: 'Dễ phân tâm vì chuyện bên lề, nên ưu tiên việc trọng tâm' },
  '29': { star: 'Lục Sát', isGood: false, note: 'Cảm xúc tinh nhạy, cần giữ minh bạch trong quan hệ' },
  '92': { star: 'Lục Sát', isGood: false, note: 'Cảm xúc tinh nhạy, cần giữ minh bạch trong quan hệ' },

  '17': { star: 'Họa Hại', isGood: false, note: 'Mạnh về ăn nói nhưng dễ tranh luận nếu thiếu tiết chế' },
  '71': { star: 'Họa Hại', isGood: false, note: 'Mạnh về ăn nói nhưng dễ tranh luận nếu thiếu tiết chế' },
  '89': { star: 'Họa Hại', isGood: false, note: 'Thẳng tính trong lời nói, nên chọn cách diễn đạt mềm mỏng' },
  '98': { star: 'Họa Hại', isGood: false, note: 'Thẳng tính trong lời nói, nên chọn cách diễn đạt mềm mỏng' },
  '46': { star: 'Họa Hại', isGood: false, note: 'Dễ tốn năng lượng cho việc vụn vặt' },
  '64': { star: 'Họa Hại', isGood: false, note: 'Dễ tốn năng lượng cho việc vụn vặt' },
  '23': { star: 'Họa Hại', isGood: false, note: 'Cần giữ lời hứa rõ ràng bằng văn bản để tránh hiểu lầm' },
  '32': { star: 'Họa Hại', isGood: false, note: 'Cần giữ lời hứa rõ ràng bằng văn bản để tránh hiểu lầm' },
};

/** Tiên Thiên Bát Quái 1..8 -> 3-bit bottom-to-top trigrams matching hexagramsData */
const TRIGRAM_BITS_BY_NUM: Record<number, { name: string; element: FiveElement; bits: string }> = {
  1: { name: 'Càn', element: 'Kim', bits: '111' },
  2: { name: 'Đoài', element: 'Kim', bits: '110' },
  3: { name: 'Ly', element: 'Hỏa', bits: '101' },
  4: { name: 'Chấn', element: 'Mộc', bits: '100' },
  5: { name: 'Tốn', element: 'Mộc', bits: '011' },
  6: { name: 'Khảm', element: 'Thủy', bits: '010' },
  7: { name: 'Cấn', element: 'Thổ', bits: '001' },
  8: { name: 'Khôn', element: 'Thổ', bits: '000' },
};

function findHexagramByTrigrams(upperNum: number, lowerNum: number) {
  const up = TRIGRAM_BITS_BY_NUM[upperNum] ?? TRIGRAM_BITS_BY_NUM[8];
  const lo = TRIGRAM_BITS_BY_NUM[lowerNum] ?? TRIGRAM_BITS_BY_NUM[8];
  const fullBits = lo.bits + up.bits; // bottom to top (6 bits)
  const hit = HEXAGRAMS_FULL.find((h) => `${h.lower}${h.upper}` === fullBits) ?? HEXAGRAMS_FULL[0];
  return { hex: hit, upper: up, lower: lo, fullBits };
}

function computeNumberHexagram(digits: number[]) {
  const mid = Math.floor(digits.length / 2);
  const firstHalf = digits.slice(0, mid);
  const secondHalf = digits.slice(mid);
  const sum1 = firstHalf.reduce((a, b) => a + b, 0);
  const sum2 = secondHalf.reduce((a, b) => a + b, 0);
  const total = sum1 + sum2;

  const upperNum = sum1 % 8 === 0 ? 8 : sum1 % 8;
  const lowerNum = sum2 % 8 === 0 ? 8 : sum2 % 8;
  const movingLine = total % 6 === 0 ? 6 : total % 6;

  const primary = findHexagramByTrigrams(upperNum, lowerNum);

  // Changed hexagram flips movingLine (1..6)
  const chars = primary.fullBits.split('');
  chars[movingLine - 1] = chars[movingLine - 1] === '1' ? '0' : '1';
  const changedBits = chars.join('');
  const changedHex = HEXAGRAMS_FULL.find((h) => `${h.lower}${h.upper}` === changedBits) ?? primary.hex;

  // Nuclear hexagram (Hỗ quái): lines 2,3,4 (lower) + lines 3,4,5 (upper)
  const nuclearBits = primary.fullBits.slice(1, 4) + primary.fullBits.slice(2, 5);
  const nuclearHex = HEXAGRAMS_FULL.find((h) => `${h.lower}${h.upper}` === nuclearBits) ?? primary.hex;

  // Thể – Dụng evaluation
  const theIsUpper = movingLine <= 3;
  const theEl = theIsUpper ? primary.upper.element : primary.lower.element;
  const dungEl = theIsUpper ? primary.lower.element : primary.upper.element;

  let tiYongScore = 13; // out of 20
  let tiYongNote = 'Thể – Dụng bình hòa, vận hành ổn định theo nhịp chủ động.';
  if (ELEMENT_GENERATES[dungEl] === theEl) {
    tiYongScore = 19;
    tiYongNote = `Dụng (${dungEl}) sinh Thể (${theEl}) — đại cát, hoàn cảnh nâng đỡ rất thuận lợi.`;
  } else if (dungEl === theEl) {
    tiYongScore = 17;
    tiYongNote = `Thể – Dụng tỷ hòa (${theEl}) — đồng khí, ổn định và dễ nhận đồng thuận.`;
  } else if (ELEMENT_CONTROLS[theEl] === dungEl) {
    tiYongScore = 15;
    tiYongNote = `Thể (${theEl}) khắc chế Dụng (${dungEl}) — chủ động kiểm soát tình thế tốt nếu kiên trì.`;
  } else if (ELEMENT_GENERATES[theEl] === dungEl) {
    tiYongScore = 11;
    tiYongNote = `Thể (${theEl}) sinh xuất cho Dụng (${dungEl}) — cần quản lý sức lực để tránh hao tâm.`;
  } else if (ELEMENT_CONTROLS[dungEl] === theEl) {
    tiYongScore = 8;
    tiYongNote = `Dụng (${dungEl}) khắc Thể (${theEl}) — có áp lực từ hoàn cảnh, nên bổ trợ bằng yếu tố hợp mệnh.`;
  }

  return {
    primaryName: primary.hex.name,
    primaryVietnamese: primary.hex.name,
    primaryMeaning: primary.hex.judgment || primary.hex.overallMeaning,
    nuclearName: nuclearHex.name,
    changedName: changedHex.name,
    movingLine,
    tiYongScore,
    tiYongNote,
  };
}

function analyzeDuNienPairs(digits: number[]) {
  // Remove 0 and 5 as connectors/amplifiers per canonical Bát Cực Linh Số
  const active = digits.filter((d) => d !== 0 && d !== 5);
  const pairs: Array<{ pair: string; star: string; isGood: boolean; note: string }> = [];
  for (let i = 0; i < active.length - 1; i++) {
    const key = `${active[i]}${active[i + 1]}`;
    const info = DU_NIEN_MAP[key];
    if (info) {
      pairs.push({ pair: key, ...info });
    }
  }
  const goodCount = pairs.filter((p) => p.isGood).length;
  const badCount = pairs.filter((p) => !p.isGood).length;
  const tailPair = pairs[pairs.length - 1] ?? null;
  return { pairs, goodCount, badCount, tailPair };
}

function getElementHarmonyScore(
  targetEl: FiveElement,
  ownerEl: FiveElement,
): { ratio: number; relation: 'Tương Sinh' | 'Tỷ Hòa' | 'Chế Ngự' | 'Sinh Xuất' | 'Tương Khắc'; note: string } {
  if (ELEMENT_GENERATES[targetEl] === ownerEl) {
    return {
      ratio: 1,
      relation: 'Tương Sinh',
      note: `Hành ${targetEl} tương sinh cho Bản Mệnh ${ownerEl} — rất cát lợi, nâng đỡ dài lâu.`,
    };
  }
  if (targetEl === ownerEl) {
    return {
      ratio: 0.86,
      relation: 'Tỷ Hòa',
      note: `Hành ${targetEl} đồng hành hỗ trợ Bản Mệnh ${ownerEl} — vững vàng, dễ giữ nhịp ổn định.`,
    };
  }
  if (ELEMENT_CONTROLS[ownerEl] === targetEl) {
    return {
      ratio: 0.72,
      relation: 'Chế Ngự',
      note: `Bản Mệnh ${ownerEl} chủ động chế ngự hành ${targetEl} — phù hợp người thích làm chủ.`,
    };
  }
  if (ELEMENT_GENERATES[ownerEl] === targetEl) {
    return {
      ratio: 0.56,
      relation: 'Sinh Xuất',
      note: `Bản Mệnh ${ownerEl} sinh xuất nhẹ cho hành ${targetEl} — ở mức trung tính.`,
    };
  }
  return {
    ratio: 0.34,
    relation: 'Tương Khắc',
    note: `Hành ${targetEl} khắc chế Bản Mệnh ${ownerEl} — nên cân bằng thêm bằng màu sắc hoặc số trợ mệnh.`,
  };
}

function dominantElementOfDigits(digits: number[]): FiveElement {
  const counts: Record<FiveElement, number> = { Kim: 0, Mộc: 0, Thủy: 0, Hỏa: 0, Thổ: 0 };
  digits.forEach((d, idx) => {
    // Later digits carry higher weight (especially last 2–4 digits)
    const weight = idx >= digits.length - 4 ? 2 : 1;
    counts[DIGIT_ELEMENT[d]] += weight;
  });
  return (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] as FiveElement) ?? 'Thổ';
}

export function resolveOwnerFengShuiMeta(params: {
  chart?: ZiWeiChart | null;
  birthYear?: number;
  gender?: 'male' | 'female';
  fullName?: string;
}): OwnerFengShuiMeta {
  if (params.chart) {
    const c = params.chart;
    const bt = computeBatTrachProfile(c.lunarDate.year, c.input.gender);
    const el = c.banMenh.element;
    const motherEl = (Object.keys(ELEMENT_GENERATES) as FiveElement[]).find(
      (k) => ELEMENT_GENERATES[k] === el,
    )!;
    return {
      fullName: c.input.fullName || 'Mệnh Chủ',
      birthYear: c.solarDate.year,
      gender: c.input.gender,
      canChiYear: c.pillars.year.label,
      napAmName: c.banMenh.name,
      element: el,
      polarity: c.pillars.year.stemIdx % 2 === 0 ? 'Dương' : 'Âm',
      cungPhiName: bt.cungPhiName,
      favorableElements: [motherEl, el],
      fromActiveChart: true,
    };
  }

  const y = params.birthYear && params.birthYear >= 1900 && params.birthYear <= 2100 ? params.birthYear : 1995;
  const g = params.gender ?? 'male';
  const pillar = getYearPillar(y);
  const el = pillar.napAm.element;
  const motherEl = (Object.keys(ELEMENT_GENERATES) as FiveElement[]).find(
    (k) => ELEMENT_GENERATES[k] === el,
  )!;
  const bt = computeBatTrachProfile(y, g);

  return {
    fullName: params.fullName?.trim() || 'Người Tra Cứu',
    birthYear: y,
    gender: g,
    canChiYear: pillar.label,
    napAmName: pillar.napAm.name,
    element: el,
    polarity: pillar.stemIdx % 2 === 0 ? 'Dương' : 'Âm',
    cungPhiName: bt.cungPhiName,
    favorableElements: [motherEl, el],
    fromActiveChart: false,
  };
}

export function normalizeVietnamPhone(raw: string): {
  valid: boolean;
  normalized: string;
  formatted: string;
  error?: string;
} {
  let digits = raw.replace(/[^0-9+]/g, '');
  if (digits.startsWith('+84')) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith('84') && digits.length === 11) digits = `0${digits.slice(2)}`;
  digits = digits.replace(/\D/g, '');

  if (digits.length !== 10 || !digits.startsWith('0')) {
    return {
      valid: false,
      normalized: digits,
      formatted: digits,
      error: 'Vui lòng nhập số điện thoại Việt Nam hợp lệ gồm 10 chữ số (VD: 0912.345.678 hoặc +84 912 345 678).',
    };
  }
  const formatted = `${digits.slice(0, 4)}.${digits.slice(4, 7)}.${digits.slice(7)}`;
  return { valid: true, normalized: digits, formatted };
}

export interface CriterionScoreItem {
  id: string;
  label: string;
  score: number;
  maxScore: number;
  percent: number;
  detail: string;
}

export interface PhoneEvaluationResult {
  normalizedPhone: string;
  formattedPhone: string;
  purpose: PhonePurpose;
  purposeLabel: string;
  owner: OwnerFengShuiMeta;
  totalScore: number;
  tier: 'Rất Hợp Mệnh' | 'Khá Hợp · Cát Lợi' | 'Trung Tính · Bình Hòa' | 'Chưa Thật Sự Hài Hòa';
  dominantElement: FiveElement;
  last4Element: FiveElement;
  totalButtons: number;
  evenCount: number;
  oddCount: number;
  hexagram: ReturnType<typeof computeNumberHexagram>;
  duNien: ReturnType<typeof analyzeDuNienPairs>;
  criteria: CriterionScoreItem[];
  strengths: string[];
  watchouts: string[];
  suggestedDigits: number[];
  suggestedTailPairs: string[];
}

const BUTTON_MEANING_VI: Record<number, { scoreRatio: number; label: string }> = {
  9: { scoreRatio: 1.0, label: '9 nút (Cửu trường cửu) — viên mãn, vượng khí cao nhất' },
  8: { scoreRatio: 0.95, label: '8 nút (Phát triển) — hanh thông, tiến bộ vững vàng' },
  7: { scoreRatio: 0.82, label: '7 nút (Phất lên) — có trợ lực và sự bền bỉ' },
  6: { scoreRatio: 0.88, label: '6 nút (Lộc thuận) — duyên tài lộc và trôi chảy' },
  5: { scoreRatio: 0.76, label: '5 nút (Trung cung) — cân bằng, ổn định chắc chắn' },
  3: { scoreRatio: 0.72, label: '3 nút (Tài vững) — kiên định, bền chí' },
  2: { scoreRatio: 0.68, label: '2 nút (Song hành) — thuận hợp tác và đôi lứa' },
  1: { scoreRatio: 0.62, label: '1 nút (Khởi đầu) — hợp người tự lập khởi bước' },
  4: { scoreRatio: 0.52, label: '4 nút (Bốn mùa) — thiên về nhịp tĩnh, cần thêm cát tinh cân bằng' },
  0: { scoreRatio: 0.58, label: 'Bù (0 nút · Viên mãn chu kỳ) — mang tính khởi mới linh hoạt' },
};

const SUGGESTED_DIGITS_BY_ELEMENT: Record<FiveElement, number[]> = {
  Kim: [5, 0, 4, 9, 8],
  Mộc: [1, 6, 3, 8, 9],
  Thủy: [4, 9, 1, 6, 8],
  Hỏa: [3, 8, 2, 7, 9],
  Thổ: [2, 7, 5, 8, 9],
};

const SUGGESTED_TAILS_BY_PURPOSE: Record<PhonePurpose, string[]> = {
  cong_danh: ['19', '91', '78', '87', '39', '93'],
  kinh_doanh: ['68', '86', '13', '31', '79', '89'],
  tinh_duyen: ['13', '31', '49', '94', '14', '41'],
  binh_an: ['66', '88', '99', '14', '68', '28'],
};

export function evaluatePhoneNumber(params: {
  rawPhone: string;
  purpose: PhonePurpose;
  owner: OwnerFengShuiMeta;
}): { ok: true; data: PhoneEvaluationResult } | { ok: false; error: string } {
  const norm = normalizeVietnamPhone(params.rawPhone);
  if (!norm.valid) return { ok: false, error: norm.error || 'Số điện thoại không hợp lệ.' };

  const digits = norm.normalized.split('').map(Number);
  const last4 = digits.slice(-4);
  const fullEl = dominantElementOfDigits(digits);
  const last4El = dominantElementOfDigits(last4);

  // 1. Ngũ Hành (max 25 pts: 15 pts last 4 + 10 pts full)
  const harmFull = getElementHarmonyScore(fullEl, params.owner.element);
  const harmLast4 = getElementHarmonyScore(last4El, params.owner.element);
  const c1Score = Math.round(harmLast4.ratio * 15 + harmFull.ratio * 10);

  // 2. Âm Dương balance (max 15 pts)
  const evenCount = digits.filter((d) => d % 2 === 0).length;
  const oddCount = 10 - evenCount;
  const diff = Math.abs(evenCount - oddCount);
  let c2Score = diff === 0 ? 15 : diff === 2 ? 13 : diff === 4 ? 9 : 5;
  // Bonus if majority aligns harmoniously with owner polarity (Yin balances Yang)
  if (diff === 2 && ((params.owner.polarity === 'Dương' && evenCount === 6) || (params.owner.polarity === 'Âm' && oddCount === 6))) {
    c2Score = 15;
  }

  // 3. Quẻ Kinh Dịch (max 20 pts)
  const hexagram = computeNumberHexagram(digits);
  const c3Score = hexagram.tiYongScore;

  // 4. Du Niên Bát Du (max 20 pts)
  const duNien = analyzeDuNienPairs(digits);
  const totalPairs = Math.max(1, duNien.pairs.length);
  const goodRatio = duNien.goodCount / totalPairs;
  const tailBonus = duNien.tailPair?.isGood ? 4 : -2;
  const c4Score = Math.max(4, Math.min(20, Math.round(goodRatio * 16 + 2 + tailBonus)));

  // 5. Tổng nút & Vận 9 (8, 9) (max 10 pts)
  const totalButtons = digits.reduce((a, b) => a + b, 0) % 10;
  const buttonInfo = BUTTON_MEANING_VI[totalButtons];
  const hasVan9 = digits.some((d) => d === 8 || d === 9);
  const c5Score = Math.min(10, Math.round(buttonInfo.scoreRatio * 8) + (hasVan9 ? 2 : 0));

  // 6. Độ khớp Mục đích sử dụng (max 10 pts)
  const preferredStars = PHONE_PURPOSES[params.purpose].preferredStars;
  const matchedStars = duNien.pairs.filter((p) => preferredStars.includes(p.star));
  const c6Score =
    matchedStars.length >= 2
      ? 10
      : matchedStars.length === 1
        ? 8
        : duNien.goodCount >= 2
          ? 6
          : 4;

  const totalScore = Math.max(18, Math.min(98, c1Score + c2Score + c3Score + c4Score + c5Score + c6Score));
  const tier: PhoneEvaluationResult['tier'] =
    totalScore >= 82
      ? 'Rất Hợp Mệnh'
      : totalScore >= 68
        ? 'Khá Hợp · Cát Lợi'
        : totalScore >= 52
          ? 'Trung Tính · Bình Hòa'
          : 'Chưa Thật Sự Hài Hòa';

  const criteria: CriterionScoreItem[] = [
    {
      id: 'ngu_hanh',
      label: '1. Ngũ Hành Dãy Số & 4 Số Cuối vs Bản Mệnh',
      score: c1Score,
      maxScore: 25,
      percent: Math.round((c1Score / 25) * 100),
      detail: `4 số cuối hành ${last4El} (${harmLast4.relation}), toàn dãy hành ${fullEl} (${harmFull.relation}) đối chiếu Bản Mệnh ${params.owner.napAmName} (${params.owner.element}).`,
    },
    {
      id: 'am_duong',
      label: '2. Cân Bằng Âm – Dương',
      score: c2Score,
      maxScore: 15,
      percent: Math.round((c2Score / 15) * 100),
      detail: `Tỷ lệ ${evenCount} số Chẵn (Âm) / ${oddCount} số Lẻ (Dương), đối chiếu mệnh chủ ${params.owner.polarity} (${diff <= 2 ? 'cân bằng rất tốt' : 'hơi lệch một phía'}).`,
    },
    {
      id: 'kinh_dich',
      label: '3. Quẻ Kinh Dịch (Chủ · Hỗ · Biến)',
      score: c3Score,
      maxScore: 20,
      percent: Math.round((c3Score / 20) * 100),
      detail: `Quẻ Chủ ${hexagram.primaryName} → Quẻ Hỗ ${hexagram.nuclearName} → Quẻ Biến ${hexagram.changedName} (Hào động ${hexagram.movingLine}). ${hexagram.tiYongNote}`,
    },
    {
      id: 'du_nien',
      label: '4. Du Niên Bát Du (4 Cát vs 4 Hung)',
      score: c4Score,
      maxScore: 20,
      percent: Math.round((c4Score / 20) * 100),
      detail: `Có ${duNien.goodCount} cặp Cát tinh / ${duNien.badCount} cặp Hung tinh${duNien.tailPair ? `; cặp đuôi ${duNien.tailPair.pair} thuộc ${duNien.tailPair.star} (${duNien.tailPair.isGood ? 'Cát' : 'cần lưu ý'})` : ''}.`,
    },
    {
      id: 'tong_nut',
      label: '5. Tổng Nút & Vận Khí Cửu Tinh (Vận 9)',
      score: c5Score,
      maxScore: 10,
      percent: Math.round((c5Score / 10) * 100),
      detail: `${buttonInfo.label}. ${hasVan9 ? 'Có số 8 hoặc số 9 — đón vượng khí Vận 9.' : 'Ít số vượng Vận 9 (8, 9).'}`,
    },
    {
      id: 'muc_dich',
      label: `6. Độ Khớp Mục Đích (${PHONE_PURPOSES[params.purpose].label.split(' · ')[0]})`,
      score: c6Score,
      maxScore: 10,
      percent: Math.round((c6Score / 10) * 100),
      detail:
        matchedStars.length > 0
          ? `Xuất hiện ${matchedStars.length} cặp sao chuyên trợ mục tiêu (${matchedStars.map((m) => `${m.pair} ${m.star}`).join(', ')}).`
          : `Chưa có nhiều cặp sao chuyên biệt (${preferredStars.join(', ')}) cho mục đích ưu tiên này.`,
    },
  ];

  const strengths: string[] = [];
  const watchouts: string[] = [];

  if (c1Score >= 20) strengths.push(`Ngũ hành cụm số cuối (${last4El}) trợ lực rõ cho Bản Mệnh ${params.owner.element}.`);
  else if (c1Score <= 12) watchouts.push(`Ngũ hành cụm số cuối (${last4El}) chưa thật tương sinh với Bản Mệnh ${params.owner.element}.`);

  if (c2Score >= 13) strengths.push(`Tỷ lệ Âm – Dương (${evenCount} chẵn / ${oddCount} lẻ) hài hòa, tạo nhịp giao tiếp ổn định.`);
  else watchouts.push(`Tỷ lệ chẵn/lẻ (${evenCount}/${oddCount}) hơi lệch, nên giữ nhịp sinh hoạt điều độ.`);

  if (duNien.goodCount >= duNien.badCount) {
    strengths.push(
      `Tỷ lệ Cát tinh Du Niên trội (${duNien.goodCount} cặp cát${duNien.tailPair?.isGood ? `, kết đuôi đẹp ${duNien.tailPair.pair} · ${duNien.tailPair.star}` : ''}).`,
    );
  } else {
    watchouts.push(`Có ${duNien.badCount} cặp số năng lượng mạnh/biến động (${duNien.pairs.filter((p) => !p.isGood).map((p) => p.pair).slice(0, 3).join(', ')}) — cần quản trị rủi ro kỹ trong giao dịch.`);
  }

  if (strengths.length === 0) {
    strengths.push(`Tổng nút ${totalButtons} kết hợp Quẻ ${hexagram.primaryName} mang ý nghĩa ổn định nếu sử dụng nhất quán.`);
  }
  if (watchouts.length === 0) {
    watchouts.push('Không có điểm xung khắc lớn; hãy duy trì uy tín giao tiếp để phát huy trọn vẹn số đẹp.');
  }

  return {
    ok: true,
    data: {
      normalizedPhone: norm.normalized,
      formattedPhone: norm.formatted,
      purpose: params.purpose,
      purposeLabel: PHONE_PURPOSES[params.purpose].label,
      owner: params.owner,
      totalScore,
      tier,
      dominantElement: fullEl,
      last4Element: last4El,
      totalButtons,
      evenCount,
      oddCount,
      hexagram,
      duNien,
      criteria,
      strengths,
      watchouts,
      suggestedDigits: SUGGESTED_DIGITS_BY_ELEMENT[params.owner.element],
      suggestedTailPairs: SUGGESTED_TAILS_BY_PURPOSE[params.purpose],
    },
  };
}

/* ============================================================================
   3.2. VIETNAM LICENSE PLATE PARSER & EVALUATOR (4-DIGIT & 5-DIGIT)
============================================================================ */

const VN_PROVINCE_PLATES: Record<string, string> = {
  '11': 'Cao Bằng', '12': 'Lạng Sơn', '14': 'Quảng Ninh', '15': 'Hải Phòng', '16': 'Hải Phòng',
  '17': 'Thái Bình', '18': 'Nam Định', '19': 'Phú Thọ', '20': 'Thái Nguyên', '21': 'Yên Bái',
  '22': 'Tuyên Quang', '23': 'Hà Giang', '24': 'Lào Cai', '25': 'Lai Châu', '26': 'Sơn La',
  '27': 'Điện Biên', '28': 'Hòa Bình', '29': 'Hà Nội', '30': 'Hà Nội', '31': 'Hà Nội',
  '32': 'Hà Nội', '33': 'Hà Nội', '40': 'Hà Nội', '34': 'Hải Dương', '35': 'Ninh Bình',
  '36': 'Thanh Hóa', '37': 'Nghệ An', '38': 'Hà Tĩnh', '43': 'Đà Nẵng', '47': 'Đắk Lắk',
  '48': 'Đắk Nông', '49': 'Lâm Đồng', '50': 'TP. Hồ Chí Minh', '51': 'TP. Hồ Chí Minh',
  '52': 'TP. Hồ Chí Minh', '53': 'TP. Hồ Chí Minh', '54': 'TP. Hồ Chí Minh', '55': 'TP. Hồ Chí Minh',
  '56': 'TP. Hồ Chí Minh', '57': 'TP. Hồ Chí Minh', '58': 'TP. Hồ Chí Minh', '59': 'TP. Hồ Chí Minh',
  '41': 'TP. Hồ Chí Minh', '60': 'Đồng Nai', '61': 'Bình Dương', '62': 'Long An', '63': 'Tiền Giang',
  '64': 'Vĩnh Long', '65': 'Cần Thơ', '66': 'Đồng Tháp', '67': 'An Giang', '68': 'Kiên Giang',
  '69': 'Cà Mau', '70': 'Tây Ninh', '71': 'Bến Tre', '72': 'Bà Rịa – Vũng Tàu', '73': 'Quảng Bình',
  '74': 'Quảng Trị', '75': 'Thừa Thiên Huế', '76': 'Quảng Ngãi', '77': 'Bình Định', '78': 'Phú Yên',
  '79': 'Khánh Hòa', '81': 'Gia Lai', '82': 'Kon Tum', '83': 'Sóc Trăng', '84': 'Trà Vinh',
  '85': 'Ninh Thuận', '86': 'Bình Thuận', '88': 'Vĩnh Phúc', '89': 'Hưng Yên', '90': 'Hà Nam',
  '92': 'Quảng Nam', '93': 'Bình Phước', '94': 'Bạc Liêu', '95': 'Hậu Giang', '97': 'Bắc Kạn',
  '98': 'Bắc Giang', '99': 'Bắc Ninh',
};

export interface ParsedVietnamPlate {
  valid: boolean;
  provinceCode: string;
  provinceName: string;
  series: string;
  mainDigits: string; // 4 or 5 digits
  formattedPlate: string;
  error?: string;
}

export function parseVietnamPlate(raw: string): ParsedVietnamPlate {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, ' ');
  const compact = cleaned.replace(/[\s.\-_]/g, '');

  // 1) First honor explicit separator between series & main digits (handles 59X1-9999, 79-AA 573.03, 51K-888.68, 29E1-567.89 unambiguously!)
  const sepMatch = cleaned.match(/^(\d{2})[-\s]?([A-Z]{1,2}\d?)[-\s]+(\d{3}\.?\d{2}|\d{4,5})$/);
  // 2) Fallback when user typed with no separator at all (e.g. 29A12345 or 59X19999)
  const m = sepMatch
    ? [sepMatch[0], sepMatch[1], sepMatch[2], sepMatch[3].replace(/\./g, '')]
    : compact.match(/^(\d{2})([A-Z]\d)(\d{5})$/) ||
      compact.match(/^(\d{2})([A-Z]{1,2})(\d{5})$/) ||
      compact.match(/^(\d{2})([A-Z]\d)(\d{4})$/) ||
      compact.match(/^(\d{2})([A-Z]{1,2})(\d{4})$/);
  if (!m) {
    // Fallback: extract trailing 4 or 5 digits if user typed only numbers like 573.03
    const digitsOnly = compact.replace(/\D/g, '');
    if (digitsOnly.length === 4 || digitsOnly.length === 5) {
      const fmt =
        digitsOnly.length === 5 ? `${digitsOnly.slice(0, 3)}.${digitsOnly.slice(3)}` : digitsOnly;
      return {
        valid: true,
        provinceCode: '—',
        provinceName: 'Không nhập mã tỉnh',
        series: '—',
        mainDigits: digitsOnly,
        formattedPlate: fmt,
      };
    }
    return {
      valid: false,
      provinceCode: '',
      provinceName: '',
      series: '',
      mainDigits: '',
      formattedPlate: cleaned,
      error: 'Định dạng biển số chưa chuẩn. Hãy nhập dạng như 79-AA 573.03, 51K-888.68, 30G-123.45 hoặc 59X1-9999.',
    };
  }

  const provinceCode = m[1];
  const series = m[2];
  const mainDigits = m[3];
  const provinceName = VN_PROVINCE_PLATES[provinceCode] || `Mã tỉnh ${provinceCode}`;
  const formattedMain =
    mainDigits.length === 5 ? `${mainDigits.slice(0, 3)}.${mainDigits.slice(3)}` : mainDigits;

  return {
    valid: true,
    provinceCode,
    provinceName,
    series,
    mainDigits,
    formattedPlate: `${provinceCode}-${series} ${formattedMain}`,
  };
}

export interface PlateEvaluationResult {
  plate: ParsedVietnamPlate;
  vehicleType: 'motorbike' | 'car';
  vehicleColor?: VehicleColorKey;
  owner: OwnerFengShuiMeta;
  totalScore: number;
  tier: 'Rất Hợp Mệnh' | 'Khá Hợp · Thuận Lợi' | 'Trung Tính · Bình Hòa' | 'Cần Cân Bằng Thêm';
  totalButtons: number;
  buttonMeaning: string;
  specialPatterns: string[];
  plateElement: FiveElement;
  evenCount: number;
  oddCount: number;
  hexagram: ReturnType<typeof computeNumberHexagram>;
  duNien: ReturnType<typeof analyzeDuNienPairs>;
  colorCompatibility: {
    selectedLabel?: string;
    relation?: string;
    scoreDelta: number;
    note: string;
    recommendedColors: string[];
  };
  criteria: CriterionScoreItem[];
  strengths: string[];
  practicalBalanceTips: string[];
}

const RECOMMENDED_VEHICLE_COLORS_BY_ELEMENT: Record<FiveElement, string[]> = {
  Kim: ['Vàng cát / Nâu đất (Thổ sinh Kim — Tốt nhất)', 'Trắng / Bạc / Xám ghi (Hành Kim — Hợp mệnh)'],
  Mộc: ['Đen / Xanh lam đậm (Thủy sinh Mộc — Tốt nhất)', 'Nâu gỗ trầm (Hành Mộc — Hợp mệnh)'],
  Thủy: ['Trắng / Bạc / Xám ghi (Kim sinh Thủy — Tốt nhất)', 'Đen / Xanh đen (Hành Thủy — Hợp mệnh)'],
  Hỏa: ['Nâu gỗ trầm (Mộc sinh Hỏa — Tốt nhất)', 'Đỏ đô / Đỏ son / Cam đất (Hành Hỏa — Hợp mệnh)'],
  Thổ: ['Đỏ đô / Cam đất / Tím trầm (Hỏa sinh Thổ — Tốt nhất)', 'Vàng đồng / Nâu cát / Kem (Hành Thổ — Hợp mệnh)'],
};

export function evaluateLicensePlate(params: {
  rawPlate: string;
  vehicleType: 'motorbike' | 'car';
  vehicleColor?: VehicleColorKey;
  owner: OwnerFengShuiMeta;
}): { ok: true; data: PlateEvaluationResult } | { ok: false; error: string } {
  const plate = parseVietnamPlate(params.rawPlate);
  if (!plate.valid) return { ok: false, error: plate.error || 'Biển số chưa hợp lệ.' };

  const digits = plate.mainDigits.split('').map(Number);
  const totalButtons = digits.reduce((a, b) => a + b, 0) % 10;
  const buttonInfo = BUTTON_MEANING_VI[totalButtons];

  // Detect positive Vietnamese folk patterns
  const specialPatterns: string[] = [];
  if (/(\d)\1{3,}/.test(plate.mainDigits)) specialPatterns.push('Tứ quý / Ngũ quý (Ấn tượng mạnh, dễ ghi nhớ)');
  if (/(\d)\1{2}/.test(plate.mainDigits)) specialPatterns.push('Tam hoa (Đều nhịp, vững vàng)');
  if (/(68|86)$/.test(plate.mainDigits)) specialPatterns.push('Đuôi Lộc Phát (68/86)');
  if (/(39|79)$/.test(plate.mainDigits)) specialPatterns.push('Đuôi Thần Tài (39/79)');
  if (/(38|78)$/.test(plate.mainDigits)) specialPatterns.push('Đuôi Ông Địa (38/78)');
  if (plate.mainDigits === '12345' || plate.mainDigits === '56789' || plate.mainDigits === '1234') {
    specialPatterns.push('Sảnh tiến liên tiếp (Thăng tiến tuần tự)');
  }

  // 1. Tổng nút & pattern (max 20 pts)
  const c1Score = Math.min(20, Math.round(buttonInfo.scoreRatio * 17) + (specialPatterns.length > 0 ? 3 : 0));

  // 2. Ngũ Hành dãy số biển vs Bản Mệnh (max 25 pts)
  const plateElement = dominantElementOfDigits(digits);
  const elHarm = getElementHarmonyScore(plateElement, params.owner.element);
  const c2Score = Math.round(elHarm.ratio * 25);

  // 3. Cân bằng Âm Dương (max 15 pts)
  const evenCount = digits.filter((d) => d % 2 === 0).length;
  const oddCount = digits.length - evenCount;
  const diff = Math.abs(evenCount - oddCount);
  const c3Score = diff <= 1 ? 15 : diff <= 3 ? 11 : 7;

  // 4. Quẻ Kinh Dịch & Du Niên (max 25 pts: 13 Hex + 12 DuNien)
  const hexagram = computeNumberHexagram(digits);
  const duNien = analyzeDuNienPairs(digits);
  const hexPart = Math.round((hexagram.tiYongScore / 20) * 13);
  const dnRatio = duNien.pairs.length > 0 ? duNien.goodCount / duNien.pairs.length : 0.65;
  const dnPart = Math.max(4, Math.min(12, Math.round(dnRatio * 10 + (duNien.tailPair?.isGood ? 2 : 0))));
  const c4Score = hexPart + dnPart;

  // 5. Độ hợp Màu Xe (max 15 pts)
  let c5Score = 11; // neutral default if color not chosen
  let colorRelation: string | undefined;
  let colorNote = 'Chưa chọn màu xe hiện tại — tham khảo Top màu xe hợp mệnh gợi ý bên dưới.';
  let selectedLabel: string | undefined;
  if (params.vehicleColor) {
    const vc = VEHICLE_COLORS[params.vehicleColor];
    selectedLabel = vc.label;
    const ch = getElementHarmonyScore(vc.element, params.owner.element);
    c5Score = Math.round(ch.ratio * 15);
    colorRelation = ch.relation;
    colorNote = `Màu ${vc.label} (${vc.element}) — ${ch.relation} với Bản Mệnh ${params.owner.element}. ${ch.note}`;
  }

  const totalScore = Math.max(20, Math.min(98, c1Score + c2Score + c3Score + c4Score + c5Score));
  const tier: PlateEvaluationResult['tier'] =
    totalScore >= 82
      ? 'Rất Hợp Mệnh'
      : totalScore >= 68
        ? 'Khá Hợp · Thuận Lợi'
        : totalScore >= 52
          ? 'Trung Tính · Bình Hòa'
          : 'Cần Cân Bằng Thêm';

  const criteria: CriterionScoreItem[] = [
    {
      id: 'plate_buttons',
      label: '1. Tổng Nút Biển Số & Dáng Số',
      score: c1Score,
      maxScore: 20,
      percent: Math.round((c1Score / 20) * 100),
      detail: `${buttonInfo.label}${specialPatterns.length ? ` · Nổi bật: ${specialPatterns.join(', ')}` : ''}.`,
    },
    {
      id: 'plate_element',
      label: '2. Ngũ Hành Biển Số vs Bản Mệnh',
      score: c2Score,
      maxScore: 25,
      percent: Math.round((c2Score / 25) * 100),
      detail: `Cụm số ${plate.mainDigits} thiên hành ${plateElement} — ${elHarm.relation} với Bản Mệnh ${params.owner.napAmName} (${params.owner.element}).`,
    },
    {
      id: 'plate_yinyang',
      label: '3. Cân Bằng Âm – Dương',
      score: c3Score,
      maxScore: 15,
      percent: Math.round((c3Score / 15) * 100),
      detail: `${evenCount} số Chẵn (Âm) / ${oddCount} số Lẻ (Dương) — ${diff <= 1 ? 'cân bằng tối ưu' : 'mức hài hòa ổn định'}.`,
    },
    {
      id: 'plate_iching_dunien',
      label: '4. Quẻ Kinh Dịch & Du Niên Bát Du',
      score: c4Score,
      maxScore: 25,
      percent: Math.round((c4Score / 25) * 100),
      detail: `Quẻ ${hexagram.primaryName} → ${hexagram.changedName} (Hào động ${hexagram.movingLine}). Du Niên: ${duNien.goodCount} cặp cát / ${duNien.badCount} cặp cần lưu ý.`,
    },
    {
      id: 'plate_color',
      label: '5. Độ Hợp Màu Xe Theo Lá Số',
      score: c5Score,
      maxScore: 15,
      percent: Math.round((c5Score / 15) * 100),
      detail: colorNote,
    },
  ];

  const strengths: string[] = [];
  if (totalButtons >= 7 || totalButtons === 6) {
    strengths.push(`Tổng nút ${totalButtons} mang sắc thái tích cực, thuận tiện đi lại và tạo tâm lý tự tin khi cầm lái.`);
  }
  if (elHarm.ratio >= 0.85) {
    strengths.push(`Ngũ hành cụm số (${plateElement}) hỗ trợ tốt cho Bản Mệnh ${params.owner.element}.`);
  }
  if (specialPatterns.length > 0) {
    strengths.push(`Dáng số đẹp: ${specialPatterns.join(', ')}.`);
  }
  if (strengths.length === 0) {
    strengths.push(`Biển số ${plate.formattedPlate} có nhịp Quẻ ${hexagram.primaryName} cân đối, phù hợp đồng hành bền bỉ hằng ngày.`);
  }

  const practicalBalanceTips = [
    'Giữ thói quen bảo dưỡng xe định kỳ, giữ tinh thần bình tĩnh khi tham gia giao thông — đây luôn là nền tảng an toàn số 1.',
    `Có thể phối thêm phụ kiện nội thất/móc khóa mang sắc màu hợp Bản Mệnh ${params.owner.element} (${RECOMMENDED_VEHICLE_COLORS_BY_ELEMENT[params.owner.element][0].split(' (')[0]}) để tăng cảm giác hài hòa.`,
    'Khi mua xe mới hoặc nhận biển, ưu tiên chọn một khung Giờ Hoàng Đạo thuận tiện trong mục Ngày Giờ Đẹp để khởi hành thong thả.',
  ];

  return {
    ok: true,
    data: {
      plate,
      vehicleType: params.vehicleType,
      vehicleColor: params.vehicleColor,
      owner: params.owner,
      totalScore,
      tier,
      totalButtons,
      buttonMeaning: buttonInfo.label,
      specialPatterns,
      plateElement,
      evenCount,
      oddCount,
      hexagram,
      duNien,
      colorCompatibility: {
        selectedLabel,
        relation: colorRelation,
        scoreDelta: c5Score,
        note: colorNote,
        recommendedColors: RECOMMENDED_VEHICLE_COLORS_BY_ELEMENT[params.owner.element],
      },
      criteria,
      strengths,
      practicalBalanceTips,
    },
  };
}
