/**
 * Comprehensive Multi-Year Feng Shui & Age Compatibility Engine (Phase 3).
 *
 * 100% pure, deterministic, zero hardcoded years — works for ANY calendar year (1900–2100):
 * 1. Huyền Không Phi Tinh Lưu Niên & Lưu Nguyệt + Phương vị Đại Kỵ (Thái Tuế, Tuế Phá, Tam Sát, Ngũ Hoàng, Nhị Hắc)
 *    + Phương vị kích hoạt Tài Lộc / Văn Xương / Đào Hoa & hướng dẫn hóa giải.
 * 2. Phong Thủy Ứng Dụng Đời Sống (Hà Đồ / Lạc Thư / Ngũ Hành):
 *    - Chọn Tầng Chung Cư & Số Nhà hợp mệnh (1–6 Thủy, 2–7 Hỏa, 3–8 Mộc, 4–9 Kim, 5–0 Thổ).
 *    - Gợi ý Bàn Làm Việc, Cây Xanh & Chất Liệu hợp bản mệnh.
 * 3. Hạn Xây Dựng / Mua Nhà / Cưới Hỏi Đa Năm (Tam Tai – Kim Lâu – Hoang Ốc – Thái Tuế):
 *    - Quét Top 5 năm đẹp nhất trong 15 năm tới + Gợi ý danh sách năm sinh đẹp mượn tuổi làm nhà.
 * 4. Độ Hợp Tuổi Toàn Diện (Nạp Âm, Thiên Can, Địa Chi, Cung Phi Bát Trạch).
 */

import {
  BRANCHES,
  getYearPillar,
  type BranchName,
} from '../calendar/index.js';
import type { FiveElement } from '../../types/index.js';
import {
  computeBatTrachProfile,
  type CompassDirectionKey,
} from './batTrachEngine.js';

export type NinePalaceSector = CompassDirectionKey | 'Trung Cung';

export interface FlyingStarMeta {
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  name: string;
  element: FiveElement;
  nature: 'cat' | 'hung' | 'trung_tinh';
  role: string;
  activationOrRemedy: string;
}

export interface SectorFlyingStarCell {
  sector: NinePalaceSector;
  annualStar: FlyingStarMeta;
  monthlyStar?: FlyingStarMeta;
  afflictions: string[];
  activations: string[];
  adviceVi: string;
}

export interface AnnualFlyingStarsReport {
  year: number;
  yearPillarLabel: string;
  yearBranch: BranchName;
  lunarMonth?: number;
  annualCenterStar: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  monthlyCenterStar?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  cells: SectorFlyingStarCell[];
  afflictions: {
    thaiTue: { sector: CompassDirectionKey; branch: BranchName; remedy: string };
    tuePha: { sector: CompassDirectionKey; branch: BranchName; remedy: string };
    tamSat: { sector: CompassDirectionKey; remedy: string };
    nguHoang: { sector: NinePalaceSector; remedy: string };
    nhiHac: { sector: NinePalaceSector; remedy: string };
  };
  activations: {
    taiLoc: Array<{ sector: NinePalaceSector; starName: string; tip: string }>;
    vanXuong: Array<{ sector: NinePalaceSector; starName: string; tip: string }>;
    daoHoa: Array<{ sector: NinePalaceSector; starName: string; tip: string }>;
  };
}

const FLYING_STAR_META: Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9, FlyingStarMeta> = {
  1: {
    number: 1,
    name: 'Nhất Bạch Tham Lang',
    element: 'Thủy',
    nature: 'cat',
    role: 'Quý nhân, Đào hoa cát, Khai thông công danh',
    activationOrRemedy: 'Giữ sạch thoáng, ánh sáng dịu; đặt vật trang trí hành Kim hoặc Thủy nhẹ để kích hoạt quý nhân và nhân duyên.',
  },
  2: {
    number: 2,
    name: 'Nhị Hắc Cự Môn (Bệnh Phù)',
    element: 'Thổ',
    nature: 'hung',
    role: 'Bệnh Phù — nhạy cảm sức khỏe, dễ mệt mỏi nếu động thổ',
    activationOrRemedy: 'Hóa giải bằng hành Kim (chuông gió kim loại, hồ lô đồng, tông trắng/xám) để tiết Thổ khí; tránh đặt bếp lửa hoặc màu đỏ rực.',
  },
  3: {
    number: 3,
    name: 'Tam Bích Lộc Tồn',
    element: 'Mộc',
    nature: 'hung',
    role: 'Thị phi, tranh luận, dễ nóng nảy hiểu lầm',
    activationOrRemedy: 'Hóa giải bằng ánh đèn ấm hoặc điểm nhấn hành Hỏa (tông đỏ đô/cam trầm) để Mộc sinh Hỏa, giảm xung đột lời nói.',
  },
  4: {
    number: 4,
    name: 'Tứ Lục Văn Khúc (Văn Xương)',
    element: 'Mộc',
    nature: 'cat',
    role: 'Văn Xương — học hành, thi cử, sáng tạo & danh tiếng',
    activationOrRemedy: 'Rất hợp đặt bàn học, bàn làm việc, giá sách hoặc 1 chậu cây xanh gọn gàng (tránh bừa bộn) để kích hoạt trí tuệ.',
  },
  5: {
    number: 5,
    name: 'Ngũ Hoàng Liêm Trinh (Đại Sát)',
    element: 'Thổ',
    nature: 'hung',
    role: 'Ngũ Hoàng Đại Sát — đại kỵ động thổ, khoan đục, sửa chữa ồn ào',
    activationOrRemedy: 'Giữ tuyệt đối yên tĩnh, sạch sẽ; hóa giải bằng hành Kim (đồng xu lục đế, chuông đồng, màu trắng/ánh kim); tuyệt đối tránh sắc đỏ/lửa.',
  },
  6: {
    number: 6,
    name: 'Lục Bạch Vũ Khúc',
    element: 'Kim',
    nature: 'cat',
    role: 'Quyền uy, kỷ luật, quý nhân công việc & dịch chuyển cát',
    activationOrRemedy: 'Giữ ngăn nắp, bổ sung tông Thổ/Kim (vàng cát, đá tự nhiên, trắng) để tăng uy tín và sự hỗ trợ từ cấp trên.',
  },
  7: {
    number: 7,
    name: 'Thất Xích Phá Quân',
    element: 'Kim',
    nature: 'trung_tinh',
    role: 'Khẩu thiệt, dễ hao tài vặt nếu bất cẩn giấy tờ/bảo mật',
    activationOrRemedy: 'Giữ khóa cửa an toàn, hóa giải nhẹ bằng hành Thủy (tông xanh lam trầm hoặc bình nước sạch tĩnh) để Kim sinh Thủy.',
  },
  8: {
    number: 8,
    name: 'Bát Bạch Tả Phụ',
    element: 'Thổ',
    nature: 'cat',
    role: 'Chính Tài, tích lũy bền vững & ổn định tài sản',
    activationOrRemedy: 'Giữ sáng sủa, thông thoáng; hợp đặt vật liệu gốm sứ, đá tự nhiên, ánh sáng ấm để củng cố dòng tiền ổn định.',
  },
  9: {
    number: 9,
    name: 'Cửu Tử Hữu Bật (Đương Vận Vận 9)',
    element: 'Hỏa',
    nature: 'cat',
    role: 'Đương Vận Vượng Tinh — Tài Lộc bứt phá, Hỷ khánh & Nhân duyên sáng',
    activationOrRemedy: 'Sao vượng nhất trong Vận 9 (2024–2043): tăng ánh sáng ấm, cây xanh khỏe mạnh (Mộc sinh Hỏa) và giữ không gian năng động.',
  },
};

