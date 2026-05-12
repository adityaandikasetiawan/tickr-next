'use client';
import { useState, useEffect, useRef } from 'react';
import { api, fmt } from '@/lib/api';
import { Card, Button, Spinner, Alert, PanelTitle } from '../UI';
import { toast } from '../Toast';
import { MARKETS } from '@/lib/markets';
import clsx from 'clsx';

type Action = 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL';

interface PickResult {
  ticker: string;
  symbol: string;
  currentPrice: number;
  currency: string;
  overall: Action;
  overallScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  timeframes: {
    timeframe: string;
    action: Action;
    score: number;
    confidence: number;
    targetPrice: number | null;
    stopLoss: number | null;
  }[];
  topReason: string;
  notes: string[];
}

interface SavedSnapshot {
  id: string;
  name: string;
  generated: string;
  config: {
    markets: string[];
    mode: string;
    maxPerMarket: number;
  };
  summary: { strongBuy: number; buy: number; hold: number; sell: number; strongSell: number };
  results: PickResult[];
}

interface ChangeItem {
  ticker: string;
  prev: Action | null;
  curr: Action;
  scoreDiff: number;
  prevScore: number | null;
  currScore: number;
  type: 'NEW' | 'UPGRADE' | 'DOWNGRADE' | 'UNCHANGED';
}

const ACTION_CONFIG: Record<Action, { label: string; color: string; bg: string; border: string; icon: string; rank: number }> = {
  STRONG_BUY: { label: 'STRONG BUY', color: 'text-[var(--bull)]', bg: 'bg-[var(--bull)]/20', border: 'border-[var(--bull)]', icon: '🚀', rank: 5 },
  BUY: { label: 'BUY', color: 'text-[var(--bull)]', bg: 'bg-[var(--bull)]/10', border: 'border-[var(--bull)]/50', icon: '▲', rank: 4 },
  HOLD: { label: 'HOLD', color: 'text-[var(--warn)]', bg: 'bg-[var(--warn)]/10', border: 'border-[var(--warn)]/50', icon: '⏸', rank: 3 },
  SELL: { label: 'SELL', color: 'text-[var(--bear)]', bg: 'bg-[var(--bear)]/10', border: 'border-[var(--bear)]/50', icon: '▼', rank: 2 },
  STRONG_SELL: { label: 'STRONG SELL', color: 'text-[var(--bear)]', bg: 'bg-[var(--bear)]/20', border: 'border-[var(--bear)]', icon: '🔻', rank: 1 }
};

const RISK_CONFIG = {
  LOW: { color: 'text-[var(--bull)]', label: 'LOW' },
  MEDIUM: { color: 'text-[var(--warn)]', label: 'MED' },
  HIGH: { color: 'text-[var(--bear)]', label: 'HIGH' }
};

function ActionBadge({ action, size = 'sm' }: { action: Action; size?: 'sm' | 'md' }) {
  const cfg = ACTION_CONFIG[action];
  const sizes = { sm: 'px-2 py-0.5 text-[10px]', md: 'px-2.5 py-1 text-xs' };
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded font-bold tracking-wider border', cfg.bg, cfg.color, cfg.border, sizes[size])}>
      <span>{cfg.icon}</span>
      {cfg.label}
    </span>
  );
}

function MiniTimeframeBadge({ tf, action, score }: { tf: string; action: Action; score: number }) {
  const cfg = ACTION_CONFIG[action];
  const label = tf === '1h' ? '⚡1H' : tf === '1d' ? '📅1D' : '📊1W';
  return (
    <div className={clsx('flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] border', cfg.border, cfg.color, cfg.bg)}>
      <span>{label}</span>
      <span className="font-bold">{score > 0 ? '+' : ''}{score}</span>
    </div>
  );
}

