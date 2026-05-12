'use client';
import { useState } from 'react';
import { api, fmt } from '@/lib/api';
import { Card, StatCard, Button, Input, Spinner, Alert, PanelTitle } from '../UI';
import { toast } from '../Toast';
import { POPULAR_TICKERS } from '@/lib/markets';
import clsx from 'clsx';

type Action = 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL';

interface TimeframeRec {
  timeframe: '1h' | '1d' | '1w';
  action: Action;
  score: number;
  confidence: number;
  targetPrice: number | null;
  stopLoss: number | null;
  reasons: string[];
  signals: {
    trend: number;
    momentum: number;
    volatility: number;
    volume: number;
    support: number;
  };
}

interface RecData {
  ticker: string;
  currentPrice: number;
  generated: string;
  overall: Action;
  overallScore: number;
  timeframes: TimeframeRec[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  notes: string[];
  quote: any;
  dataAvailability: { hourly: boolean; daily: number; weekly: boolean };
}

const TIMEFRAME_LABELS: Record<string, { label: string; desc: string; icon: string }> = {
  '1h': { label: '1 JAM', desc: 'Scalping / day trade', icon: '⚡' },
  '1d': { label: '1 HARI', desc: 'Swing trade', icon: '📅' },
  '1w': { label: '1 MINGGU', desc: 'Position trade', icon: '📊' }
};

const ACTION_CONFIG: Record<Action, { label: string; color: string; bg: string; border: string; icon: string }> = {
  STRONG_BUY: { label: 'STRONG BUY', color: 'text-[var(--bull)]', bg: 'bg-[var(--bull)]/20', border: 'border-[var(--bull)]', icon: '🚀' },
  BUY: { label: 'BUY', color: 'text-[var(--bull)]', bg: 'bg-[var(--bull)]/10', border: 'border-[var(--bull)]/50', icon: '▲' },
  HOLD: { label: 'HOLD', color: 'text-[var(--warn)]', bg: 'bg-[var(--warn)]/10', border: 'border-[var(--warn)]/50', icon: '⏸' },
  SELL: { label: 'SELL', color: 'text-[var(--bear)]', bg: 'bg-[var(--bear)]/10', border: 'border-[var(--bear)]/50', icon: '▼' },
  STRONG_SELL: { label: 'STRONG SELL', color: 'text-[var(--bear)]', bg: 'bg-[var(--bear)]/20', border: 'border-[var(--bear)]', icon: '🔻' }
};

const RISK_CONFIG = {
  LOW: { color: 'text-[var(--bull)]', label: 'LOW' },
  MEDIUM: { color: 'text-[var(--warn)]', label: 'MEDIUM' },
  HIGH: { color: 'text-[var(--bear)]', label: 'HIGH' }
};

const SIGNAL_LABELS = {
  trend: 'Tren (MA)',
  momentum: 'Momentum (RSI/MACD)',
  volatility: 'Volatilitas (BB)',
  volume: 'Volume',
  support: 'Support/Resistance'
};

function ActionBadge({ action, size = 'md' }: { action: Action; size?: 'sm' | 'md' | 'lg' }) {
  const cfg = ACTION_CONFIG[action];
  const sizes = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-3 py-1 text-xs',
    lg: 'px-5 py-2 text-base'
  };
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded font-bold tracking-wider border', cfg.bg, cfg.color, cfg.border, sizes[size])}>
      <span>{cfg.icon}</span>
      {cfg.label}
    </span>
  );
}

function ScoreBar({ score }: { score: number }) {
  const pct = (score + 100) / 2; // -100..100 -> 0..100
  const colorClass = score >= 20 ? 'bg-[var(--bull)]' : score <= -20 ? 'bg-[var(--bear)]' : 'bg-[var(--warn)]';
  return (
    <div className="relative w-full h-2 bg-[var(--bg-tertiary)] rounded-full overflow-hidden">
      <div
        className={clsx('absolute top-0 h-full transition-all', colorClass)}
        style={{
          left: score >= 0 ? '50%' : `${pct}%`,
          width: `${Math.abs(score) / 2}%`
        }}
      />
      <div className="absolute top-0 left-1/2 w-px h-full bg-[var(--text-secondary)]/40" />
    </div>
  );
}

function SignalBar({ value, label }: { value: number; label: string }) {
  const pct = ((value + 1) / 2) * 100;
  const colorClass = value > 0.1 ? 'bg-[var(--bull)]' : value < -0.1 ? 'bg-[var(--bear)]' : 'bg-[var(--text-secondary)]';
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <div className="w-32 text-[var(--text-secondary)] truncate">{label}</div>
      <div className="flex-1 h-1.5 bg-[var(--bg-tertiary)] rounded-full overflow-hidden relative">
        <div
          className={clsx('absolute top-0 h-full transition-all', colorClass)}
          style={{
            left: value >= 0 ? '50%' : `${pct}%`,
            width: `${Math.abs(value) * 50}%`
          }}
        />
        <div className="absolute top-0 left-1/2 w-px h-full bg-[var(--text-secondary)]/30" />
      </div>
      <div className={clsx('w-10 text-right tabular-nums', value > 0.1 ? 'text-[var(--bull)]' : value < -0.1 ? 'text-[var(--bear)]' : 'text-[var(--text-secondary)]')}>
        {value > 0 ? '+' : ''}{value.toFixed(2)}
      </div>
    </div>
  );
}