/** Canonical Lo Shu flight order from Center (0) -> NW(1) -> W(2) -> NE(3) -> S(4) -> N(5) -> SW(6) -> E(7) -> SE(8) */
const LO_SHU_FLIGHT_ORDER: readonly NinePalaceSector[] = [
  'Trung Cung',
  'Tây Bắc',
  'Tây',
  'Đông Bắc',
  'Nam',
  'Bắc',
  'Tây Nam',
  'Đông',
  'Đông Nam',
];

const BRANCH_TO_SECTOR: Record<BranchName, CompassDirectionKey> = {
  'Tý': 'Bắc',
  'Sửu': 'Đông Bắc',
  'Dần': 'Đông Bắc',
  'Mão': 'Đông',
  'Thìn': 'Đông Nam',
  'Tỵ': 'Đông Nam',
  'Ngọ': 'Nam',
  'Mùi': 'Tây Nam',
  'Thân': 'Tây Nam',
  'Dậu': 'Tây',
  'Tuất': 'Tây Bắc',
  'Hợi': 'Tây Bắc',
};

function getTamSatSector(branchIdx: number): CompassDirectionKey {
  // Dần(2)-Ngọ(6)-Tuất(10) -> Bắc; Thân(8)-Tý(0)-Thìn(4) -> Nam; Tỵ(5)-Dậu(9)-Sửu(1) -> Đông; Hợi(11)-Mão(3)-Mùi(7) -> Tây
  if (branchIdx === 2 || branchIdx === 6 || branchIdx === 10) return 'Bắc';
  if (branchIdx === 8 || branchIdx === 0 || branchIdx === 4) return 'Nam';
  if (branchIdx === 5 || branchIdx === 9 || branchIdx === 1) return 'Đông';
  return 'Tây';
}

export function getAnnualCenterFlyingStar(year: number): 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 {
  const star = (((2026 - Math.trunc(year)) % 9) + 9) % 9 + 1;
  return star as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
}

export function getMonthlyCenterFlyingStar(
  yearBranchIdx: number,
  lunarMonth: number,
): 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 {
  const m = Math.max(1, Math.min(12, Math.round(lunarMonth)));
  const mod3 = ((yearBranchIdx % 3) + 3) % 3;
  // Tý/Ngọ/Mão/Dậu (0,6,3,9 -> mod3===0) khởi 8; Thìn/Tuất/Sửu/Mùi (mod3===1) khởi 5; Dần/Thân/Tỵ/Hợi (mod3===2) khởi 2
  const month1Center = mod3 === 0 ? 8 : mod3 === 1 ? 5 : 2;
  const star = (((month1Center - 1 - (m - 1)) % 9) + 9) % 9 + 1;
  return star as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
}