// Compute changes antara prev snapshot vs current results
function computeChanges(prev: PickResult[] | null, curr: PickResult[]): ChangeItem[] {
  if (!prev || prev.length === 0) {
    return curr.map(r => ({
      ticker: r.ticker,
      prev: null,
      curr: r.overall,
      scoreDiff: r.overallScore,
      prevScore: null,
      currScore: r.overallScore,
      type: 'NEW' as const
    }));
  }

  const prevMap = new Map(prev.map(r => [r.ticker, r]));
  const changes: ChangeItem[] = [];

  for (const c of curr) {
    const p = prevMap.get(c.ticker);
    if (!p) {
      changes.push({
        ticker: c.ticker, prev: null, curr: c.overall,
        scoreDiff: c.overallScore, prevScore: null, currScore: c.overallScore,
        type: 'NEW'
      });
      continue;
    }
    const prevRank = ACTION_CONFIG[p.overall].rank;
    const currRank = ACTION_CONFIG[c.overall].rank;
    const type = currRank > prevRank ? 'UPGRADE' : currRank < prevRank ? 'DOWNGRADE' : 'UNCHANGED';
    changes.push({
      ticker: c.ticker, prev: p.overall, curr: c.overall,
      scoreDiff: c.overallScore - p.overallScore,
      prevScore: p.overallScore, currScore: c.overallScore,
      type
    });
  }
  return changes;
}

const STORAGE_KEY = 'tickr_toppicks_snapshots';
const ALERT_LOG_KEY = 'tickr_toppicks_alerts_seen';

