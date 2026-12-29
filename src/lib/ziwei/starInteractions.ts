/**
 * Deterministic Star Interaction Matrix (Master Prompt V5 — Section 06).
 *
 * Evaluates verified classical star interactions across:
 * - Đồng cung (Co-located in target palace)
 * - Tam hợp hội chiếu (Trine convergence)
 * - Xung chiếu (Opposite palace projection)
 * - Giáp cung (Flanking palaces)
 * - Tứ Hóa tương tác (Transformation synergy / friction)
 *
 * Zero arbitrary point addition/subtraction: every interaction carries an explicit
 * `ruleId`, `conditions`, `source`, `scope`, and qualitative polarity.
 */

import type { PalaceData, PalaceKey, ZiWeiChart } from './types.js';

export type StarInteractionType =
  | 'dong_cung'
  | 'tam_hop'
  | 'xung_chieu'
  | 'giap_cung'
  | 'tu_hoa'
  | 'vo_chinh_dieu';

export interface StarInteractionFinding {
  interactionId: string;
  name: string;
  interactionType: StarInteractionType;
  polarity: 'supporting' | 'limiting' | 'mixed';
  targetPalaceKey: PalaceKey;
  targetPalaceName: string;
  starsInvolved: string[];
  palacesInvolved: string[];
  ruleId: string;
  conditions: string;
  explanation: string;
  source: string;
  scope: 'natal' | 'temporal';
}

const SOURCE_TTL = 'Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang';

