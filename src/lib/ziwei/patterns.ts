/**
 * Pattern Recognition Engine — Multi-Condition Rule Registry (Master Prompt V5 — Section 13).
 *
 * Strictly verifies:
 * - Required stars (`requiredStars`)
 * - Required positions & brightness (`requiredPositions`)
 * - Required structural relationships (`requiredRelationships`)
 * - Supporting conditions (`supportingFactors`)
 * - Limiting conditions (`limitingFactors`)
 * - Disqualifying conditions (`disqualifyingFactors`)
 * - Source references, school profile, and temporal scope
 */

import type { PalaceData, PatternEvaluation, PlacedStar, ZiWeiSchoolId } from './types.js';

interface TamPhuongContext {
  menh: PalaceData;
  trine1: PalaceData;
  trine2: PalaceData;
  opp: PalaceData;
  palaces: PalaceData[];
  starsByName: Map<string, { star: PlacedStar; palace: PalaceData }>;
  satFound: string[];
  catFound: string[];
  tuHoaCat: string[];
  tuHoaKy: string[];
}

function collectMenhContext(palaces: PalaceData[], byBranch: Map<number, PalaceData>): TamPhuongContext | null {
  const menh = palaces.find((p) => p.palaceKey === 'menh');
  if (!menh) return null;
  const trine1 = byBranch.get(menh.trineBranchIndices[0])!;
  const trine2 = byBranch.get(menh.trineBranchIndices[1])!;
  const opp = byBranch.get(menh.oppositeBranchIndex)!;
  const list = [menh, trine1, trine2, opp].filter(Boolean);

  const starsByName = new Map<string, { star: PlacedStar; palace: PalaceData }>();
  const satFound: string[] = [];
  const catFound: string[] = [];
  const tuHoaCat: string[] = [];
  const tuHoaKy: string[] = [];

  for (const p of list) {
    for (const s of p.stars) {
      if (s.temporalLayer !== 'natal') continue;
      if (!starsByName.has(s.name)) {
        starsByName.set(s.name, { star: s, palace: p });
      }
      if (s.category === 'luc_sat') satFound.push(`${s.name} (${p.palaceName})`);
      if (s.category === 'luc_cat' || s.category === 'loc_ma') {
        catFound.push(`${s.name} (${p.palaceName})`);
      }
      if (s.tuHoa) {
        if (s.tuHoa === 'Hóa Kỵ') tuHoaKy.push(`Hóa Kỵ/${s.name} (${p.palaceName})`);
        else tuHoaCat.push(`${s.tuHoa}/${s.name} (${p.palaceName})`);
      }
    }
  }

  return { menh, trine1, trine2, opp, palaces: list, starsByName, satFound, catFound, tuHoaCat, tuHoaKy };
}

function isBright(star?: PlacedStar): boolean {
  return star?.brightness === 'M' || star?.brightness === 'V' || star?.brightness === 'Đ';
}