function mapFlyingStarsBySector(
  center: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9,
): Record<NinePalaceSector, FlyingStarMeta> {
  const out = {} as Record<NinePalaceSector, FlyingStarMeta>;
  LO_SHU_FLIGHT_ORDER.forEach((sector, offset) => {
    const num = ((((center - 1 + offset) % 9) + 9) % 9 + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
    out[sector] = FLYING_STAR_META[num];
  });
  return out;
}

/**
 * Computes Annual (+ optional Lunar Month) Huyền Không Phi Tinh and all 5 annual afflictions
 * + 3 auspicious activation zones for ANY year `1900–2100`.
 */
export function computeAnnualFlyingStars(
  year: number,
  lunarMonth?: number,
): AnnualFlyingStarsReport {
  const safeYear = Math.max(1900, Math.min(2100, Math.round(year)));
  const pillar = getYearPillar(safeYear);
  const annualCenterStar = getAnnualCenterFlyingStar(safeYear);
  const annualMap = mapFlyingStarsBySector(annualCenterStar);

  const safeMonth =
    typeof lunarMonth === 'number' && Number.isFinite(lunarMonth)
      ? Math.max(1, Math.min(12, Math.round(lunarMonth)))
      : undefined;
  const monthlyCenterStar =
    safeMonth !== undefined
      ? getMonthlyCenterFlyingStar(pillar.branchIdx, safeMonth)
      : undefined;
  const monthlyMap =
    monthlyCenterStar !== undefined ? mapFlyingStarsBySector(monthlyCenterStar) : undefined;

  const thaiTueSector = BRANCH_TO_SECTOR[pillar.branch];
  const oppBranch = BRANCHES[(pillar.branchIdx + 6) % 12];
  const tuePhaSector = BRANCH_TO_SECTOR[oppBranch];
  const tamSatSector = getTamSatSector(pillar.branchIdx);

  const nguHoangSector = LO_SHU_FLIGHT_ORDER.find((s) => annualMap[s].number === 5) ?? 'Trung Cung';
  const nhiHacSector = LO_SHU_FLIGHT_ORDER.find((s) => annualMap[s].number === 2) ?? 'Trung Cung';

  const taiLoc: AnnualFlyingStarsReport['activations']['taiLoc'] = [];
  const vanXuong: AnnualFlyingStarsReport['activations']['vanXuong'] = [];
  const daoHoa: AnnualFlyingStarsReport['activations']['daoHoa'] = [];

  const cells: SectorFlyingStarCell[] = LO_SHU_FLIGHT_ORDER.map((sector) => {
    const aStar = annualMap[sector];
    const mStar = monthlyMap?.[sector];
    const afflictions: string[] = [];
    const activations: string[] = [];

    if (sector === thaiTueSector) afflictions.push(`Thái Tuế (${pillar.branch})`);
    if (sector === tuePhaSector) afflictions.push(`Tuế Phá (${oppBranch})`);
    if (sector === tamSatSector) afflictions.push('Tam Sát');
    if (aStar.number === 5) afflictions.push('Ngũ Hoàng Đại Sát');
    if (aStar.number === 2) afflictions.push('Nhị Hắc Bệnh Phù');

    if (aStar.number === 9 || aStar.number === 8) {
      activations.push(aStar.number === 9 ? 'Tài Lộc Vượng Vận 9' : 'Chính Tài Ổn Định');
      taiLoc.push({
        sector,
        starName: aStar.name,
        tip: aStar.activationOrRemedy,
      });
    }
    if (aStar.number === 4 || aStar.number === 1) {
      activations.push(aStar.number === 4 ? 'Văn Xương Học Hành' : 'Quý Nhân & Công Danh');
      vanXuong.push({
        sector,
        starName: aStar.name,
        tip: aStar.activationOrRemedy,
      });
    }
    if (aStar.number === 1 || aStar.number === 9) {
      activations.push('Đào Hoa / Hỷ Khánh');
      daoHoa.push({
        sector,
        starName: aStar.name,
        tip: aStar.activationOrRemedy,
      });
    }

    return {
      sector,
      annualStar: aStar,
      ...(mStar ? { monthlyStar: mStar } : {}),
      afflictions,
      activations,
      adviceVi:
        afflictions.length > 0
          ? `Phương vị có ${afflictions.join(', ')}: giữ yên tĩnh, tránh động thổ/khoan sửa ồn ào; ${aStar.activationOrRemedy}`
          : aStar.activationOrRemedy,
    };
  });

  return {
    year: safeYear,
    yearPillarLabel: pillar.label,
    yearBranch: pillar.branch,
    ...(safeMonth !== undefined ? { lunarMonth: safeMonth } : {}),
    annualCenterStar,
    ...(monthlyCenterStar !== undefined ? { monthlyCenterStar } : {}),
    cells,
    afflictions: {
      thaiTue: {
        sector: thaiTueSector,
        branch: pillar.branch,
        remedy: `Tránh động thổ, đập phá tại phương ${thaiTueSector}; không ngồi quay mặt xung trực diện vào phương Thái Tuế khi làm việc quan trọng.`,
      },
      tuePha: {
        sector: tuePhaSector,
        branch: oppBranch,
        remedy: `Giữ phương ${tuePhaSector} yên ổn, sạch thoáng; tránh khoan đục sửa lớn gây xung kích trục Thái Tuế – Tuế Phá.`,
      },
      tamSat: {
        sector: tamSatSector,
        remedy: `Kỵ động thổ phía ${tamSatSector}; nguyên tắc cổ truyền “tọa không kỵ hướng” — nên ngồi quay mặt nhìn về hướng sáng thoáng thay vì tựa lưng vào chỗ đang sửa chữa.`,
      },
      nguHoang: {
        sector: nguHoangSector,
        remedy: `Đặt vật phẩm hành Kim (hồ lô đồng, chuông kim loại, tông trắng/xám) tại ${nguHoangSector} để tiết Thổ khí; tránh tuyệt đối sắc đỏ, bếp lửa hoặc tiếng động lớn.`,
      },
      nhiHac: {
        sector: nhiHacSector,
        remedy: `Giữ ${nhiHacSector} khô ráo, sạch sẽ, thông gió tốt; bổ sung vật liệu hành Kim (trắng/ánh kim) để giảm khí Bệnh Phù.`,
      },
    },
    activations: { taiLoc, vanXuong, daoHoa },
  };
}

/* ============================================================================
   2. PHONG THỦY ỨNG DỤNG ĐỜI SỐNG (HÀ ĐỒ TẦNG CHUNG CƯ / SỐ NHÀ & BÀN LÀM VIỆC)
============================================================================ */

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

const HA_DO_DIGIT_ELEMENT: Record<number, FiveElement> = {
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

export interface FloorHouseEvaluation {
  inputLabel: string;
  lastDigit: number;
  digitElement: FiveElement;
  ownerElement: FiveElement;
  relationLabel: 'Tương Sinh (Được sinh — Đại Cát)' | 'Tỷ Hòa (Đồng hành — Cát)' | 'Sinh Xuất (Bình hòa)' | 'Khắc Xuất (Chế ngự được — Trung bình)' | 'Bị Khắc (Cần hóa giải)';
  scorePercent: number;
  explanationVi: string;
  recommendedLastDigits: number[];
  recommendedFloorsExample: number[];
  remedyVi: string;
}

/**
 * Evaluates an apartment floor or house number against owner's Five Element
 * strictly by classical Hà Đồ last-digit correspondence (1–6 Thủy, 2–7 Hỏa, 3–8 Mộc, 4–9 Kim, 5–0 Thổ).
 */
export function evaluateApartmentFloorAndHouseNumber(
  ownerElement: FiveElement,
  rawNumber: number | string,
): FloorHouseEvaluation {
  const digits = String(rawNumber).replace(/\D/g, '');
  const numericVal = digits.length > 0 ? Number(digits) : 1;
  const lastDigit = Math.abs(numericVal) % 10;
  const digitElement = HA_DO_DIGIT_ELEMENT[lastDigit];

  // Which element generates ownerElement?
  const generatingElement = (Object.keys(ELEMENT_GENERATES) as FiveElement[]).find(
    (el) => ELEMENT_GENERATES[el] === ownerElement,
  )!;

  let relationLabel: FloorHouseEvaluation['relationLabel'];
  let scorePercent: number;
  let explanationVi: string;
  let remedyVi: string;

  if (digitElement === generatingElement) {
    relationLabel = 'Tương Sinh (Được sinh — Đại Cát)';
    scorePercent = 94;
    explanationVi = `Chữ số cuối ${lastDigit} thuộc hành ${digitElement} (theo Hà Đồ), tương sinh nuôi dưỡng bản mệnh hành ${ownerElement} — rất vượng sinh khí cho gia chủ.`;
    remedyVi = 'Giữ không gian cửa chính thông thoáng và ánh sáng ấm để phát huy tối đa khí tương sinh.';
  } else if (digitElement === ownerElement) {
    relationLabel = 'Tỷ Hòa (Đồng hành — Cát)';
    scorePercent = 86;
    explanationVi = `Chữ số cuối ${lastDigit} thuộc hành ${digitElement}, đồng hành Tỷ Hòa với bản mệnh hành ${ownerElement} — tạo nền ổn định, an cư bền vững.`;
    remedyVi = `Có thể kết hợp thêm sắc màu hành ${generatingElement} ở thảm cửa hoặc rèm để tăng độ sinh vượng.`;
  } else if (ELEMENT_GENERATES[ownerElement] === digitElement) {
    relationLabel = 'Sinh Xuất (Bình hòa)';
    scorePercent = 70;
    explanationVi = `Chữ số cuối ${lastDigit} thuộc hành ${digitElement}; bản mệnh ${ownerElement} sinh xuất ra ${digitElement} — ở mức bình hòa, thiên về sáng tạo/mở rộng nhưng dễ hao lực nhẹ nếu thiếu cân bằng.`;
    remedyVi = `Bổ sung nội thất tông màu hành ${generatingElement} hoặc ${ownerElement} để bồi gốc sinh lực.`;
  } else if (ELEMENT_CONTROLS[ownerElement] === digitElement) {
    relationLabel = 'Khắc Xuất (Chế ngự được — Trung bình)';
    scorePercent = 58;
    explanationVi = `Chữ số cuối ${lastDigit} thuộc hành ${digitElement}; bản mệnh ${ownerElement} khắc chế được ${digitElement} — chủ động kiểm soát tốt nhưng dễ mất thêm công sức sắp xếp.`;
    remedyVi = `Dùng hành trung gian ${ELEMENT_GENERATES[ownerElement]} trong trang trí phòng khách để điều hòa hài hòa hơn.`;
  } else {
    relationLabel = 'Bị Khắc (Cần hóa giải)';
    scorePercent = 38;
    explanationVi = `Chữ số cuối ${lastDigit} thuộc hành ${digitElement}, tương khắc với bản mệnh hành ${ownerElement} — nên dùng màu sắc/vật liệu trung gian để thông quan.`;
    const mediator = ELEMENT_GENERATES[digitElement];
    remedyVi = `Hóa giải theo nguyên tắc thông quan: dùng màu sắc & vật liệu hành ${mediator} (${digitElement} sinh ${mediator}, ${mediator} sinh ${ownerElement}) ở khu vực sảnh và phòng khách.`;
  }

  const recommendedLastDigits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
    (d) => HA_DO_DIGIT_ELEMENT[d] === generatingElement || HA_DO_DIGIT_ELEMENT[d] === ownerElement,
  );
  const recommendedFloorsExample = [
    ...recommendedLastDigits.filter((d) => d > 0),
    ...recommendedLastDigits.map((d) => 10 + d),
  ].slice(0, 8);

  return {
    inputLabel: digits || '1',
    lastDigit,
    digitElement,
    ownerElement,
    relationLabel,
    scorePercent,
    explanationVi,
    recommendedLastDigits,
    recommendedFloorsExample,
    remedyVi,
  };
}

export interface LifestyleFengShuiAdvice {
  ownerElement: FiveElement;
  generatingElement: FiveElement;
  favorableColors: string[];
  avoidColors: string[];
  deskSetup: string;
  luckyPlants: string[];
  materials: string[];
  luckyDigits: number[];
}

export function getLifestyleFengShuiRecommendations(
  ownerElement: FiveElement,
): LifestyleFengShuiAdvice {
  const bank: Record<FiveElement, LifestyleFengShuiAdvice> = {
    Kim: {
      ownerElement: 'Kim',
      generatingElement: 'Thổ',
      favorableColors: ['Trắng ngà', 'Xám bạc', 'Vàng cát', 'Nâu đất ấm'],
      avoidColors: ['Đỏ rực quá nhiều', 'Cam chói'],
      deskSetup: 'Bàn mặt gỗ sáng hoặc đá tự nhiên, giữ bề mặt tối giản gọn gàng; bên trái đặt giá sách/đèn bàn, tựa lưng vững vào tường.',
      luckyPlants: ['Bạch Mã Hoàng Tử', 'Lan Ý', 'Kim Ngân', 'Sen đá nâu'],
      materials: ['Kim loại ánh đồng/bạc', 'Gốm sứ', 'Đá tự nhiên', 'Thủy tinh'],
      luckyDigits: [4, 9, 5, 0],
    },
    Mộc: {
      ownerElement: 'Mộc',
      generatingElement: 'Thủy',
      favorableColors: ['Xanh rêu trầm', 'Xanh lam đậm', 'Đen than', 'Nâu gỗ tự nhiên'],
      avoidColors: ['Trắng kim loại quá lạnh', 'Bạc chói diện rộng'],
      deskSetup: 'Bàn gỗ tự nhiên vân ấm, ưu tiên ánh sáng tự nhiên từ cửa sổ bên hông; đặt thêm bình nước sạch hoặc tranh thủy mặc nhẹ.',
      luckyPlants: ['Trầu bà xanh', 'Kim Tiền', 'Cây Hạnh Phúc', 'Trúc Nhật'],
      materials: ['Gỗ tự nhiên', 'Tre nứa', 'Vải linen', 'Gốm men lam'],
      luckyDigits: [3, 8, 1, 6],
    },
    Thủy: {
      ownerElement: 'Thủy',
      generatingElement: 'Kim',
      favorableColors: ['Xanh dương trầm', 'Đen huyền', 'Trắng sáng', 'Ghi bạc'],
      avoidColors: ['Vàng đậm diện rộng', 'Nâu đất tối'],
      deskSetup: 'Bàn đường nét thanh thoát hoặc bo góc mềm, giữ luồng khí lưu thông thoáng đãng; hợp đặt phụ kiện kim loại thanh mảnh và đèn ánh sáng dịu.',
      luckyPlants: ['Thủy Tùng', 'Lan Ý thủy sinh', 'Lưỡi Hổ', 'Ngọc Ngân'],
      materials: ['Thủy tinh', 'Pha lê', 'Kim loại sáng', 'Gỗ phủ bóng mịn'],
      luckyDigits: [1, 6, 4, 9],
    },
    Hỏa: {
      ownerElement: 'Hỏa',
      generatingElement: 'Mộc',
      favorableColors: ['Đỏ đô / Son trầm', 'Cam đất', 'Xanh lá rêu', 'Nâu gỗ ấm'],
      avoidColors: ['Đen tuyền diện rộng', 'Xanh nước biển đậm quá nhiều'],
      deskSetup: 'Bàn gỗ chắc chắn kết hợp ánh đèn vàng ấm giúp tập trung sâu; bố trí cây xanh nhỏ bên góc Đông Nam để nuôi dưỡng Mộc sinh Hỏa.',
      luckyPlants: ['Hồng Môn', 'Phú Quý', 'Kim Tiền', 'Vạn Lộc'],
      materials: ['Gỗ tự nhiên', 'Da thuộc ấm', 'Đèn chiếu sáng ấm', 'Gốm nung'],
      luckyDigits: [2, 7, 3, 8],
    },
    Thổ: {
      ownerElement: 'Thổ',
      generatingElement: 'Hỏa',
      favorableColors: ['Vàng đồng / Kem ấm', 'Nâu đất', 'Đỏ son trầm', 'Hồng đất'],
      avoidColors: ['Xanh lá chói diện rộng'],
      deskSetup: 'Bàn dáng vuông vức vững chãi, hạn chế bày đồ lộn xộn; đặt vật chặn giấy bằng đá tự nhiên hoặc đèn gốm ánh sáng ấm để tăng độ đĩnh đạc.',
      luckyPlants: ['Lưỡi Hổ viền vàng', 'Lan Hồ Điệp vàng', 'Sen đá', 'Trầu bà đế vương đỏ'],
      materials: ['Đá cẩm thạch / Granite', 'Gốm sứ thủ công', 'Gỗ nâu trầm'],
      luckyDigits: [5, 0, 2, 7],
    },
  };
  return bank[ownerElement];
}

/* ============================================================================
   3. HẠN XÂY DỰNG / MUA NHÀ / CƯỚI HỎI ĐA NĂM (TAM TAI – KIM LÂU – HOANG ỐC – THÁI TUẾ)
============================================================================ */

export interface ConstructionYearEvaluation {
  birthLunarYear: number;
  targetYear: number;
  targetYearPillar: string;
  lunarAge: number;
  tamTai: { isHit: boolean; detail: string };
  kimLau: { isHit: boolean; type: string | null; detail: string };
  hoangOc: { isHit: boolean; palaceName: string; detail: string };
  thaiTue: { isHit: boolean; kind: string | null; detail: string };
  score: number; // 0..100
  verdict: 'Đại Cát — Rất Đẹp' | 'Khá Thuận' | 'Cân Nhắc / Mượn Tuổi' | 'Nên Tránh hoặc Mượn Tuổi';
  summaryVi: string;
}

const HOANG_OC_CYCLE: ReadonlyArray<{ name: string; isGood: boolean; note: string }> = [
  { name: 'Nhất Cát', isGood: true, note: 'Làm nhà an cư, mọi việc hanh thông.' },
  { name: 'Nhì Nghi', isGood: true, note: 'Thuận lợi hưng vượng, gia đạo hòa ấm.' },
  { name: 'Tam Địa Sát', isGood: false, note: 'Bất lợi sức khỏe gia chủ nếu tự đứng tên khởi công.' },
  { name: 'Tứ Tấn Tài', isGood: true, note: 'Phúc lộc tới, thuận tài sản & tích lũy.' },
  { name: 'Ngũ Thọ Tử', isGood: false, note: 'Dễ sinh bất hòa, nên chọn năm khác hoặc mượn tuổi.' },
  { name: 'Lục Hoang Ốc', isGood: false, note: 'Khó tụ khí an cư, nên tránh tự động thổ.' },
];

export function evaluateConstructionYear(
  birthLunarYear: number,
  targetYear: number,
): ConstructionYearEvaluation {
  const birthPillar = getYearPillar(birthLunarYear);
  const targetPillar = getYearPillar(targetYear);
  const lunarAge = Math.max(1, targetYear - birthLunarYear + 1);

  // 1. Tam Tai by Birth Branch Tam Hợp
  const bIdx = birthPillar.branchIdx;
  const tIdx = targetPillar.branchIdx;
  let tamTaiSet: number[];
  if (bIdx === 8 || bIdx === 0 || bIdx === 4) tamTaiSet = [2, 3, 4]; // Thân-Tý-Thìn -> Dần-Mão-Thìn
  else if (bIdx === 2 || bIdx === 6 || bIdx === 10) tamTaiSet = [8, 9, 10]; // Dần-Ngọ-Tuất -> Thân-Dậu-Tuất
  else if (bIdx === 5 || bIdx === 9 || bIdx === 1) tamTaiSet = [11, 0, 1]; // Tỵ-Dậu-Sửu -> Hợi-Tý-Sửu
  else tamTaiSet = [5, 6, 7]; // Hợi-Mão-Mùi -> Tỵ-Ngọ-Mùi

  const isTamTai = tamTaiSet.includes(tIdx);
  const tamTaiDetail = isTamTai
    ? `Phạm Tam Tai năm ${targetPillar.branch} (tuổi ${birthPillar.branch} gặp nhóm ${tamTaiSet.map((i) => BRANCHES[i]).join('–')}).`
    : `Không phạm Tam Tai trong năm ${targetPillar.label}.`;

  // 2. Kim Lâu (tuổi mụ % 9 in {1, 3, 6, 8})
  const rem9 = lunarAge % 9;
  const kimLauMap: Record<number, string> = {
    1: 'Kim Lâu Thân (kỵ bản thân)',
    3: 'Kim Lâu Thê (kỵ người phối ngẫu)',
    6: 'Kim Lâu Tử (kỵ con cái)',
    8: 'Kim Lâu Súc (kỵ tài sản/chăn nuôi)',
  };
  const kimLauType = kimLauMap[rem9] ?? null;
  const isKimLau = kimLauType !== null;
  const kimLauDetail = isKimLau
    ? `Phạm ${kimLauType} (${lunarAge} tuổi âm, chia 9 dư ${rem9}).`
    : `Không phạm Kim Lâu (${lunarAge} tuổi âm).`;

  // 3. Hoang Ốc (10=Nhất Cát(0), 20=Nhì Nghi(1), ..., 60=Lục Hoang Ốc(5), 70=Nhất Cát(0) + units digit)
  const tens = Math.floor(lunarAge / 10);
  const units = lunarAge % 10;
  const baseIdx = tens >= 1 ? (tens - 1) % 6 : 0;
  const hoangOcIdx = (baseIdx + units) % 6;
  const hoangOcInfo = HOANG_OC_CYCLE[hoangOcIdx];
  const isHoangOc = !hoangOcInfo.isGood;
  const hoangOcDetail = `${hoangOcInfo.name} (${isHoangOc ? 'Phạm Hoang Ốc' : 'Cung Tốt'}): ${hoangOcInfo.note}`;

  // 4. Thái Tuế (Trực / Xung)
  let thaiTueKind: string | null = null;
  if (tIdx === bIdx) thaiTueKind = 'Trực Thái Tuế (năm tuổi)';
  else if (tIdx === (bIdx + 6) % 12) thaiTueKind = 'Xung Thái Tuế (Lục Xung)';
  const isThaiTue = thaiTueKind !== null;
  const thaiTueDetail = isThaiTue
    ? `Phạm ${thaiTueKind} giữa tuổi ${birthPillar.branch} và năm ${targetPillar.branch}.`
    : `Không phạm Trực/Xung Thái Tuế.`;

  let score = 96;
  if (isKimLau) score -= 28;
  if (isHoangOc) score -= 24;
  if (isTamTai) score -= 20;
  if (isThaiTue) score -= 14;
  score = Math.max(10, score);

  const verdict: ConstructionYearEvaluation['verdict'] =
    !isKimLau && !isHoangOc && !isTamTai && !isThaiTue
      ? 'Đại Cát — Rất Đẹp'
      : !isKimLau && !isHoangOc
        ? 'Khá Thuận'
        : score >= 52
          ? 'Cân Nhắc / Mượn Tuổi'
          : 'Nên Tránh hoặc Mượn Tuổi';

  const hits = [
    isTamTai ? 'Tam Tai' : '',
    isKimLau ? 'Kim Lâu' : '',
    isHoangOc ? `Hoang Ốc (${hoangOcInfo.name})` : '',
    isThaiTue ? thaiTueKind! : '',
  ].filter(Boolean);

  return {
    birthLunarYear,
    targetYear,
    targetYearPillar: targetPillar.label,
    lunarAge,
    tamTai: { isHit: isTamTai, detail: tamTaiDetail },
    kimLau: { isHit: isKimLau, type: kimLauType, detail: kimLauDetail },
    hoangOc: { isHit: isHoangOc, palaceName: hoangOcInfo.name, detail: hoangOcDetail },
    thaiTue: { isHit: isThaiTue, kind: thaiTueKind, detail: thaiTueDetail },
    score,
    verdict,
    summaryVi:
      hits.length === 0
        ? `Năm ${targetYear} (${targetPillar.label}, ${lunarAge} tuổi âm) sạch cả 4 hạn lớn — rất đẹp để động thổ xây nhà, mua nhà hoặc cưới hỏi.`
        : `Năm ${targetYear} (${targetPillar.label}, ${lunarAge} tuổi âm) phạm ${hits.join(', ')} — ${!isKimLau && !isHoangOc ? 'có thể cân nhắc chọn ngày đẹp hóa giải.' : 'nên chọn năm đẹp hơn hoặc mượn tuổi làm nhà.'}`,
  };
}

export function scanBestConstructionYears(
  birthLunarYear: number,
  startYear: number,
  spanYears: number = 15,
): {
  allYears: ConstructionYearEvaluation[];
  top5BestYears: ConstructionYearEvaluation[];
} {
  const safeSpan = Math.max(5, Math.min(30, Math.round(spanYears)));
  const allYears: ConstructionYearEvaluation[] = [];
  for (let i = 0; i < safeSpan; i++) {
    const yr = startYear + i;
    if (yr > 2100) break;
    allYears.push(evaluateConstructionYear(birthLunarYear, yr));
  }
  const top5BestYears = [...allYears]
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.targetYear - b.targetYear))
    .slice(0, 5);
  return { allYears, top5BestYears };
}

