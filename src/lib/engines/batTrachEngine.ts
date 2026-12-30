/**
 * Bát Trạch Minh Cảnh — Deterministic Cung Phi & 8-Direction Personal Compass Engine (PHẦN 5.2).
 *
 * Computes strictly from Birth Year (Lunar/Solar year) & Gender:
 * - Cung Phi (1 Khảm, 2 Khôn, 3 Chấn, 4 Tốn, 6 Càn, 7 Đoài, 8 Cấn, 9 Ly; 5 -> Nam Khôn 2, Nữ Cấn 8)
 * - Group: Đông Tứ Mệnh (Khảm, Ly, Chấn, Tốn) vs Tây Tứ Mệnh (Càn, Khôn, Cấn, Đoài)
 * - 4 Cát directions (Sinh Khí, Thiên Y, Diên Niên, Phục Vị) & 4 Hung directions (Tuyệt Mệnh, Ngũ Quỷ, Lục Sát, Họa Hại)
 * - Practical applications for House, Desk, Bed, and Stove orientation.
 */

import type { FiveElement } from '../../types';

export type CompassDirectionKey =
  | 'Bắc'
  | 'Đông Bắc'
  | 'Đông'
  | 'Đông Nam'
  | 'Nam'
  | 'Tây Nam'
  | 'Tây'
  | 'Tây Bắc';

export interface DirectionStarInfo {
  direction: CompassDirectionKey;
  angleDeg: number; // 0=North, 45=NE, 90=E ...
  starName:
    | 'Sinh Khí'
    | 'Thiên Y'
    | 'Diên Niên'
    | 'Phục Vị'
    | 'Tuyệt Mệnh'
    | 'Ngũ Quỷ'
    | 'Lục Sát'
    | 'Họa Hại';
  isAuspicious: boolean;
  rankLabel: string;
  meaning: string;
}

export interface BatTrachProfile {
  birthYear: number;
  gender: 'male' | 'female';
  kuaNumber: 1 | 2 | 3 | 4 | 6 | 7 | 8 | 9;
  cungPhiName: string;
  cungPhiElement: FiveElement;
  group: 'Đông Tứ Mệnh' | 'Tây Tứ Mệnh';
  directions: DirectionStarInfo[];
  goodDirections: DirectionStarInfo[];
  badDirections: DirectionStarInfo[];
  applications: {
    houseDirection: string;
    deskDirection: string;
    bedDirection: string;
    stoveDirection: string;
  };
}

const DIRECTION_ANGLES: Record<CompassDirectionKey, number> = {
  'Bắc': 0,
  'Đông Bắc': 45,
  'Đông': 90,
  'Đông Nam': 135,
  'Nam': 180,
  'Tây Nam': 225,
  'Tây': 270,
  'Tây Bắc': 315,
};

const CUNG_PHI_META: Record<
  1 | 2 | 3 | 4 | 6 | 7 | 8 | 9,
  { name: string; element: FiveElement; group: 'Đông Tứ Mệnh' | 'Tây Tứ Mệnh' }
> = {
  1: { name: 'Khảm', element: 'Thủy', group: 'Đông Tứ Mệnh' },
  2: { name: 'Khôn', element: 'Thổ', group: 'Tây Tứ Mệnh' },
  3: { name: 'Chấn', element: 'Mộc', group: 'Đông Tứ Mệnh' },
  4: { name: 'Tốn', element: 'Mộc', group: 'Đông Tứ Mệnh' },
  6: { name: 'Càn', element: 'Kim', group: 'Tây Tứ Mệnh' },
  7: { name: 'Đoài', element: 'Kim', group: 'Tây Tứ Mệnh' },
  8: { name: 'Cấn', element: 'Thổ', group: 'Tây Tứ Mệnh' },
  9: { name: 'Ly', element: 'Hỏa', group: 'Đông Tứ Mệnh' },
};

const STAR_DESCRIPTIONS: Record<
  DirectionStarInfo['starName'],
  { isAuspicious: boolean; rankLabel: string; meaning: string }
