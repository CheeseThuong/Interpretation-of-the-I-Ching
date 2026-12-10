import type { FiveElement } from '../../types';
import type {
  BranchName,
  LunarDate,
  NapAmInfo,
  SexagenaryPillar,
  SolarDate,
  SolarTimeBreakdown,
  StemName,
  TimeStandard,
  ZiHourRule,
} from '../calendar';

export type ZiWeiSchoolId = 'nam_phai_vn_v1';

export interface ZiWeiRuleProfile {
  schoolId: ZiWeiSchoolId;
  name: string;
  version: string;
  calendarConvention: string;
  starPlacementRules: string;
  transformationRules: string;
  interpretationRules: string;
  supportedFeatures: string[];
  knownLimitations: string[];
}

export type GenderRule = 'male' | 'female';

export interface ZiWeiChartInput {
  fullName?: string;
  gender: GenderRule;
  calendarType: 'solar' | 'lunar';
  year: number;
  month: number;
  day: number;
  isLeapMonth?: boolean;
  hour: number;
  minute: number;
  birthPlaceName?: string;
  latitude?: number;
  longitude?: number;
  timeZone?: string;
  timeStandard: TimeStandard;
  ziHourRule?: ZiHourRule;
  schoolId?: ZiWeiSchoolId;
  targetYear?: number;
  targetMonth?: number;
  /** Non-chart personal context used ONLY to personalize AI narrative, NEVER alters star placement */
  personalContext?: {
    currentLocation?: string;
    occupation?: string;
    industry?: string;
    lifeContext?: string;
    currentGoal?: string;
    focusTopic?: string;
    notes?: string;
  };
}

export type StarBrightness = 'M' | 'V' | 'Đ' | 'B' | 'H' | null;

export type StarCategory =
  | 'chinh_tinh'
  | 'luc_cat'
  | 'loc_ma'
  | 'luc_sat'
  | 'tu_hoa'
  | 'thai_tue'
  | 'bac_si'
  | 'trang_sinh'
  | 'phu_tinh';

export type StarTemporalLayer = 'natal' | 'major_period' | 'annual' | 'monthly';

export type TransformationType = 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';

export interface StarTransformationTag {
  type: TransformationType;
  layer: StarTemporalLayer;
  sourceStem: StemName;
  ruleId: string;
}

export interface PlacedStar {
  id: string;
  name: string;
  category: StarCategory;
  element: FiveElement;
  brightness: StarBrightness;
  temporalLayer: StarTemporalLayer;
  transformations: StarTransformationTag[];
  ruleId: string;
}

export type PalaceKey =
  | 'menh'
  | 'huynh_de'
  | 'phu_the'
  | 'tu_tuc'
  | 'tai_bach'
  | 'tat_ach'
  | 'thien_di'
  | 'no_boc'
  | 'quan_loc'
  | 'dien_trach'
  | 'phuc_duc'
  | 'phu_mau';

export interface PalaceData {
  palaceKey: PalaceKey;
  palaceName: string;
  branchIdx: number;
  branch: BranchName;
  stemIdx: number;
  stem: StemName;
  element: FiveElement;
  isMenh: boolean;
  isThan: boolean;
  isVoChinhDieu: boolean;
  hasTuan: boolean;
  hasTriet: boolean;
  majorPeriodStartAge: number;
  majorPeriodEndAge: number;
  stars: PlacedStar[];
  /** Structural relationships computed from actual Earthly Branch coordinates */
  trineBranchIndices: [number, number];
  oppositeBranchIndex: number;
  sixHarmonyBranchIndex: number;
  flankingBranchIndices: [number, number];
}

export interface MajorPeriodInfo {
  index: number;
  branchIdx: number;
  branch: BranchName;
  palaceKey: PalaceKey;
  palaceName: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  stem: StemName;
}

