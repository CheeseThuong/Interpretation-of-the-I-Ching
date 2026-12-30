import { renderToStaticMarkup } from 'react-dom/server';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  calculateZiWeiChart,
  compareThreeHoursWithLifeEvents,
  computeDailyPersonalizedAlmanac,
  evaluateLifeEventsAgainstChart,
  getSchoolPresetRuleConfig,
  getStarBrightness,
  scoreAllPalaces,
  validateChartIntegrity,
  type LifeEventRecord,
  type PalaceData,
  type PlacedStar,
  type ZiWeiChart,
  type ZiWeiChartInput,
} from './index.js';
import { evaluateCompatibilityHub } from '../synastry/compatibilityHubEngine.js';
import {
  FlyingStarLegendBar,
  FlyingStarSvgOverlay,
  FLYING_STAR_THEME,
} from '../../components/ziwei/FlyingStarOverlay';
import { FullReportPrintModal } from '../../components/ziwei/FullReportPrintModal';
import { StarEncyclopediaView } from '../../components/ziwei/StarEncyclopediaView';
import { partitionPalaceStarsForDisplay } from '../../components/ziwei/NatalChartGrid';

function makeBaseInput(overrides: Partial<ZiWeiChartInput> = {}): ZiWeiChartInput {
  return {
    fullName: 'Nguyễn Minh Quân',
    gender: 'male',
    calendarType: 'solar',
    year: 1995,
    month: 6,
    day: 14,
    hour: 9,
    minute: 30,
    timeStandard: 'local_clock',
    targetYear: 2026,
    ...overrides,
  };
}

function cloneChartWithPalaceMutation(
  chart: ZiWeiChart,
  palaceKey: PalaceData['palaceKey'],
  mutate: (p: PalaceData) => void,
): ZiWeiChart {
  const cloned = structuredClone(chart);
  const target = cloned.palaces.find((p) => p.palaceKey === palaceKey);
  if (!target) throw new Error(`Missing palace ${palaceKey}`);
  mutate(target);
  return cloned;
}

function makeSyntheticStar(partial: Partial<PlacedStar> & { id: string; name: string }): PlacedStar {
  return {
    category: 'phu_tinh',
    element: 'Hỏa',
    brightness: null,
    transformations: [],
    temporalLayer: 'natal',
    ruleId: 'TEST_RULE',
    ...partial,
  };
}