> = {
  'Sinh Khí': {
    isAuspicious: true,
    rankLabel: 'Thượng Cát · Tài Lộc & Thăng Tiến',
    meaning: 'Thu hút vượng khí mạnh nhất cho sự nghiệp, danh tiếng, kinh doanh và mở rộng cơ hội.',
  },
  'Thiên Y': {
    isAuspicious: true,
    rankLabel: 'Cát · Sức Khỏe & Quý Nhân',
    meaning: 'Cải thiện thể chất, tinh thần vững vàng, hay gặp người tốt hỗ trợ khi cần.',
  },
  'Diên Niên': {
    isAuspicious: true,
    rankLabel: 'Cát · Gia Đạo & Quan Hệ Bền Vững',
    meaning: 'Củng cố tình cảm vợ chồng, gia đình hòa thuận và đối tác hợp tác lâu dài.',
  },
  'Phục Vị': {
    isAuspicious: true,
    rankLabel: 'Tiểu Cát · Bình An & Học Tập',
    meaning: 'Giữ tâm tĩnh tại, tăng tập trung cho học vấn, thi cử, nghiên cứu và sự ổn định.',
  },
  'Họa Hại': {
    isAuspicious: false,
    rankLabel: 'Thứ Hung · Trở Ngại Nhỏ',
    meaning: 'Dễ phát sinh trục trặc lặt vặt hoặc hiểu lầm; thường dùng để đặt kho/tọa bếp hóa giải.',
  },
  'Lục Sát': {
    isAuspicious: false,
    rankLabel: 'Hung · Xáo Trộn Quan Hệ',
    meaning: 'Dễ gây căng thẳng nội bộ hoặc phân tâm; tránh đặt cửa chính và đầu giường.',
  },
  'Ngũ Quỷ': {
    isAuspicious: false,
    rankLabel: 'Đại Hung · Hao Tổn & Bất Ổn',
    meaning: 'Dễ mất tập trung hoặc hao phí công sức; truyền thống dùng tọa bếp hướng về cung cát.',
  },
  'Tuyệt Mệnh': {
    isAuspicious: false,
    rankLabel: 'Hung Nhất · Cần Tránh Cửa Chính',
    meaning: 'Bất lợi cho sức khỏe và tinh thần lâu dài; tránh quay mặt làm việc hay cửa chính về hướng này.',
  },
};

/** Canonical Bát Trạch lookup: Kua -> Direction -> Star */
const BAT_TRACH_TABLE: Record<
  1 | 2 | 3 | 4 | 6 | 7 | 8 | 9,
  Record<CompassDirectionKey, DirectionStarInfo['starName']>
> = {
  1: {
    'Đông Nam': 'Sinh Khí',
    'Đông': 'Thiên Y',
    'Nam': 'Diên Niên',
    'Bắc': 'Phục Vị',
    'Tây Nam': 'Tuyệt Mệnh',
    'Đông Bắc': 'Ngũ Quỷ',
    'Tây Bắc': 'Lục Sát',
    'Tây': 'Họa Hại',
  },
  2: {
    'Đông Bắc': 'Sinh Khí',
    'Tây': 'Thiên Y',
    'Tây Bắc': 'Diên Niên',
    'Tây Nam': 'Phục Vị',
    'Bắc': 'Tuyệt Mệnh',
    'Đông Nam': 'Ngũ Quỷ',
    'Nam': 'Lục Sát',
    'Đông': 'Họa Hại',
  },
  3: {
    'Nam': 'Sinh Khí',
    'Bắc': 'Thiên Y',
    'Đông Nam': 'Diên Niên',
    'Đông': 'Phục Vị',
    'Tây': 'Tuyệt Mệnh',
    'Tây Bắc': 'Ngũ Quỷ',
    'Đông Bắc': 'Lục Sát',
    'Tây Nam': 'Họa Hại',
  },
  4: {
    'Bắc': 'Sinh Khí',
    'Nam': 'Thiên Y',
    'Đông': 'Diên Niên',
    'Đông Nam': 'Phục Vị',
    'Đông Bắc': 'Tuyệt Mệnh',
    'Tây Nam': 'Ngũ Quỷ',
    'Tây': 'Lục Sát',
    'Tây Bắc': 'Họa Hại',
  },
  6: {
    'Tây': 'Sinh Khí',
    'Đông Bắc': 'Thiên Y',
    'Tây Nam': 'Diên Niên',
    'Tây Bắc': 'Phục Vị',
    'Nam': 'Tuyệt Mệnh',
    'Đông': 'Ngũ Quỷ',
    'Bắc': 'Lục Sát',
    'Đông Nam': 'Họa Hại',
  },
  7: {
    'Tây Bắc': 'Sinh Khí',
    'Tây Nam': 'Thiên Y',
    'Đông Bắc': 'Diên Niên',
    'Tây': 'Phục Vị',
    'Đông': 'Tuyệt Mệnh',
    'Nam': 'Ngũ Quỷ',
    'Đông Nam': 'Lục Sát',
    'Bắc': 'Họa Hại',
  },
  8: {
    'Tây Nam': 'Sinh Khí',
    'Tây Bắc': 'Thiên Y',
    'Tây': 'Diên Niên',
    'Đông Bắc': 'Phục Vị',
    'Đông Nam': 'Tuyệt Mệnh',
    'Bắc': 'Ngũ Quỷ',
    'Đông': 'Lục Sát',
    'Nam': 'Họa Hại',
  },
  9: {
    'Đông': 'Sinh Khí',
    'Đông Nam': 'Thiên Y',
    'Bắc': 'Diên Niên',
    'Nam': 'Phục Vị',
    'Tây Bắc': 'Tuyệt Mệnh',
    'Tây': 'Ngũ Quỷ',
    'Tây Nam': 'Lục Sát',
    'Đông Bắc': 'Họa Hại',
  },
};

