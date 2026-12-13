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
    starCount: z.number().int().min(100),
    rulesVersion: z.string().min(1),
  }),
});

export type NatalChartJsonV1 = z.infer<typeof NatalChartSchemaV1>;
export type PalaceJsonV1 = z.infer<typeof PalaceSchemaV1>;
export type PalaceStarJsonV1 = z.infer<typeof PalaceStarSchemaV1>;

