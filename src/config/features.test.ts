import { describe, expect, it, afterEach } from 'vitest';
import {
  filterTarotItems,
  getFeatureFlags,
  isLocalAiEnabled,
  isOfflineModeEnabled,
  isOllamaHttpEnabled,
  isRemoteAiEnabled,
  isTarotEnabled,
} from './features';
import { getVisibleNavLinks } from './navigation';
import { galleryProjects } from '../data/shared';

type NodeGlobal = { process?: { env?: Record<string, string | undefined> } };
const envRef = (globalThis as unknown as NodeGlobal).process?.env;
const SAVED_KEYS = [
  'FEATURE_TAROT_ENABLED',
  'FEATURE_LOCAL_AI_ENABLED',
  'FEATURE_REMOTE_AI_ENABLED',
  'FEATURE_OLLAMA_HTTP_ENABLED',
  'FEATURE_OFFLINE_MODE_ENABLED',
] as const;
const ORIGINALS: Record<string, string | undefined> = {};
for (const k of SAVED_KEYS) {
  ORIGINALS[k] = envRef?.[k];
}

afterEach(() => {
  if (!envRef) return;
  for (const k of SAVED_KEYS) {
    if (ORIGINALS[k] === undefined) delete envRef[k];
    else envRef[k] = ORIGINALS[k];
  }
});

describe('Feature Flags: Production AI Enabled & Tarot Isolation', () => {
  it('enforces defaults: Tarot OFF, Local AI ON, Remote AI ON, Ollama HTTP ON, Offline Mode ON', () => {
    if (envRef) {
      for (const k of SAVED_KEYS) delete envRef[k];
    }
    const flags = getFeatureFlags();
    expect(isTarotEnabled()).toBe(false);
    expect(isLocalAiEnabled()).toBe(true);
    expect(isRemoteAiEnabled()).toBe(true);
    expect(isOllamaHttpEnabled()).toBe(true);
    expect(isOfflineModeEnabled()).toBe(true);
    expect(flags.tarotEnabled).toBe(false);
    expect(flags.localAiEnabled).toBe(true);
    expect(flags.remoteAiEnabled).toBe(true);
    expect(flags.ollamaHttpEnabled).toBe(true);
    expect(flags.offlineModeEnabled).toBe(true);

    if (envRef) {
      envRef.FEATURE_REMOTE_AI_ENABLED = 'false';
      envRef.FEATURE_OLLAMA_HTTP_ENABLED = 'false';
    }
    expect(isRemoteAiEnabled()).toBe(false);
    expect(isOllamaHttpEnabled()).toBe(false);
  });

  it('respects FEATURE_TAROT_ENABLED=true and explicit overrides', () => {
    if (envRef) envRef.FEATURE_TAROT_ENABLED = 'true';
    expect(isTarotEnabled()).toBe(true);
    expect(isTarotEnabled(false)).toBe(false);

    if (envRef) envRef.FEATURE_TAROT_ENABLED = 'false';
    expect(isTarotEnabled()).toBe(false);
    expect(isTarotEnabled(true)).toBe(true);
  });

  it('hides Tarot from navigation and gallery when OFF, restores when ON', () => {
    const navOff = getVisibleNavLinks(false);
    expect(navOff.some((item) => item.id === 'tarot')).toBe(false);

    const navOn = getVisibleNavLinks(true);
    expect(navOn.some((item) => item.id === 'tarot')).toBe(true);

    const galleryOff = filterTarotItems(galleryProjects, false);
    expect(galleryOff.some((item) => item.title.toLowerCase().includes('tarot'))).toBe(false);
    expect(galleryOff.length).toBe(galleryProjects.length - 1);

    const galleryOn = filterTarotItems(galleryProjects, true);
    expect(galleryOn.length).toBe(galleryProjects.length);
  });
});
