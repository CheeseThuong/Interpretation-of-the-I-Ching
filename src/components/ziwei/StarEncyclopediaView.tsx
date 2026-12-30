import React, { useMemo, useState } from 'react';
import { BookOpen, Compass, Search, Sparkles, Star } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  ALL_PALACE_DOMAIN_GROUPS,
  BRANCH_INDEX_TO_KEY,
  CLASSICAL_FORMATIONS_CATALOG,
  DOMAIN_GROUP_LABEL_VI,
  STARS_REGISTRY,
  getStarBrightnessTable,
  getStarKnowledge,
  isBrightnessGradedStar,
  type BrightnessSchoolId,
  type FormationSpec,
  type PalaceKey,
  type StarBrightness,
  type StarRegistryEntry,
} from '@/lib/ziwei';
import { BRANCHES } from '@/lib/calendar';
import { cn } from '@/lib/utils';

interface StarEncyclopediaViewProps {
  defaultSchool?: BrightnessSchoolId;
}

type EncyclopediaFilter =
  | 'chinh_tinh'
  | 'luc_cat'
  | 'luc_sat'
  | 'brightness_aux'
  | 'all_stars'
  | 'formations';

const FILTER_TABS: Array<{ id: EncyclopediaFilter; label: string }> = [
  { id: 'chinh_tinh', label: '14 Chính Tinh' },
  { id: 'luc_cat', label: 'Lục Cát Tinh' },
  { id: 'luc_sat', label: 'Lục Sát Tinh' },
  { id: 'brightness_aux', label: 'Phụ Tinh Độ Sáng' },
  { id: 'all_stars', label: 'Toàn Bộ 108 Sao' },
  { id: 'formations', label: `Cách Cục (${CLASSICAL_FORMATIONS_CATALOG.length})` },
];

const BRIGHTNESS_CELL_STYLE: Record<
  Exclude<StarBrightness, null>,
  { badge: string; cell: string; label: string }
> = {
  M: {
    label: 'Miếu (M)',
    badge: 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950',
    cell: 'border-teal-700/50 bg-teal-700/12 text-teal-900 dark:text-teal-200',
  },
  V: {
    label: 'Vượng (V)',
    badge: 'bg-amber-600 text-white dark:bg-amber-500 dark:text-slate-950',
    cell: 'border-amber-600/50 bg-amber-600/12 text-amber-900 dark:text-amber-200',
  },
  Đ: {
    label: 'Đắc (Đ)',
    badge: 'bg-blue-700 text-white dark:bg-blue-500 dark:text-slate-950',
    cell: 'border-blue-700/45 bg-blue-700/10 text-blue-900 dark:text-blue-200',
  },
  B: {
    label: 'Bình (B)',
    badge: 'bg-stone-500 text-white dark:bg-stone-400 dark:text-slate-950',
    cell: 'border-border bg-card-soft text-muted-foreground',
  },
  H: {
    label: 'Hãm (H)',
    badge: 'bg-red-700 text-white dark:bg-red-500 dark:text-white',
    cell: 'border-cinnabar/50 bg-cinnabar-soft/75 text-cinnabar-text',
  },
};

/** 4×4 ring slots for the mini 12-Earthly-Branch Brightness Wheel (row 0..3, col 0..3) */
const MINI_WHEEL_RING: Array<{ branchIdx: number; row: number; col: number }> = [
  { branchIdx: 5, row: 1, col: 1 },  // Tỵ
  { branchIdx: 6, row: 1, col: 2 },  // Ngọ
  { branchIdx: 7, row: 1, col: 3 },  // Mùi
  { branchIdx: 8, row: 1, col: 4 },  // Thân
  { branchIdx: 4, row: 2, col: 1 },  // Thìn
  { branchIdx: 9, row: 2, col: 4 },  // Dậu
  { branchIdx: 3, row: 3, col: 1 },  // Mão
  { branchIdx: 10, row: 3, col: 4 }, // Tuất
  { branchIdx: 2, row: 4, col: 1 },  // Dần
  { branchIdx: 1, row: 4, col: 2 },  // Sửu
  { branchIdx: 0, row: 4, col: 3 },  // Tý
  { branchIdx: 11, row: 4, col: 4 }, // Hợi
];

