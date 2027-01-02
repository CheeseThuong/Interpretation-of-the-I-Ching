/**
 * Canonical Natal Chart JSON Schema v1.0 (Single Source of Truth — Validated via Zod).
 *
 * Principle 1: The deterministic engine outputs 100% of chart & star data into this
 * fixed JSON schema. UI and RAG/interpretation layers strictly consume this schema;
 * the language model never computes or infers star placements.
 */

import { z } from 'zod';

export const FiveElementSchema = z.enum(['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ']);

export const TuHoaKindSchema = z.enum(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']);

export const RuleConfigSchemaV1 = z.object({
  brightnessTable: z.enum(['nam_phai', 'toan_thu']).optional(),
  tyHourMode: z.enum(['early_zi_next_day', 'midnight_split']),
  leapMonthRule: z.enum(['split_15th', 'keep_current', 'next_month']),
  yearBoundary: z.enum(['lunar_new_year', 'lichun']),
  hoaLinhMode: z.enum(['yin_yang_uck', 'fixed_hoa_cw_linh_ccw']).optional(),
  tuHoaTable: z.enum(['nam_phai_ttl', 'toan_thu']).optional(),
  khoiVietTable: z.enum(['nam_phai_ttl', 'alt_canh_tan_suu_mui']).optional(),
  nguyetHanMode: z.enum(['from_tieu_han', 'from_luu_thai_tue']).optional(),
});

export const PalaceStarSchemaV1 = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  group: z.enum(['chinh_tinh', 'luc_cat', 'luc_sat', 'loc_ma', 'tu_hoa', 'phu_tinh']),
  ring: z.enum([
    'vong_tu_vi',
    'vong_thien_phu',
    'vong_thai_tue',
    'vong_bac_si',
    'vong_trang_sinh',
    'vong_loc_ton',
    'theo_can_nam',
    'theo_chi_nam',
    'theo_thang',
    'theo_ngay',
    'theo_gio',
    'co_dinh',
    'none',
  ]),
  element: FiveElementSchema,
  yinYang: z.enum(['Dương', 'Âm']),
  nature: z.enum(['cat', 'hung']),
  status: z.enum(['M', 'V', 'Đ', 'B', 'H', '']),
  tuHoa: TuHoaKindSchema.nullable(),
});

export const PalaceRelationsSchemaV1 = z.object({
  tamPhuongTuChinh: z.array(z.number().int().min(0).max(11)).length(3),
  xungChieu: z.number().int().min(0).max(11),
  giapCung: z.tuple([z.number().int().min(0).max(11), z.number().int().min(0).max(11)]),
  nhiHop: z.number().int().min(0).max(11),
});

export const PalaceKeySchemaV1 = z.enum([
  'menh',
  'huynh_de',
  'phu_the',
  'tu_tuc',
  'tai_bach',
  'tat_ach',
  'thien_di',
  'no_boc',
  'quan_loc',
  'dien_trach',
  'phuc_duc',
  'phu_mau',
]);

export const BranchGroupSchemaV1 = z.enum(['Tứ Sinh', 'Tứ Vượng', 'Tứ Mộ']);

export const ChangShengEnergyGroupSchemaV1 = z.enum([
  'Khởi sinh',
  'Thịnh vượng',
  'Thu liễm',
  'Chuyển hóa',
]);

export const ChangShengStageDetailSchemaV1 = z.object({
  name: z.string().min(1),
  energyGroup: ChangShengEnergyGroupSchemaV1,
  shortTooltip: z.string().min(1),
  palaceInterpretation: z.string().min(1),
});

export const PalaceTransformationEntrySchemaV1 = z.object({
  type: TuHoaKindSchema,
  shortCode: z.enum(['Lộc', 'Quyền', 'Khoa', 'Kỵ']),
  badgeLabel: z.string().min(1),
  starName: z.string().min(1),
  layer: z.enum(['natal', 'major_period', 'annual']),
  sourceStem: z.string().min(1),
});

export const PalaceFlyingArrowMetaSchemaV1 = z.object({
  transformation: TuHoaKindSchema,
  star: z.string().min(1),
  targetPalaceKey: PalaceKeySchemaV1,
  targetPalace: z.string().min(1),
  targetBranch: z.string().min(1),
  targetStemBranch: z.string().min(1),
  isSelf: z.boolean(),
  isOppositeSelf: z.boolean(),
});

