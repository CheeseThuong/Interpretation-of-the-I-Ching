import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeSha256Hex,
  localRagEngine,
  type KnowledgePackManifest,
  type StoredKnowledgePack,
} from './localRagEngine';
import {
  buildWorkspaceBackup,
  exportWorkspaceBackupJson,
  importWorkspaceBackupJson,
} from '../memory/offlineBackup';

const PACKS_DIR = path.resolve(process.cwd(), 'public', 'knowledge-packs');

describe('V5 Static Checksummed Knowledge Packs, Browser-Local RAG & Offline Backup', () => {
  it('verifies SHA-256 checksums for every generated static Knowledge Pack in public/knowledge-packs/', async () => {
    const manifestPath = path.join(PACKS_DIR, 'manifest.json');
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as KnowledgePackManifest;
    expect(manifest.totalPacks).toBeGreaterThanOrEqual(4);
    expect(manifest.totalChunks).toBeGreaterThan(3000);
    expect(manifest.vectorMode).toBe('lexical_only_local');

    for (const p of manifest.packs) {
      const filename = path.basename(p.url);
      const rawText = fs.readFileSync(path.join(PACKS_DIR, filename), 'utf8');
      const actualSha = await computeSha256Hex(rawText);
      expect(actualSha).toBe(p.sha256);
    }
  }, 15_000);

  it('performs offline BM25 + Viet-Han cross-lingual search with Tarot OFF strict exclusion', async () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(PACKS_DIR, 'manifest.json'), 'utf8'),
    ) as KnowledgePackManifest;

    const loadedPacks: StoredKnowledgePack[] = [];
    for (const entry of manifest.packs.filter((p) => p.autoInstall)) {
      const rawText = fs.readFileSync(path.join(PACKS_DIR, path.basename(entry.url)), 'utf8');
      const parsed = JSON.parse(rawText) as { chunks: StoredKnowledgePack['chunks'] };
      loadedPacks.push({
        packId: entry.packId,
        version: entry.version,
        title: entry.title,
        subtitle: entry.subtitle,
        tier: entry.tier,
        domains: entry.domains,
        evidenceRoleSummary: entry.evidenceRoleSummary,
        license: entry.license,
        sha256: entry.sha256,
        checksumVerified: true,
        installedAt: new Date().toISOString(),
        sizeKB: entry.sizeKB,
        chunks: parsed.chunks,
      });
    }

    // Inject a synthetic Tarot chunk to verify Tarot-OFF strict exclusion (0% leakage)
    loadedPacks.push({
      packId: 'test-tarot-guard',
      version: '1.0.0',
      title: 'Test Tarot Guard',
      subtitle: 'Should be excluded when FEATURE_TAROT_ENABLED=false',
      tier: 'custom',
      domains: ['tarot_inactive'],
      evidenceRoleSummary: 'CULTURAL_CONTEXT',
      license: 'Test',
      sha256: 'test',
      checksumVerified: true,
      installedAt: new Date().toISOString(),
      sizeKB: 1,
      chunks: [
        {
          id: 'tarot-secret-001',
          source_book: 'Tarot Deck',
          chapter: 'Major Arcana',
          title: 'The Fool Tarot Tử Vi',
          content_zh: '塔羅牌',
          content_vi: 'Lá bài Tarot The Fool thử nghiệm',
          keywords: ['tarot', 'tử vi'],
          category: 'classical_reference',
          domains: ['tarot_inactive'],
          evidence_role: 'CULTURAL_CONTEXT',
        },
      ],
    });

    await localRagEngine.seedPacksForTest(manifest, loadedPacks);

    // 1. ZiWei DIRECT_RULE_SOURCE lookup
    const zwRes = await localRagEngine.search({ query: 'Tử Vi Tứ Hóa Nam Phái', module: 'ziwei' });
    expect(zwRes.totalMatches).toBeGreaterThan(0);
    expect(zwRes.items[0].evidence_role).toBe('DIRECT_RULE_SOURCE');
    expect(zwRes.trace.vectorSearchActive).toBe(false);
    expect(zwRes.items.some((x) => x.id === 'tarot-secret-001')).toBe(false);

    // 2. Cross-lingual Vietnamese -> Classical Chinese lookup (Luận Ngữ Quân Tử)
    const lnRes = await localRagEngine.search({ query: 'Luận Ngữ quân tử 君子' });
    expect(lnRes.totalMatches).toBeGreaterThan(0);
    expect(lnRes.trace.expandedTerms.length).toBeGreaterThan(0);

    // 3. Explicit Tarot query returns ZERO tarot_inactive chunks
    const tarotRes = await localRagEngine.search({ query: 'Tarot The Fool' });
    expect(tarotRes.items.some((x) => (x.domains ?? []).includes('tarot_inactive'))).toBe(false);
    expect(tarotRes.trace.excludedDomains).toContain('tarot_inactive');
  });

  it('builds and validates offline workspace JSON backup structure cleanly', () => {
    const payload = buildWorkspaceBackup();
    expect(payload.schemaVersion).toBe('5.0.0');
    expect(payload.app).toBe('Chu Dịch Thư Viện');
    expect(payload.storageEntries['chudich_cloud_ai_settings_v1']).toBeUndefined();

    const json = exportWorkspaceBackupJson();
    const restored = importWorkspaceBackupJson(json);
    expect(restored.schemaVersion).toBe('5.0.0');
  });
});