const PALACE_GROUPS_SUMMARY: Array<{ title: string; keys: Array<{ key: PalaceKey; label: string }> }> = [
  {
    title: 'Bản Mệnh & Nội Tâm',
    keys: [
      { key: 'menh', label: 'Mệnh' },
      { key: 'phuc_duc', label: 'Phúc Đức' },
    ],
  },
  {
    title: 'Sự Nghiệp & Tài Lộc',
    keys: [
      { key: 'quan_loc', label: 'Quan Lộc' },
      { key: 'tai_bach', label: 'Tài Bạch' },
      { key: 'dien_trach', label: 'Điền Trạch' },
    ],
  },
  {
    title: 'Tình Cảm & Gia Đạo',
    keys: [
      { key: 'phu_the', label: 'Phu Thê' },
      { key: 'phu_mau', label: 'Phụ Mẫu' },
      { key: 'tu_tuc', label: 'Tử Tức' },
    ],
  },
  {
    title: 'Giao Tiếp & Thể Chất',
    keys: [
      { key: 'thien_di', label: 'Thiên Di' },
      { key: 'no_boc', label: 'Nô Bộc' },
      { key: 'tat_ach', label: 'Tật Ách' },
      { key: 'huynh_de', label: 'Huynh Đệ' },
    ],
  },
];