export const PalaceFlyingStarsMetaSchemaV1 = z.object({
  sourceStem: z.string().min(1),
  loc: PalaceFlyingArrowMetaSchemaV1,
  quyen: PalaceFlyingArrowMetaSchemaV1,
  khoa: PalaceFlyingArrowMetaSchemaV1,
  ky: PalaceFlyingArrowMetaSchemaV1,
});

export const IncomingFlyingStarMetaSchemaV1 = z.object({
  sourcePalaceKey: PalaceKeySchemaV1,
  sourcePalace: z.string().min(1),
  sourceBranch: z.string().min(1),
  sourceStem: z.string().min(1),
  transformation: TuHoaKindSchema,
  star: z.string().min(1),
  isSelf: z.boolean(),
  isOppositeSelf: z.boolean(),
});

export const PalaceLayeredMetaSchemaV1 = z.object({
  // 1. Can Chi cung & Ngũ hành
  palaceStemBranch: z.string().min(3),
  palaceElement: FiveElementSchema,
  // 2. Địa Chi 12 Con Giáp & Nhóm Đất
  zodiacAnimal: z.string().min(1),
  zodiacLabel: z.string().min(1),
  zodiacDirection: z.string().min(1),
  branchGroup: BranchGroupSchemaV1,
  branchGroupRole: z.enum(['Dịch Mã', 'Đào Hoa', 'Kho tàng']),
  branchGroupLabel: z.string().min(1),
  branchGroupMeaningVi: z.string().min(1),
  // 3. Đất Vòng Trường Sinh
  changShengStage: ChangShengStageDetailSchemaV1,
  // 4. Khoảng tuổi Đại Vận của cung
  majorPeriodRange: z.string().min(3),
  isCurrentMajorPeriod: z.boolean(),
  // 5. Tên Đại Vận đang vận hành
  activeMajorPeriodName: z.string().min(1),
  // 6. Tên Cung Đại Vận xoay trên từng cung
  majorPeriodPalaceKey: PalaceKeySchemaV1,
  majorPeriodPalaceName: z.string().min(1),
  // 7. Năm xem hạn & Lưu Niên
  viewYear: z.number().int(),
  viewYearStemBranch: z.string().min(3),
  annualPalaceKey: PalaceKeySchemaV1,
  annualPalaceName: z.string().min(1),
  isAnnualNatalPalace: z.boolean(),
  // 8. Tiểu Vận / Cung hạn theo Tiểu Vận
  minorLimitBranch: z.string().min(1),
  isCurrentMinorLimit: z.boolean(),
  minorLimitAge: z.number().int().min(1),
  minorLimitPalaceKey: PalaceKeySchemaV1,
  minorLimitPalaceName: z.string().min(1),
  // 9. Tháng xem hạn & Lưu Nguyệt (Ngũ Hổ Độn)
  viewLunarMonth: z.number().int().min(1).max(12),
  lunarMonthNumber: z.number().int().min(1).max(12),
  lunarMonthStemBranch: z.string().min(3),
  isSelectedLunarMonth: z.boolean(),
  monthlyPalaceKey: PalaceKeySchemaV1,
  monthlyPalaceName: z.string().min(1),
  // 10. Tứ Hóa đa tầng của cung
  natalTransformations: z.array(PalaceTransformationEntrySchemaV1),
  majorTransformations: z.array(PalaceTransformationEntrySchemaV1),
  annualTransformations: z.array(PalaceTransformationEntrySchemaV1),
  // 11. Phi Hóa của cung & Phi Hóa bay vào cung
  palaceFlyingStars: PalaceFlyingStarsMetaSchemaV1,
  incomingFlyingStars: z.array(IncomingFlyingStarMetaSchemaV1),
  // 12. Tóm tắt chồng cung vận hạn
  layeredPalaceSummary: z.string().min(10),
});

export const PalaceSchemaV1 = z.object({
  index: z.number().int().min(0).max(11),
  chi: z.string().min(1),
  can: z.string().min(1),
  element: FiveElementSchema,
  key: PalaceKeySchemaV1,
  name: z.string().min(1),
  isMenh: z.boolean(),
  isThan: z.boolean(),
  isVoChinhDieu: z.boolean(),
  stars: z.array(PalaceStarSchemaV1),
  tuan: z.boolean(),
  triet: z.boolean(),
  daiHan: z.object({
    from: z.number().int().min(2),
    to: z.number().int().min(11),
  }),
  tieuHan: z.string().min(1),
  nguyetHan: z.array(z.string().min(1)).min(1),
  relations: PalaceRelationsSchemaV1,
  layeredMeta: PalaceLayeredMetaSchemaV1,
});

