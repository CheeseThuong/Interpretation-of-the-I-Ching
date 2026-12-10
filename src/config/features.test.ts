import { describe, expect, it, afterEach } from 'vitest';
import { filterTarotItems, getFeatureFlags, isTarotEnabled } from './features';
import { getVisibleNavLinks } from './navigation';
import { galleryProjects } from '../data/shared';

type NodeGlobal = { process?: { env?: Record<string, string | undefined> } };
const envRef = (globalThis as unknown as NodeGlobal).process?.env;
const ORIGINAL_TAROT_FLAG = envRef?.FEATURE_TAROT_ENABLED;

afterEach(() => {
  if (!envRef) return;
  if (ORIGINAL_TAROT_FLAG === undefined) {
    delete envRef.FEATURE_TAROT_ENABLED;
  } else {
    envRef.FEATURE_TAROT_ENABLED = ORIGINAL_TAROT_FLAG;
  }
});

describe('Feature Flag: FEATURE_TAROT_ENABLED (UI & Config ON/OFF)', () => {
  it('defaults to false when env is unset', () => {
    if (envRef) delete envRef.FEATURE_TAROT_ENABLED;
    expect(isTarotEnabled()).toBe(false);
    expect(getFeatureFlags().tarotEnabled).toBe(false);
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