function reduceYearSumToSingle(year: number): number {
  let s = String(Math.abs(Math.trunc(year)))
    .split('')
    .reduce((acc, ch) => acc + Number(ch), 0);
  while (s > 9) {
    s = String(s)
      .split('')
      .reduce((acc, ch) => acc + Number(ch), 0);
  }
  return s;
}

export function computeKuaNumber(
  birthYear: number,
  gender: 'male' | 'female',
): 1 | 2 | 3 | 4 | 6 | 7 | 8 | 9 {
  const digitSum = reduceYearSumToSingle(birthYear);
  let kua: number;
  if (gender === 'male') {
    kua = (11 - digitSum) % 9;
    if (kua === 0) kua = 9;
    if (kua === 5) kua = 2; // Nam 5 ký Khôn (2)
  } else {
    kua = (4 + digitSum) % 9;
    if (kua === 0) kua = 9;
    if (kua === 5) kua = 8; // Nữ 5 ký Cấn (8)
  }
  return kua as 1 | 2 | 3 | 4 | 6 | 7 | 8 | 9;
}

export function computeBatTrachProfile(
  birthYear: number,
  gender: 'male' | 'female',
): BatTrachProfile {
  const kuaNumber = computeKuaNumber(birthYear, gender);
  const meta = CUNG_PHI_META[kuaNumber];
  const table = BAT_TRACH_TABLE[kuaNumber];

  const orderedDirections: CompassDirectionKey[] = [
    'Bắc',
    'Đông Bắc',
    'Đông',
    'Đông Nam',
    'Nam',
    'Tây Nam',
    'Tây',
    'Tây Bắc',
  ];

  const directions: DirectionStarInfo[] = orderedDirections.map((dir) => {
    const starName = table[dir];
    const info = STAR_DESCRIPTIONS[starName];
    return {
      direction: dir,
      angleDeg: DIRECTION_ANGLES[dir],
      starName,
      isAuspicious: info.isAuspicious,
      rankLabel: info.rankLabel,
      meaning: info.meaning,
    };
  });

  const findDir = (star: DirectionStarInfo['starName']) =>
    directions.find((d) => d.starName === star)?.direction ?? 'Đông';

  const goodDirections = directions.filter((d) => d.isAuspicious);
  const badDirections = directions.filter((d) => !d.isAuspicious);

  return {
    birthYear,
    gender,
    kuaNumber,
    cungPhiName: `Cung ${meta.name} (${meta.element})`,
    cungPhiElement: meta.element,
    group: meta.group,
    directions,
    goodDirections,
    badDirections,
    applications: {
      houseDirection: `Ưu tiên hướng ${findDir('Sinh Khí')} (Sinh Khí) hoặc ${findDir('Diên Niên')} (Diên Niên) cho cửa chính để đón vượng khí và sự bền vững.`,
      deskDirection: `Quay mặt bàn làm việc về ${findDir('Sinh Khí')} (tăng thăng tiến) hoặc ${findDir('Phục Vị')} (tăng tập trung, sáng suốt).`,
      bedDirection: `Quay đầu giường hoặc hướng nhìn khi nằm về ${findDir('Thiên Y')} (tốt sức khỏe) hoặc ${findDir('Diên Niên')} (an giấc, êm ấm).`,
      stoveDirection: `Theo nguyên tắc “Tọa Hung Hướng Cát”: đặt bếp tọa tại ${findDir('Họa Hại')} / ${findDir('Ngũ Quỷ')} và quay cửa bếp nhìn về ${findDir('Thiên Y')} hoặc ${findDir('Sinh Khí')}.`,
    },
  };
}

export interface HouseOrientationAssessment {
  direction: CompassDirectionKey;
  starInfo: DirectionStarInfo;
  compatibilityPercent: number;
  verdictLabel: 'Rất Hợp Tuổi' | 'Hợp Tuổi' | 'Khá Ổn' | 'Không Hợp — Cần Hóa Giải';
  remediationPlan: {
    stoveAdvice: string;
    mediatorColors: string;
    altarPlacement: string;
    bedAndDeskAdvice: string;
  };
}