export const NatalChartSchemaV1 = z.object({
  schemaVersion: z.literal('1.0'),
  input: z.object({
    solar: z.string().min(8),
    gender: z.enum(['Nam', 'Nữ']),
    birthHour: z.string().min(4),
    config: RuleConfigSchemaV1,
  }),
  calendar: z.object({
    lunar: z.object({
      day: z.number().int().min(1).max(30),
      month: z.number().int().min(1).max(12),
      year: z.number().int().min(1899).max(2101),
      isLeap: z.boolean(),
      effectiveMonth: z.number().int().min(1).max(12),
    }),
    canChi: z.object({
      year: z.string().min(3),
      month: z.string().min(3),
      day: z.string().min(3),
      hour: z.string().min(3),
    }),
  }),
  thienBan: z.object({
    amDuong: z.enum(['Dương Nam', 'Âm Nam', 'Dương Nữ', 'Âm Nữ']),
    thuanNghich: z.enum(['Âm Dương thuận lý', 'Âm Dương nghịch lý']),
    banMenh: z.string().min(1),
    cuc: z.string().min(1),
    chuMenh: z.string().min(1),
    chuThan: z.string().min(1),
    cungMenh: z.string().min(1),
    cungThan: z.string().min(1),
  }),
  palaces: z.array(PalaceSchemaV1).length(12),
  audit: z.object({
    starCount: z.number().int().min(105).max(112),
    rulesVersion: z.string().min(1),
  }),
});

/* ============================================================================
   8-STEP PRE-COMPUTATION ZOD SCHEMA (Single Source of Truth)
============================================================================ */

export const Step0BorderlineSchemaV1 = z.object({
  isBorderlineHour: z.boolean(),
  minutesToBoundary: z.number().int().min(0).max(120),
  birthClockLabel: z.string().min(4),
  currentHourBranch: z.string().min(1),
  reason: z.string().min(1),
});

export const RulerStarDetailSchemaV1 = z.object({
  role: z.enum(['Mệnh Chủ', 'Thân Chủ']),
  starName: z.string().min(1),
  palaceKey: z.string().nullable(),
  palaceName: z.string().min(1),
  branch: z.string().min(1),
  brightness: z.string().min(1),
  directMalefics: z.array(z.string()),
  hasTuan: z.boolean(),
  hasTriet: z.boolean(),
  statusSummary: z.string().min(1),
});

export const Step1FoundationSchemaV1 = z.object({
  amDuongLy: z.enum(['Âm Dương Thuận Lý', 'Âm Dương Nghịch Lý']),
  amDuongNote: z.string().min(1),
  majorDirection: z.enum(['Thuận chiều kim đồng hồ', 'Nghịch chiều kim đồng hồ']),
  cucMenhRelation: z.object({
    type: z.enum(['Cục sinh Mệnh', 'Mệnh sinh Cục', 'Cục khắc Mệnh', 'Mệnh khắc Cục', 'Tỷ hòa']),
    summary: z.string().min(1),
  }),
  napAmVsMenhBranch: z.object({
    napAmElement: FiveElementSchema,
    menhBranchElement: FiveElementSchema,
    relationLabel: z.string().min(1),
    summary: z.string().min(1),
  }),
  menhChuDetail: RulerStarDetailSchemaV1,
  thanChuDetail: RulerStarDetailSchemaV1,
  thanPalace: z.object({
    palaceKey: z.string().min(1),
    palaceName: z.string().min(1),
    branch: z.string().min(1),
    meaningSummary: z.string().min(1),
  }),
  tuanTrietSummary: z.object({
    tuanLabel: z.string().min(1),
    trietLabel: z.string().min(1),
    tuanPalaces: z.array(z.string()).length(2),
    trietPalaces: z.array(z.string()).length(2),
    note: z.string().min(1),
  }),
});

export const FourPartInsightSchemaV1 = z.object({
  signals: z.array(z.string().min(1)).min(2),
  practicalTendency: z.string().min(1),
  contextCondition: z.string().min(1),
  actionAdvice: z.string().min(1),
});