function normalizeVi(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export const StarEncyclopediaView: React.FC<StarEncyclopediaViewProps> = ({
  defaultSchool = 'nam_phai',
}) => {
  const [school, setSchool] = useState<BrightnessSchoolId>(defaultSchool);
  const [filter, setFilter] = useState<EncyclopediaFilter>('chinh_tinh');
  const [query, setQuery] = useState('');
  const [selectedStarId, setSelectedStarId] = useState<string>('tu_vi');
  const [selectedFormationId, setSelectedFormationId] = useState<string>(
    CLASSICAL_FORMATIONS_CATALOG[0]?.id ?? 'tu_phu_vu_tuong',
  );

  const normalizedQuery = useMemo(() => normalizeVi(query), [query]);

  const filteredStars = useMemo(() => {
    if (filter === 'formations') return [];
    let pool: readonly StarRegistryEntry[] = STARS_REGISTRY;
    if (filter === 'chinh_tinh') {
      pool = pool.filter((s) => s.group === 'chinh_tinh');
    } else if (filter === 'luc_cat') {
      pool = pool.filter((s) => s.group === 'luc_cat');
    } else if (filter === 'luc_sat') {
      pool = pool.filter((s) => s.group === 'luc_sat');
    } else if (filter === 'brightness_aux') {
      pool = pool.filter((s) => s.group !== 'chinh_tinh' && isBrightnessGradedStar(s.name));
    }
    if (!normalizedQuery) return [...pool];
    return pool.filter((s) => {
      const hay = normalizeVi(`${s.name} ${s.nameZh} ${s.aliases.join(' ')} ${s.id}`);
      return hay.includes(normalizedQuery);
    });
  }, [filter, normalizedQuery]);

  const filteredFormations = useMemo(() => {
    if (filter !== 'formations') return [];
    if (!normalizedQuery) return [...CLASSICAL_FORMATIONS_CATALOG];
    return CLASSICAL_FORMATIONS_CATALOG.filter((f) => {
      const hay = normalizeVi(`${f.name} ${f.keyStars.join(' ')} ${f.activationRuleVi}`);
      return hay.includes(normalizedQuery);
    });
  }, [filter, normalizedQuery]);

  const activeStar: StarRegistryEntry | null = useMemo(() => {
    if (filter === 'formations') return null;
    return (
      filteredStars.find((s) => s.id === selectedStarId) ??
      STARS_REGISTRY.find((s) => s.id === selectedStarId) ??
      filteredStars[0] ??
      STARS_REGISTRY[0]
    );
  }, [filter, filteredStars, selectedStarId]);

  const activeFormation: FormationSpec | null = useMemo(() => {
    if (filter !== 'formations') return null;
    return (
      filteredFormations.find((f) => f.id === selectedFormationId) ??
      filteredFormations[0] ??
      CLASSICAL_FORMATIONS_CATALOG[0]
    );
  }, [filter, filteredFormations, selectedFormationId]);

  const starKnowledge = useMemo(
    () => (activeStar ? getStarKnowledge(activeStar.id) : null),
    [activeStar],
  );

  const activeBrightnessTable = useMemo(
    () => (activeStar ? getStarBrightnessTable(activeStar.name, school) : null),
    [activeStar, school],
  );

  const otherSchool: BrightnessSchoolId = school === 'nam_phai' ? 'toan_thu' : 'nam_phai';
  const compareBrightnessTable = useMemo(
    () => (activeStar ? getStarBrightnessTable(activeStar.name, otherSchool) : null),
    [activeStar, otherSchool],
  );

  return (
    <div className="space-y-5" data-testid="star-encyclopedia-view">
      {/* Search & Filter Header */}
      <div className="oriental-card-gold space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="m-0 inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-gold-soft uppercase">
              <BookOpen className="size-4" aria-hidden="true" />
              Bách Khoa Toàn Thư Sao &amp; Cách Cục Tương Tác
            </p>
            <h2 className="mt-1 mb-0 font-heading text-xl font-bold text-foreground">
              Tra Cứu 108 Sao, Độ Sáng 12 Địa Chi &amp; 45 Cách Cục Kinh Điển
            </h2>
          </div>

          {/* School toggle for the 12-Branch brightness wheel */}
          <div
            role="group"
            aria-label="Chọn trường phái hiển thị độ sáng sao"
            className="inline-flex items-center rounded-xl border border-border-gold bg-card p-1 text-xs"
          >
            <button
              type="button"
              onClick={() => setSchool('nam_phai')}
              aria-pressed={school === 'nam_phai'}
              className={cn(
                'rounded-lg px-3 py-1.5 font-semibold transition-colors',
                school === 'nam_phai'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Nam Phái (Thái Thứ Lang)
            </button>
            <button
              type="button"
              onClick={() => setSchool('toan_thu')}
              aria-pressed={school === 'toan_thu'}
              className={cn(
                'rounded-lg px-3 py-1.5 font-semibold transition-colors',
                school === 'toan_thu'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Toàn Thư
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm nhanh theo tên sao (VD: Thất Sát, Quan Phù, Lộc Tồn...) hoặc tên cách cục..."
              aria-label="Tìm sao hoặc cách cục"
              className="h-10 pl-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'min-h-[38px] rounded-lg border px-3 text-xs font-semibold transition-colors',
                  filter === tab.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:border-gold hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Master-Detail Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[310px_1fr]">
        {/* Left List */}
        <div className="oriental-card max-h-[680px] overflow-y-auto p-3">
          {filter !== 'formations' ? (
            filteredStars.length === 0 ? (
              <p className="p-4 text-center text-xs text-muted-foreground">
                Không tìm thấy sao khớp từ khóa “{query}”.
              </p>
            ) : (
              <div className="space-y-1.5">
                {filteredStars.map((star) => {
                  const isActive = activeStar?.id === star.id;
                  const graded = isBrightnessGradedStar(star.name);
                  return (
                    <button
                      key={star.id}
                      type="button"
                      onClick={() => setSelectedStarId(star.id)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors',
                        isActive
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-transparent bg-card-soft/40 text-foreground hover:border-border-gold hover:bg-accent/50',
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-heading text-sm font-bold">{star.name}</span>
                          <span className="font-cjk text-xs text-muted-foreground">{star.nameZh}</span>
                        </div>
                        <div className="text-[10.5px] text-muted-foreground">
                          {star.element === 'cuc_element' ? 'Theo hành Cục' : `Hành ${star.element}`} ·{' '}
                          {star.nature === 'cat' ? 'Cát tinh' : 'Hung / Biến tinh'}
                        </div>
                      </div>
                      {graded && (
                        <Badge variant="outline" className="shrink-0 text-[9.5px] text-gold-soft">
                          12 Chi
                        </Badge>
                      )}
                    </button>
                  );
                })}
              </div>
            )
          ) : filteredFormations.length === 0 ? (
            <p className="p-4 text-center text-xs text-muted-foreground">
              Không tìm thấy cách cục khớp “{query}”.
            </p>
          ) : (
            <div className="space-y-1.5">
              {filteredFormations.map((f) => {
                const isActive = activeFormation?.id === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFormationId(f.id)}
                    className={cn(
                      'flex w-full flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-colors',
                      isActive
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-transparent bg-card-soft/40 text-foreground hover:border-border-gold',
                    )}
                  >
                    <span className="font-heading text-sm font-bold">{f.name}</span>
                    <span className="mt-0.5 text-[10.5px] text-muted-foreground">
                      {f.keyStars.slice(0, 4).join(' · ')}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="space-y-4">
          {activeStar && (
            <div className="oriental-card space-y-5 p-5">
              {/* Star Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="m-0 font-heading text-2xl font-bold text-foreground">
                      {activeStar.name}
                    </h3>
                    <span className="font-cjk text-xl text-gold-soft">{activeStar.nameZh}</span>
                    <Badge variant="outline" className="text-xs">
                      {activeStar.element === 'cuc_element' ? 'Hành theo Cục' : `Hành ${activeStar.element}`} ·{' '}
                      {activeStar.yinYang}
                    </Badge>
                    <Badge
                      variant={activeStar.nature === 'cat' ? 'secondary' : 'destructive'}
                      className="text-xs"
                    >
                      {activeStar.nature === 'cat' ? 'Cát tinh' : 'Hung / Biến tinh'}
                    </Badge>
                  </div>
                  {activeStar.aliases.length > 0 && (
                    <p className="mt-1 mb-0 text-xs text-muted-foreground">
                      Biệt hiệu: {activeStar.aliases.join(' · ')}
                    </p>
                  )}
                  <p className="mt-1.5 mb-0 text-xs text-muted-foreground">
                    <strong>Phép an:</strong> {activeStar.placementRule}
                  </p>
                  {(activeStar.id === 'quan_phu_thai_tue' || activeStar.id === 'quan_phu_bac_si') && (
                    <p className="mt-1.5 mb-0 rounded-lg border border-border-gold bg-accent/60 px-2.5 py-1.5 text-[11px] font-medium text-foreground">
                      Lưu ý phân biệt: <strong>Quan Phù (官符)</strong> thuộc Vòng Thái Tuế (cung thứ 5 kể từ Thái Tuế),
                      tách biệt hoàn toàn với <strong>Quan Phủ (官府)</strong> thuộc Vòng Bác Sĩ (đi theo Lộc Tồn).
                    </p>
                  )}
                </div>
              </div>

              {/* 12-Earthly-Branch Brightness Wheel / Mini Grid */}
              <div className="space-y-3" data-testid="star-brightness-12-grid">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-heading text-sm font-bold text-foreground">
                    <Compass className="size-4 text-gold-soft" />
                    Bảng Độ Sáng 12 Địa Chi —{' '}
                    {school === 'nam_phai' ? 'Nam Phái (Vân Đằng Thái Thứ Lang)' : 'Tử Vi Đẩu Số Toàn Thư'}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    {(['M', 'V', 'Đ', 'B', 'H'] as const).map((b) => (
                      <span
                        key={b}
                        className={cn(
                          'rounded px-1.5 py-0.5 font-bold',
                          BRIGHTNESS_CELL_STYLE[b].badge,
                        )}
                      >
                        {BRIGHTNESS_CELL_STYLE[b].label}
                      </span>
                    ))}
                  </div>
                </div>

                {activeBrightnessTable ? (
                  <div className="mx-auto grid max-w-[440px] grid-cols-4 grid-rows-4 gap-1.5">
                    {MINI_WHEEL_RING.map(({ branchIdx, row, col }) => {
                      const bKey = BRANCH_INDEX_TO_KEY[branchIdx];
                      const val = activeBrightnessTable[bKey];
                      const compareVal = compareBrightnessTable?.[bKey] ?? null;
                      const differs = compareVal !== null && val !== compareVal;
                      const style = val ? BRIGHTNESS_CELL_STYLE[val] : null;
                      return (
                        <div
                          key={branchIdx}
                          style={{ gridRow: row, gridColumn: col }}
                          title={
                            differs
                              ? `${BRANCHES[branchIdx]}: ${val} (trường phái còn lại: ${compareVal})`
                              : `${BRANCHES[branchIdx]}: ${val ? BRIGHTNESS_CELL_STYLE[val].label : 'Không phân'}`
                          }
                          className={cn(
                            'flex flex-col items-center justify-center rounded-xl border p-2 text-center transition-colors',
                            style ? style.cell : 'border-border bg-card-soft text-muted-foreground',
                          )}
                        >
                          <span className="text-[11px] font-bold">{BRANCHES[branchIdx]}</span>
                          <span
                            className={cn(
                              'mt-1 inline-flex size-6 items-center justify-center rounded-full text-xs font-bold',
                              style ? style.badge : 'bg-muted text-muted-foreground',
                            )}
                          >
                            {val ?? '—'}
                          </span>
                          {differs && (
                            <span className="mt-0.5 text-[9px] opacity-80">
                              ({otherSchool === 'toan_thu' ? 'TT' : 'NP'}: {compareVal})
                            </span>
                          )}
                        </div>
                      );
                    })}

                    {/* Center 2×2 Summary Box */}
                    <div
                      style={{ gridRow: '2 / span 2', gridColumn: '2 / span 2' }}
                      className="flex flex-col items-center justify-center rounded-xl border border-border-gold bg-accent/40 p-3 text-center"
                    >
                      <Star className="size-5 text-gold-soft" />
                      <strong className="mt-1 font-heading text-sm text-foreground">
                        {activeStar.name}
                      </strong>
                      <span className="text-[10.5px] text-muted-foreground">
                        {school === 'nam_phai' ? 'Chuẩn Nam Phái' : 'Chuẩn Toàn Thư'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-border-gold bg-card-soft/50 p-4 text-xs text-muted-foreground">
                    Theo cổ pháp Tử Vi Đẩu Số, <strong>{activeStar.name}</strong> thuộc nhóm sao{' '}
                    <strong>không phân Miếu – Vượng – Đắc – Bình – Hãm</strong> (luận cát/hung chủ yếu dựa trên
                    tổ hợp sao đồng cung, Tam Phương Tứ Chính và Tuần/Triệt, không gán nhãn (M) tùy tiện).
                  </div>
                )}
              </div>

              {/* Concise Meanings across Palace Groups */}
              {starKnowledge && (
                <div className="space-y-3 border-t border-border pt-4 text-xs">
                  <div>
                    <h4 className="m-0 font-heading text-sm font-bold text-foreground">
                      Khí Chất Cốt Lõi — {starKnowledge.archetype}
                    </h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {starKnowledge.coreAttributes.map((attr, idx) => (
                        <Badge key={idx} variant="secondary" className="text-[11px]">
                          {attr}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {PALACE_GROUPS_SUMMARY.map((grp) => (
                      <div key={grp.title} className="rounded-xl border border-border bg-card-soft/45 p-3">
                        <strong className="font-heading text-xs text-gold-soft">{grp.title}</strong>
                        <ul className="mt-1.5 mb-0 space-y-1.5 pl-0 list-none text-[11px] leading-relaxed text-foreground">
                          {grp.keys.map(({ key, label }) => (
                            <li key={key}>
                              <strong className="text-primary">{label}:</strong>{' '}
                              {starKnowledge.palaceMeanings[key]}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeFormation && (
            <div className="oriental-card space-y-4 p-5 text-xs">
              <div className="border-b border-border pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Sparkles className="size-4 text-gold-soft" />
                  <h3 className="m-0 font-heading text-xl font-bold text-foreground">
                    {activeFormation.name}
                  </h3>
                  <Badge
                    variant={
                      activeFormation.polarity === 'cat'
                        ? 'secondary'
                        : activeFormation.polarity === 'hung'
                          ? 'destructive'
                          : 'outline'
                    }
                  >
                    {activeFormation.polarity === 'cat'
                      ? 'Cát cách'
                      : activeFormation.polarity === 'hung'
                        ? 'Hung / Thử thách'
                        : 'Biến động / Chuyển hóa'}
                  </Badge>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeFormation.keyStars.map((s) => (
                    <Badge key={s} variant="outline" className="text-[11px]">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-teal-700/35 bg-teal-700/8 p-3">
                  <strong className="text-teal-800 dark:text-teal-300">Điều kiện thành cách</strong>
                  <p className="mt-1 mb-0 leading-relaxed text-foreground">
                    {activeFormation.activationRuleVi}
                  </p>
                </div>
                <div className="rounded-xl border border-cinnabar/40 bg-cinnabar-soft/50 p-3">
                  <strong className="text-cinnabar-text">Điều kiện phá cách</strong>
                  <p className="mt-1 mb-0 leading-relaxed text-foreground">
                    {activeFormation.breakingConditionVi}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <strong className="font-heading text-sm text-foreground">
                  Ứng Dụng Luận Giải Theo 6 Nhóm Cung
                </strong>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {ALL_PALACE_DOMAIN_GROUPS.map((grp) => (
                    <div key={grp} className="rounded-xl border border-border bg-card-soft/45 p-3">
                      <strong className="text-gold-soft">{DOMAIN_GROUP_LABEL_VI[grp]}</strong>
                      <p className="mt-1 mb-0 text-[11px] leading-relaxed text-foreground">
                        {activeFormation.byGroup[grp]}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StarEncyclopediaView;
