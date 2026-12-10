/**
 * Canonical Chart Intermediate Representation (ChartIR) — V3 Section 12.
 *
 * Neutral internal data contract for UI, Report Engine, Evidence Explorer, and Qwen Context Builder.
 * Strictly separates immutable natal facts from temporal overlays so changing year/month never mutates natal data.
 */

import type { BaZiChartResult } from '../bazi/engine';
import type {
  AnnualLayerInfo,
  CalculationTraceStep,
  ChartKnowledgeGraph,
  MajorPeriodInfo,
  PalaceData,
  PatternEvaluation,
  ZiWeiChart,
  ZiWeiChartInput,
  ZiWeiRuleProfile,
} from '../ziwei/types';

export interface CanonicalChartIR {
  irVersion: '1.0.0';
  chartId: string;
  profileId?: string;
  fingerprint: string;
  engineVersion: string;
  schoolProfile: ZiWeiRuleProfile;
  originalInput: ZiWeiChartInput;

  /** Immutable natal layer — NEVER mutated when targetYear/targetMonth changes */
  immutableNatal: {
    solarDate: ZiWeiChart['solarDate'];
    lunarDate: ZiWeiChart['lunarDate'];
    location: {
      name?: string;
      latitude?: number;
      longitude?: number;
      timeZone?: string;
    };
    timeStandard: ZiWeiChartInput['timeStandard'];
    solarTimeBreakdown: ZiWeiChart['solarTime'];
    pillars: ZiWeiChart['pillars'];
    yinYangGender: ZiWeiChart['yinYangGender'];
    banMenh: ZiWeiChart['banMenh'];
    cuc: ZiWeiChart['cuc'];
    menhBranchIdx: number;
    thanBranchIdx: number;
    thanCuPalaceName: string;
    menhChu: string;
    thanChu: string;
    menhCucRelation: string;
    tuanBranches: [number, number];
    trietBranches: [number, number];
    palaceFacts: PalaceData[];
    majorPeriods: MajorPeriodInfo[];
    patterns: PatternEvaluation[];
    graph: ChartKnowledgeGraph;
  };

  /** Temporal overlays — recalculated dynamically per targetYear/targetMonth */
  temporalOverlays: {
    annualLayer: AnnualLayerInfo;
  };

  /** Optional parallel Bát Tự pillar snapshot */
  baziContext?: BaZiChartResult;

  calculationTraces: CalculationTraceStep[];
  sourceReferences: string[];
  warnings: string[];
  unsupportedFields: string[];
}

export function buildCanonicalChartIR(
  chart: ZiWeiChart,
  baziContext?: BaZiChartResult,
  profileId?: string,
): CanonicalChartIR {
  const warnings: string[] = [];
  if (chart.solarTime?.historicalRegimeNote) {
    warnings.push(chart.solarTime.historicalRegimeNote);
  }
  if (chart.solarTime?.branchChanged) {
    warnings.push(
      `Hiệu chỉnh giờ Mặt Trời làm đổi canh giờ (${chart.solarTime.clockBranch} → ${chart.solarTime.effectiveBranch}).`,
    );
  }
  if (chart.lunarDate.isLeap) {
    warnings.push(
      `Ngày sinh rơi vào tháng ${chart.lunarDate.month} nhuận âm lịch (quy ước v1 giữ nguyên số tháng).`,
    );
  }

  return {
    irVersion: '1.0.0',
    chartId: chart.chartId,
    profileId,
    fingerprint: chart.inputFingerprint,
    engineVersion: chart.engineVersion,
    schoolProfile: chart.ruleProfile,
    originalInput: chart.input,
    immutableNatal: {
      solarDate: chart.solarDate,
      lunarDate: chart.lunarDate,
      location: {
        name: chart.input.birthPlaceName,
        latitude: chart.input.latitude,
        longitude: chart.input.longitude,
        timeZone: chart.input.timeZone,
      },
      timeStandard: chart.input.timeStandard,
      solarTimeBreakdown: chart.solarTime,
      pillars: chart.pillars,
      yinYangGender: chart.yinYangGender,
      banMenh: chart.banMenh,
      cuc: chart.cuc,
      menhBranchIdx: chart.menhBranchIdx,
      thanBranchIdx: chart.thanBranchIdx,
      thanCuPalaceName: chart.thanCuPalaceName,
      menhChu: chart.menhChu,
      thanChu: chart.thanChu,
      menhCucRelation: chart.menhCucRelation,
      tuanBranches: chart.tuanBranches,
      trietBranches: chart.trietBranches,
      palaceFacts: chart.palaces,
      majorPeriods: chart.majorPeriods,
      patterns: chart.patterns,
      graph: chart.graph,
    },
    temporalOverlays: {
      annualLayer: chart.annualLayer,
    },
    baziContext,
    calculationTraces: chart.calculationTrace,
    sourceReferences: [
      `Rule Profile: ${chart.ruleProfile.name} (${chart.ruleProfile.schoolId} v${chart.ruleProfile.version})`,
    ],
    warnings,
    unsupportedFields: chart.ruleProfile.knownLimitations,
  };
}