export const ZiWeiEightStepBundleSchemaV1 = z.object({
  step0Borderline: Step0BorderlineSchemaV1,
  step1Foundation: Step1FoundationSchemaV1,
  step2PalaceStructures: z
    .array(
      z.object({
        palaceKey: z.string().min(1),
        palaceName: z.string().min(1),
        branch: z.string().min(1),
        stem: z.string().min(1),
        element: FiveElementSchema,
        majorStars: z.array(z.string()),
        secondaryStars: z.array(z.string()),
        tuHoaTags: z.array(z.string()),
        hasTuan: z.boolean(),
        hasTriet: z.boolean(),
        tamHopPalaces: z.array(z.string()).length(2),
        xungChieuPalace: z.string().min(1),
        nhiHopPalace: z.string().min(1),
        giapCungPalaces: z.tuple([z.string().min(1), z.string().min(1)]),
        giapCungNotes: z.array(z.string()),
        isVoChinhDieu: z.boolean(),
        borrowedMajorStars: z.array(z.any()),
        vcdEvaluation: z
          .object({
            hasTuanTrietGuard: z.boolean(),
            hasNhatNguyetBright: z.boolean(),
            hasSoloMalefic: z.boolean(),
            verdict: z.string().min(1),
          })
          .optional(),
      }),
    )
    .length(12),
  step2ClassicalPatterns: z.array(
    z.object({
      patternId: z.string().min(1),
      name: z.string().min(1),
      isBroken: z.boolean(),
      breakReasons: z.array(z.string()),
    }).passthrough(),
  ),
  step3LifeDomains: z
    .array(
      z.object({
        domainId: z.string().min(1),
        title: z.string().min(1),
        primaryPalaceKey: z.string().min(1),
        primaryPalaceName: z.string().min(1),
        satellitePalaces: z.array(
          z.object({
            key: z.string().min(1),
            name: z.string().min(1),
            highlight: z.string().min(1),
          }),
        ),
        plainSummary: z.string().min(1),
        academicSummary: z.string().min(1),
        fourPart: FourPartInsightSchemaV1,
      }),
    )
    .length(9),
  step4TuHoaNetwork: z.object({
    birthYearTuHoa: z
      .array(
        z.object({
          type: TuHoaKindSchema,
          starName: z.string().min(1),
          palaceKey: z.string().nullable(),
          palaceName: z.string().min(1),
          plainMeaning: z.string().min(1),
        }),
      )
      .length(4),
    palacePhiHoaMatrix: z
      .array(
        z.object({
          sourcePalaceKey: z.string().min(1),
          sourcePalaceName: z.string().min(1),
          sourceStem: z.string().min(1),
          flights: z.array(z.any()).length(4),
        }),
      )
      .length(12),
    selfTransformations: z.array(z.any()),
  }),
  step5TemporalStack: z.object({
    targetYear: z.number().int(),
    lunarAge: z.number().int().min(1),
    activeMajorPeriod: z.any().nullable(),
    annualOverlay: z.object({
      yearPillarLabel: z.string().min(1),
      luuThaiTuePalace: z.string().min(1),
      luuLocTonPalace: z.string().min(1),
      luuKinhDuongPalace: z.string().min(1),
      luuDaLaPalace: z.string().min(1),
      luuThienMaPalace: z.string().min(1),
      luuKhocHuPalaces: z.tuple([z.string().min(1), z.string().min(1)]),
      luuTangHoPalaces: z.tuple([z.string().min(1), z.string().min(1)]),
      luuTuHoa: z.array(z.any()).length(4),
    }),
    tieuHanPalaceName: z.string().min(1),
    monthlyHighlights: z.array(z.any()).length(12),
    resonanceTriggers: z.array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        palaceName: z.string().min(1),
        layerCount: z.number().int().min(2),
        layersInvolved: z.array(z.string()).min(2),
        nature: z.enum(['Cát hội tụ', 'Áp lực hội tụ', 'Đan xen chuyển hóa']),
        detail: z.string().min(1),
        advice: z.string().min(1),
      }),
    ),
  }),
});

/* ============================================================================
   5-LAYER DEEP ANALYTICS ZOD SCHEMA (Single Source of Truth)
============================================================================ */

export const StarElementInteractionSchemaV1 = z.object({
  starName: z.string().min(1),
  starRole: z.enum(['chinh_tinh', 'sat_tinh']),
  starElement: FiveElementSchema,
  brightness: z.enum(['M', 'V', 'Đ', 'B', 'H']).nullable(),
  relation: z.enum([
    'palace_generates_star',
    'star_generates_palace',
    'same_element',
    'palace_controls_star',
    'star_controls_palace',
  ]),
  relationLabel: z.string().min(1),
  effectNote: z.string().min(1),
});

