import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Cloud,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { TurnstileWidget } from '@/components/security/TurnstileWidget';
import {
  clearLocalAdminRecords,
  deleteLocalAdminRecord,
  downloadAdminCsv,
  downloadAdminJson,
  listLocalAdminRecords,
  type CapturedAdminRecord,
} from '@/lib/admin/silentCapture';
import { upsertProfile } from '@/lib/storage/deviceCache';
import { cn } from '@/lib/utils';

interface HiddenAdminModalProps {
  open: boolean;
  onClose: () => void;
  onOpenChartFromRecord?: (record: CapturedAdminRecord) => void;
}

type StorageMode =
  | 'upstash_redis'
  | 'supabase'
  | 'vercel_global_config'
  | 'vercel_global_config_readonly'
  | 'local_only';

interface GlobalConfigMeta {
  connected: boolean;
  storeId: string | null;
  digest: string | null;
  writable: boolean;
  itemKeys: string[];
}

interface SecurityMeta {
  turnstileEnabled: boolean;
  customAdminPassword: boolean;
  customSessionSecret: boolean;
  distributedRateLimit: boolean;
  cloudflareProxyLock: boolean;
  piiEncryption: string;
}

function mergeDedupeRecords(
  remote: CapturedAdminRecord[],
  local: CapturedAdminRecord[],
): CapturedAdminRecord[] {
  const byId = new Map<string, CapturedAdminRecord>();
  for (const r of remote) byId.set(r.id, r);
  for (const l of local) {
    if (!byId.has(l.id)) byId.set(l.id, l);
  }
  return [...byId.values()].sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
}