describe('Phase 1–4 Comprehensive Integrity, Scoring, Features, UI & Vercel Guard Suite', () => {
  it('ChartIntegrityValidator property-based test across 240 charts (10 Stems × 12 Branches × 2 genders × 12 hours, Nam Phái & Toàn Thư)', () => {
    // 1984..2003 spans 20 consecutive years covering ALL 10 Heavenly Stems (Giáp..Quý) and ALL 12 Earthly Branches (Tý..Hợi)
    const hours12 = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];
    let totalChartsTested = 0;
    let missingMajorCharts = 0;
    let duplicateQuanPhuCharts = 0;
    let brightnessMismatchCharts = 0;
    const seenStems = new Set<number>();
    const seenBranches = new Set<number>();
    const seenGenders = new Set<string>();
    const seenHours = new Set<number>();

    for (let i = 0; i < 240; i++) {
      const year = 1984 + (i % 20);
      const month = ((i * 5) % 12) + 1;
      const day = ((i * 7) % 27) + 1;
      const hour = hours12[i % 12];
      const gender: 'male' | 'female' = i % 2 === 0 ? 'male' : 'female';
      const school = i % 4 === 0 ? 'toan_thu' : 'nam_phai';

      const chart = calculateZiWeiChart({
        fullName: `Mẫu #${i + 1}`,
        gender,
        calendarType: 'solar',
        year,
        month,
        day,
        hour,
        minute: 15,
        timeStandard: 'local_clock',
        targetYear: 2026,
        schoolId: school === 'toan_thu' ? 'toan_thu_v1' : 'nam_phai_vn_v1',
        ruleConfig: getSchoolPresetRuleConfig(school),
      });

      seenStems.add(chart.pillars.year.stemIdx);
      seenBranches.add(chart.pillars.year.branchIdx);
      seenGenders.add(gender);
      seenHours.add(hour);

      const integrity = validateChartIntegrity(chart);
      if (!integrity.valid) {
        if (integrity.issues.some((x) => x.code === 'MAJOR_STAR_COUNT')) {
          missingMajorCharts++;
        }
        if (integrity.issues.some((x) => x.code === 'QUAN_PHU_COLLISION' || x.code === 'DUPLICATE_STAR_NAME')) {
          duplicateQuanPhuCharts++;
        }
        if (integrity.issues.some((x) => x.code === 'BRIGHTNESS_MISMATCH' || x.code === 'UNEXPECTED_BRIGHTNESS')) {
          brightnessMismatchCharts++;
        }
      }

      expect(
        integrity.valid,
        `Chart #${i + 1} (${year}-${month}-${day} ${hour}h ${gender} ${school}) failed: ${JSON.stringify(integrity.issues)}`,
      ).toBe(true);
      expect(integrity.checkedPalaces).toBe(12);
      expect(integrity.checkedMajorStars).toBe(14);
      expect(integrity.issues).toHaveLength(0);

      // Explicitly assert every chart has 1 Quan Phù (quan_phu_thai_tue) and 1 Quan Phủ (quan_phu_bac_si)
      const allNatalStars = chart.palaces.flatMap((p) => p.stars.filter((s) => s.temporalLayer === 'natal'));
      const quanPhuTT = allNatalStars.filter(
        (s) => s.registryId === 'quan_phu_thai_tue' && s.name === 'Quan Phù',
      );
      const quanPhuBS = allNatalStars.filter(
        (s) => s.registryId === 'quan_phu_bac_si' && s.name === 'Quan Phủ',
      );
      expect(quanPhuTT).toHaveLength(1);
      expect(quanPhuBS).toHaveLength(1);

      // Assert zero duplicate standalone Tứ Hóa rows in palace display partition
      for (const p of chart.palaces) {
        const part = partitionPalaceStarsForDisplay(p);
        const displayedStandaloneTuHoa = [...part.leftGoodStars, ...part.rightBadStars].filter(
          (s) => s.category === 'tu_hoa',
        );
        expect(displayedStandaloneTuHoa).toHaveLength(0);
      }

      totalChartsTested++;
    }

    expect(totalChartsTested).toBe(240);
    expect(seenStems.size).toBe(10);
    expect(seenBranches.size).toBe(12);
    expect(seenGenders.size).toBe(2);
    expect(seenHours.size).toBe(12);
    expect(missingMajorCharts).toBe(0);
    expect(duplicateQuanPhuCharts).toBe(0);
    expect(brightnessMismatchCharts).toBe(0);
  }, 25000);

  it('ChartIntegrityValidator actively catches tampered duplicate star names and wrong brightness values', () => {
    const chart = calculateZiWeiChart(makeBaseInput());

    // Tamper 1: rename Quan Phù -> Quan Phủ so duplicate occurs
    const dupChart = structuredClone(chart);
    for (const p of dupChart.palaces) {
      for (const s of p.stars) {
        if (s.registryId === 'quan_phu_thai_tue') s.name = 'Quan Phủ';
      }
    }
    const dupReport = validateChartIntegrity(dupChart);
    expect(dupReport.valid).toBe(false);
    expect(
      dupReport.issues.some(
        (x) => (x.code === 'DUPLICATE_STAR_NAME' || x.code === 'QUAN_PHU_COLLISION') && x.message.includes('Quan Phủ'),
      ),
    ).toBe(true);

    // Tamper 2: corrupt a Major Star brightness away from brightnessTables[school]
    const corruptBright = structuredClone(chart);
    const pWithMajor = corruptBright.palaces.find((p) => p.stars.some((s) => s.category === 'chinh_tinh'))!;
    const major = pWithMajor.stars.find((s) => s.category === 'chinh_tinh')!;
    const realB = getStarBrightness(major.name, pWithMajor.branchIdx, 'nam_phai');
    major.brightness = realB === 'M' ? 'H' : 'M';
    const brightReport = validateChartIntegrity(corruptBright);
    expect(brightReport.valid).toBe(false);
    expect(brightReport.issues.some((x) => x.code === 'BRIGHTNESS_MISMATCH')).toBe(true);
  });

  it('Scoring Engine handles Phản Vi Kỳ (Hãm địa đắc cứu giải) and Phá Cách (Miếu/Vượng bị Không Kiếp + Hóa Kỵ vây phá)', () => {
    const baseChart = calculateZiWeiChart(makeBaseInput());

    // Case 1: Phản Vi Kỳ — Hãm địa major WITHOUT rescue vs WITH Tuần + Hóa Khoa + Thiên Giải
    const hamNoRescue = cloneChartWithPalaceMutation(baseChart, 'menh', (p) => {
      p.hasTuan = false;
      p.hasTriet = false;
      p.stars = [
        makeSyntheticStar({
          id: 'thai_duong',
          name: 'Thái Dương',
          category: 'chinh_tinh',
          element: 'Hỏa',
          brightness: 'H',
        }),
      ];
    });

    const hamWithRescue = cloneChartWithPalaceMutation(baseChart, 'menh', (p) => {
      p.hasTuan = true;
      p.hasTriet = false;
      p.stars = [
        makeSyntheticStar({
          id: 'thai_duong',
          name: 'Thái Dương',
          category: 'chinh_tinh',
          element: 'Hỏa',
          brightness: 'H',
          transformations: [
            { type: 'Hóa Khoa', layer: 'natal', sourceStem: 'Giáp', ruleId: 'TEST_RULE' },
          ],
        }),
        makeSyntheticStar({
          id: 'thien_giai',
          name: 'Thiên Giải',
          category: 'phu_tinh',
          element: 'Hỏa',
        }),
      ];
    });

    const scoreNoRescue = scoreAllPalaces(hamNoRescue).byPalace.menh;
    const scoreWithRescue = scoreAllPalaces(hamWithRescue).byPalace.menh;

    expect(scoreWithRescue.score).toBeGreaterThan(scoreNoRescue.score);
    expect(
      scoreWithRescue.positiveFactors.some((f) => f.includes('Hãm địa đắc cứu giải')),
    ).toBe(true);

    // Case 2: Phá Cách — Miếu/Vượng major WITHOUT Không Kiếp + Kỵ vs WITH Không Kiếp + Hóa Kỵ
    const mieuClean = cloneChartWithPalaceMutation(baseChart, 'tai_bach', (p) => {
      p.hasTuan = false;
      p.hasTriet = false;
      p.stars = [
        makeSyntheticStar({
          id: 'tu_vi',
          name: 'Tử Vi',
          category: 'chinh_tinh',
          element: 'Thổ',
          brightness: 'M',
        }),
      ];
    });

    const mieuPhaCach = cloneChartWithPalaceMutation(baseChart, 'tai_bach', (p) => {
      p.hasTuan = false;
      p.hasTriet = false;
      p.stars = [
        makeSyntheticStar({
          id: 'tu_vi',
          name: 'Tử Vi',
          category: 'chinh_tinh',
          element: 'Thổ',
          brightness: 'M',
          transformations: [
            { type: 'Hóa Kỵ', layer: 'natal', sourceStem: 'Giáp', ruleId: 'TEST_RULE' },
          ],
        }),
        makeSyntheticStar({ id: 'dia_khong', name: 'Địa Không', category: 'luc_sat', brightness: 'H' }),
        makeSyntheticStar({ id: 'dia_kiep', name: 'Địa Kiếp', category: 'luc_sat', brightness: 'H' }),
      ];
    });

    const scoreClean = scoreAllPalaces(mieuClean).byPalace.tai_bach;
    const scoreBroken = scoreAllPalaces(mieuPhaCach).byPalace.tai_bach;

    expect(scoreBroken.score).toBeLessThan(scoreClean.score - 12);
    expect(
      scoreBroken.negativeFactors.some((f) => f.includes('Phá cách')),
    ).toBe(true);
  });

  it('LifeEventJournal evaluates events and compares 3 adjacent birth hours (-2h, current, +2h)', () => {
    const input = makeBaseInput({ year: 1992, month: 4, day: 18, hour: 10 });
    const chart = calculateZiWeiChart(input);

    // < 3 events -> need_more_events
    const fewEvents: LifeEventRecord[] = [
      { id: 'e1', year: 2020, domain: 'career', polarity: 'favorable', title: 'Thăng chức trưởng nhóm' },
    ];
    const fewReport = compareThreeHoursWithLifeEvents(input, fewEvents);
    expect(fewReport.verdict).toBe('need_more_events');

    // >= 3 events -> full 3-hour comparison
    const events: LifeEventRecord[] = [
      { id: 'e1', year: 2018, domain: 'career', polarity: 'favorable', title: 'Nhận công việc mới thu nhập tốt' },
      { id: 'e2', year: 2021, domain: 'finance', polarity: 'turbulent', title: 'Hao tổn dòng tiền đầu tư' },
      { id: 'e3', year: 2023, domain: 'love', polarity: 'favorable', title: 'Kết hôn viên mãn' },
      { id: 'e4', year: 2024, domain: 'family_home', polarity: 'favorable', title: 'Mua nhà an cư' },
    ];

    const singleEval = evaluateLifeEventsAgainstChart(chart, events);
    expect(singleEval.totalEvents).toBe(4);
    expect(singleEval.matchPercent).toBeGreaterThanOrEqual(0);
    expect(singleEval.matchPercent).toBeLessThanOrEqual(100);
    expect(singleEval.eventDetails).toHaveLength(4);

    const calibration = compareThreeHoursWithLifeEvents(input, events);
    expect(calibration.prev.menhBranch).not.toBe(calibration.current.menhBranch);
    expect(calibration.next.menhBranch).not.toBe(calibration.current.menhBranch);
    for (const slot of [calibration.prev, calibration.current, calibration.next]) {
      expect(slot.matchPercent).toBeGreaterThanOrEqual(0);
      expect(slot.matchPercent).toBeLessThanOrEqual(100);
    }
    expect(['confirmed', 'suggest_prev', 'suggest_next', 'inconclusive']).toContain(calibration.verdict);
  });

  it('DailyPersonalizedAlmanac produces energy %, Lưu Nhật palace, top 3 Hoàng Đạo hours, colors/directions, and 2 do / 2 avoid tips', () => {
    const chart = calculateZiWeiChart(makeBaseInput());
    const almanac = computeDailyPersonalizedAlmanac(chart, { year: 2026, month: 8, day: 18 });

    expect(almanac.energyScore).toBeGreaterThanOrEqual(0);
    expect(almanac.energyScore).toBeLessThanOrEqual(100);
    expect(almanac.activatedPalace.palaceName.length).toBeGreaterThan(1);
    expect(almanac.top3HoangDaoHours).toHaveLength(3);
    expect(almanac.luckyColors.length).toBeGreaterThanOrEqual(2);
    expect(almanac.travelDirections.hyThan.length).toBeGreaterThan(1);
    expect(almanac.travelDirections.taiThan.length).toBeGreaterThan(1);
    expect(almanac.shouldDo).toHaveLength(2);
    expect(almanac.shouldAvoid).toHaveLength(2);
    expect(almanac.energyBreakdown.length).toBeGreaterThanOrEqual(1);
  });

  it('CompatibilityHub evaluates all 3 modes (HON_NHAN, HOP_TAC, CHA_ME_CON_CAI) with transparent % and 3 harmony tips', () => {
    const personAInput = makeBaseInput({ fullName: 'Minh Anh', year: 1993, month: 3, day: 12, hour: 8 });
    const personBInput = makeBaseInput({
      fullName: 'Gia Bảo',
      gender: 'female',
      year: 1996,
      month: 9,
      day: 25,
      hour: 16,
    });

    for (const mode of ['HON_NHAN', 'HOP_TAC', 'CHA_ME_CON_CAI'] as const) {
      const report = evaluateCompatibilityHub({ personAInput, personBInput, mode });
      expect(report.mode).toBe(mode);
      expect(report.compatibilityPercent).toBeGreaterThanOrEqual(25);
      expect(report.compatibilityPercent).toBeLessThanOrEqual(96);
      expect(report.subScores).toHaveLength(4);
      const totalWeight = report.subScores.reduce((s, x) => s + x.weightPercent, 0);
      expect(totalWeight).toBe(100);
      expect(report.bestComplements.length).toBeGreaterThanOrEqual(1);
      expect(report.harmonyTips).toHaveLength(3);
      expect(report.hopBanReport.crossPhiHoa).toHaveLength(8);
    }
  });

  it('renders FlyingStarOverlay (4 color vectors), FullReportPrintModal (0 AI/LLM/RAG leaks), and StarEncyclopediaView (12-branch mini grid)', () => {
    const chart = calculateZiWeiChart(makeBaseInput());

    const svgHtml = renderToStaticMarkup(
      <FlyingStarSvgOverlay chart={chart} sourcePalaceKey="menh" />,
    );
    expect(svgHtml).toContain('data-testid="flying-star-svg-overlay"');
    expect(svgHtml).toContain(FLYING_STAR_THEME.loc.color);
    expect(svgHtml).toContain(FLYING_STAR_THEME.quyen.color);
    expect(svgHtml).toContain(FLYING_STAR_THEME.khoa.color);
    expect(svgHtml).toContain(FLYING_STAR_THEME.ky.color);

    const legendHtml = renderToStaticMarkup(
      <FlyingStarLegendBar chart={chart} sourcePalaceKey="menh" />,
    );
    expect(legendHtml).toContain('Dòng Chảy Phi Hóa');
    expect(legendHtml).toContain('Hóa Lộc');
    expect(legendHtml).toContain('Hóa Kỵ');

    const pdfHtml = renderToStaticMarkup(
      <FullReportPrintModal chart={chart} onClose={() => undefined} />,
    );
    expect(pdfHtml).toContain('HỒ SƠ LUẬN GIẢI TỬ VI ĐẨU SỐ');
    expect(pdfHtml).toContain('Cân Lượng Viên Thiên Cang');
    expect(pdfHtml).toContain('Lai Nhân Cung');
    expect(pdfHtml).toContain('Radar 5 Trụ Cột');
    expect(pdfHtml).toContain('Quá Khứ – Hiện Tại – Vị Lai');
    expect(pdfHtml).not.toMatch(/\b(LLM|RAG|Qwen|Groq|Ollama|OpenAI|Gemini)\b/i);

    const encHtml = renderToStaticMarkup(<StarEncyclopediaView defaultSchool="nam_phai" />);
    expect(encHtml).toContain('data-testid="star-brightness-12-grid"');
    expect(encHtml).toContain('Tử Vi');
    expect(encHtml).toContain('Nam Phái');
  });

  it('Vercel Hobby Protection: strictly maintains ONLY 1 Serverless Function (api/index.ts)', () => {
    const apiDir = path.resolve(process.cwd(), 'api');
    const topLevelTsFiles = readdirSync(apiDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
      .map((entry) => entry.name);

    expect(topLevelTsFiles).toEqual(['index.ts']);
  });
});
