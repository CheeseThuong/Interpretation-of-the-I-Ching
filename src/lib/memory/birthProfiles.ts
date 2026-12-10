import type { ZiWeiChartInput } from '../ziwei/types';

export interface SavedBirthProfile {
  id: string;
  schemaVersion: 1;
  label: string;
  input: ZiWeiChartInput;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = 'chudich_birth_profiles_v1';

export function listBirthProfiles(): SavedBirthProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedBirthProfile[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBirthProfile(input: ZiWeiChartInput): SavedBirthProfile {
  const existing = listBirthProfiles();
  const now = new Date().toISOString();
  const label =
    input.fullName?.trim() ||
    `${input.gender === 'male' ? 'Nam' : 'Nữ'} · ${input.day}/${input.month}/${input.year} (${String(input.hour).padStart(2, '0')}:${String(input.minute).padStart(2, '0')})`;
  const item: SavedBirthProfile = {
    id: `prof_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    schemaVersion: 1,
    label,
    input,
    createdAt: now,
    updatedAt: now,
  };
  const next = [item, ...existing].slice(0, 30);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota error
  }
  return item;
}

export function deleteBirthProfile(id: string): void {
  const next = listBirthProfiles().filter((p) => p.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

