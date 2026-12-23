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

export const PalaceSchemaV1 = z.object({
  index: z.number().int().min(0).max(11),
  chi: z.string().min(1),
  can: z.string().min(1),
  element: FiveElementSchema,
  key: z.enum([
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
  ]),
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

export type NatalChartJsonV1 = z.infer<typeof NatalChartSchemaV1>;
export type PalaceJsonV1 = z.infer<typeof PalaceSchemaV1>;
export type PalaceStarJsonV1 = z.infer<typeof PalaceStarSchemaV1>;