const DIRECTION_ELEMENT: Record<CompassDirectionKey, FiveElement> = {
  'Bắc': 'Thủy',
  'Đông Bắc': 'Thổ',
  'Đông': 'Mộc',
  'Đông Nam': 'Mộc',
  'Nam': 'Hỏa',
  'Tây Nam': 'Thổ',
  'Tây': 'Kim',
  'Tây Bắc': 'Kim',
};

const ELEMENT_COLOR_HINT: Record<FiveElement, string> = {
  Kim: 'trắng ngà, xám bạc, ánh kim (hành Kim)',
  Mộc: 'xanh rêu trầm, nâu gỗ tự nhiên (hành Mộc)',
  Thủy: 'xanh dương trầm, đen than, kính trong (hành Thủy)',
  Hỏa: 'đỏ son trầm, cam đất, ánh sáng ấm (hành Hỏa)',
  Thổ: 'vàng cát, kem ấm, nâu đất, gốm đá (hành Thổ)',
};

const STAR_COMPAT_SCORE: Record<DirectionStarInfo['starName'], number> = {
  'Sinh Khí': 96,
  'Thiên Y': 91,
  'Diên Niên': 86,
  'Phục Vị': 79,
  'Họa Hại': 52,
  'Lục Sát': 46,
  'Ngũ Quỷ': 39,
  'Tuyệt Mệnh': 32,
};

/**
 * Evaluates a house facing direction against a `BatTrachProfile` with transparent percentage score
 * and concrete spatial remediation (stove, mediator Five-Element colors, altar, bed, and desk).
 */
export function evaluateHouseOrientation(
  profile: BatTrachProfile,
  direction: CompassDirectionKey,
): HouseOrientationAssessment {
  const starInfo = profile.directions.find((d) => d.direction === direction) ?? profile.directions[0];
  const compatibilityPercent = STAR_COMPAT_SCORE[starInfo.starName];

  const verdictLabel: HouseOrientationAssessment['verdictLabel'] =
    compatibilityPercent >= 90
      ? 'Rất Hợp Tuổi'
      : compatibilityPercent >= 82
        ? 'Hợp Tuổi'
        : compatibilityPercent >= 75
          ? 'Khá Ổn'
          : 'Không Hợp — Cần Hóa Giải';

  const bestGood = profile.goodDirections[0];
  const secondGood = profile.goodDirections[1] ?? bestGood;
  const thirdGood = profile.goodDirections[2] ?? secondGood;
  const worstBad = profile.badDirections[0];
  const dirEl = DIRECTION_ELEMENT[direction];

  const mediatorEl: FiveElement =
    dirEl === profile.cungPhiElement
      ? profile.cungPhiElement
      : dirEl === 'Kim' && profile.cungPhiElement === 'Mộc'
        ? 'Thủy'
        : dirEl === 'Mộc' && profile.cungPhiElement === 'Thổ'
          ? 'Hỏa'
          : dirEl === 'Thổ' && profile.cungPhiElement === 'Thủy'
            ? 'Kim'
            : dirEl === 'Thủy' && profile.cungPhiElement === 'Hỏa'
              ? 'Mộc'
              : dirEl === 'Hỏa' && profile.cungPhiElement === 'Kim'
                ? 'Thổ'
                : profile.cungPhiElement;

  return {
    direction,
    starInfo,
    compatibilityPercent,
    verdictLabel,
    remediationPlan: {
      stoveAdvice: starInfo.isAuspicious
        ? `Bếp đặt tọa tại phương ${worstBad.direction} (${worstBad.starName}), quay miệng bếp về ${secondGood.direction} (${secondGood.starName}) để giữ vững vượng khí.`
        : `Hóa giải “Đa cát thắng tiểu hung”: đặt bếp tọa tại chính phương hung (${direction} hoặc ${worstBad.direction}) và quay hướng bếp về ${bestGood.direction} (${bestGood.starName}) để chế hóa khí xấu.`,
      mediatorColors: `Tại thảm cửa chính & sảnh đón, ưu tiên tông ${ELEMENT_COLOR_HINT[mediatorEl]} để thông quan giữa hướng nhà (${direction} · hành ${dirEl}) và ${profile.cungPhiName}.`,
      altarPlacement: `Bàn thờ đặt vị trí trang nghiêm, tọa vững chắc và quay mặt về hướng ${bestGood.direction} (${bestGood.starName}) hoặc ${thirdGood.direction} (${thirdGood.starName}).`,
      bedAndDeskAdvice: `Giường ngủ ưu tiên hướng ${secondGood.direction} (${secondGood.starName}); bàn làm việc xoay mặt về ${bestGood.direction} (${bestGood.starName}) hoặc ${profile.goodDirections[3]?.direction ?? bestGood.direction} (Phục Vị).`,
    },
  };
}

