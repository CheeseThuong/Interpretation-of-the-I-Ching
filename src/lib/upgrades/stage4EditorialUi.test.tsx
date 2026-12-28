import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  calculateZiWeiChart,
  buildDeepPalaceFallbackMarkdown,
  buildAnnualPillarFallbackMarkdown,
} from '@/lib/ziwei';
import { PalaceInspector } from '@/components/ziwei/PalaceInspector';
import { TemporalAnalysisView } from '@/components/ziwei/TemporalAnalysisView';
import MarkdownRenderer from '@/components/iching/MarkdownRenderer';

const FORBIDDEN_UI_LEAKS = /\b(vong_tu_vi|vong_thien_phu|vong_thai_tue|vong_bac_si|theo_chi_nam|theo_can_nam|PASS|WARNING|Qwen|Groq|Ollama|WebGPU|LLM|RAG|DIRECT_RULE_SOURCE)\b/;

describe('Stage 4 — Royal Heritage Editorial UI, 4 Annual Pillars & Zero Technical Leaks', () => {
  const chart2027 = calculateZiWeiChart({
    fullName: 'Đương Số Tân Mùi',
    year: 1991,
    month: 9,
    day: 15,
    hour: 14,
    minute: 30,
    gender: 'male',
    calendarType: 'solar',
    timeStandard: 'local_clock',
    targetYear: 2027,
  });

  it('renders PalaceInspector with 5-layer cards (Ngũ hành, Tràng Sinh, Giáp cung, Phi Tinh Tứ Hóa) and 100% Vietnamese labels', () => {
    for (const palaceKey of ['menh', 'phu_the', 'huynh_de'] as const) {
      const html = renderToStaticMarkup(
        <PalaceInspector
          chart={chart2027}
          selectedPalaceKey={palaceKey}
          onSelectPalace={() => {}}
        />,
      );

      expect(html).toContain('Vai trò mở rộng:');
      expect(html).toContain('Ngũ Hành Địa Chi');
      expect(html).toContain('Vòng Tràng Sinh — Đất');
      expect(html).toContain('Giáp cung:');
      expect(html).toContain('Phi Tinh Tứ Hóa từ Can');
      expect(html).not.toMatch(FORBIDDEN_UI_LEAKS);
    }
  });

  it('renders TemporalAnalysisView with Year Selector (2027), Song Tinh badges & all 4 Annual Pillar tabs', () => {
    const html = renderToStaticMarkup(
      <TemporalAnalysisView
        chart={chart2027}
        onChangeTargetYear={() => {}}
        onSwitchCandidateHour={() => {}}
      />,
    );

    expect(html).toContain('Năm Xem Vận Hạn: 2027');
    expect(html).toContain('Chọn nhanh năm:');
    expect(html).toContain('4 Trụ Cột Đời Sống');
    expect(html).toContain('Sự nghiệp &amp; Công việc');
    expect(html).toContain('Tài chính');
    expect(html).toContain('Tình cảm &amp; Hôn nhân');
    expect(html).toContain('Gia đạo &amp; Điền trạch');
    expect(html).toContain('Hệ Thống Song Tinh Trùng Phùng Năm 2027');
    expect(html).toContain('Luận chuyên sâu Sự nghiệp và Công việc');
    expect(html).not.toMatch(FORBIDDEN_UI_LEAKS);
  });

  it('renders MarkdownRenderer with folio section cards, parenthetical headline tags & dual love-branch headings', () => {
    const palaceMd = buildDeepPalaceFallbackMarkdown(chart2027, 'phu_the');
    const palaceHtml = renderToStaticMarkup(<MarkdownRenderer content={palaceMd} />);
    expect(palaceHtml).toContain('kd-section-card');
    expect(palaceHtml).toContain('Phân tích Phi Tinh Tứ Hóa từ Can bản cung');
    expect(palaceHtml).toContain('Hình tượng, tính cách, nghề nghiệp');

    const loveMd = buildAnnualPillarFallbackMarkdown(chart2027, 'love');
    const loveHtml = renderToStaticMarkup(<MarkdownRenderer content={loveMd} />);
    expect(loveHtml).toContain('kd-headline-tag');
    expect(loveHtml).toContain('kd-branch-heading');
    expect(loveHtml).toContain('Nếu đương số đang độc thân');
    expect(loveHtml).toContain('Nếu đương số đã có người yêu hoặc đã lập gia đình');
    expect(loveHtml).not.toMatch(FORBIDDEN_UI_LEAKS);
  });
});