export interface AgeBorrowCandidate {
  birthYear: number;
  canChi: string;
  lunarAge: number;
  hoangOcPalace: string;
  note: string;
}

/**
 * Suggests clean adult birth years (ages 24–72) with ZERO Tam Tai, Kim Lâu, Hoang Ốc, or Thái Tuế
 * suitable for "Mượn tuổi làm nhà" in `targetYear`.
 */
export function suggestAgeBorrowCandidates(targetYear: number): AgeBorrowCandidate[] {
  const candidates: AgeBorrowCandidate[] = [];
  for (let age = 25; age <= 70; age++) {
    const birthYear = targetYear - age + 1;
    if (birthYear < 1940) continue;
    const ev = evaluateConstructionYear(birthYear, targetYear);
    if (!ev.tamTai.isHit && !ev.kimLau.isHit && !ev.hoangOc.isHit && !ev.thaiTue.isHit) {
      const pillar = getYearPillar(birthYear);
      candidates.push({
        birthYear,
        canChi: pillar.label,
        lunarAge: age,
        hoangOcPalace: ev.hoangOc.palaceName,
        note: `Sạch cả Tam Tai, Kim Lâu, Hoang Ốc (${ev.hoangOc.palaceName}) và Thái Tuế.`,
      });
    }
  }
  return candidates.slice(0, 12);
}