export const ElementConflictMediationSchemaV1 = z.object({
  stars: z.tuple([z.string().min(1), z.string().min(1)]),
  starElements: z.tuple([FiveElementSchema, FiveElementSchema]),
  palaceBranch: z.string().min(1),
  palaceElement: FiveElementSchema,
  mechanismLabel: z.string().min(1),
  explanationVi: z.string().min(1),
});

export const MaleficElementFlagSchemaV1 = z.object({
  starName: z.string().min(1),
  starElement: FiveElementSchema,
  palaceBranch: z.string().min(1),
  palaceElement: FiveElementSchema,
  status: z.enum(['sinh_phu_dac_dia', 'ty_hoa_tang_luc', 'che_hoa_kiem_ham']),
  label: z.string().min(1),
  explanationVi: z.string().min(1),
});

export const PalaceElementDynamicsSchemaV1 = z.object({
  palaceKey: PalaceKeySchemaV1,
  palaceName: z.string().min(1),
  branch: z.string().min(1),
  branchElement: FiveElementSchema,
  starInteractions: z.array(StarElementInteractionSchemaV1),
  conflictMediations: z.array(ElementConflictMediationSchemaV1),
  maleficSupportFlags: z.array(MaleficElementFlagSchemaV1),
  hasConflictMediation: z.boolean(),
  hasMaleficElementBoost: z.boolean(),
  summaryVi: z.string().min(1),
});

export const PalaceRelationSummarySchemaV1 = z.object({
  palaceKey: PalaceKeySchemaV1,
  palaceName: z.string().min(1),
  branch: z.string().min(1),
  element: FiveElementSchema,
  majorStars: z.array(z.string()),
  keyAuspicious: z.array(z.string()),
  keyMalefics: z.array(z.string()),
  hasTuan: z.boolean(),
  hasTriet: z.boolean(),
});

export const PalaceExtendedRoleSchemaV1 = z.object({
  palaceKey: PalaceKeySchemaV1,
  primaryRole: z.string().min(1),
  secondaryRoles: z.array(z.string().min(1)).min(1),
  shortRole: z.string().min(1),
  practicalFocus: z.string().min(1),
});

export const BodyPalaceFocusSchemaV1 = z.object({
  palaceKey: PalaceKeySchemaV1,
  palaceName: z.string().min(1),
  headline: z.string().min(1),
  midLifeShift: z.string().min(1),
  strategicMeaning: z.string().min(1),
});

export const PalaceDomainLensSchemaV1 = z.object({
  palaceKey: PalaceKeySchemaV1,
  displayName: z.string().min(1),
  domainTitle: z.string().min(1),
  lensSummary: z.string().min(1),
  keyTopics: z.array(z.string().min(1)).min(3),
  lifeFocusAreas: z.array(z.string().min(1)).min(2),
  adviceDiscipline: z.string().min(1),
  branchingContexts: z
    .object({
      labelA: z.string().min(1),
      labelB: z.string().min(1),
    })
    .optional(),
});

export const ScopedStarRefSchemaV1 = z.object({
  name: z.string().min(1),
  sourcePalaceKey: PalaceKeySchemaV1,
  sourcePalaceName: z.string().min(1),
  sourceBranch: z.string().min(1),
  region: z.enum(['own', 'tam_hop', 'xung_chieu', 'giap_cung', 'nhi_hop']),
  layer: z.enum(['natal', 'borrowed', 'annual']),
  brightness: z.enum(['M', 'V', 'Đ', 'B', 'H']).nullable(),
  tuHoa: TuHoaKindSchema.nullable(),
});