export function evaluateZiWeiPatterns(
  palaces: PalaceData[],
  schoolId: ZiWeiSchoolId,
): PatternEvaluation[] {
  const byBranch = new Map(palaces.map((p) => [p.branchIdx, p]));
  const ctx = collectMenhContext(palaces, byBranch);
  if (!ctx) return [];

  const results: PatternEvaluation[] = [];
  const relatedNames = ctx.palaces.map((p) => p.palaceName);
  const voidLimits = [
    ...(ctx.menh.hasTuan ? ['Tuần Trung tại cung Mệnh'] : []),
    ...(ctx.menh.hasTriet ? ['Triệt Lộ tại cung Mệnh'] : []),
  ];

  const evalMultiStarSet = (params: {
    patternId: string;
    name: string;
    requiredStars: string[];
    requiredPositionsDesc: string;
    requiredRelationship: string;
    requireMajorityBright?: boolean;
    ruleIds: string[];
    sourceRefs: string[];
  }) => {
    const metEntries = params.requiredStars
      .map((n) => ctx.starsByName.get(n))
      .filter((x): x is { star: PlacedStar; palace: PalaceData } => Boolean(x));
    const missingNames = params.requiredStars.filter((n) => !ctx.starsByName.has(n));
    if (metEntries.length < Math.ceil(params.requiredStars.length * 0.75)) return;

    const hamEntries = metEntries.filter((e) => e.star.brightness === 'H');
    const disqualifying: string[] = [];
    if (params.requireMajorityBright && hamEntries.length > metEntries.length / 2) {
      disqualifying.push(
        `Đa số chính tinh rơi vào Hãm địa (${hamEntries.map((e) => `${e.star.name}@${e.palace.branch}(H)`).join(', ')})`,
      );
    }

    const limiting = [
      ...ctx.satFound,
      ...ctx.tuHoaKy,
      ...voidLimits,
      ...hamEntries.map((e) => `${e.star.name} Hãm địa tại ${e.palace.palaceName} (${e.palace.branch})`),
    ];
    const supporting = [...ctx.catFound, ...ctx.tuHoaCat];

    let status: PatternEvaluation['status'];
    let statusLabel: string;
    if (disqualifying.length > 0) {
      status = 'not_qualified';
      statusLabel = 'Không thành cách do chính tinh Hãm địa (phá điều kiện độ sáng)';
    } else if (missingNames.length === 0 && limiting.length === 0) {
      status = 'qualified';
      statusLabel = 'Đủ điều kiện thành cách theo rule profile Nam Phái';
    } else if (missingNames.length === 0) {
      status = 'constrained';
      statusLabel = 'Đủ bộ sao gốc nhưng có yếu tố giới hạn / sát kỵ';
    } else {
      status = 'partially_qualified';
      statusLabel = `Đủ một phần điều kiện (${metEntries.length}/${params.requiredStars.length} sao gốc)`;
    }

    results.push({
      patternId: params.patternId,
      name: params.name,
      schoolId,
      status,
      statusLabel,
      relatedPalaces: relatedNames,
      requiredPositions: params.requiredPositionsDesc,
      requiredRelationships: params.requiredRelationship,
      disqualifyingFactors: disqualifying,
      temporalScope: 'natal',
      coreConditionsMet: metEntries.map(
        (e) =>
          `${e.star.name}${e.star.brightness ? `(${e.star.brightness})` : ''} tại ${e.palace.palaceName} (${e.palace.branch})`,
      ),
      coreConditionsMissing: missingNames.map((n) => `Thiếu ${n} trong Tam phương tứ chính Mệnh`),
      supportingFactors: supporting,
      limitingFactors: limiting,
      summary:
        status === 'not_qualified'
          ? `Bộ ${params.name} hội sao nhưng không đạt điều kiện độ sáng (${disqualifying.join('; ')}).`
          : missingNames.length === 0
            ? `Tam phương tứ chính Mệnh hội đủ ${params.requiredStars.join(' – ')}${limiting.length > 0 ? `, đi kèm ${limiting.length} yếu tố cần điều tiết.` : ' ở trạng thái sáng sủa.'}`
            : `Hội ${metEntries.length}/${params.requiredStars.length} sao của hệ ${params.name}; thiếu ${missingNames.join(', ')}.`,
      ruleIds: params.ruleIds,
      sourceRefs: params.sourceRefs,
    });
  };

  // 1. Tử Phủ Vũ Tướng
  evalMultiStarSet({
    patternId: 'PAT_TU_PHU_VU_TUONG',
    name: 'Tử Phủ Vũ Tướng Hội Hợp',
    requiredStars: ['Tử Vi', 'Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng'],
    requiredPositionsDesc: 'Tam phương tứ chính cung Mệnh có Tử–Phủ–Vũ–Tướng Miếu/Vượng/Đắc',
    requiredRelationship: 'Tam phương tứ chính (Mệnh – Tài – Quan – Di)',
    requireMajorityBright: true,
    ruleIds: ['PAT_RULE_TPVT_01'],
    sourceRefs: ['Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang (Cách Tử Phủ Vũ Tướng)'],
  });

  // 2. Sát Phá Tham (strictly checks brightness!)
  evalMultiStarSet({
    patternId: 'PAT_SAT_PHA_THAM',
    name: 'Sát Phá Tham Hội Hợp',
    requiredStars: ['Thất Sát', 'Phá Quân', 'Tham Lang'],
    requiredPositionsDesc: 'Tam hợp Mệnh–Tài–Quan thuộc hệ Sát–Phá–Tham (ưu tiên Miếu/Vượng/Đắc)',
    requiredRelationship: 'Tam hợp Mệnh – Tài Bạch – Quan Lộc',
    requireMajorityBright: true,
    ruleIds: ['PAT_RULE_SPT_01'],
    sourceRefs: ['Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang (Cách Sát Phá Liêm Tham)'],
  });

  // 3. Cơ Nguyệt Đồng Lương
  evalMultiStarSet({
    patternId: 'PAT_CO_NGUYET_DONG_LUONG',
    name: 'Cơ Nguyệt Đồng Lương Tác Lại Nhân',
    requiredStars: ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'],
    requiredPositionsDesc: 'Tam phương tứ chính Mệnh hội đủ Cơ–Nguyệt–Đồng–Lương',
    requiredRelationship: 'Tam phương tứ chính (Mệnh – Tài – Quan – Di)',
    requireMajorityBright: false,
    ruleIds: ['PAT_RULE_CNDL_01'],
    sourceRefs: ['Tử Vi Đẩu Số Toàn Thư & Tân Biên (Cơ Nguyệt Đồng Lương tác lại nhân)'],
  });

  // 4. Nhật Nguyệt Tịnh Minh vs Nhật Nguyệt Phản Bối (never conflated!)
  const nhat = ctx.starsByName.get('Thái Dương');
  const nguyet = ctx.starsByName.get('Thái Âm');
  if (nhat && nguyet) {
    if (isBright(nhat.star) && isBright(nguyet.star)) {
      const lim = [...ctx.satFound, ...ctx.tuHoaKy, ...voidLimits];
      results.push({
        patternId: 'PAT_NHAT_NGUYET_TINH_MINH',
        name: 'Nhật Nguyệt Tịnh Minh',
        schoolId,
        status: lim.length === 0 ? 'qualified' : 'constrained',
        statusLabel:
          lim.length === 0
            ? 'Đủ điều kiện Nhật Nguyệt đều sáng hội chiếu'
            : 'Nhật Nguyệt đều sáng nhưng có sát/kỵ hoặc Tuần/Triệt kèm theo',
        relatedPalaces: [nhat.palace.palaceName, nguyet.palace.palaceName],
        requiredPositions: 'Thái Dương sáng (Dần..Ngọ) và Thái Âm sáng (Thân..Sửu) trong Tam phương Mệnh',
        requiredRelationships: 'Tam phương tứ chính',
        disqualifyingFactors: [],
        temporalScope: 'natal',
        coreConditionsMet: [
          `Thái Dương (${nhat.star.brightness}) tại ${nhat.palace.palaceName} (${nhat.palace.branch})`,
          `Thái Âm (${nguyet.star.brightness}) tại ${nguyet.palace.palaceName} (${nguyet.palace.branch})`,
        ],
        coreConditionsMissing: [],
        supportingFactors: [...ctx.catFound, ...ctx.tuHoaCat],
        limitingFactors: lim,
        summary: 'Nhật và Nguyệt đều đắc độ sáng hội về Mệnh, chủ sự minh mẫn, cân bằng lý trí và nội tâm.',
        ruleIds: ['PAT_RULE_NN_TINH_MINH'],
        sourceRefs: ['Tử Vi Đẩu Số Tân Biên — Cách Nhật Nguyệt Tịnh Minh'],
      });
    } else if (nhat.star.brightness === 'H' && nguyet.star.brightness === 'H') {
      results.push({
        patternId: 'PAT_NHAT_NGUYET_PHAN_BOI',
        name: 'Nhật Nguyệt Phản Bối',
        schoolId,
        status: 'constrained',
        statusLabel: 'Nhật và Nguyệt đều ở cung Hãm địa (cần Tuần/Triệt hoặc Hóa Khoa/Lộc phản vi kỳ)',
        relatedPalaces: [nhat.palace.palaceName, nguyet.palace.palaceName],
        requiredPositions: 'Thái Dương Hãm địa và Thái Âm Hãm địa hội vào Tam phương Mệnh',
        requiredRelationships: 'Tam phương tứ chính',
        disqualifyingFactors: ['Nhật Nguyệt thất hãm — không được xếp vào Nhật Nguyệt Tịnh Minh'],
        temporalScope: 'natal',
        coreConditionsMet: [
          `Thái Dương (H) tại ${nhat.palace.palaceName} (${nhat.palace.branch})`,
          `Thái Âm (H) tại ${nguyet.palace.palaceName} (${nguyet.palace.branch})`,
        ],
        coreConditionsMissing: [],
        supportingFactors: [
          ...voidLimits.map((v) => `${v} (có thể giúp phản bối giảm bớt hao lực)`),
          ...ctx.tuHoaCat,
        ],
        limitingFactors: [...ctx.satFound, ...ctx.tuHoaKy],
        summary:
          'Thái Dương và Thái Âm đều ở vị trí thất hãm, thường tự lực vất vả, lo toan nhiều cho người thân trước khi an định.',
        ruleIds: ['PAT_RULE_NN_PHAN_BOI'],
        sourceRefs: ['Tử Vi Đẩu Số Toàn Thư — Nhật Nguyệt Phản Bối Luận'],
      });
    }
  }

  // 5. Cự Nhật Đồng Lâm (Dần / Thân) or Cự Nhật Chiếu Mệnh
  const cuMon = ctx.starsByName.get('Cự Môn');
  if (cuMon && nhat) {
    const samePalace = cuMon.palace.branchIdx === nhat.palace.branchIdx;
    const atDanThan = cuMon.palace.branchIdx === 2 || cuMon.palace.branchIdx === 8;
    if (samePalace && atDanThan) {
      const lim = [...ctx.satFound, ...ctx.tuHoaKy];
      results.push({
        patternId: 'PAT_CU_NHAT_DONG_LAM',
        name: `Cự Nhật Đồng Lâm (${cuMon.palace.branch})`,
        schoolId,
        status: lim.length === 0 ? 'qualified' : 'constrained',
        statusLabel:
          cuMon.palace.branchIdx === 2
            ? 'Cự Nhật tại Dần (mặt trời lên, cách sáng mạnh)'
            : 'Cự Nhật tại Thân (mặt trời xế, cần bền sức)',
        relatedPalaces: [cuMon.palace.palaceName],
        requiredPositions: 'Cự Môn và Thái Dương đồng cung tại Dần hoặc Thân',
        requiredRelationships: 'Đồng cung hoặc Tam phương chiếu Mệnh',
        disqualifyingFactors: [],
        temporalScope: 'natal',
        coreConditionsMet: [
          `Cự Môn (${cuMon.star.brightness}) đồng cung Thái Dương (${nhat.star.brightness}) tại ${cuMon.palace.branch}`,
        ],
        coreConditionsMissing: [],
        supportingFactors: [...ctx.catFound, ...ctx.tuHoaCat],
        limitingFactors: lim,
        summary:
          'Thái Dương hóa giải tính ám của Cự Môn, rất thuận cho học thuật, ngoại giao, pháp lý và lập luận chuyên sâu.',
        ruleIds: ['PAT_RULE_CU_NHAT_01'],
        sourceRefs: ['Tử Vi Đẩu Số Tân Biên — Cự Nhật Dần Thân'],
      });
    }
  }

  // 6. Dương Lương Xương Lộc ("Nhật chiếu Lôi Môn / Dương Lương Xương Lộc")
  const luong = ctx.starsByName.get('Thiên Lương');
  const xuong = ctx.starsByName.get('Văn Xương');
  const hasAnyLoc = ctx.starsByName.has('Lộc Tồn') || ctx.starsByName.has('Hóa Lộc');
  if (nhat && luong && (xuong || hasAnyLoc)) {
    const missing: string[] = [];
    if (!isBright(nhat.star)) missing.push('Thái Dương chưa ở cung Miếu/Vượng');
    if (!xuong) missing.push('Thiếu Văn Xương');
    if (!hasAnyLoc) missing.push('Thiếu Lộc Tồn / Hóa Lộc');
    const lim = [...ctx.satFound, ...ctx.tuHoaKy];

    results.push({
      patternId: 'PAT_DUONG_LUONG_XUONG_LOC',
      name: 'Dương Lương Xương Lộc',
      schoolId,
      status:
        missing.length === 0 ? (lim.length === 0 ? 'qualified' : 'constrained') : 'partially_qualified',
      statusLabel:
        missing.length === 0
          ? lim.length === 0
            ? 'Đủ điều kiện Dương Lương Xương Lộc ("Truyền lô đệ nhất danh")'
            : 'Đủ bộ Dương Lương Xương Lộc nhưng có sát/kỵ kèm theo'
          : 'Hội một phần cách Dương Lương Xương Lộc',
      relatedPalaces: relatedNames,
      requiredPositions: 'Thái Dương sáng + Thiên Lương + Văn Xương + Lộc Tồn/Hóa Lộc hội Tam phương Mệnh',
      requiredRelationships: 'Tam phương tứ chính',
      disqualifyingFactors: [],
      temporalScope: 'natal',
      coreConditionsMet: [
        `Thái Dương (${nhat.star.brightness}) tại ${nhat.palace.branch}`,
        `Thiên Lương (${luong.star.brightness}) tại ${luong.palace.branch}`,
        ...(xuong ? [`Văn Xương tại ${xuong.palace.branch}`] : []),
        ...(hasAnyLoc ? ['Có Lộc Tồn / Hóa Lộc hội chiếu'] : []),
      ],
      coreConditionsMissing: missing,
      supportingFactors: ctx.catFound,
      limitingFactors: lim,
      summary: 'Cách cục kinh điển chủ về thi cử, nghiên cứu học thuật, uy tín chuyên gia và danh dự thanh liêm.',
      ruleIds: ['PAT_RULE_DLXL_01'],
      sourceRefs: ['Tử Vi Đẩu Số Toàn Thư — Dương Lương Xương Lộc truyền lô đệ nhất danh'],
    });
  }

  // 7. Văn Tinh Hội Mệnh (Xương + Khúc + Khoa / Khôi Việt)
  const khuc = ctx.starsByName.get('Văn Khúc');
  if (xuong && khuc) {
    const hasKhoaOrQuy =
      ctx.starsByName.has('Hóa Khoa') ||
      ctx.starsByName.has('Thiên Khôi') ||
      ctx.starsByName.has('Thiên Việt');
    const lim = [...ctx.tuHoaKy, ...ctx.satFound];
    results.push({
      patternId: 'PAT_VAN_TINH_HOI_MENH',
      name: 'Văn Tinh Hội Mệnh (Xương Khúc Gia Hội)',
      schoolId,
      status: hasKhoaOrQuy ? (lim.length === 0 ? 'qualified' : 'constrained') : 'partially_qualified',
      statusLabel: hasKhoaOrQuy
        ? 'Xương Khúc hội Hóa Khoa / Khôi Việt sáng sủa'
        : 'Có Xương Khúc hội Mệnh (cần thêm Khoa/Khôi Việt để trọn cách)',
      relatedPalaces: [xuong.palace.palaceName, khuc.palace.palaceName],
      requiredPositions: 'Văn Xương & Văn Khúc đồng cung hoặc hội Tam phương Mệnh',
      requiredRelationships: 'Tam phương tứ chính',
      disqualifyingFactors: [],
      temporalScope: 'natal',
      coreConditionsMet: [
        `Văn Xương tại ${xuong.palace.palaceName} (${xuong.palace.branch})`,
        `Văn Khúc tại ${khuc.palace.palaceName} (${khuc.palace.branch})`,
      ],
      coreConditionsMissing: hasKhoaOrQuy ? [] : ['Chưa hội thêm Hóa Khoa hoặc Khôi Việt'],
      supportingFactors: ctx.tuHoaCat,
      limitingFactors: lim,
      summary: 'Tư chất hiếu học, mẫn tiệp ngôn từ, thuận lợi cho biên soạn, sư phạm, nghệ thuật và chuyên môn trí thức.',
      ruleIds: ['PAT_RULE_VAN_TINH_01'],
      sourceRefs: ['Tử Vi Đẩu Số Tân Biên — Văn Xương Văn Khúc Luận'],
    });
  }

  // 8. Tam Kỳ Gia Hội (Khoa Quyền Lộc)
  const hasLoc = ctx.starsByName.has('Hóa Lộc');
  const hasQuyen = ctx.starsByName.has('Hóa Quyền');
  const hasKhoa = ctx.starsByName.has('Hóa Khoa');
  if ([hasLoc, hasQuyen, hasKhoa].filter(Boolean).length >= 2) {
    const metList = [
      hasLoc ? 'Hóa Lộc' : null,
      hasQuyen ? 'Hóa Quyền' : null,
      hasKhoa ? 'Hóa Khoa' : null,
    ].filter((x): x is string => Boolean(x));
    const missingList = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa'].filter((x) => !metList.includes(x));
    results.push({
      patternId: 'PAT_KHOA_QUYEN_LOC',
      name: 'Tam Kỳ Gia Hội (Khoa – Quyền – Lộc)',
      schoolId,
      status:
        missingList.length === 0
          ? ctx.tuHoaKy.length > 0 || ctx.satFound.length >= 3
            ? 'constrained'
            : 'qualified'
          : 'partially_qualified',
      statusLabel:
        missingList.length === 0
          ? ctx.tuHoaKy.length > 0
            ? 'Hội đủ Khoa Quyền Lộc nhưng có Hóa Kỵ đồng chiếu'
            : 'Đủ điều kiện Tam Kỳ Gia Hội tại Tam phương Mệnh'
          : `Hội ${metList.length}/3 cát hóa trong Tam phương Mệnh`,
      relatedPalaces: relatedNames,
      requiredPositions: 'Hóa Lộc, Hóa Quyền, Hóa Khoa cùng hội Tam phương tứ chính Mệnh',
      requiredRelationships: 'Tam phương tứ chính',
      disqualifyingFactors: [],
      temporalScope: 'natal',
      coreConditionsMet: metList.map((x) => `Có ${x} trong Tam phương tứ chính Mệnh`),
      coreConditionsMissing: missingList.map((x) => `Thiếu ${x}`),
      supportingFactors: ctx.catFound,
      limitingFactors: [...ctx.tuHoaKy, ...ctx.satFound],
      summary: `Tam phương tứ chính Mệnh hội ${metList.join(' – ')}, kết hợp năng lực chuyên môn, quyền tự chủ và cơ hội nguồn lực.`,
      ruleIds: ['PAT_RULE_KQL_01'],
      sourceRefs: ['Tử Vi Đẩu Số Toàn Thư — Khoa Quyền Lộc Tam Kỳ Gia Hội'],
    });
  }

  // 9. Vô Chính Diệu (including Minh Châu Xuất Hải at Mùi!)
  if (ctx.menh.isVoChinhDieu) {
    const oppMajors = ctx.opp.stars.filter((s) => s.category === 'chinh_tinh');
    const isMinhChauXuatHai =
      ctx.menh.branchIdx === 7 && // Mùi
      nhat?.palace.branchIdx === 3 && // Mão (Miếu)
      nguyet?.palace.branchIdx === 11; // Hợi (Miếu)

    if (isMinhChauXuatHai) {
      const lim = [...ctx.satFound, ...ctx.tuHoaKy];
      results.push({
        patternId: 'PAT_MINH_CHAU_XUAT_HAI',
        name: 'Minh Châu Xuất Hải (Mệnh VCD tại Mùi, Nhật Mão Nguyệt Hợi chiếu)',
        schoolId,
        status: lim.length === 0 ? 'qualified' : 'constrained',
        statusLabel:
          lim.length === 0
            ? 'Đủ điều kiện Minh Châu Xuất Hải sáng rực'
            : 'Đúng thế Minh Châu Xuất Hải nhưng có sát/kỵ làm vẩn ánh sáng',
        relatedPalaces: ['Mệnh', ctx.trine1.palaceName, ctx.trine2.palaceName, ctx.opp.palaceName],
        requiredPositions: 'Mệnh Vô Chính Diệu tại Mùi, Thái Dương Miếu tại Mão, Thái Âm Miếu tại Hợi tam hợp chiếu',
        requiredRelationships: 'Tam hợp Mão – Mùi – Hợi + đối cung Sửu (Đồng Cự)',
        disqualifyingFactors: [],
        temporalScope: 'natal',
        coreConditionsMet: [
          'Mệnh Vô Chính Diệu tại Mùi',
          'Thái Dương (M) tại Mão chiếu về',
          'Thái Âm (M) tại Hợi chiếu về',
        ],
        coreConditionsMissing: [],
        supportingFactors: ctx.catFound,
        limitingFactors: lim,
        summary: 'Cách Vô Chính Diệu thượng cách: Nhật Mão – Nguyệt Hợi song chiếu về Mùi tạo tầm nhìn sáng rõ và hậu thuẫn vững.',
        ruleIds: ['PAT_RULE_MCXH_01'],
        sourceRefs: ['Tử Vi Đẩu Số Tân Biên — Cách Minh Châu Xuất Hải'],
      });
    }

    const hasTamKhong =
      [ctx.menh.hasTuan, ctx.menh.hasTriet, ctx.menh.stars.some((s) => s.name === 'Thiên Không' || s.name === 'Địa Không')].filter(
        Boolean,
      ).length >= 2;

    results.push({
      patternId: 'PAT_MENH_VO_CHINH_DIEU',
      name: hasTamKhong ? 'Mệnh Vô Chính Diệu Đắc Không Vong' : 'Mệnh Vô Chính Diệu',
      schoolId,
      status: ctx.menh.hasTuan || ctx.menh.hasTriet ? 'qualified' : 'constrained',
      statusLabel:
        ctx.menh.hasTuan || ctx.menh.hasTriet
          ? 'Vô Chính Diệu có Tuần/Triệt án ngữ điều tiết'
          : 'Vô Chính Diệu nhạy cảm với đối cung & Tam hợp',
      relatedPalaces: ['Mệnh', ctx.opp.palaceName],
      requiredPositions: 'Cung Mệnh không có 14 chính tinh tọa thủ',
      requiredRelationships: 'Xét đối cung Thiên Di (sao chiếu tham khảo) và hai cung Tam hợp',
      disqualifyingFactors: [],
      temporalScope: 'natal',
      coreConditionsMet: ['Cung Mệnh không có chính tinh tọa thủ trực tiếp'],
      coreConditionsMissing: [],
      supportingFactors: [
        ...(ctx.menh.hasTuan ? ['Có Tuần Trung án ngữ'] : []),
        ...(ctx.menh.hasTriet ? ['Có Triệt Lộ án ngữ'] : []),
        ...(oppMajors.length
          ? [`Đối cung Thiên Di chiếu sang: ${oppMajors.map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`).join(' – ')}`]
          : []),
      ],
      limitingFactors: ctx.satFound,
      summary:
        'Cung Mệnh linh hoạt, khả năng thích ứng môi trường cao; sao đối cung Thiên Di chỉ tính là lực xung chiếu (borrowed reference), không đồng nhất với chính tinh tọa thủ.',
      ruleIds: ['RULE_VO_CHINH_DIEU_DOI_CUNG'],
      sourceRefs: ['Tử Vi Đẩu Số Tân Biên — Luận Cung Vô Chính Diệu & Tuần Triệt'],
    });
  }

  return results;
}