function TimeframeCard({ rec, currentPrice }: { rec: TimeframeRec; currentPrice: number }) {
  const meta = TIMEFRAME_LABELS[rec.timeframe];
  const action = ACTION_CONFIG[rec.action];

  return (
    <Card className={clsx('border-l-4', action.border)}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">{meta.icon}</span>
            <span className="font-display font-bold text-lg tracking-tight">{meta.label}</span>
          </div>
          <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest">{meta.desc}</div>
        </div>
        <ActionBadge action={rec.action} size="md" />
      </div>

      {/* Score & confidence */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <div className="text-[10px] text-[var(--text-secondary)] uppercase mb-1">Score</div>
          <div className="font-display font-bold text-xl mb-1.5">
            <span className={action.color}>{rec.score > 0 ? '+' : ''}{rec.score}</span>
            <span className="text-[var(--text-secondary)] text-xs ml-1">/100</span>
          </div>
          <ScoreBar score={rec.score} />
        </div>
        <div>
          <div className="text-[10px] text-[var(--text-secondary)] uppercase mb-1">Confidence</div>
          <div className="font-display font-bold text-xl mb-1.5">
            {rec.confidence}<span className="text-[var(--text-secondary)] text-xs">%</span>
          </div>
          <div className="w-full h-2 bg-[var(--bg-tertiary)] rounded-full overflow-hidden">
            <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${rec.confidence}%` }} />
          </div>
        </div>
      </div>

      {/* Target & SL */}
      {(rec.targetPrice || rec.stopLoss) && (
        <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
          {rec.targetPrice && (
            <div className="bg-[var(--bg-tertiary)] rounded px-2.5 py-2">
              <div className="text-[9px] text-[var(--text-secondary)] uppercase tracking-wider">🎯 Target</div>
              <div className="font-display font-bold text-[var(--bull)]">{fmt.num(rec.targetPrice)}</div>
              <div className="text-[10px] text-[var(--text-secondary)]">
                {((rec.targetPrice - currentPrice) / currentPrice * 100).toFixed(2)}%
              </div>
            </div>
          )}
          {rec.stopLoss && (
            <div className="bg-[var(--bg-tertiary)] rounded px-2.5 py-2">
              <div className="text-[9px] text-[var(--text-secondary)] uppercase tracking-wider">🛡 Stop Loss</div>
              <div className="font-display font-bold text-[var(--bear)]">{fmt.num(rec.stopLoss)}</div>
              <div className="text-[10px] text-[var(--text-secondary)]">
                {((rec.stopLoss - currentPrice) / currentPrice * 100).toFixed(2)}%
              </div>
            </div>
          )}
        </div>
      )}

      {/* Signal breakdown */}
      <div className="space-y-1.5 mb-3 pb-3 border-b border-[var(--border)]">
        <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-2">Signal Breakdown</div>
        {Object.entries(rec.signals).map(([key, value]) => (
          <SignalBar key={key} value={value} label={SIGNAL_LABELS[key as keyof typeof SIGNAL_LABELS]} />
        ))}
      </div>

      {/* Reasons */}
      {rec.reasons.length > 0 && (
        <div>
          <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-2">Alasan Utama</div>
          <ul className="space-y-1.5">
            {rec.reasons.map((r, i) => (
              <li key={i} className="text-[11px] text-[var(--text-primary)] flex gap-2">
                <span className="text-[var(--accent)] flex-shrink-0">▸</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

export default function RecommendationPanel({ onAddWatchlist }: { onAddWatchlist: (t: string) => void }) {
  const [ticker, setTicker] = useState('BBCA');
  const [data, setData] = useState<RecData | null>(null);
  const [loading, setLoading] = useState(false);

  async function load(overrideTicker?: string) {
    const t = (overrideTicker || ticker).trim().toUpperCase() || 'BBCA';
    if (overrideTicker) setTicker(t);
    setLoading(true);
    try {
      const res = await api(`/recommend/${t}`);
      setData(res);
      toast(`✓ Analisis ${t} selesai`);
    } catch (e: any) {
      toast('⚠ ' + e.message);
      setData(null);
    }
    setLoading(false);
  }

  return (
    <div className="animate-fade-in">
      <PanelTitle
        title="AI Recommendation Engine"
        subtitle="// Analisis multi-timeframe (1 jam / 1 hari / 1 minggu) dengan scoring otomatis"
      />

      <div className="flex gap-3 mb-4 flex-wrap">
        <Input value={ticker} onChange={setTicker} placeholder="BBCA, AAPL, TSM, 0700.HK, BTC-USD" />
        <Button onClick={() => load()}>{loading ? <Spinner /> : '▶ ANALISIS'}</Button>
        <Button variant="secondary" onClick={() => onAddWatchlist(ticker)}>+ WATCHLIST</Button>
      </div>

      {/* Quick Pick by Market */}
      <Card className="mb-4">
        <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-2">⚡ Quick Pick</div>
        <div className="space-y-2">
          {[
            { label: '🇮🇩 IDX', tickers: POPULAR_TICKERS.idx },
            { label: '🇺🇸 US', tickers: POPULAR_TICKERS.us },
            { label: '🌏 Asia', tickers: POPULAR_TICKERS.asia },
            { label: '₿ Crypto', tickers: POPULAR_TICKERS.crypto }
          ].map(group => (
            <div key={group.label} className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider w-16">{group.label}</span>
              {group.tickers.map(t => (
                <button
                  key={t}
                  onClick={() => load(t)}
                  className="px-2.5 py-1 text-[11px] bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] hover:text-[var(--bg-primary)] border border-[var(--border)] rounded transition font-mono"
                >
                  {t}
                </button>
              ))}
            </div>
          ))}
        </div>
      </Card>

      <Alert variant="warn">
        <span>⚠</span>
        <span>
          Rekomendasi berbasis analisis teknikal multi-timeframe. <strong>BUKAN saran investasi</strong>.
          Selalu gunakan position sizing & risk management. Confidence rendah = sinyal kurang jelas, tunggu konfirmasi.
        </span>
      </Alert>

      {!data && !loading && (
        <div className="text-center py-16 text-[var(--text-secondary)]">
          <div className="text-4xl mb-3">🎯</div>
          <div className="text-sm">Masukkan ticker dan klik ANALISIS untuk mendapatkan rekomendasi</div>
          <div className="text-xs mt-2 opacity-60">Engine akan menganalisis trend, momentum, volatilitas, volume, dan support/resistance</div>
        </div>
      )}

      {loading && (
        <div className="text-center py-16">
          <Spinner />
          <div className="text-sm text-[var(--text-secondary)] mt-3">Menganalisis data multi-timeframe...</div>
        </div>
      )}

      {data && (
        <>
          {/* HEADER: Overall recommendation */}
          <Card className={clsx('mb-6 border-l-4', ACTION_CONFIG[data.overall].border)}>
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="font-display font-bold text-2xl tracking-tight">{data.ticker.replace('.JK', '')}</h2>
                  <span className="text-sm text-[var(--text-secondary)]">{data.quote.shortName}</span>
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="font-display font-bold text-3xl">
                    {fmt.num(data.currentPrice, data.quote.currency === 'IDR' ? 0 : 2)}
                  </span>
                  <span className={clsx(
                    'text-sm font-semibold',
                    data.quote.changePercent >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'
                  )}>
                    {data.quote.changePercent >= 0 ? '▲' : '▼'} {fmt.pct(data.quote.changePercent)}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-2">
                  Rekomendasi Keseluruhan
                </div>
                <ActionBadge action={data.overall} size="lg" />
                <div className="mt-3 text-xs text-[var(--text-secondary)]">
                  Score: <span className={ACTION_CONFIG[data.overall].color}>
                    <strong>{data.overallScore > 0 ? '+' : ''}{data.overallScore}</strong>
                  </span>
                  {' • '}
                  Risk: <span className={RISK_CONFIG[data.riskLevel].color}>
                    <strong>{RISK_CONFIG[data.riskLevel].label}</strong>
                  </span>
                </div>
              </div>
            </div>

            {data.notes.length > 0 && (
              <div className="mt-4 pt-4 border-t border-[var(--border)] space-y-1.5">
                {data.notes.map((note, i) => (
                  <div key={i} className="text-xs text-[var(--text-primary)]">{note}</div>
                ))}
              </div>
            )}
          </Card>

          {/* Data availability info */}
          {(!data.dataAvailability.hourly || !data.dataAvailability.weekly) && (
            <Alert variant="info">
              <span>ℹ</span>
              <span>
                Data tersedia: Daily ✓ ({data.dataAvailability.daily} hari)
                {' • '}Hourly {data.dataAvailability.hourly ? '✓' : '✗ (akan di-fallback)'}
                {' • '}Weekly {data.dataAvailability.weekly ? '✓' : '✗ (di-aggregate dari daily)'}
              </span>
            </Alert>
          )}

          {/* Timeframes grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.timeframes.map((tf) => (
              <TimeframeCard key={tf.timeframe} rec={tf} currentPrice={data.currentPrice} />
            ))}
          </div>

          {/* Footer info */}
          <div className="mt-6 text-center text-[10px] text-[var(--text-secondary)] tracking-wider">
            ⏱ Generated: {new Date(data.generated).toLocaleString('id-ID')}
            {' • '}
            Engine: 5-faktor weighted scoring (Trend 30% / Momentum 25% / Volatilitas 15% / Volume 15% / S&R 15%)
          </div>
        </>
      )}
    </div>
  );
}