export const PalaceContextSchemaV1 = z.object({
  palaceKey: PalaceKeySchemaV1,
  palaceName: z.string().min(1),
  branchIdx: z.number().int().min(0).max(11),
  branch: z.string().min(1),
  stem: z.string().min(1),
  element: FiveElementSchema,
  isMenh: z.boolean(),
  isThan: z.boolean(),
  isBodyPalace: z.boolean(),
  bodyPalaceFocus: BodyPalaceFocusSchemaV1.nullable(),
  domainLens: PalaceDomainLensSchemaV1,
  isVoChinhDieu: z.boolean(),
  majorStars: z.array(
    z.object({
      name: z.string().min(1),
      element: FiveElementSchema,
      brightness: z.enum(['M', 'V', 'Đ', 'B', 'H']).nullable(),
      brightnessLabel: z.string().min(1),
      tuHoaNatal: TuHoaKindSchema.nullable(),
      tuHoaDecade: TuHoaKindSchema.nullable(),
      tuHoaAnnual: TuHoaKindSchema.nullable(),
    }),
  ),
  borrowedMajorStars: z.array(
    z.object({
      name: z.string().min(1),
      element: FiveElementSchema,
      brightness: z.enum(['M', 'V', 'Đ', 'B', 'H']).nullable(),
      brightnessLabel: z.string().min(1),
      fromPalaceName: z.string().min(1),
      fromBranch: z.string().min(1),
    }),
  ),
  auxiliaryGroups: z.object({
    auspiciousAndRescue: z.array(z.string()),
    maleficAndChallenging: z.array(z.string()),
    romanceAndMobility: z.array(z.string()),
  }),
  /** Strict 4-region star scope isolation */
  scope: z.object({
    ownStars: z.array(ScopedStarRefSchemaV1),
    tamPhuongStars: z.array(ScopedStarRefSchemaV1),
    flankingStars: z.array(ScopedStarRefSchemaV1),
    nhiHopStars: z.array(ScopedStarRefSchemaV1),
    coreScopeStars: z.array(z.string().min(1)),
    rescueStarsDetailed: z.array(ScopedStarRefSchemaV1),
    pressureStarsDetailed: z.array(ScopedStarRefSchemaV1),
  }),
  allowedStars: z.array(z.string().min(1)).min(1),
  rescueStars: z.array(z.string()),
  pressureStars: z.array(z.string()),
  trangSinhStage: z.object({
    name: z.string().min(1),
    energyPhase: z.enum(['vượng', 'trung_bình', 'suy_tĩnh', 'chuyển_giao']),
    meaningVi: z.string().min(1),
    contrastWarning: z.string().nullable(),
  }),
  hasTuan: z.boolean(),
  hasTriet: z.boolean(),
  tuanTrietNote: z.string().nullable(),
  relations: z.object({
    tamHop: z.tuple([PalaceRelationSummarySchemaV1, PalaceRelationSummarySchemaV1]),
    xungChieu: PalaceRelationSummarySchemaV1,
    nhiHop: PalaceRelationSummarySchemaV1,
    giapCung: z.tuple([PalaceRelationSummarySchemaV1, PalaceRelationSummarySchemaV1]),
    giapNotes: z.array(z.string()),
  }),
  extendedRoles: PalaceExtendedRoleSchemaV1,
  annualStarsAtPalace: z.array(z.string()),
});

export const AnnualStarPlacementSchemaV1 = z.object({
  name: z.string().min(1),
  baseStarName: z.string().min(1),
  category: z.enum([
    'thai_tue_luu',
    'loc_ma_luu',
    'sat_luu',
    'cat_luu',
    'dao_hoa_luu',
    'tu_hoa_luu',
  ]),
  polarity: z.enum(['cat', 'hung', 'trung_tinh']),
  branchIdx: z.number().int().min(0).max(11),
  branch: z.string().min(1),
  palaceKey: PalaceKeySchemaV1,
  palaceName: z.string().min(1),
  brightness: z.enum(['M', 'V', 'Đ', 'B', 'H']).nullable().optional(),
  targetStarName: z.string().optional(),
});

export const DoubleStarResonanceSchemaV1 = z.object({
  id: z.string().min(1),
  pairName: z.string().min(1),
  natalStar: z.string().min(1),
  annualStar: z.string().min(1),
  matchType: z.enum(['dong_cung', 'tam_hop', 'xung_chieu']),
  matchTypeLabel: z.string().min(1),
  activatedPalaceKey: PalaceKeySchemaV1,
  activatedPalaceName: z.string().min(1),
  activatedBranch: z.string().min(1),
  natalPalaceKey: PalaceKeySchemaV1,
  natalPalaceName: z.string().min(1),
  polarity: z.enum(['cat', 'hung', 'bien_dong']),
  practicalMeaning: z.string().min(1),
  mitigationAdvice: z.string().min(1),
});

export const FlyingStarArrowSchemaV1 = z.object({
  transformation: TuHoaKindSchema,
  starName: z.string().min(1),
  targetPalaceKey: PalaceKeySchemaV1,
  targetPalaceName: z.string().min(1),
  targetBranch: z.string().min(1),
  targetExtendedRole: z.string().min(1),
  isSelfTransformation: z.boolean(),
  selfTransformationKind: z.enum(['none', 'tu_hoa_ban_cung', 'tu_hoa_xuat_doi_cung']),
  causalSummaryVi: z.string().min(1),
});