export function evaluatePalaceStarInteractions(
  chart: ZiWeiChart,
  palaceKey: PalaceKey,
): StarInteractionFinding[] {
  const byBranch = new Map<number, PalaceData>(chart.palaces.map((p) => [p.branchIdx, p]));
  const target = chart.palaces.find((p) => p.palaceKey === palaceKey);
  if (!target) return [];

  const trine1 = byBranch.get(target.trineBranchIndices[0])!;
  const trine2 = byBranch.get(target.trineBranchIndices[1])!;
  const opp = byBranch.get(target.oppositeBranchIndex)!;
  const flank1 = byBranch.get(target.flankingBranchIndices[0])!;
  const flank2 = byBranch.get(target.flankingBranchIndices[1])!;

  const residentNames = new Set(target.stars.map((s) => s.name));
  const tamPhuongPalaces = [target, trine1, trine2, opp];
  const tamPhuongMap = new Map<string, string>();
  for (const p of tamPhuongPalaces) {
    for (const s of p.stars) {
      if (!tamPhuongMap.has(s.name)) tamPhuongMap.set(s.name, p.palaceName);
    }
  }
  const flankNames1 = new Set(flank1.stars.map((s) => s.name));
  const flankNames2 = new Set(flank2.stars.map((s) => s.name));
  const isFlankedByPair = (a: string, b: string) =>
    (flankNames1.has(a) && flankNames2.has(b)) || (flankNames1.has(b) && flankNames2.has(a));

  const findings: StarInteractionFinding[] = [];
  const push = (item: Omit<StarInteractionFinding, 'targetPalaceKey' | 'targetPalaceName'>) => {
    findings.push({
      ...item,
      targetPalaceKey: target.palaceKey,
      targetPalaceName: target.palaceName,
    });
  };

  // 1. Major-star Co-location Pairs (Đồng cung)
  const coPairs: Array<{
    id: string;
    a: string;
    b: string;
    name: string;
    polarity: 'supporting' | 'limiting' | 'mixed';
    ruleId: string;
    explanation: string;
  }> = [
    {
      id: 'INT_TU_PHU_DONG_CUNG',
      a: 'Tử Vi',
      b: 'Thiên Phủ',
      name: 'Tử Phủ Đồng Cung (Dần / Thân)',
      polarity: 'supporting',
      ruleId: 'ZW_INT_TU_PHU',
      explanation:
        'Bắc Đẩu Đế Tinh đồng độ cùng Nam Đẩu Tài Khố tại Dần/Thân: kết hợp cả năng lực điều phối lẫn khả năng bảo toàn nguồn lực; phát huy mạnh nhất khi có Tả Hữu, Lộc Tồn và không bị Không Kiếp phá kho.',
    },
    {
      id: 'INT_TU_PHA_SUU_MUI',
      a: 'Tử Vi',
      b: 'Phá Quân',
      name: 'Tử Phá Đồng Cung (Sửu / Mùi)',
      polarity: 'mixed',
      ruleId: 'ZW_INT_TU_PHA',
      explanation:
        'Đế Tinh đi cùng Tiên Phong Phá Quân tạo cá tính cải tổ mạnh mẽ, không ngại phá bỏ khuôn cũ; rất cần Tả Hữu, Khoa Quyền Lộc để việc đổi mới có trật tự và hậu thuẫn.',
    },
    {
      id: 'INT_TU_SAT_TY_HOI',
      a: 'Tử Vi',
      b: 'Thất Sát',
      name: 'Tử Sát Đồng Cung — Hóa Sát Vi Quyền (Tỵ / Hợi)',
      polarity: 'supporting',
      ruleId: 'ZW_INT_TU_SAT',
      explanation:
        'Tử Vi chế hóa tính cương mãnh của Thất Sát thành bản lĩnh quyết đoán ("Tử Vi Thất Sát hóa Quyền phản tác trinh tường" khi hội cát tinh, tránh Tứ Sát vây hãm).',
    },
    {
      id: 'INT_CU_NHAT_DAN_THAN',
      a: 'Cự Môn',
      b: 'Thái Dương',
      name: 'Cự Nhật Đồng Lâm (Dần / Thân)',
      polarity: 'supporting',
      ruleId: 'ZW_INT_CU_NHAT',
      explanation:
        'Ánh sáng Thái Dương soi rọi Ám tinh Cự Môn giúp tư duy phản biện và ngôn ngữ trở nên minh bạch, thuyết phục (tại Dần vượng hơn tại Thân do mặt trời mọc).',
    },
    {
      id: 'INT_VU_THAM_SUU_MUI',
      a: 'Vũ Khúc',
      b: 'Tham Lang',
      name: 'Vũ Tham Đồng Hành (Sửu / Mùi)',
      polarity: 'supporting',
      ruleId: 'ZW_INT_VU_THAM',
      explanation:
        'Cặp tài tinh – khai phá tại Tứ Mộ chủ sự rèn giũa thực tế trước rồi mới phát đạt bền vững từ trung vận trở đi ("Vũ Tham bất phát thiếu niên nhân").',
    },
    {
      id: 'INT_CO_LUONG_THIN_TUAT',
      a: 'Thiên Cơ',
      b: 'Thiên Lương',
      name: 'Cơ Lương Thiện Đàm Binh (Thìn / Tuất)',
      polarity: 'supporting',
      ruleId: 'ZW_INT_CO_LUONG',
      explanation:
        'Mưu tinh Thiên Cơ hội Ấm tinh Thiên Lương tạo chiều sâu phân tích, hoạch định chiến lược, sư phạm và cố vấn rất mực chín chắn.',
    },
    {
      id: 'INT_NHAT_NGUYET_SUU_MUI',
      a: 'Thái Dương',
      b: 'Thái Âm',
      name: 'Nhật Nguyệt Đồng Lâm (Sửu / Mùi)',
      polarity: 'mixed',
      ruleId: 'ZW_INT_NHAT_NGUYET_DL',
      explanation:
        'Nhật Nguyệt đồng cung mang hai sắc thái động–tĩnh song hành, tư duy đa chiều; rất ưa Hóa Khoa/Quyền/Lộc hoặc Tuần/Triệt điều tiết sự giao thoa sáng–tối.',
    },
  ];

  for (const pair of coPairs) {
    if (residentNames.has(pair.a) && residentNames.has(pair.b)) {
      push({
        interactionId: `${pair.id}_${target.branch}`,
        name: pair.name,
        interactionType: 'dong_cung',
        polarity: pair.polarity,
        starsInvolved: [pair.a, pair.b],
        palacesInvolved: [target.palaceName],
        ruleId: pair.ruleId,
        conditions: `${pair.a} và ${pair.b} đồng cung tại ${target.palaceName} (${target.branch})`,
        explanation: pair.explanation,
        source: SOURCE_TTL,
        scope: 'natal',
      });
    }
  }

  // 2. Vô Chính Diệu & Borrowed Opposite Major Stars
  if (target.isVoChinhDieu) {
    const oppMajors = opp.stars.filter((s) => s.category === 'chinh_tinh');
    const voidSupport = target.hasTuan || target.hasTriet;
    const oppBlocked = opp.hasTuan || opp.hasTriet;
    push({
      interactionId: `INT_VCD_${target.palaceKey}_${target.branch}`,
      name: `Cung Vô Chính Diệu đối chiếu ${opp.palaceName}`,
      interactionType: 'vo_chinh_dieu',
      polarity: voidSupport ? 'mixed' : 'limiting',
      starsInvolved: oppMajors.map((s) => s.name),
      palacesInvolved: [target.palaceName, opp.palaceName],
      ruleId: 'ZW_INT_VO_CHINH_DIEU',
      conditions: `Cung ${target.palaceName} không có chính tinh tọa thủ; xét chính tinh xung chiếu từ ${opp.palaceName} (${oppMajors.map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`).join(', ') || 'cũng VCD'})`,
      explanation:
        `Sao mượn từ đối cung ${opp.palaceName} chỉ đóng vai trò lực chiếu tham khảo (không phải chính tinh tọa thủ trực tiếp). ` +
        (voidSupport
          ? `Cung ${target.palaceName} có ${target.hasTuan ? 'Tuần' : 'Triệt'} án ngữ giúp giữ thế ổn định nội tại hơn khi gặp sát tinh.`
          : 'Cung thiếu chính tinh nên nhạy cảm cao với môi trường Tam phương tứ chính.') +
        (oppBlocked ? ` Lưu ý đối cung ${opp.palaceName} có Tuần/Triệt làm giảm một phần lực chiếu sang.` : ''),
      source: SOURCE_TTL,
      scope: 'natal',
    });
  }

  // 3. Tam Phương Tứ Chính Auspicious Convergences
  if (tamPhuongMap.has('Tả Phụ') && tamPhuongMap.has('Hữu Bật')) {
    push({
      interactionId: `INT_TA_HUU_HOI_${target.palaceKey}`,
      name: 'Tả Phụ – Hữu Bật Hội Chiếu',
      interactionType: 'tam_hop',
      polarity: 'supporting',
      starsInvolved: ['Tả Phụ', 'Hữu Bật'],
      palacesInvolved: [tamPhuongMap.get('Tả Phụ')!, tamPhuongMap.get('Hữu Bật')!],
      ruleId: 'ZW_INT_TA_HUU_HOI',
      conditions: 'Cặp Tả Phụ – Hữu Bật cùng hội trong Tam phương tứ chính',
      explanation: 'Tăng cường khả năng phối hợp tập thể, có cộng sự hỗ trợ và giảm thế đơn độc cho chính tinh.',
      source: SOURCE_TTL,
      scope: 'natal',
    });
  }

  if (tamPhuongMap.has('Văn Xương') && tamPhuongMap.has('Văn Khúc')) {
    push({
      interactionId: `INT_XUONG_KHUC_HOI_${target.palaceKey}`,
      name: 'Văn Xương – Văn Khúc Hội Hợp',
      interactionType: 'tam_hop',
      polarity: 'supporting',
      starsInvolved: ['Văn Xương', 'Văn Khúc'],
      palacesInvolved: [tamPhuongMap.get('Văn Xương')!, tamPhuongMap.get('Văn Khúc')!],
      ruleId: 'ZW_INT_XUONG_KHUC_HOI',
      conditions: 'Cặp Văn Xương – Văn Khúc cùng hội trong Tam phương tứ chính',
      explanation: 'Bổ trợ năng lực học thuật, văn chương, diễn đạt tinh tế và tư duy thẩm mỹ.',
      source: SOURCE_TTL,
      scope: 'natal',
    });
  }

  // Strict classical Lộc Mã Giao Trì: Lộc Tồn (or Hóa Lộc) & Thiên Mã MUST be đồng cung,
  // directly opposite each other, or one in bản cung + other in Tam phương tứ chính.
  // Two stars sitting in two non-opposite outer palaces (e.g., Dậu & Hợi from Tỵ) DO NOT qualify!
  if ((tamPhuongMap.has('Lộc Tồn') || tamPhuongMap.has('Hóa Lộc')) && tamPhuongMap.has('Thiên Mã')) {
    const locPals = tamPhuongPalaces.filter((p) =>
      p.stars.some((s) => s.name === 'Lộc Tồn' || s.name === 'Hóa Lộc' || s.tuHoa === 'Hóa Lộc'),
    );
    const maPals = tamPhuongPalaces.filter((p) => p.stars.some((s) => s.name === 'Thiên Mã'));
    let qualifiedPair: { locP: PalaceData; maP: PalaceData; cond: string } | null = null;
    for (const lp of locPals) {
      for (const mp of maPals) {
        if (lp.branchIdx === mp.branchIdx) {
          qualifiedPair = {
            locP: lp,
            maP: mp,
            cond: `Sao Lộc và Thiên Mã đồng cung tại ${lp.palaceName} (${lp.branch})`,
          };
          break;
        }
        if (lp.oppositeBranchIndex === mp.branchIdx) {
          qualifiedPair = {
            locP: lp,
            maP: mp,
            cond: `Sao Lộc (tại ${lp.palaceName}) và Thiên Mã (tại ${mp.palaceName}) đối xung trực tiếp`,
          };
          break;
        }
        if (lp.palaceKey === target.palaceKey || mp.palaceKey === target.palaceKey) {
          qualifiedPair = {
            locP: lp,
            maP: mp,
            cond: `Bản cung ${target.palaceName} tọa thủ ${lp.palaceKey === target.palaceKey ? 'sao Lộc' : 'Thiên Mã'} hội trực tiếp sao còn lại từ ${lp.palaceKey === target.palaceKey ? mp.palaceName : lp.palaceName}`,
          };
          break;
        }
      }
      if (qualifiedPair) break;
    }
    if (qualifiedPair) {
      const locName = qualifiedPair.locP.stars.some((s) => s.name === 'Lộc Tồn')
        ? 'Lộc Tồn'
        : 'Hóa Lộc';
      push({
        interactionId: `INT_LOC_MA_HOI_${target.palaceKey}`,
        name: 'Lộc Mã Giao Trì',
        interactionType:
          qualifiedPair.locP.branchIdx === qualifiedPair.maP.branchIdx ? 'dong_cung' : 'tam_hop',
        polarity: 'supporting',
        starsInvolved: [locName, 'Thiên Mã'],
        palacesInvolved: [qualifiedPair.locP.palaceName, qualifiedPair.maP.palaceName],
        ruleId: 'ZW_INT_LOC_MA',
        conditions: qualifiedPair.cond,
        explanation:
          'Tài lộc gắn liền với sự năng động, luân chuyển, đi xa hoặc mở rộng thị trường ("Lộc Mã giao trì, phát tài viễn quận").',
        source: SOURCE_TTL,
        scope: 'natal',
      });
    }
  }

  if (tamPhuongMap.has('Lộc Tồn') && tamPhuongMap.has('Hóa Lộc')) {
    push({
      interactionId: `INT_SONG_LOC_${target.palaceKey}`,
      name: 'Song Lộc Triều Viên / Đồng Độ',
      interactionType: 'tu_hoa',
      polarity: 'supporting',
      starsInvolved: ['Lộc Tồn', 'Hóa Lộc'],
      palacesInvolved: [tamPhuongMap.get('Lộc Tồn')!, tamPhuongMap.get('Hóa Lộc')!],
      ruleId: 'ZW_INT_SONG_LOC',
      conditions: 'Lộc Tồn và Hóa Lộc cùng hội trong Tam phương tứ chính',
      explanation: 'Nguồn lực vật chất và cơ hội thuận lợi cùng hội tụ, tạo dư địa tài chính dồi dào khi không bị Không Kiếp xung phá.',
      source: SOURCE_TTL,
      scope: 'natal',
    });
  }

  if (
    tamPhuongMap.has('Hóa Lộc') &&
    tamPhuongMap.has('Hóa Quyền') &&
    tamPhuongMap.has('Hóa Khoa')
  ) {
    push({
      interactionId: `INT_TAM_KY_${target.palaceKey}`,
      name: 'Tam Kỳ Gia Hội (Khoa – Quyền – Lộc)',
      interactionType: 'tu_hoa',
      polarity: 'supporting',
      starsInvolved: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa'],
      palacesInvolved: [
        tamPhuongMap.get('Hóa Lộc')!,
        tamPhuongMap.get('Hóa Quyền')!,
        tamPhuongMap.get('Hóa Khoa')!,
      ],
      ruleId: 'ZW_INT_TAM_KY',
      conditions: 'Hóa Lộc, Hóa Quyền, Hóa Khoa cùng hội chiếu Tam phương tứ chính',
      explanation: 'Ba lực Nguồn lực (Lộc) – Thực thi (Quyền) – Danh dự/Tri thức (Khoa) tương hỗ đồng bộ.',
      source: SOURCE_TTL,
      scope: 'natal',
    });
  }

  // 4. Limiting / Friction Combinations
  if (
    (residentNames.has('Lộc Tồn') || residentNames.has('Hóa Lộc')) &&
    (residentNames.has('Địa Không') || residentNames.has('Địa Kiếp') || residentNames.has('Hóa Kỵ'))
  ) {
    push({
      interactionId: `INT_LOC_PHUNG_PHA_${target.palaceKey}`,
      name: 'Lộc Phùng Xung Phá (Lộc gặp Không Kiếp / Hóa Kỵ)',
      interactionType: 'dong_cung',
      polarity: 'limiting',
      starsInvolved: ['Lộc Tồn / Hóa Lộc', 'Địa Không / Địa Kiếp / Hóa Kỵ'],
      palacesInvolved: [target.palaceName],
      ruleId: 'ZW_INT_LOC_XUNG_PHA',
      conditions: 'Sao Lộc đồng cung với Không Kiếp hoặc Hóa Kỵ',
      explanation: 'Nguồn thu dễ đi kèm khoản chi đột xuất hoặc biến động; cần lập quỹ dự phòng và kiểm soát rủi ro hợp đồng.',
      source: SOURCE_TTL,
      scope: 'natal',
    });
  }

  const satInTamPhuong = ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp'].filter(
    (s) => tamPhuongMap.has(s),
  );
  if (satInTamPhuong.length >= 4) {
    push({
      interactionId: `INT_TU_SAT_HOI_${target.palaceKey}`,
      name: 'Đa Sát Tinh Hội Chiếu',
      interactionType: 'tam_hop',
      polarity: 'limiting',
      starsInvolved: satInTamPhuong,
      palacesInvolved: [...new Set(satInTamPhuong.map((s) => tamPhuongMap.get(s)!))],
      ruleId: 'ZW_INT_DA_SAT',
      conditions: `Có ${satInTamPhuong.length}/6 Lục Sát tinh hội vào Tam phương tứ chính`,
      explanation:
        'Môi trường cạnh tranh và áp lực cao, đòi hỏi bản lĩnh chịu đựng, quy trình kỷ luật và tránh quyết định nóng vội.',
      source: SOURCE_TTL,
      scope: 'natal',
    });
  }

  // 5. Flanking Rules (Giáp cung)
  const flankRules: Array<{
    id: string;
    a: string;
    b: string;
    name: string;
    polarity: 'supporting' | 'limiting';
    ruleId: string;
    explanation: string;
  }> = [
    {
      id: 'FLANK_NHAT_NGUYET',
      a: 'Thái Dương',
      b: 'Thái Âm',
      name: 'Nhật Nguyệt Giáp Cung',
      polarity: 'supporting',
      ruleId: 'ZW_INT_GIAP_NHAT_NGUYET',
      explanation: 'Hai cung kế cận có Thái Dương và Thái Âm che chở hai bên (đẹp nhất tại Sửu/Mùi khi Nhật Nguyệt sáng).',
    },
    {
      id: 'FLANK_TA_HUU',
      a: 'Tả Phụ',
      b: 'Hữu Bật',
      name: 'Tả Hữu Giáp Cung',
      polarity: 'supporting',
      ruleId: 'ZW_INT_GIAP_TA_HUU',
      explanation: 'Tả Phụ và Hữu Bật giáp hai bên cung (tại Sửu hoặc Mùi), mang lại hậu thuẫn bền bỉ từ môi trường xung quanh.',
    },
    {
      id: 'FLANK_XUONG_KHUC',
      a: 'Văn Xương',
      b: 'Văn Khúc',
      name: 'Xương Khúc Giáp Cung',
      polarity: 'supporting',
      ruleId: 'ZW_INT_GIAP_XUONG_KHUC',
      explanation: 'Văn Xương và Văn Khúc giáp cung (tại Sửu hoặc Mùi), gia tăng khí chất văn nhã và năng lực học thuật.',
    },
    {
      id: 'FLANK_QUANG_QUY',
      a: 'Ân Quang',
      b: 'Thiên Quý',
      name: 'Quang Quý Giáp Cung',
      polarity: 'supporting',
      ruleId: 'ZW_INT_GIAP_QUANG_QUY',
      explanation: 'Ân Quang và Thiên Quý giáp hai bên, chủ tình nghĩa, ân đức và dễ gặp sự trợ giúp lúc cần thiết.',
    },
    {
      id: 'FLANK_THAI_TOA',
      a: 'Tam Thai',
      b: 'Bát Tọa',
      name: 'Thai Tọa Giáp Cung',
      polarity: 'supporting',
      ruleId: 'ZW_INT_GIAP_THAI_TOA',
      explanation: 'Tam Thai và Bát Tọa giáp hai bên, củng cố nền tảng vị thế êm đềm, đàng hoàng.',
    },
    {
      id: 'FLANK_KINH_DA',
      a: 'Kình Dương',
      b: 'Đà La',
      name: 'Kình Đà Giáp Cung (Tại Cung Lộc Tồn)',
      polarity: 'limiting',
      ruleId: 'ZW_INT_GIAP_KINH_DA',
      explanation: 'Cung có Lộc Tồn luôn bị Kình Dương và Đà La giáp hai bên: có lộc nhưng đi kèm rào cản bảo thủ hoặc sức ép cạnh tranh nếu gặp thêm Hóa Kỵ ("Kình Đà giáp Kỵ").',
    },
    {
      id: 'FLANK_KHONG_KIEP',
      a: 'Địa Không',
      b: 'Địa Kiếp',
      name: 'Không Kiếp Giáp Cung',
      polarity: 'limiting',
      ruleId: 'ZW_INT_GIAP_KHONG_KIEP',
      explanation: 'Địa Không và Địa Kiếp giáp cung (tại Hợi/Tý hoặc Tuất/Hợi tùy giờ), nhắc nhở giữ nền tảng vững trước biến động ngoại cảnh.',
    },
  ];

  for (const fr of flankRules) {
    if (isFlankedByPair(fr.a, fr.b)) {
      push({
        interactionId: `${fr.id}_${target.palaceKey}`,
        name: fr.name,
        interactionType: 'giap_cung',
        polarity: fr.polarity,
        starsInvolved: [fr.a, fr.b],
        palacesInvolved: [flank1.palaceName, target.palaceName, flank2.palaceName],
        ruleId: fr.ruleId,
        conditions: `Hai cung giáp ${flank1.palaceName} (${flank1.branch}) và ${flank2.palaceName} (${flank2.branch}) có ${fr.a} – ${fr.b}`,
        explanation: fr.explanation,
        source: SOURCE_TTL,
        scope: 'natal',
      });
    }
  }

  return findings;
}