export default function TopPicksPanel({ onAddWatchlist, onOpenTicker }: {
  onAddWatchlist: (t: string) => void;
  onOpenTicker: (t: string) => void;
}) {
  const [selectedMarkets, setSelectedMarkets] = useState<string[]>(['idx', 'us_tech']);
  const [mode, setMode] = useState<'fast' | 'standard'>('fast');
  const [maxPerMarket, setMaxPerMarket] = useState(10);
  const [actionFilter, setActionFilter] = useState<string[]>([]);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');

  // Saved snapshots
  const [snapshots, setSnapshots] = useState<SavedSnapshot[]>([]);
  const [compareWith, setCompareWith] = useState<string | null>(null);
  const [changes, setChanges] = useState<ChangeItem[] | null>(null);
  const [showOnlyChanges, setShowOnlyChanges] = useState(false);

  // Auto-alert
  const [autoAlert, setAutoAlert] = useState(false);
  const [alertActions, setAlertActions] = useState<string[]>(['STRONG_BUY', 'STRONG_SELL']);

  // Scheduled scan
  const [scheduleInterval, setScheduleInterval] = useState<number>(0); // 0 = off, in minutes
  const [nextScanIn, setNextScanIn] = useState<number>(0);
  const intervalRef = useRef<any>(null);
  const countdownRef = useRef<any>(null);

  // Hydrate snapshots from localStorage
  useEffect(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s) setSnapshots(JSON.parse(s));
    } catch {}
  }, []);

  // Persist snapshots
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshots.slice(-10))); // keep last 10
    } catch {}
  }, [snapshots]);

  // Request notification permission ketika autoAlert dinyalakan
  useEffect(() => {
    if (autoAlert && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [autoAlert]);

  // Scheduled scan setup
  useEffect(() => {
    // Clear existing
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);

    if (scheduleInterval > 0) {
      const ms = scheduleInterval * 60 * 1000;
      setNextScanIn(scheduleInterval * 60);

      intervalRef.current = setInterval(() => {
        scan(true); // silent scan
        setNextScanIn(scheduleInterval * 60);
      }, ms);

      countdownRef.current = setInterval(() => {
        setNextScanIn(prev => Math.max(0, prev - 1));
      }, 1000);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
    // eslint-disable-next-line
  }, [scheduleInterval]);

  function toggleMarket(id: string) {
    setSelectedMarkets(selectedMarkets.includes(id)
      ? selectedMarkets.filter(m => m !== id)
      : [...selectedMarkets, id]);
  }

  function toggleAction(action: string) {
    setActionFilter(actionFilter.includes(action)
      ? actionFilter.filter(a => a !== action)
      : [...actionFilter, action]);
  }

  function toggleAlertAction(action: string) {
    setAlertActions(alertActions.includes(action)
      ? alertActions.filter(a => a !== action)
      : [...alertActions, action]);
  }

  // Compare current data vs snapshot
  function applyComparison(currentData: any, snapshotId: string | null) {
    if (!currentData) return;
    if (!snapshotId) {
      setChanges(null);
      return;
    }
    const snap = snapshots.find(s => s.id === snapshotId);
    if (!snap) return;
    const ch = computeChanges(snap.results, currentData.results);
    setChanges(ch);
  }

  // Auto-alert: kirim browser notification untuk perubahan
  function sendAlerts(changes: ChangeItem[]) {
    if (!autoAlert) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    // Anti-spam: hanya alert untuk ticker yang belum di-alert dalam 1 jam
    let seen: Record<string, number> = {};
    try {
      seen = JSON.parse(localStorage.getItem(ALERT_LOG_KEY) || '{}');
    } catch {}
    const now = Date.now();
    const ONE_HOUR = 60 * 60 * 1000;

    const newAlerts = changes.filter(c => {
      // Filter berdasarkan action yang di-monitor
      if (!alertActions.includes(c.curr)) return false;
      // Hanya yang baru (NEW) atau upgrade ke kategori yang dimonitor
      if (c.type === 'UNCHANGED') return false;
      // Anti-spam
      const lastSeen = seen[c.ticker] || 0;
      if (now - lastSeen < ONE_HOUR) return false;
      return true;
    });

    if (newAlerts.length === 0) return;

    // Update seen log
    newAlerts.forEach(a => { seen[a.ticker] = now; });
    try { localStorage.setItem(ALERT_LOG_KEY, JSON.stringify(seen)); } catch {}

    // Show notification
    if (newAlerts.length === 1) {
      const a = newAlerts[0];
      new Notification(`🎯 TICKR Alert: ${a.ticker.replace('.JK', '')}`, {
        body: `${a.curr.replace('_', ' ')} (Score: ${a.currScore > 0 ? '+' : ''}${a.currScore})${a.prev ? ` — sebelumnya ${a.prev.replace('_', ' ')}` : ' — saham baru'}`,
        icon: '/favicon.ico',
        tag: a.ticker
      });
    } else {
      const summary = newAlerts.slice(0, 5).map(a => a.ticker.replace('.JK', '')).join(', ');
      new Notification(`🎯 TICKR: ${newAlerts.length} sinyal baru`, {
        body: `${summary}${newAlerts.length > 5 ? ` +${newAlerts.length - 5} lainnya` : ''}`,
        icon: '/favicon.ico'
      });
    }

    toast(`🔔 ${newAlerts.length} alert baru!`, 5000);
  }

  // Save snapshot
  function saveSnapshot() {
    if (!data) return;
    const name = `${selectedMarkets.map(m => MARKETS[m]?.flag).join('')} ${new Date().toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`;
    const snap: SavedSnapshot = {
      id: `snap_${Date.now()}`,
      name,
      generated: data.generated,
      config: { markets: selectedMarkets, mode, maxPerMarket },
      summary: data.summary,
      results: data.results
    };
    setSnapshots([...snapshots, snap]);
    toast(`💾 Tersimpan: ${name}`);
  }

  function deleteSnapshot(id: string) {
    setSnapshots(snapshots.filter(s => s.id !== id));
    if (compareWith === id) {
      setCompareWith(null);
      setChanges(null);
    }
  }

  async function scan(silent = false) {
    if (selectedMarkets.length === 0) {
      if (!silent) toast('⚠ Pilih minimal 1 pasar');
      return;
    }

    const tickers: string[] = [];
    for (const mid of selectedMarkets) {
      const market = MARKETS[mid];
      if (market) tickers.push(...market.tickers.slice(0, maxPerMarket));
    }

    if (tickers.length === 0) {
      if (!silent) toast('⚠ Tidak ada saham yang bisa di-scan');
      return;
    }

    setLoading(true);
    if (!silent) setData(null);
    setProgress(`Scanning ${tickers.length} saham...`);

    try {
      const result = await api('/top-picks', {
        method: 'POST',
        body: JSON.stringify({
          tickers,
          mode,
          filterAction: actionFilter.length > 0 ? actionFilter : undefined
        })
      });
      setData(result);

      // Auto-compare jika ada compareWith
      if (compareWith) {
        const snap = snapshots.find(s => s.id === compareWith);
        if (snap) {
          const ch = computeChanges(snap.results, result.results);
          setChanges(ch);
          // Auto-alert
          sendAlerts(ch);
        }
      } else if (autoAlert && snapshots.length > 0) {
        // Auto-compare dengan snapshot terbaru kalau autoAlert ON
        const lastSnap = snapshots[snapshots.length - 1];
        const ch = computeChanges(lastSnap.results, result.results);
        sendAlerts(ch);
      }

      if (!silent) toast(`✓ Scan selesai: ${result.successCount}/${result.totalScanned} saham dianalisis`);
    } catch (e: any) {
      if (!silent) toast('⚠ ' + e.message);
    }
    setLoading(false);
    setProgress('');
  }

  // Estimasi waktu
  const totalTickers = selectedMarkets.reduce((sum, mid) => {
    const m = MARKETS[mid];
    return sum + (m ? Math.min(m.tickers.length, maxPerMarket) : 0);
  }, 0);
  const estimatedSeconds = Math.ceil(totalTickers * (mode === 'fast' ? 1.2 : 2.5));

  // Filtered display results
  const displayResults = (() => {
    if (!data) return [];
    if (showOnlyChanges && changes) {
      const changedTickers = new Set(changes.filter(c => c.type !== 'UNCHANGED').map(c => c.ticker));
      return data.results.filter((r: PickResult) => changedTickers.has(r.ticker));
    }
    return data.results;
  })();

  return (
    <div className="animate-fade-in">
      <PanelTitle
        title="🎯 Top Picks Auto-Recommender"
        subtitle="// Scan multi-pasar → ranking BUY/SELL/HOLD + save/compare/alert/scheduled"
      />

      {/* Configuration Card */}
      <Card className="mb-4">
        <div className="space-y-4">
          {/* Market selection */}
          <div>
            <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-2">Pilih Pasar (multi-select)</div>
            <div className="flex flex-wrap gap-2">
              {Object.values(MARKETS).map(m => (
                <button
                  key={m.id}
                  onClick={() => toggleMarket(m.id)}
                  className={clsx(
                    'px-3 py-2 rounded text-xs font-semibold transition flex items-center gap-1.5 border',
                    selectedMarkets.includes(m.id)
                      ? 'bg-[var(--accent)] text-[var(--bg-primary)] border-[var(--accent)]'
                      : 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] border-[var(--border)] hover:border-[var(--text-secondary)]'
                  )}
                >
                  <span className="text-base leading-none">{m.flag}</span>
                  <span>{m.label}</span>
                  <span className="opacity-60 text-[10px]">({Math.min(m.tickers.length, maxPerMarket)})</span>
                </button>
              ))}
            </div>
          </div>

          {/* Mode + max + estimasi */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-2">Mode Scan</div>
              <div className="flex gap-2">
                <button
                  onClick={() => setMode('fast')}
                  className={clsx('flex-1 px-3 py-2 rounded text-xs font-semibold transition border',
                    mode === 'fast' ? 'bg-[var(--accent)] text-[var(--bg-primary)] border-[var(--accent)]' : 'bg-[var(--bg-tertiary)] border-[var(--border)] hover:border-[var(--text-secondary)]')}
                >
                  ⚡ Cepat
                  <div className="text-[9px] opacity-60 mt-0.5">tanpa data 1H</div>
                </button>
                <button
                  onClick={() => setMode('standard')}
                  className={clsx('flex-1 px-3 py-2 rounded text-xs font-semibold transition border',
                    mode === 'standard' ? 'bg-[var(--accent)] text-[var(--bg-primary)] border-[var(--accent)]' : 'bg-[var(--bg-tertiary)] border-[var(--border)] hover:border-[var(--text-secondary)]')}
                >
                  🎯 Standard
                  <div className="text-[9px] opacity-60 mt-0.5">lengkap 1H+1D+1W</div>
                </button>
              </div>
            </div>

            <div>
              <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-2">
                Max Saham per Pasar: <strong>{maxPerMarket}</strong>
              </div>
              <input type="range" min="5" max="25" value={maxPerMarket}
                onChange={e => setMaxPerMarket(parseInt(e.target.value))} className="w-full" />
              <div className="flex justify-between text-[9px] text-[var(--text-secondary)] mt-1">
                <span>5</span><span>15</span><span>25</span>
              </div>
            </div>

            <div>
              <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-2">Estimasi</div>
              <div className="bg-[var(--bg-tertiary)] rounded px-3 py-2">
                <div className="text-xs"><strong>{totalTickers}</strong> saham</div>
                <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                  ~{estimatedSeconds < 60 ? `${estimatedSeconds}s` : `${Math.round(estimatedSeconds / 60)}m ${estimatedSeconds % 60}s`}
                </div>
              </div>
            </div>
          </div>

          {/* Action filter */}
          <div>
            <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-2">Filter Hasil (opsional)</div>
            <div className="flex flex-wrap gap-2">
              {(['STRONG_BUY', 'BUY', 'HOLD', 'SELL', 'STRONG_SELL'] as Action[]).map(a => (
                <button key={a} onClick={() => toggleAction(a)}
                  className={clsx('transition', actionFilter.includes(a) ? 'opacity-100' : 'opacity-40 hover:opacity-70')}>
                  <ActionBadge action={a} size="sm" />
                </button>
              ))}
            </div>
          </div>

          {/* Run button */}
          <div className="flex gap-3 pt-2 border-t border-[var(--border)]">
            <Button onClick={() => scan(false)} className="flex-1">
              {loading ? <><Spinner /> {progress || 'Scanning...'}</> : '🚀 SCAN & RANKING'}
            </Button>
            {data && (
              <Button onClick={saveSnapshot} variant="secondary">💾 SIMPAN</Button>
            )}
          </div>
        </div>
      </Card>

      {/* === ADVANCED FEATURES === */}
      <Card className="mb-4 border-l-4 border-[var(--accent)]">
        <div className="text-[10px] text-[var(--accent)] uppercase tracking-widest mb-3 font-bold">
          ⚡ Fitur Lanjutan
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Compare with snapshot */}
          <div>
            <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-2">
              📊 Bandingkan dengan Snapshot
            </div>
            <select
              value={compareWith || ''}
              onChange={e => {
                const id = e.target.value || null;
                setCompareWith(id);
                applyComparison(data, id);
              }}
              className="w-full bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)] px-2.5 py-2 text-xs rounded focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="">— Tanpa perbandingan —</option>
              {snapshots.slice().reverse().map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            {snapshots.length === 0 && (
              <div className="text-[10px] text-[var(--text-secondary)] mt-1.5 italic">
                Klik 💾 SIMPAN setelah scan untuk membuat snapshot
              </div>
            )}
            {changes && (
              <label className="flex items-center gap-1.5 text-[11px] mt-2 cursor-pointer">
                <input type="checkbox" checked={showOnlyChanges}
                  onChange={e => setShowOnlyChanges(e.target.checked)} />
                Tampilkan hanya yang berubah
              </label>
            )}
          </div>

          {/* Auto-alert */}
          <div>
            <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-2">
              🔔 Auto-Alert (browser notification)
            </div>
            <label className="flex items-center gap-2 cursor-pointer mb-2">
              <input type="checkbox" checked={autoAlert} onChange={e => setAutoAlert(e.target.checked)} />
              <span className="text-xs">Aktifkan notifikasi</span>
            </label>
            <div className="flex flex-wrap gap-1">
              {(['STRONG_BUY', 'BUY', 'SELL', 'STRONG_SELL'] as Action[]).map(a => (
                <button key={a} onClick={() => toggleAlertAction(a)} disabled={!autoAlert}
                  className={clsx('transition', alertActions.includes(a) && autoAlert ? 'opacity-100' : 'opacity-30')}>
                  <ActionBadge action={a} size="sm" />
                </button>
              ))}
            </div>
            <div className="text-[10px] text-[var(--text-secondary)] mt-1.5 italic">
              Notif kalau ada saham baru / upgrade ke kategori dipilih
            </div>
          </div>

          {/* Scheduled scan */}
          <div>
            <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-2">
              ⏰ Scheduled Auto-Scan
            </div>
            <select
              value={scheduleInterval}
              onChange={e => setScheduleInterval(parseInt(e.target.value))}
              className="w-full bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)] px-2.5 py-2 text-xs rounded focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="0">⏸ Mati</option>
              <option value="5">Tiap 5 menit</option>
              <option value="15">Tiap 15 menit</option>
              <option value="30">Tiap 30 menit</option>
              <option value="60">Tiap 1 jam</option>
              <option value="240">Tiap 4 jam</option>
            </select>
            {scheduleInterval > 0 && (
              <div className="text-[10px] text-[var(--accent)] mt-1.5 flex items-center gap-1">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--bull)] animate-pulse" />
                Scan berikutnya dalam {Math.floor(nextScanIn / 60)}m {nextScanIn % 60}s
              </div>
            )}
            <div className="text-[10px] text-[var(--text-secondary)] mt-1 italic">
              Hanya jalan saat tab terbuka
            </div>
          </div>
        </div>

        {/* Saved snapshots list */}
        {snapshots.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[var(--border)]">
            <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-2">
              💾 Snapshot Tersimpan ({snapshots.length}/10)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {snapshots.slice().reverse().map(s => (
                <div key={s.id} className="flex items-center gap-1 bg-[var(--bg-tertiary)] border border-[var(--border)] rounded px-2 py-1 text-[11px]">
                  <span>{s.name}</span>
                  <span className="text-[var(--text-secondary)] text-[9px]">
                    ({s.summary.strongBuy + s.summary.buy}🟢/{s.summary.hold}🟡/{s.summary.sell + s.summary.strongSell}🔴)
                  </span>
                  <button
                    onClick={() => deleteSnapshot(s.id)}
                    className="ml-1 text-[var(--text-secondary)] hover:text-[var(--bear)]"
                  >×</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Alert variant="warn">
        <span>⚠</span>
        <span>
          Auto-recommender melakukan analisis teknikal multi-timeframe.
          <strong> BUKAN saran investasi</strong> — selalu DYOR.
        </span>
      </Alert>

      {/* Empty state */}
      {!data && !loading && (
        <div className="text-center py-16 text-[var(--text-secondary)]">
          <div className="text-4xl mb-3">🎯</div>
          <div className="text-sm">Pilih pasar di atas dan klik <strong>SCAN & RANKING</strong></div>
          <div className="text-xs mt-2 opacity-60">Engine akan auto-scan + ranking dari sinyal terkuat</div>
        </div>
      )}

      {loading && !data && (
        <div className="text-center py-16">
          <Spinner />
          <div className="text-sm text-[var(--text-secondary)] mt-3">{progress || 'Menganalisis...'}</div>
          <div className="text-xs text-[var(--text-secondary)] mt-2 opacity-60">
            Estimasi: ~{estimatedSeconds < 60 ? `${estimatedSeconds} detik` : `${Math.round(estimatedSeconds / 60)} menit`}
          </div>
        </div>
      )}

      {data && (
        <>
          {/* Changes summary (kalau ada perbandingan) */}
          {changes && (
            <Card className="mb-4 border-l-4 border-[var(--accent)]">
              <div className="text-[10px] text-[var(--accent)] uppercase tracking-widest mb-3 font-bold">
                📊 Perubahan vs Snapshot
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-[var(--bg-tertiary)] rounded p-2.5">
                  <div className="text-[9px] text-[var(--text-secondary)] uppercase">🆕 Baru</div>
                  <div className="font-display font-bold text-xl text-[var(--accent)]">
                    {changes.filter(c => c.type === 'NEW').length}
                  </div>
                </div>
                <div className="bg-[var(--bg-tertiary)] rounded p-2.5">
                  <div className="text-[9px] text-[var(--text-secondary)] uppercase">⬆ Upgrade</div>
                  <div className="font-display font-bold text-xl text-[var(--bull)]">
                    {changes.filter(c => c.type === 'UPGRADE').length}
                  </div>
                </div>
                <div className="bg-[var(--bg-tertiary)] rounded p-2.5">
                  <div className="text-[9px] text-[var(--text-secondary)] uppercase">⬇ Downgrade</div>
                  <div className="font-display font-bold text-xl text-[var(--bear)]">
                    {changes.filter(c => c.type === 'DOWNGRADE').length}
                  </div>
                </div>
                <div className="bg-[var(--bg-tertiary)] rounded p-2.5">
                  <div className="text-[9px] text-[var(--text-secondary)] uppercase">═ Tetap</div>
                  <div className="font-display font-bold text-xl text-[var(--text-secondary)]">
                    {changes.filter(c => c.type === 'UNCHANGED').length}
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Summary stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
            <Card className="border-l-4 border-[var(--bull)]">
              <div className="text-[9px] text-[var(--text-secondary)] uppercase tracking-widest">🚀 Strong Buy</div>
              <div className="font-display font-bold text-2xl text-[var(--bull)]">{data.summary.strongBuy}</div>
            </Card>
            <Card className="border-l-4 border-[var(--bull)]/50">
              <div className="text-[9px] text-[var(--text-secondary)] uppercase tracking-widest">▲ Buy</div>
              <div className="font-display font-bold text-2xl text-[var(--bull)]">{data.summary.buy}</div>
            </Card>
            <Card className="border-l-4 border-[var(--warn)]/50">
              <div className="text-[9px] text-[var(--text-secondary)] uppercase tracking-widest">⏸ Hold</div>
              <div className="font-display font-bold text-2xl text-[var(--warn)]">{data.summary.hold}</div>
            </Card>
            <Card className="border-l-4 border-[var(--bear)]/50">
              <div className="text-[9px] text-[var(--text-secondary)] uppercase tracking-widest">▼ Sell</div>
              <div className="font-display font-bold text-2xl text-[var(--bear)]">{data.summary.sell}</div>
            </Card>
            <Card className="border-l-4 border-[var(--bear)]">
              <div className="text-[9px] text-[var(--text-secondary)] uppercase tracking-widest">🔻 Strong Sell</div>
              <div className="font-display font-bold text-2xl text-[var(--bear)]">{data.summary.strongSell}</div>
            </Card>
          </div>

          {/* Results table */}
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px]">
                    <th className="text-left p-3 w-8">#</th>
                    <th className="text-left p-3">Ticker</th>
                    {changes && <th className="text-left p-3">Perubahan</th>}
                    <th className="text-left p-3">Harga</th>
                    <th className="text-left p-3">Rekomendasi</th>
                    <th className="text-left p-3">Score</th>
                    <th className="text-left p-3">1H / 1D / 1W</th>
                    <th className="text-left p-3">Risk</th>
                    <th className="text-left p-3">Target / SL (1D)</th>
                    <th className="text-left p-3 max-w-[300px]">Alasan Utama</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {displayResults.length === 0 ? (
                    <tr>
                      <td colSpan={changes ? 11 : 10} className="text-center py-8 text-[var(--text-secondary)]">
                        {showOnlyChanges ? 'Tidak ada perubahan dari snapshot.' : 'Tidak ada saham yang cocok dengan filter'}
                      </td>
                    </tr>
                  ) : displayResults.map((r: PickResult, idx: number) => {
                    const dailyTf = r.timeframes.find(t => t.timeframe === '1d');
                    const target = dailyTf?.targetPrice;
                    const stop = dailyTf?.stopLoss;
                    const targetPct = target ? ((target - r.currentPrice) / r.currentPrice * 100) : null;
                    const stopPct = stop ? ((stop - r.currentPrice) / r.currentPrice * 100) : null;
                    const change = changes?.find(c => c.ticker === r.ticker);

                    return (
                      <tr key={r.ticker} className={clsx(
                        'border-t border-[var(--border)] hover:bg-[var(--bg-tertiary)]',
                        change?.type === 'NEW' && 'bg-[var(--accent)]/5',
                        change?.type === 'UPGRADE' && 'bg-[var(--bull)]/5',
                        change?.type === 'DOWNGRADE' && 'bg-[var(--bear)]/5'
                      )}>
                        <td className="p-3 text-[var(--text-secondary)]">{idx + 1}</td>
                        <td className="p-3">
                          <button className="text-[var(--accent)] font-bold hover:underline" onClick={() => onOpenTicker(r.ticker)}>
                            {r.ticker.replace('.JK', '')}
                          </button>
                          <div className="text-[9px] text-[var(--text-secondary)]">{r.currency}</div>
                        </td>
                        {changes && (
                          <td className="p-3">
                            {change ? (
                              change.type === 'NEW' ? (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--accent)]/20 text-[var(--accent)] font-bold">🆕 BARU</span>
                              ) : change.type === 'UPGRADE' ? (
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-[10px] text-[var(--bull)] font-bold">⬆ UPGRADE</span>
                                  <span className="text-[9px] text-[var(--text-secondary)]">
                                    {change.prev?.replace('_', ' ')} → {change.curr.replace('_', ' ')}
                                  </span>
                                  <span className="text-[9px] text-[var(--bull)]">
                                    {change.scoreDiff > 0 ? '+' : ''}{change.scoreDiff} pts
                                  </span>
                                </div>
                              ) : change.type === 'DOWNGRADE' ? (
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-[10px] text-[var(--bear)] font-bold">⬇ DOWNGRADE</span>
                                  <span className="text-[9px] text-[var(--text-secondary)]">
                                    {change.prev?.replace('_', ' ')} → {change.curr.replace('_', ' ')}
                                  </span>
                                  <span className="text-[9px] text-[var(--bear)]">
                                    {change.scoreDiff} pts
                                  </span>
                                </div>
                              ) : (
                                <span className="text-[10px] text-[var(--text-secondary)]">═ Tetap</span>
                              )
                            ) : <span className="text-[10px] text-[var(--text-secondary)]">—</span>}
                          </td>
                        )}
                        <td className="p-3 font-mono">{fmt.num(r.currentPrice, r.currency === 'IDR' ? 0 : 2)}</td>
                        <td className="p-3"><ActionBadge action={r.overall} size="md" /></td>
                        <td className="p-3">
                          <div className={clsx('font-display font-bold text-base',
                            r.overallScore > 0 ? 'text-[var(--bull)]' : r.overallScore < 0 ? 'text-[var(--bear)]' : 'text-[var(--warn)]'
                          )}>
                            {r.overallScore > 0 ? '+' : ''}{r.overallScore}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-col gap-0.5">
                            {r.timeframes.map((tf, i) => (
                              <MiniTimeframeBadge key={i} tf={tf.timeframe} action={tf.action} score={tf.score} />
                            ))}
                          </div>
                        </td>
                        <td className="p-3">
                          <span className={clsx('text-[10px] font-bold', RISK_CONFIG[r.riskLevel].color)}>
                            {RISK_CONFIG[r.riskLevel].label}
                          </span>
                        </td>
                        <td className="p-3 text-[10px]">
                          {target && (
                            <div className="text-[var(--bull)]">🎯 {fmt.num(target, r.currency === 'IDR' ? 0 : 2)} <span className="opacity-60">({targetPct! > 0 ? '+' : ''}{targetPct!.toFixed(1)}%)</span></div>
                          )}
                          {stop && (
                            <div className="text-[var(--bear)]">🛡 {fmt.num(stop, r.currency === 'IDR' ? 0 : 2)} <span className="opacity-60">({stopPct! > 0 ? '+' : ''}{stopPct!.toFixed(1)}%)</span></div>
                          )}
                          {!target && !stop && <span className="text-[var(--text-secondary)]">—</span>}
                        </td>
                        <td className="p-3 text-[10px] text-[var(--text-secondary)] max-w-[300px]">
                          {r.topReason || '—'}
                        </td>
                        <td className="p-3">
                          <button className="border border-[var(--border)] text-[var(--text-secondary)] px-2 py-0.5 text-[10px] rounded hover:text-[var(--text-primary)]"
                            onClick={() => onAddWatchlist(r.ticker)}>+ WL</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="mt-3 text-center text-[10px] text-[var(--text-secondary)] tracking-wider">
            ⏱ Generated: {new Date(data.generated).toLocaleString('id-ID')}
            {' • '}
            {data.successCount}/{data.totalScanned} berhasil dianalisis
            {data.failedCount > 0 && ` • ${data.failedCount} gagal`}
          </div>
        </>
      )}
    </div>
  );
}