/* ============================================================================
   4. ĐỘ HỢP TUỔI TOÀN DIỆN (NẠP ÂM · THIÊN CAN · ĐỊA CHI · CUNG PHI BÁT TRẠCH)
============================================================================ */

export interface AgeCompatibilityReport {
  personALabel: string;
  personBLabel: string;
  overallScore: number;
  verdict: 'Rất Hòa Hợp' | 'Khá Tương Hợp' | 'Cân Bằng Cần Điều Tiết' | 'Khác Biệt Rõ — Cần Thấu Hiểu';
  criteria: Array<{
    id: 'nap_am' | 'thien_can' | 'dia_chi' | 'cung_phi';
    label: string;
    score: number;
    maxScore: number;
    status: 'Cát' | 'Bình hòa' | 'Lưu tâm';
    detail: string;
  }>;
  adviceVi: string;
}

const CAN_HOP_PAIRS: ReadonlyArray<[number, number]> = [
  [0, 5], // Giáp - Kỷ
  [1, 6], // Ất - Canh
  [2, 7], // Bính - Tân
  [3, 8], // Đinh - Nhâm
  [4, 9], // Mậu - Quý
];

const CHI_LUC_HOP: ReadonlyArray<[number, number]> = [
  [0, 1],
  [2, 11],
  [3, 10],
  [4, 9],
  [5, 8],
  [6, 7],
];

