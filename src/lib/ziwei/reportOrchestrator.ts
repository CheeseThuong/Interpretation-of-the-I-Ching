/**
 * Section-Level Report Orchestrator & Cache (Section 20.6).
 *
 * Allows generating, retrying, cancelling, resuming, and caching Qwen narrative
 * enrichments per section independently — never forcing a full report regeneration
 * if a single section fails.
 */

import type { PalaceKey, ZiWeiChart } from './types.js';

export type ReportSectionStatus = 'idle' | 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

export interface OrchestratedSectionState {
  sectionId: string;
  label: string;
  mode: 'quick_overview' | 'palace_deep' | 'expert_chat';
  palaceKey?: PalaceKey;
  promptQuestion?: string;
  status: ReportSectionStatus;
  content: string;
  model?: string;
  error?: string;
  updatedAt?: string;
}

const STORAGE_PREFIX = 'chudich_report_sections_v1_';

export function makeReportStorageKey(chart: ZiWeiChart): string {
  return `${STORAGE_PREFIX}${chart.chartId}_${chart.annualLayer.targetYear}`;
}

export function createInitialSectionPlan(chart: ZiWeiChart): OrchestratedSectionState[] {
  const plan: OrchestratedSectionState[] = [
    {
      sectionId: 'sec_overview',
      label: 'Phần I — Tổng Quan Lá Số',
      mode: 'quick_overview',
      status: 'idle',
      content: '',
    },
    ...chart.palaces.map((p) => ({
      sectionId: `sec_palace_${p.palaceKey}`,
      label: `Cung ${p.palaceName} (${p.branch})`,
      mode: 'palace_deep' as const,
      palaceKey: p.palaceKey,
      status: 'idle' as const,
      content: '',
    })),
    {
      sectionId: 'sec_synthesis_final',
      label: 'Phần VI — Tổng Kết & Khuyến Nghị Liên Cung',
      mode: 'expert_chat',
      palaceKey: 'menh',
      promptQuestion:
        'Hãy tổng kết ngắn gọn các điểm nhất quán nổi bật trên toàn lá số (Mệnh–Thân–Quan–Tài–Phúc), những yếu tố mâu thuẫn cần cân bằng và 3 ưu tiên thực tế cho năm đang xét.',
      status: 'idle',
      content: '',
    },
  ];

  // Hydrate previously validated sections from localStorage for this exact chart + year
  try {
    const raw = localStorage.getItem(makeReportStorageKey(chart));
    if (raw) {
      const saved = JSON.parse(raw) as Record<string, Partial<OrchestratedSectionState>>;
      return plan.map((item) => {
        const hit = saved[item.sectionId];
        if (hit && hit.status === 'completed' && hit.content) {
          return { ...item, ...hit };
        }
        return item;
      });
    }
  } catch {
    // ignore storage errors
  }

  return plan;
}

export function persistSectionState(chart: ZiWeiChart, sections: OrchestratedSectionState[]): void {
  try {
    const map: Record<string, Partial<OrchestratedSectionState>> = {};
    for (const s of sections) {
      if (s.status === 'completed' && s.content) {
        map[s.sectionId] = {
          status: s.status,
          content: s.content,
          model: s.model,
          updatedAt: s.updatedAt,
        };
      }
    }
    localStorage.setItem(makeReportStorageKey(chart), JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