export interface AnnualLayerInfo {
  targetYear: number;
  yearPillar: SexagenaryPillar;
  lunarAge: number;
  solarAge: number;
  luuThaiTueBranchIdx: number;
  luuThaiTuePalaceName: string;
  activeMajorPeriod: MajorPeriodInfo | null;
  luuTuHoa: Array<{ type: TransformationType; starName: string; branchIdx: number }>;
}

export interface CalculationTraceStep {
  stepId: string;
  ruleId: string;
  label: string;
  result: string;
  detail: string;
}

export type GraphNodeType =
  | 'NatalChart'
  | 'Palace'
  | 'Star'
  | 'Transformation'
  | 'Element'
  | 'Pattern'
  | 'TemporalLayer';

export type GraphEdgeType =
  | 'LOCATED_IN'
  | 'TRINE_WITH'
  | 'OPPOSES'
  | 'SIX_HARMONY_WITH'
  | 'ADJACENT_TO'
  | 'FLANKED_BY'
  | 'TRANSFORMS'
  | 'BORROWS_FROM'
  | 'ACTIVATES'
  | 'SUPPORTS'
  | 'CONSTRAINS';

export interface GraphNode {
  id: string;
  type: GraphNodeType;
  label: string;
  metadata: Record<string, unknown>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: GraphEdgeType;
  ruleId: string;
  schoolId: ZiWeiSchoolId;
  temporalLayer: StarTemporalLayer;
  explanation: string;
  verificationStatus: 'verified_rule' | 'school_convention';
}

export interface ChartKnowledgeGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export type PatternStatus =
  | 'qualified'
  | 'partially_qualified'
  | 'constrained'
  | 'not_qualified';

export interface PatternEvaluation {
  patternId: string;
  name: string;
  schoolId: ZiWeiSchoolId;
  status: PatternStatus;
  statusLabel: string;
  relatedPalaces: string[];
  coreConditionsMet: string[];
  coreConditionsMissing: string[];
  supportingFactors: string[];
  limitingFactors: string[];
  summary: string;
  ruleIds: string[];
  sourceRefs: string[];
}

export interface StructuredClaim {
  claimId: string;
  topic: string;
  targetPalaceKey: PalaceKey;
  targetPalaceName: string;
  statement: string;
  supportingFacts: string[];
  qualifyingFacts: string[];
  conflictingFacts: string[];
  relationshipIds: string[];
  ruleIds: string[];
  sourceIds: string[];
  temporalScope: StarTemporalLayer;
  statusLabel: 'Có căn cứ hỗ trợ' | 'Có yếu tố giới hạn' | 'Đan xen' | 'Phụ thuộc điều kiện' | 'Chưa đủ căn cứ';
  limitations: string[];
}

export interface ZiWeiChart {
  chartId: string;
  chartVersion: string;
  engineVersion: string;
  inputFingerprint: string;
  ruleProfile: ZiWeiRuleProfile;
  input: ZiWeiChartInput;
  solarDate: SolarDate;
  lunarDate: LunarDate;
  solarTime: SolarTimeBreakdown | null;
  pillars: {
    year: SexagenaryPillar;
    month: SexagenaryPillar;
    day: SexagenaryPillar;
    hour: SexagenaryPillar;
  };
  yinYangGender: 'Dương Nam' | 'Âm Nam' | 'Dương Nữ' | 'Âm Nữ';
  isClockwiseMajorPeriod: boolean;
  banMenh: NapAmInfo;
  cuc: {
    number: 2 | 3 | 4 | 5 | 6;
    name: string;
    element: FiveElement;
    ruleId: string;
  };
  menhBranchIdx: number;
  thanBranchIdx: number;
  thanCuPalaceKey: PalaceKey;
  thanCuPalaceName: string;
  menhChu: string;
  thanChu: string;
  menhCucRelation: string;
  tuanBranches: [number, number];
  trietBranches: [number, number];
  palaces: PalaceData[];
  majorPeriods: MajorPeriodInfo[];
  annualLayer: AnnualLayerInfo;
  patterns: PatternEvaluation[];
  graph: ChartKnowledgeGraph;
  calculationTrace: CalculationTraceStep[];
}