const CHI_TAM_HOP_GROUPS: ReadonlyArray<number[]> = [
  [8, 0, 4],
  [2, 6, 10],
  [5, 9, 1],
  [11, 3, 7],
];

export function evaluateAgeCompatibility(params: {
  yearA: number;
  genderA: 'male' | 'female';
  nameA?: string;
  yearB: number;
  genderB: 'male' | 'female';
  nameB?: string;
}): AgeCompatibilityReport {
  const pA = getYearPillar(params.yearA);
  const pB = getYearPillar(params.yearB);
  const napA = pA.napAm;
  const napB = pB.napAm;
  const btA = computeBatTrachProfile(params.yearA, params.genderA);
  const btB = computeBatTrachProfile(params.yearB, params.genderB);

  // 1. Nạp Âm (30 điểm)
  let napScore = 18;
  let napStatus: 'Cát' | 'Bình hòa' | 'Lưu tâm' = 'Bình hòa';
  let napDetail = `${napA.name} (${napA.element}) và ${napB.name} (${napB.element}) ở thế bình hòa.`;
  if (
    ELEMENT_GENERATES[napA.element] === napB.element ||
    ELEMENT_GENERATES[napB.element] === napA.element
  ) {
    napScore = 29;
    napStatus = 'Cát';
    napDetail = `Tương sinh Nạp Âm (${napA.name} · ${napA.element} ↔ ${napB.name} · ${napB.element}) — hỗ trợ năng lượng bền bỉ.`;
  } else if (napA.element === napB.element) {
    napScore = 25;
    napStatus = 'Cát';
    napDetail = `Tỷ hòa Nạp Âm (cùng hành ${napA.element}) — dễ đồng cảm giá trị sống.`;
  } else if (
    ELEMENT_CONTROLS[napA.element] === napB.element ||
    ELEMENT_CONTROLS[napB.element] === napA.element
  ) {
    napScore = 12;
    napStatus = 'Lưu tâm';
    napDetail = `Nạp Âm tương khắc (${napA.element} ↔ ${napB.element}) — cần tôn trọng khác biệt quan điểm để bổ khuyết cho nhau.`;
  }

  // 2. Thiên Can (20 điểm)
  const isCanHop = CAN_HOP_PAIRS.some(
    ([x, y]) => (x === pA.stemIdx && y === pB.stemIdx) || (x === pB.stemIdx && y === pA.stemIdx),
  );
  const isCanXung = Math.abs(pA.stemIdx - pB.stemIdx) === 6;
  const canScore = isCanHop ? 20 : isCanXung ? 9 : 14;
  const canStatus: 'Cát' | 'Bình hòa' | 'Lưu tâm' = isCanHop ? 'Cát' : isCanXung ? 'Lưu tâm' : 'Bình hòa';
  const canDetail = isCanHop
    ? `Thiên Can ${pA.stem} – ${pB.stem} tạo thế Nhị Hợp — dễ tìm tiếng nói chung trong mục tiêu.`
    : isCanXung
      ? `Thiên Can ${pA.stem} – ${pB.stem} tương xung nhẹ — nên thẳng thắn phân công trách nhiệm.`
      : `Thiên Can ${pA.stem} – ${pB.stem} bình hòa.`;

  // 3. Địa Chi (25 điểm)
  const isLucHop = CHI_LUC_HOP.some(
    ([x, y]) => (x === pA.branchIdx && y === pB.branchIdx) || (x === pB.branchIdx && y === pA.branchIdx),
  );
  const isTamHop =
    pA.branchIdx !== pB.branchIdx &&
    CHI_TAM_HOP_GROUPS.some((grp) => grp.includes(pA.branchIdx) && grp.includes(pB.branchIdx));
  const isLucXung = (pA.branchIdx + 6) % 12 === pB.branchIdx;

  let chiScore = 16;
  let chiStatus: 'Cát' | 'Bình hòa' | 'Lưu tâm' = 'Bình hòa';
  let chiDetail = `Địa Chi ${pA.branch} – ${pB.branch} ở thế bình hòa.`;
  if (isLucHop || isTamHop) {
    chiScore = 24;
    chiStatus = 'Cát';
    chiDetail = `Địa Chi ${pA.branch} – ${pB.branch} đạt ${isLucHop ? 'Lục Hợp' : 'Tam Hợp'} — thuận nhịp sinh hoạt và hợp tác.`;
  } else if (isLucXung) {
    chiScore = 10;
    chiStatus = 'Lưu tâm';
    chiDetail = `Địa Chi ${pA.branch} – ${pB.branch} gặp Lục Xung — khác biệt nhịp độ, cần giữ đối thoại mềm mỏng.`;
  }

  // 4. Cung Phi Bát Trạch (25 điểm)
  const sameGroup = btA.group === btB.group;
  const cungPhiScore = sameGroup ? 23 : 13;
  const cungPhiStatus: 'Cát' | 'Bình hòa' | 'Lưu tâm' = sameGroup ? 'Cát' : 'Lưu tâm';
  const cungPhiDetail = sameGroup
    ? `Cùng nhóm ${btA.group} (${btA.cungPhiName} & ${btB.cungPhiName}) — rất thuận khi chọn chung hướng nhà, bàn làm việc.`
    : `Khác nhóm Cung Phi (${btA.cungPhiName} · ${btA.group} vs ${btB.cungPhiName} · ${btB.group}) — có thể dung hòa bằng hướng cửa và hướng bếp tọa hung hướng cát.`;

  const overallScore = Math.max(0, Math.min(100, napScore + canScore + chiScore + cungPhiScore));
  const verdict: AgeCompatibilityReport['verdict'] =
    overallScore >= 80
      ? 'Rất Hòa Hợp'
      : overallScore >= 66
        ? 'Khá Tương Hợp'
        : overallScore >= 52
          ? 'Cân Bằng Cần Điều Tiết'
          : 'Khác Biệt Rõ — Cần Thấu Hiểu';

  return {
    personALabel: `${params.nameA?.trim() || 'Người A'} (${params.yearA} · ${pA.label})`,
    personBLabel: `${params.nameB?.trim() || 'Người B'} (${params.yearB} · ${pB.label})`,
    overallScore,
    verdict,
    criteria: [
      { id: 'nap_am', label: 'Ngũ Hành Nạp Âm', score: napScore, maxScore: 30, status: napStatus, detail: napDetail },
      { id: 'thien_can', label: 'Thiên Can', score: canScore, maxScore: 20, status: canStatus, detail: canDetail },
      { id: 'dia_chi', label: 'Địa Chi', score: chiScore, maxScore: 25, status: chiStatus, detail: chiDetail },
      { id: 'cung_phi', label: 'Cung Phi Bát Trạch', score: cungPhiScore, maxScore: 25, status: cungPhiStatus, detail: cungPhiDetail },
    ],
    adviceVi:
      overallScore >= 70
        ? 'Nền tảng tuổi khá thuận; nên đối chiếu thêm So Sánh 2 Lá Số Tử Vi (Phi Hóa chéo cung Mệnh – Phu Thê / Nô Bộc) để hiểu sâu cách phối hợp thực tế.'
        : 'Có một vài điểm khác biệt về ngũ hành hoặc cung phi; kết hợp hóa giải không gian sống (Bát Trạch) và đối thoại rõ ràng sẽ giúp gắn kết bền vững.',
  };
}
