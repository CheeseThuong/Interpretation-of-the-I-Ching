/**
 * Cross-Method Synthesis Engine: Hội Luận Tử Vi × Bát Tự (Phase 09 — Section 19).
 *
 * Strictly enforces:
 * - Never conflates Tử Vi Ngũ Hành Cục with Bát Tự Nhật Chủ.
 * - Never alters either engine's output to force agreement.
 * - Never fabricates a convergence percentage (e.g. "79%").
 * - Always provides all 8 structured fields per comparison axis.
 */

import type { ZiWeiChart } from '../ziwei/types.js';
import type { BaZiChartResult } from './engine.js';

export interface CrossMethodAxisSynthesis {
  topicId: string;
  topicTitle: string;
  ziweiFinding: string;
  ziweiEvidence: string;
  baziFinding: string;
  baziEvidence: string;
  similarities: string;
  differences: string;
  conditions: string;
  synthesis: string;
}

export interface ZiWeiBaZiSynthesisReport {
  methodologyDisclaimer: string;
  axes: CrossMethodAxisSynthesis[];
}

export function synthesizeZiWeiAndBaZi(
  ziwei: ZiWeiChart,
  bazi: BaZiChartResult,
): ZiWeiBaZiSynthesisReport {
  const getPalace = (key: string) => ziwei.palaces.find((p) => p.palaceKey === key)!;
  const majorsOf = (key: string) => {
    const p = getPalace(key);
    const list = p.stars.filter((s) => s.category === 'chinh_tinh').map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`);
    return list.length ? list.join(' – ') : 'Vô Chính Diệu';
  };

  const tenGodList = [
    bazi.pillars.year.stemTenGod,
    bazi.pillars.month.stemTenGod,
    bazi.pillars.hour.stemTenGod,
  ];
  const hasPowerGod = tenGodList.some((g) => g === 'Chính Quan' || g === 'Thất Sát');
  const hasWealthGod = tenGodList.some((g) => g === 'Chính Tài' || g === 'Thiên Tài');
  const hasOutputGod = tenGodList.some((g) => g === 'Thực Thần' || g === 'Thương Quan');

  const axes: CrossMethodAxisSynthesis[] = [
    {
      topicId: 'core_character',
      topicTitle: '1. Cốt Cách & Bản Chất',
      ziweiFinding: `Mệnh tại ${getPalace('menh').branch} có ${majorsOf('menh')}, Thân cư ${ziwei.thanCuPalaceName}; ${ziwei.menhCucRelation}`,
      ziweiEvidence: `Bản Mệnh Nạp Âm ${ziwei.banMenh.name}, ${ziwei.cuc.name}, Mệnh Chủ ${ziwei.menhChu}.`,
      baziFinding: `Nhật Chủ ${bazi.dayMaster.stem} (${bazi.dayMaster.polarity} ${bazi.dayMaster.element}), trạng thái sơ bộ ${bazi.strengthAssessment.verdict}.`,
      baziEvidence: `Trụ Ngày ${bazi.pillars.day.pillar.label}, Trụ Tháng ${bazi.pillars.month.pillar.label} (${bazi.currentSolarTerm}). ${bazi.strengthAssessment.rationale}`,
      similarities:
        'Cả hai hệ đều cho thấy cấu trúc nền tảng có điểm tựa rõ nét và cần đặt trong bối cảnh môi trường/thời vận để phát huy.',
      differences:
        `Tử Vi xét tương quan Nạp Âm Bản Mệnh (${ziwei.banMenh.element}) với Ngũ Hành Cục (${ziwei.cuc.element}), trong khi Bát Tự xét Nhật Chủ ${bazi.dayMaster.stem} (${bazi.dayMaster.element}) so với Nguyệt Lệnh (${bazi.pillars.month.pillar.branch}). Hai khái niệm này độc lập, không đồng nhất.`,
      conditions: 'Cần giữ nguyên hệ quy chiếu của từng bộ môn khi đối chiếu.',
      synthesis: `Kết hợp hai góc nhìn: khí chất biểu hiện qua ${majorsOf('menh')} (Tử Vi) vận hành trên nền khí lực ${bazi.strengthAssessment.verdict} của Nhật Chủ ${bazi.dayMaster.stem} (Bát Tự).`,
    },
    {
      topicId: 'career',
      topicTitle: '2. Nghề Nghiệp & Chuyên Môn',
      ziweiFinding: `Cung Quan Lộc (${getPalace('quan_loc').branch}) có ${majorsOf('quan_loc')}, tam hợp với Mệnh – Tài Bạch.`,
      ziweiEvidence: `Cung Quan Lộc ${getPalace('quan_loc').stem} ${getPalace('quan_loc').branch}; Thân cư ${ziwei.thanCuPalaceName}.`,
      baziFinding: hasPowerGod
        ? 'Thiên Can Bát Tự thấu Quan/Sát — thiên hướng rõ về trách nhiệm, chuẩn mực tổ chức hoặc quản trị.'
        : hasOutputGod
          ? 'Thiên Can thấu Thực/Thương — thiên hướng mạnh về chuyên môn sáng tạo, tư vấn hoặc sản phẩm độc lập.'
          : 'Can lộ thiên về Ấn/Tỷ/Tài — phát triển tốt qua tích lũy chuyên môn, nền tảng tri thức hoặc kinh doanh thực tế.',
      baziEvidence: `Thập Thần thiên can: Năm (${bazi.pillars.year.stemTenGod}), Tháng (${bazi.pillars.month.stemTenGod}), Giờ (${bazi.pillars.hour.stemTenGod}).`,
      similarities: 'Đều nhấn mạnh sự phù hợp giữa phong cách hành động cá nhân và vai trò chuyên môn.',
      differences: 'Tử Vi phân tích tổ hợp sao & đối cung Phu Thê; Bát Tự phân tích Quan Sát – Thực Thương – Ấn tinh theo tiết khí.',
      conditions: 'Nghề nghiệp thực tế phụ thuộc học vấn, thị trường và nỗ lực rèn luyện.',
      synthesis: 'Dùng Tử Vi để hiểu phong cách làm việc và tương tác đồng đội; dùng Bát Tự để nhận diện hành khí thuận lợi theo từng chu kỳ 10 năm.',
    },
    {
      topicId: 'finance',
      topicTitle: '3. Nguồn Lực Tài Chính',
      ziweiFinding: `Cung Tài Bạch (${getPalace('tai_bach').branch}) có ${majorsOf('tai_bach')}, đối cung Phúc Đức (${majorsOf('phuc_duc')}).`,
      ziweiEvidence: `Tài Bạch ${getPalace('tai_bach').stem} ${getPalace('tai_bach').branch}, Điền Trạch ${getPalace('dien_trach').branch}.`,
      baziFinding: hasWealthGod
        ? 'Tài tinh thấu trên Thiên Can — nhạy bén với giá trị thực tế và dòng luân chuyển nguồn lực, cần giữ kỷ luật quản trị.'
        : 'Tài tinh ẩn trong Tàng Can — khuynh hướng tích lũy âm thầm, ưu tiên bền vững hơn phô trương.',
      baziEvidence: `Nhật Chủ ${bazi.dayMaster.element} (${bazi.strengthAssessment.verdict}); hành tham khảo điều hòa: ${bazi.strengthAssessment.favorableElementsHint.join(', ')}.`,
      similarities: 'Đều coi trọng sự cân bằng giữa năng lực tạo thu nhập và sức chứa/kỷ luật quản lý tài sản.',
      differences: 'Tử Vi tách riêng dòng tiền (Tài Bạch) và tài sản tích lũy (Điền Trạch); Bát Tự xét tương quan Tài tinh với độ vượng của Nhật Chủ.',
      conditions: 'Không sử dụng kết quả để dự báo thị trường hay quyết định đầu tư tài chính.',
      synthesis: 'Ưu tiên xây dựng năng lực tạo giá trị bền vững và kỷ luật phân bổ ngân sách rõ ràng.',
    },
    {
      topicId: 'relationships',
      topicTitle: '4. Quan Hệ & Gia Đạo',
      ziweiFinding: `Cung Phu Thê (${getPalace('phu_the').branch}) có ${majorsOf('phu_the')}, xung chiếu Quan Lộc và tam hợp Phúc Đức – Thiên Di.`,
      ziweiEvidence: `Phu Thê ${getPalace('phu_the').stem} ${getPalace('phu_the').branch}; Nô Bộc ${getPalace('no_boc').branch}.`,
      baziFinding: `Trụ Ngày ${bazi.pillars.day.pillar.label} (cung Phu Thê tại Địa Chi ${bazi.pillars.day.pillar.branch}) ${bazi.branchInteractions.clashes.some((c) => c.includes(bazi.pillars.day.pillar.branch)) ? 'có tương tác Lục Xung trong Tứ Trụ — cần chú trọng đối thoại và sự linh hoạt.' : 'tương đối ổn định về hình xung tại Địa Chi gốc.'}`,
      baziEvidence: `Địa Chi ngày ${bazi.pillars.day.pillar.branch}; Hợp/Xung: ${[...bazi.branchInteractions.harmonies, ...bazi.branchInteractions.clashes].join(', ') || 'không có lục hợp/lục xung trực diện'}.`,
      similarities: 'Cả hai hệ đều xem trọng sự phối hợp giữa đời sống cá nhân và áp lực bên ngoài.',
      differences: 'Tử Vi xét chi tiết cung Phu Thê riêng biệt; Bát Tự xem Địa Chi ngày (Phối ngẫu cung) kết hợp Tài/Quan tinh.',
      conditions: 'Chất lượng quan hệ phụ thuộc trực tiếp vào giao tiếp và cam kết của hai người.',
      synthesis: 'Chú ý cân bằng thời gian giữa công việc và gia đình, đặc biệt khi có xung động ở cả cung Phu Thê lẫn chi Ngày.',
    },
    {
      topicId: 'temporal_flow',
      topicTitle: `5. Vận Trình Năm ${ziwei.annualLayer.targetYear}`,
      ziweiFinding: `Đại Hạn hiện tại: ${ziwei.annualLayer.activeMajorPeriod?.palaceName ?? '—'} (${ziwei.annualLayer.activeMajorPeriod ? `${ziwei.annualLayer.activeMajorPeriod.startAge}–${ziwei.annualLayer.activeMajorPeriod.endAge}` : '—'}); Lưu Thái Tuế tại ${ziwei.annualLayer.luuThaiTuePalaceName}.`,
      ziweiEvidence: `Lưu Tứ Hóa ${ziwei.annualLayer.targetYear}: ${ziwei.annualLayer.luuTuHoa.map((x) => `${x.type}/${x.starName}`).join(', ')}.`,
      baziFinding: `Đại Vận Bát Tự hiện tại: ${bazi.annualPillar.activeLuckCycle ? `${bazi.annualPillar.activeLuckCycle.pillar.label} (${bazi.annualPillar.activeLuckCycle.stemTenGod}, ${bazi.annualPillar.activeLuckCycle.startAge}–${bazi.annualPillar.activeLuckCycle.endAge} tuổi)` : 'chưa bước vào Đại Vận đầu'}; Lưu Niên ${bazi.annualPillar.pillar.label} (${bazi.annualPillar.stemTenGod}).`,
      baziEvidence: `${bazi.luckStartDetail}`,
      similarities: 'Cả hai hệ đều dùng chu kỳ 10 năm làm khung lớn và năm hiện hành làm yếu tố kích hoạt.',
      differences: 'Mốc khởi Đại Hạn Tử Vi phụ thuộc Ngũ Hành Cục (2–6 tuổi âm), còn Đại Vận Bát Tự tính theo khoảng cách ngày đến Tiết Khí (3 ngày = 1 tuổi dương).',
      conditions: 'Chuyển đổi giai đoạn vận hạn ở hai hệ có thể lệch nhau vài năm — cần theo dõi độc lập.',
      synthesis: `Trong năm ${ziwei.annualLayer.targetYear}, quan sát song song chủ đề cung ${ziwei.annualLayer.luuThaiTuePalaceName} (Tử Vi) và khí Thập Thần ${bazi.annualPillar.stemTenGod} (Bát Tự).`,
    },
    {
      topicId: 'watchouts',
      topicTitle: '6. Yếu Tố Cần Cân Nhắc',
      ziweiFinding: `Lưu ý các vị trí có Tuần/Triệt hoặc Hóa Kỵ bản mệnh trên lá số để giữ nhịp hành động thận trọng.`,
      ziweiEvidence: `Tuần tại ${ziwei.palaces.filter((p) => p.hasTuan).map((p) => p.palaceName).join(' – ')}; Triệt tại ${ziwei.palaces.filter((p) => p.hasTriet).map((p) => p.palaceName).join(' – ')}.`,
      baziFinding: `${bazi.strengthAssessment.climateNote} ${bazi.branchInteractions.clashes.length > 0 ? `Tứ Trụ có ${bazi.branchInteractions.clashes.join(', ')}.` : ''}`,
      baziEvidence: `Hình/Hại/Xung: ${[...bazi.branchInteractions.clashes, ...bazi.branchInteractions.harms, ...bazi.branchInteractions.punishments].join(', ') || 'ít xung hình trực diện'}.`,
      similarities: 'Đều nhấn mạnh nguyên tắc tự điều tiết, chuẩn bị trước phương án dự phòng khi có yếu tố biến động.',
      differences: 'Tử Vi biểu hiện qua sát tinh/Tuần Triệt/Hóa Kỵ; Bát Tự biểu hiện qua xung hình và mất cân bằng hàn nhiệt/vượng suy.',
      conditions: 'Không xem điểm cần lưu tâm là định mệnh cố định hay rủi ro y khoa/tài chính tất yếu.',
      synthesis: 'Duy trì nhịp sinh hoạt điều độ, minh bạch quyết định và kiểm chứng dữ kiện thực tế trước mọi bước ngoặt lớn.',
    },
  ];

  return {
    methodologyDisclaimer:
      'Hội luận Tử Vi × Bát Tự so sánh độc lập hai hệ quy chiếu truyền thống (Âm lịch 12 cung vs Tiết khí Tứ Trụ). Hệ thống không đồng nhất Ngũ Hành Cục với Nhật Chủ, không ép hai kết quả trùng khớp và không tạo tỷ lệ hội tụ % giả định.',
    axes,
  };
}