export const MultiArrowTargetSchemaV1 = z.object({
  targetPalaceKey: PalaceKeySchemaV1,
  targetPalaceName: z.string().min(1),
  targetBranch: z.string().min(1),
  targetExtendedRole: z.string().min(1),
  transformations: z.array(TuHoaKindSchema).min(2),
  starNames: z.array(z.string().min(1)).min(2),
  arrows: z.array(FlyingStarArrowSchemaV1).min(2),
  combinedPatternLabel: z.string().min(1),
  combinedCausalVi: z.string().min(1),
});

export const PalaceFlyingStarsSchemaV1 = z.object({
  sourcePalaceKey: PalaceKeySchemaV1,
  sourcePalaceName: z.string().min(1),
  sourceBranch: z.string().min(1),
  sourceStem: z.string().min(1),
  locTo: FlyingStarArrowSchemaV1,
  quyenTo: FlyingStarArrowSchemaV1,
  khoaTo: FlyingStarArrowSchemaV1,
  kyTo: FlyingStarArrowSchemaV1,
  multiArrowTargets: z.array(MultiArrowTargetSchemaV1),
});

export const AnnualDomainPackSchemaV1 = z.object({
  domainKey: z.enum(['career', 'finance', 'love', 'family']),
  domainTitle: z.string().min(1),
  targetYear: z.number().int(),
  yearPillarLabel: z.string().min(1),
  lunarAge: z.number().int().min(1),
  headlineTag: z.string().min(1),
  linkedPalaceKeys: z.array(PalaceKeySchemaV1).min(4),
  palaceSnapshots: z
    .array(
      z.object({
        palaceKey: PalaceKeySchemaV1,
        palaceName: z.string().min(1),
        branch: z.string().min(1),
        stem: z.string().min(1),
        element: FiveElementSchema,
        roleInDomain: z.string().min(1),
        majorStars: z.array(z.string()),
        auspiciousStars: z.array(z.string()),
        maleficStars: z.array(z.string()),
        trangSinh: z.string().min(1),
        hasTuan: z.boolean(),
        hasTriet: z.boolean(),
        annualStars: z.array(z.string()),
        elementHighlight: z.string().min(1),
      }),
    )
    .min(4),
  activeMajorPeriod: z.any().nullable(),
  majorPeriodTouchesDomain: z.boolean(),
  luuThaiTuePalaceKey: PalaceKeySchemaV1,
  luuThaiTuePalaceName: z.string().min(1),
  tieuHanPalaceKey: PalaceKeySchemaV1,
  tieuHanPalaceName: z.string().min(1),
  relevantDoubleStars: z.array(DoubleStarResonanceSchemaV1),
  relevantFlyingStars: z.array(
    z.object({
      sourcePalaceName: z.string().min(1),
      sourceStem: z.string().min(1),
      arrow: FlyingStarArrowSchemaV1,
    }),
  ),
  relevantLuuTuHoa: z.array(
    z.object({
      type: TuHoaKindSchema,
      starName: z.string().min(1),
      palaceKey: PalaceKeySchemaV1,
      palaceName: z.string().min(1),
    }),
  ),
  opportunityFlags: z.array(z.string()),
  riskFlags: z.array(z.string()),
});

const twelvePalaceRecord = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    menh: itemSchema,
    huynh_de: itemSchema,
    phu_the: itemSchema,
    tu_tuc: itemSchema,
    tai_bach: itemSchema,
    tat_ach: itemSchema,
    thien_di: itemSchema,
    no_boc: itemSchema,
    quan_loc: itemSchema,
    dien_trach: itemSchema,
    phuc_duc: itemSchema,
    phu_mau: itemSchema,
  });

export const OppositeAxisEvaluationSchemaV1 = z.object({
  axisId: z.enum(['menh_di', 'quan_phu', 'tai_phuc', 'dien_tu', 'phu_tat', 'huynh_no']),
  title: z.string().min(1),
  palaceAKey: PalaceKeySchemaV1,
  palaceAName: z.string().min(1),
  palaceBKey: PalaceKeySchemaV1,
  palaceBName: z.string().min(1),
  dynamicType: z.enum(['nang_do', 'giang_co', 'can_bang']),
  dynamicLabel: z.string().min(1),
  palaceASummary: z.string().min(1),
  palaceBSummary: z.string().min(1),
  axisNarrativeVi: z.string().min(1),
});