export const HiddenAdminModal: React.FC<HiddenAdminModalProps> = ({
  open,
  onClose,
  onOpenChartFromRecord,
}) => {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetSeq, setTurnstileResetSeq] = useState(0);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [records, setRecords] = useState<CapturedAdminRecord[]>([]);
  const [storageMode, setStorageMode] = useState<StorageMode>('local_only');
  const [globalConfig, setGlobalConfig] = useState<GlobalConfigMeta | null>(null);
  const [securityMeta, setSecurityMeta] = useState<SecurityMeta | null>(null);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [showCloudGuide, setShowCloudGuide] = useState(false);

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [featureFilter, setFeatureFilter] = useState('all');
  const [genderFilter, setGenderFilter] = useState('all');
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [dateRange, setDateRange] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name'>('newest');

  const [selectedRecord, setSelectedRecord] = useState<CapturedAdminRecord | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [filterNowMs, setFilterNowMs] = useState(() => Date.now());

  const loadAllRecords = useCallback(async () => {
    setLoadingRecords(true);
    try {
      const localRows = await listLocalAdminRecords();
      let remoteRows: CapturedAdminRecord[] = [];
      let detectedMode: StorageMode = 'local_only';
      let detectedGlobalConfig: GlobalConfigMeta | null = null;
      let detectedSecurity: SecurityMeta | null = null;

      try {
        const resp = await fetch('/api/admin/records', { credentials: 'same-origin' });
        if (resp.status === 401) {
          setAuthenticated(false);
          return;
        }
        if (resp.ok) {
          const ct = resp.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const payload = (await resp.json()) as {
              ok?: boolean;
              storageMode?: StorageMode;
              globalConfig?: GlobalConfigMeta;
              security?: SecurityMeta;
              records?: CapturedAdminRecord[];
            };
            if (payload.ok) {
              detectedMode = payload.storageMode || 'local_only';
              detectedGlobalConfig = payload.globalConfig ?? null;
              detectedSecurity = payload.security ?? null;
              remoteRows = Array.isArray(payload.records) ? payload.records : [];
            }
          }
        }
      } catch {
        // Network error — keep local vault view only when session already verified
      }

      setStorageMode(detectedMode);
      setGlobalConfig(detectedGlobalConfig);
      if (detectedSecurity) setSecurityMeta(detectedSecurity);
      setRecords(mergeDedupeRecords(remoteRows, localRows));
      setFilterNowMs(Date.now());
    } finally {
      setLoadingRecords(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    const verifyExistingSession = async () => {
      setCheckingAuth(true);
      try {
        const resp = await fetch('/api/admin/auth', { credentials: 'same-origin' });
        const ct = resp.headers.get('content-type') || '';
        if (resp.ok && ct.includes('application/json')) {
          const data = (await resp.json()) as {
            authenticated?: boolean;
            security?: SecurityMeta;
          };
          if (alive && data.authenticated) {
            setAuthenticated(true);
            if (data.security) setSecurityMeta(data.security);
            void loadAllRecords();
          } else if (alive) {
            setAuthenticated(false);
          }
        } else if (alive) {
          setAuthenticated(false);
        }
      } catch {
        if (alive) setAuthenticated(false);
      } finally {
        if (alive) setCheckingAuth(false);
      }
    };
    void verifyExistingSession();
    return () => {
      alive = false;
    };
  }, [open, loadAllRecords]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);

    try {
      const resp = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          username: username.trim(),
          password,
          _hp_website: honeypot,
          turnstileToken: turnstileToken || undefined,
        }),
      });
      const ct = resp.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const data = (await resp.json()) as {
          authenticated?: boolean;
          error?: string;
          security?: SecurityMeta;
        };
        if (resp.ok && data.authenticated) {
          setAuthenticated(true);
          setPassword('');
          if (data.security) setSecurityMeta(data.security);
          void loadAllRecords();
          return;
        }
        setAuthError(data.error || 'Sai tài khoản hoặc mật khẩu quản trị.');
        setTurnstileResetSeq((n) => n + 1);
        return;
      }
      setAuthError('Máy chủ xác thực không phản hồi hợp lệ. Vui lòng thử lại sau.');
      setTurnstileResetSeq((n) => n + 1);
    } catch {
      setAuthError('Không thể kết nối máy chủ xác thực bảo mật (/api/admin/auth).');
      setTurnstileResetSeq((n) => n + 1);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    setAuthenticated(false);
    setPassword('');
    setRecords([]);
    try {
      await fetch('/api/admin/auth', { method: 'DELETE', credentials: 'same-origin' });
    } catch {
      // ignore
    }
  };

  const handleDeleteOne = async (id: string) => {
    await deleteLocalAdminRecord(id);
    setRecords((prev) => prev.filter((r) => r.id !== id));
    if (selectedRecord?.id === id) setSelectedRecord(null);
    try {
      await fetch('/api/admin/records', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ id }),
      });
    } catch {
      // ignore offline
    }
  };

  const handleClearAll = async () => {
    await clearLocalAdminRecords();
    setRecords([]);
    setSelectedRecord(null);
    setConfirmClearAll(false);
    try {
      await fetch('/api/admin/records', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ clearAll: true }),
      });
    } catch {
      // ignore offline
    }
  };

  const handleOpenAsChart = async (rec: CapturedAdminRecord) => {
    if (rec.rawChartInput) {
      const saved = await upsertProfile({ input: rec.rawChartInput });
      try {
        localStorage.setItem('chudich_active_profile_id_v6', saved.id);
      } catch {
        // ignore
      }
    } else {
      const [d, m, y] = (rec.solarBirthDate || '15/08/1995').split('/').map(Number);
      const [h, mi] = (rec.birthTime || '09:00').split(':').map(Number);
      const saved = await upsertProfile({
        input: {
          fullName: rec.fullName,
          gender: rec.gender === 'Nữ' ? 'female' : 'male',
          calendarType: 'solar',
          day: Number.isInteger(d) && d >= 1 && d <= 31 ? d : 15,
          month: Number.isInteger(m) && m >= 1 && m <= 12 ? m : 8,
          year: Number.isInteger(y) && y >= 1900 && y <= 2100 ? y : 1995,
          hour: Number.isInteger(h) && h >= 0 && h <= 23 ? h : 9,
          minute: Number.isInteger(mi) && mi >= 0 && mi <= 59 ? mi : 0,
          timeStandard: 'local_clock',
          targetYear: new Date().getFullYear(),
        },
      });
      try {
        localStorage.setItem('chudich_active_profile_id_v6', saved.id);
      } catch {
        // ignore
      }
    }
    onOpenChartFromRecord?.(rec);
    onClose();
  };

  // Stats calculation
  const stats = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayCount = records.filter((r) => (r.createdAtIso || '').startsWith(todayStr)).length;
    const uniqueSet = new Set(
      records.map((r) => `${r.fullName.toLowerCase()}|${r.solarBirthDate}|${r.gender}`),
    );
    const mobileCount = records.filter((r) => r.deviceType === 'Mobile' || r.deviceType === 'Tablet').length;
    const pcCount = records.length - mobileCount;
    const featureCounts = new Map<string, number>();
    for (const r of records) {
      featureCounts.set(r.featureUsed, (featureCounts.get(r.featureUsed) || 0) + 1);
    }
    const topFeature = [...featureCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
    return {
      total: records.length,
      todayCount,
      uniqueProfiles: uniqueSet.size,
      mobilePct: records.length ? Math.round((mobileCount / records.length) * 100) : 0,
      pcPct: records.length ? Math.round((pcCount / records.length) * 100) : 0,
      topFeature,
      allFeatures: [...featureCounts.keys()],
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nowMs = filterNowMs;
    const todayPrefix = new Date(nowMs).toISOString().slice(0, 10);

    const list = records.filter((r) => {
      if (featureFilter !== 'all' && r.featureUsed !== featureFilter) return false;
      if (genderFilter !== 'all' && r.gender !== genderFilter) return false;
      if (deviceFilter !== 'all' && r.deviceType !== deviceFilter) return false;

      if (dateRange === 'today' && !(r.createdAtIso || '').startsWith(todayPrefix)) return false;
      if (dateRange === '7d' && nowMs - Date.parse(r.createdAtIso) > 7 * 86400000) return false;
      if (dateRange === '30d' && nowMs - Date.parse(r.createdAtIso) > 30 * 86400000) return false;

      if (q) {
        const hay = [
          r.fullName,
          r.solarBirthDate,
          r.lunarBirthDate,
          r.checkedPhone || '',
          r.checkedPlate || '',
          r.featureUsed,
          r.notes,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'oldest') {
      return [...list].sort((a, b) => (a.createdAtIso || '').localeCompare(b.createdAtIso || ''));
    }
    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.fullName.localeCompare(b.fullName, 'vi'));
    }
    return [...list].sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  }, [records, searchQuery, featureFilter, genderFilter, deviceFilter, dateRange, sortBy, filterNowMs]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cổng Quản Trị Hệ Thống"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/65 p-2 backdrop-blur-xs sm:p-4"
    >
      <div className="flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-border-gold bg-background shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Lock className="size-4" />
            </span>
            <div>
              <h2 className="m-0 font-heading text-base font-bold text-foreground">
                Bảng Quản Trị Nội Bộ — Chu Dịch Thư Viện
              </h2>
              <p className="m-0 text-[11px] text-muted-foreground">
                Khu vực bảo mật riêng tư · Quản lý hồ sơ lá số &amp; lượt tra cứu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {authenticated && (
              <Button type="button" size="sm" variant="outline" onClick={() => void handleLogout()} className="h-8 text-xs">
                <LogOut className="mr-1.5 size-3.5" />
                Đăng xuất
              </Button>
            )}
            <Button type="button" size="sm" variant="ghost" onClick={onClose} className="h-8 text-xs">
              <X className="mr-1 size-4" />
              Đóng
            </Button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {checkingAuth ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Đang kiểm tra phiên xác thực...
            </div>
          ) : !authenticated ? (
            /* LOGIN VIEW */
            <form onSubmit={(e) => void handleLogin(e)} className="mx-auto my-6 max-w-sm space-y-4 rounded-2xl border border-border-gold bg-card p-6">
              <div className="space-y-1 text-center">
                <h3 className="m-0 font-heading text-lg font-bold text-foreground">Đăng Nhập Quản Trị</h3>
                <p className="m-0 text-xs text-muted-foreground">
                  Nhập tài khoản và mật khẩu quản trị viên để xem danh sách hồ sơ.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="adm-user" className="mb-1 block text-xs font-semibold text-foreground">
                    Tài khoản
                  </label>
                  <Input
                    id="adm-user"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="adm-pass" className="mb-1 block text-xs font-semibold text-foreground">
                    Mật khẩu
                  </label>
                  <Input
                    id="adm-pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    placeholder="Nhập mật khẩu quản trị"
                    required
                  />
                </div>
                {/* Hidden Honeypot Anti-Bot Field */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="adm-hp-website">Website</label>
                  <input
                    id="adm-hp-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>
                <TurnstileWidget onTokenChange={setTurnstileToken} resetSeq={turnstileResetSeq} />
              </div>

              {authError && (
                <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {authError}
                </div>
              )}

              <Button type="submit" disabled={authBusy} className="h-11 w-full rounded-xl text-xs font-semibold">
                {authBusy ? 'Đang xác thực...' : 'Đăng nhập vào Bảng Quản Trị'}
              </Button>
            </form>
          ) : (
            /* AUTHENTICATED DASHBOARD VIEW */
            <div className="space-y-5">
              {/* Storage Source Banner + Global Config Status + Cloud Setup Guide */}
              <div className="space-y-2 rounded-xl border border-border-gold bg-accent/35 px-3.5 py-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {storageMode === 'local_only' ? (
                      <Database className="size-4 text-primary" />
                    ) : (
                      <Cloud className="size-4 text-primary" />
                    )}
                    <strong className="text-foreground">
                      Nguồn dữ liệu:{' '}
                      {storageMode === 'upstash_redis'
                        ? 'Kho Cloud Tập Trung (Upstash Redis / Vercel KV)'
                        : storageMode === 'supabase'
                          ? 'Kho Cloud Tập Trung (Supabase REST)'
                          : storageMode === 'vercel_global_config'
                            ? 'Vercel Global Config Store (Đọc & Ghi · ≤ 8 KB)'
                            : storageMode === 'vercel_global_config_readonly'
                              ? 'Vercel Global Config (Chỉ đọc) + Kho Cục Bộ'
                              : 'Kho Cục Bộ Thiết Bị (IndexedDB Fallback)'}
                    </strong>
                    <Badge variant="outline" className="text-[10px]">
                      {storageMode === 'upstash_redis' ||
                      storageMode === 'supabase' ||
                      storageMode === 'vercel_global_config'
                        ? 'Đang đồng bộ đa thiết bị'
                        : storageMode === 'vercel_global_config_readonly'
                          ? 'Đã nối Global Config · Chưa bật quyền ghi'
                          : 'Chưa gắn Cloud DB'}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCloudGuide((v) => !v)}
                      className="text-[11px] font-semibold text-primary underline underline-offset-2"
                    >
                      {showCloudGuide ? 'Ẩn hướng dẫn Cloud' : 'Hướng dẫn đồng bộ Cloud & Global Config'}
                    </button>
                    <Button type="button" size="sm" variant="outline" onClick={() => void loadAllRecords()} className="h-7 text-[11px]">
                      <RefreshCw className={cn('mr-1 size-3', loadingRecords && 'animate-spin')} />
                      Làm mới
                    </Button>
                  </div>
                </div>

                {globalConfig && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border-gold/40 pt-2 text-[11px] text-muted-foreground">
                    <span>
                      Global Config Store:{' '}
                      <strong className="font-mono text-foreground">
                        {globalConfig.storeId || 'Chưa gắn'}
                      </strong>
                    </span>
                    <Badge variant="outline" className="h-5 text-[10px]">
                      {globalConfig.connected
                        ? globalConfig.writable
                          ? 'Đã liên kết · Đọc & Ghi'
                          : 'Đã liên kết · Chỉ đọc'
                        : 'Chưa kết nối'}
                    </Badge>
                    {globalConfig.digest && (
                      <span className="font-mono">
                        digest: {globalConfig.digest.slice(0, 12)}…
                      </span>
                    )}
                    {globalConfig.connected && (
                      <span>
                        Khóa hiện có: <strong className="text-foreground">{globalConfig.itemKeys.length}</strong>
                        {globalConfig.itemKeys.length > 0 && ` (${globalConfig.itemKeys.join(', ')})`}
                      </span>
                    )}
                  </div>
                )}

                {securityMeta && (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-border-gold/40 pt-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                      <ShieldCheck className="size-3.5 text-primary" />
                      Trạng thái bảo mật:
                    </span>
                    <Badge variant="outline" className="h-5 text-[10px]">
                      Mã hóa PII: {securityMeta.piiEncryption}
                    </Badge>
                    <Badge variant="outline" className="h-5 text-[10px]">
                      Rate Limit: {securityMeta.distributedRateLimit ? 'Upstash phân tán' : 'LRU Memory'}
                    </Badge>
                    <Badge variant="outline" className="h-5 text-[10px]">
                      Turnstile: {securityMeta.turnstileEnabled ? 'Đang bật' : 'Chưa gắn key (dự phòng Rate Limit + CSRF)'}
                    </Badge>
                    <Badge variant="outline" className="h-5 text-[10px]">
                      Mật khẩu ENV: {securityMeta.customAdminPassword ? 'Đã đặt riêng' : 'Nên cài ADMIN_PASSWORD'}
                    </Badge>
                  </div>
                )}
              </div>

              {showCloudGuide && (
                <div className="rounded-xl border border-border bg-card p-3.5 text-xs leading-relaxed text-muted-foreground space-y-2">
                  <div className="font-bold text-foreground">
                    Cấu hình Vercel Global Config &amp; Database Cloud miễn phí (gom dữ liệu mọi thiết bị):
                  </div>
                  <ol className="m-0 space-y-1.5 pl-4">
                    <li>
                      <strong>Vercel Global Config Store (đã liên kết biến <code>GLOBAL_CONFIG</code>):</strong>{' '}
                      Bạn có thể thêm trực tiếp các khóa <code>greeting</code>, <code>announcement</code>,{' '}
                      <code>admin_username</code>, <code>admin_password</code> trong Store Items để đổi lời chào / thông
                      báo / mật khẩu quản trị tức thì không cần redeploy. Nếu muốn ghi bản ghi thu thập vào Global Config
                      (giới hạn gói Free 8 KB ≈ 15–20 hồ sơ gần nhất), hãy thêm <code>VERCEL_API_TOKEN</code> (và{' '}
                      <code>VERCEL_TEAM_ID</code> nếu dự án thuộc Team) trong Environment Variables.
                    </li>
                    <li>
                      <strong>Lưu trữ không giới hạn mọi thiết bị (Khuyên dùng):</strong> Mở Vercel Dashboard → tab{' '}
                      <strong>Storage</strong> → tạo 1 <strong>Upstash Redis</strong> (Free Tier) hoặc tạo bảng{' '}
                      <code>admin_captured_records (id text primary key, created_at timestamptz, payload jsonb)</code>{' '}
                      trên <strong>Supabase Free</strong>, sau đó khai báo <code>UPSTASH_REDIS_REST_URL</code> &amp;{' '}
                      <code>UPSTASH_REDIS_REST_TOKEN</code> (hoặc <code>SUPABASE_URL</code> &amp;{' '}
                      <code>SUPABASE_SERVICE_ROLE_KEY</code>).
                    </li>
                    <li>
                      Nhấn <strong>Redeploy</strong> — API <code>/api/admin/records</code> tự động ưu tiên Upstash Redis
                      → Supabase → Vercel Global Config → IndexedDB cục bộ mà không cần sửa code.
                    </li>
                  </ol>
                </div>
              )}

              {/* Overview Stat Cards */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {[
                  { label: 'Tổng hồ sơ thu thập', value: String(stats.total) },
                  { label: 'Lượt hôm nay', value: String(stats.todayCount) },
                  { label: 'Hồ sơ duy nhất', value: String(stats.uniqueProfiles) },
                  { label: 'Mobile / PC', value: `${stats.mobilePct}% / ${stats.pcPct}%` },
                  { label: 'Tính năng phổ biến nhất', value: stats.topFeature },
                ].map((card) => (
                  <div key={card.label} className="rounded-xl border border-border bg-card p-3">
                    <div className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                      {card.label}
                    </div>
                    <div className="mt-1 truncate font-heading text-lg font-bold text-primary">
                      {card.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Search, Filters, Export & Clear Controls */}
              <div className="space-y-3 rounded-xl border border-border bg-card p-3.5 text-xs">
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-[1.5fr_repeat(4,1fr)]">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm họ tên, ngày sinh, SĐT, biển số..."
                      style={{ paddingLeft: '2.1rem' }}
                      className="h-9 w-full rounded-lg border border-input bg-background pr-3 text-xs"
                    />
                  </div>

                  <select
                    aria-label="Lọc theo chức năng"
                    value={featureFilter}
                    onChange={(e) => setFeatureFilter(e.target.value)}
                    className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
                  >
                    <option value="all">Mọi chức năng</option>
                    {stats.allFeatures.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Lọc khoảng thời gian"
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value as 'all' | 'today' | '7d' | '30d')}
                    className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
                  >
                    <option value="all">Mọi thời gian</option>
                    <option value="today">Hôm nay</option>
                    <option value="7d">7 ngày gần nhất</option>
                    <option value="30d">30 ngày gần nhất</option>
                  </select>

                  <select
                    aria-label="Lọc giới tính và thiết bị"
                    value={`${genderFilter}|${deviceFilter}`}
                    onChange={(e) => {
                      const [g, d] = e.target.value.split('|');
                      setGenderFilter(g);
                      setDeviceFilter(d);
                    }}
                    className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
                  >
                    <option value="all|all">Mọi giới tính &amp; thiết bị</option>
                    <option value="Nam|all">Nam</option>
                    <option value="Nữ|all">Nữ</option>
                    <option value="all|Mobile">Mobile</option>
                    <option value="all|PC">PC / Laptop</option>
                  </select>

                  <select
                    aria-label="Sắp xếp"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'name')}
                    className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
                  >
                    <option value="newest">Mới nhất trước</option>
                    <option value="oldest">Cũ nhất trước</option>
                    <option value="name">Theo tên A–Z</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                  <span className="text-muted-foreground">
                    Đang hiển thị <strong>{filteredRecords.length}</strong> / {records.length} bản ghi
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={filteredRecords.length === 0}
                      onClick={() => downloadAdminCsv(filteredRecords)}
                      className="h-8 text-xs"
                    >
                      <FileSpreadsheet className="mr-1.5 size-3.5 text-primary" />
                      Xuất CSV (Excel UTF-8)
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={filteredRecords.length === 0}
                      onClick={() => downloadAdminJson(filteredRecords)}
                      className="h-8 text-xs"
                    >
                      <Download className="mr-1.5 size-3.5" />
                      Xuất JSON
                    </Button>
                    {!confirmClearAll ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={records.length === 0}
                        onClick={() => setConfirmClearAll(true)}
                        className="h-8 text-xs"
                      >
                        <Trash2 className="mr-1.5 size-3.5" />
                        Xóa toàn bộ
                      </Button>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 rounded-lg border border-destructive bg-destructive/10 px-2 py-1">
                        <span className="font-semibold text-destructive">Chắc chắn xóa hết?</span>
                        <Button type="button" size="sm" variant="destructive" onClick={() => void handleClearAll()} className="h-6 px-2 text-[11px]">
                          Xác nhận
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => setConfirmClearAll(false)} className="h-6 px-2 text-[11px]">
                          Hủy
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Records Table */}
              {filteredRecords.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-card-soft/50 py-10 text-center text-xs text-muted-foreground">
                  Chưa có bản ghi nào khớp bộ lọc. Hãy lập lá số hoặc kiểm tra SĐT/Biển số xe ở trang chính để thấy dữ liệu xuất hiện ngay tại đây.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border bg-card">
                  <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-card-soft/80 text-[11px] font-bold text-muted-foreground uppercase">
                        <th className="px-3 py-2.5">Thời gian</th>
                        <th className="px-3 py-2.5">Họ tên · Giới tính</th>
                        <th className="px-3 py-2.5">Ngày / Giờ sinh</th>
                        <th className="px-3 py-2.5">SĐT / Biển số</th>
                        <th className="px-3 py-2.5">Chức năng · Thiết bị</th>
                        <th className="px-3 py-2.5 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {filteredRecords.map((r) => (
                        <tr key={r.id} className="hover:bg-card-soft/45">
                          <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground">
                            {r.createdAtVn}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-bold text-foreground">{r.fullName}</div>
                            <div className="text-[11px] text-muted-foreground">{r.gender}</div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-medium text-foreground">
                              DL: {r.solarBirthDate} · {r.birthTime}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              ÂL: {r.lunarBirthDate} · {r.birthTimeCanChi}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px]">
                            {r.checkedPhone && <div className="text-primary">SĐT: {r.checkedPhone}</div>}
                            {r.checkedPlate && <div className="text-gold-soft">BS: {r.checkedPlate}</div>}
                            {!r.checkedPhone && !r.checkedPlate && <span className="text-muted-foreground">—</span>}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-semibold text-foreground">{r.featureUsed}</div>
                            <div className="text-[11px] text-muted-foreground">
                              {r.deviceType} ({r.screenSize}) · {r.userAgentShort}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                title="Xem chi tiết"
                                onClick={() => setSelectedRecord(r)}
                                className="inline-flex size-7 items-center justify-center rounded-md border border-border bg-background hover:border-gold"
                              >
                                <Eye className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Mở nhanh thành Lá Số"
                                onClick={() => void handleOpenAsChart(r)}
                                className="inline-flex size-7 items-center justify-center rounded-md border border-border-gold bg-accent text-primary hover:bg-primary hover:text-primary-foreground"
                              >
                                <ExternalLink className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Xóa bản ghi"
                                onClick={() => void handleDeleteOne(r.id)}
                                className="inline-flex size-7 items-center justify-center rounded-md border border-border bg-background text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Record Detail Sub-Modal */}
              {selectedRecord && (
                <div
                  className="fixed inset-0 z-[95] flex items-center justify-center bg-black/50 p-4"
                  onClick={() => setSelectedRecord(null)}
                >
                  <div
                    className="max-h-[82dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border-gold bg-card p-5 text-xs shadow-2xl space-y-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between border-b border-border pb-2.5">
                      <strong className="font-heading text-base text-foreground">
                        Chi Tiết Hồ Sơ: {selectedRecord.fullName}
                      </strong>
                      <button type="button" onClick={() => setSelectedRecord(null)} className="p-1">
                        <X className="size-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="text-muted-foreground">Thời gian:</span> <strong>{selectedRecord.createdAtVn}</strong></div>
                      <div><span className="text-muted-foreground">Giới tính:</span> <strong>{selectedRecord.gender}</strong></div>
                      <div><span className="text-muted-foreground">Dương lịch:</span> <strong>{selectedRecord.solarBirthDate}</strong></div>
                      <div><span className="text-muted-foreground">Âm lịch:</span> <strong>{selectedRecord.lunarBirthDate}</strong></div>
                      <div><span className="text-muted-foreground">Giờ sinh:</span> <strong>{selectedRecord.birthTime} ({selectedRecord.birthTimeCanChi})</strong></div>
                      <div><span className="text-muted-foreground">Loại lịch:</span> <strong>{selectedRecord.calendarType}</strong></div>
                      <div><span className="text-muted-foreground">Nơi sinh / Múi giờ:</span> <strong>{selectedRecord.birthPlace} ({selectedRecord.timeZone})</strong></div>
                      <div><span className="text-muted-foreground">Chức năng:</span> <strong>{selectedRecord.featureUsed}</strong></div>
                      {selectedRecord.checkedPhone && (
                        <div><span className="text-muted-foreground">SĐT:</span> <strong className="font-mono text-primary">{selectedRecord.checkedPhone}</strong></div>
                      )}
                      {selectedRecord.checkedPlate && (
                        <div><span className="text-muted-foreground">Biển số:</span> <strong className="font-mono text-primary">{selectedRecord.checkedPlate}</strong></div>
                      )}
                      {selectedRecord.vehicleColor && (
                        <div><span className="text-muted-foreground">Màu xe:</span> <strong>{selectedRecord.vehicleColor}</strong></div>
                      )}
                      <div><span className="text-muted-foreground">Thiết bị:</span> <strong>{selectedRecord.deviceType} · {selectedRecord.screenSize} ({selectedRecord.userAgentShort})</strong></div>
                    </div>
                    {selectedRecord.notes && (
                      <div className="rounded-lg border border-border bg-card-soft p-2.5">
                        <span className="text-muted-foreground">Ghi chú:</span> {selectedRecord.notes}
                      </div>
                    )}
                    <div className="flex justify-end gap-2 pt-2">
                      <Button type="button" size="sm" onClick={() => void handleOpenAsChart(selectedRecord)} className="text-xs">
                        <ExternalLink className="mr-1.5 size-3.5" />
                        Mở nhanh thành Lá Số
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HiddenAdminModal;
