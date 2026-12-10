import { describe, expect, it } from 'vitest';
import { computeSolarTime, searchBirthPlaces } from '../calendar';
import { defaultZiWeiAdapter } from './adapters';
import { evaluateHopBan } from '../synastry/hopBanEngine';
import { evaluateTrachNhatDay } from '../electional/trachNhatEngine';

describe('V3 Phase R1 & R8 — Pre-1975 VN TZ, 63↔34 Aliases, Canonical ChartIR, Hợp Bàn & Trạch Nhật', () => {
  it('resolves historical Vietnamese place aliases (Sài Gòn, Gia Định, Hà Tây) and pre-1975 South Vietnam UTC+8', () => {
    const sg = searchBirthPlaces('Sài Gòn')[0];
    const ht = searchBirthPlaces('Hà Tây')[0];
    expect(sg?.id).toBe('vn-hcm');
    expect(ht?.id).toBe('vn-hanoi');

    // Pre-1975 South Vietnam (1968-05-15 Sài Gòn) -> UTC+08:00
    const south1968 = computeSolarTime({
      year: 1968,
      month: 5,
      day: 15,
      hour: 1,
      minute: 15,
      latitude: sg.latitude,
      longitude: sg.longitude,
      timeZone: sg.timeZone,
      standard: 'true_solar',
    });
    expect(south1968.utcOffsetMinutes).toBe(480);
    expect(south1968.offsetLabel).toBe('UTC+08:00');
    expect(south1968.historicalRegimeNote).toContain('1960–1975');
    // 01:15 on UTC+8 at 106.63°E (~ -53.5 min longitude shift) -> shifts back to ~00:25 (Giờ Tý!)
    expect(south1968.clockBranch).toBe('Sửu');
    expect(south1968.effectiveBranch).toBe('Tý');
    expect(south1968.branchChanged).toBe(true);

    // Same date in North Vietnam (Hà Nội, lat > 17°) -> stays UTC+07:00
    const north1968 = computeSolarTime({
      year: 1968,
      month: 5,
      day: 15,
      hour: 1,
      minute: 15,
      latitude: ht.latitude,
      longitude: ht.longitude,
      timeZone: ht.timeZone,
      standard: 'true_solar',
    });
    expect(north1968.utcOffsetMinutes).toBe(420);
  });

  it('compiles immutable Canonical ChartIR via Engine Adapter with Bát Tự context & warnings', () => {
    const ir = defaultZiWeiAdapter.compileCanonicalIR({
      fullName: 'IR Test 1968',
      gender: 'male',
      calendarType: 'solar',
      year: 1968,
      month: 5,
      day: 15,
      hour: 1,
      minute: 15,
      birthPlaceName: 'Sài Gòn',
      latitude: 10.8231,
      longitude: 106.6297,
      timeZone: 'Asia/Ho_Chi_Minh',
      timeStandard: 'true_solar',
      targetYear: 2026,
    });
    expect(ir.irVersion).toBe('1.0.0');
    expect(ir.immutableNatal.palaceFacts.length).toBe(12);
    expect(ir.baziContext?.pillars.day.stemTenGod).toBe('Nhật Chủ');
    expect(ir.warnings.some((w) => w.includes('1960–1975'))).toBe(true);
  });

  it('evaluates Hợp Bàn across 3 modes with asymmetric A→B / B→A Phi Hóa and zero fake percentages', () => {
    const report = evaluateHopBan({
      mode: 'HON_NHAN',
      personAInput: {
        fullName: 'Người A',
        gender: 'male',
        calendarType: 'solar',
        year: 1990,
        month: 8,
        day: 15,
        hour: 9,
        minute: 30,
        timeStandard: 'local_clock',
        targetYear: 2026,
      },
      personBInput: {
        fullName: 'Người B',
        gender: 'female',
        calendarType: 'solar',
        year: 1993,
        month: 4,
        day: 10,
        hour: 15,
        minute: 0,
        timeStandard: 'local_clock',
        targetYear: 2026,
      },
    });
    expect(report.axes.length).toBe(4);
    expect(report.crossPhiHoa.filter((f) => f.direction === 'A_TO_B').length).toBe(4);
    expect(report.crossPhiHoa.filter((f) => f.direction === 'B_TO_A').length).toBe(4);
    expect(report.disclaimer).toContain('KHÔNG gán tỷ lệ %');
  });

  it('evaluates Trạch Nhật deterministically (Thập Nhị Kiến Trừ, 6 Giờ Hoàng Đạo, owner branch clash)', () => {
    // 2024-02-10 = Giáp Thìn (branchIdx=4), month Bính Dần (branchIdx=2) -> officer = (4-2)=2 -> Mãn
    const ev = evaluateTrachNhatDay({
      year: 2024,
      month: 2,
      day: 10,
      purpose: 'khai_truong',
      ownerYearBranchIdx: 10, // Tuất clashes with Thìn!
    });
    expect(ev.dayPillar.label).toBe('Giáp Thìn');
    expect(ev.officer.name).toBe('Mãn');
    expect(ev.hoangDaoHours.length).toBe(6);
    expect(ev.clashesWithOwnerYearBranch).toBe(true);
    expect(ev.qualitativeFit).toBe('Nên cân nhắc tránh theo truyền thống');
  });
});