export const RankedPalaceHighlightSchemaV1 = z.object({
  palaceKey: PalaceKeySchemaV1,
  palaceName: z.string().min(1),
  branch: z.string().min(1),
  strengthScore: z.number(),
  headline: z.string().min(1),
  evidenceSummary: z.string().min(1),
});

export const PhiTinhConvergenceHubSchemaV1 = z.object({
  palaceKey: PalaceKeySchemaV1,
  palaceName: z.string().min(1),
  branch: z.string().min(1),
  extendedRole: z.string().min(1),
  count: z.number().int().min(1),
  incomingDetails: z
    .array(
      z.object({
        sourcePalaceKey: PalaceKeySchemaV1,
        sourcePalaceName: z.string().min(1),
        transformation: TuHoaKindSchema,
        starName: z.string().min(1),
      }),
    )
    .min(1),
  summaryVi: z.string().min(1),
});

export const ChartSynthesisGraphSchemaV1 = z.object({
  foundation: z.object({
    amDuongLy: z.string().min(1),
    cucMenhSummary: z.string().min(1),
    menhChuSummary: z.string().min(1),
    thanChuSummary: z.string().min(1),
    bodyPalace: z.object({
      palaceKey: PalaceKeySchemaV1,
      palaceName: z.string().min(1),
      branch: z.string().min(1),
      headline: z.string().min(1),
      midLifeShift: z.string().min(1),
      strategicMeaning: z.string().min(1),
    }),
    tuanPalaces: z.array(z.string()).length(2),
    trietPalaces: z.array(z.string()).length(2),
  }),
  sixAxes: z.array(OppositeAxisEvaluationSchemaV1).length(6),
  strongestPalaces: z.array(RankedPalaceHighlightSchemaV1).min(1),
  weakestPalaces: z.array(RankedPalaceHighlightSchemaV1).min(1),
  phiTinhConvergence: z.object({
    vitalityHubs: z.array(PhiTinhConvergenceHubSchemaV1).min(1),
    bottleneckHubs: z.array(PhiTinhConvergenceHubSchemaV1).min(1),
  }),
  annualResonanceHighlights: z.array(
    z.object({
      palaceKey: PalaceKeySchemaV1,
      palaceName: z.string().min(1),
      headline: z.string().min(1),
      detail: z.string().min(1),
    }),
  ),
});

export const ZiWeiDeepAnalyticsSchemaV1 = z.object({
  targetYear: z.number().int(),
  palaceElementDynamics: twelvePalaceRecord(PalaceElementDynamicsSchemaV1),
  palaceContext: twelvePalaceRecord(PalaceContextSchemaV1),
  annualStars: z.array(AnnualStarPlacementSchemaV1).min(20),
  doubleStarResonances: z.array(DoubleStarResonanceSchemaV1),
  flyingStarsByPalace: twelvePalaceRecord(PalaceFlyingStarsSchemaV1),
  annualDomainPacks: z.object({
    career: AnnualDomainPackSchemaV1,
    finance: AnnualDomainPackSchemaV1,
    love: AnnualDomainPackSchemaV1,
    family: AnnualDomainPackSchemaV1,
  }),
  chartSynthesisGraph: ChartSynthesisGraphSchemaV1,
});

export type NatalChartJsonV1 = z.infer<typeof NatalChartSchemaV1>;
export type PalaceJsonV1 = z.infer<typeof PalaceSchemaV1>;
export type PalaceStarJsonV1 = z.infer<typeof PalaceStarSchemaV1>;
export type ZiWeiDeepAnalyticsJsonV1 = z.infer<typeof ZiWeiDeepAnalyticsSchemaV1>;
export type PalaceLayeredMeta = z.infer<typeof PalaceLayeredMetaSchemaV1>;
export type ChangShengStageDetail = z.infer<typeof ChangShengStageDetailSchemaV1>;
export type PalaceTransformationEntry = z.infer<typeof PalaceTransformationEntrySchemaV1>;
export type PalaceFlyingArrowMeta = z.infer<typeof PalaceFlyingArrowMetaSchemaV1>;
export type PalaceFlyingStarsMeta = z.infer<typeof PalaceFlyingStarsMetaSchemaV1>;
export type IncomingFlyingStarMeta = z.infer<typeof IncomingFlyingStarMetaSchemaV1>;


