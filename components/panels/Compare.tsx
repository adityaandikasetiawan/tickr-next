'use client';
import { useState } from 'react';
import { api, fmt } from '@/lib/api';
import { Card, Button, Spinner, Alert, PanelTitle } from '../UI';
import { toast } from '../Toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import clsx from 'clsx';

const COLORS = ['#d4ff3a', '#4dabf7', '#ff4757', '#ffb547'];

interface CompareResult {
  ticker: string;
  symbol?: string;
  name?: string;
  currentPrice?: number;
  change?: number;
  changePercent?: number;
  volume?: number;
  marketCap?: number;
  currency?: string;
  sector?: string;
  industry?: string;
  per?: number;
  pbv?: number;
  roe?: number;
  dividendYield?: number;
  debtToEquity?: number;
  eps?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  indicators?: any;
  returns?: {
    periodReturn: number;
    return1m: number | null;
    return3m: number | null;
    return6m: number | null;
    volatility: number | null;
    maxDrawdown: number;
  };
  priceHistory?: any[];
  error?: string;
}

export default function ComparePanel({ onAddWatchlist, onOpenTicker }: {
  onAddWatchlist: (t: string) => void;
  onOpenTicker: (t: string) => void;
}) {
  const [tickers, setTickers] = useState<string[]>(['BBCA', 'BBRI', '']);
  const [period, setPeriod] = useState('6mo');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  function updateTicker(idx: number, val: string) {
    const next = [...tickers];
    next[idx] = val.toUpperCase();
    setTickers(next);
  }

  function addSlot() {
    if (tickers.length < 4) setTickers([...tickers, '']);
  }

  function removeSlot(idx: number) {
    if (tickers.length > 2) setTickers(tickers.filter((_, i) => i !== idx));
  }

  async function compare() {
    const valid = tickers.filter(t => t.trim()).map(t => t.trim().toUpperCase());
    if (valid.length < 2) {
      toast('⚠ Masukkan minimal 2 ticker');
      return;
    }
    setLoading(true);
    setData(null);
    try {
      const res = await api('/compare', {
        method: 'POST',
        body: JSON.stringify({ tickers: valid, period })
      });
      setData(res);
      toast(`✓ Bandingkan ${valid.length} saham selesai`);
    } catch (e: any) {
      toast('⚠ ' + e.message);
    }
    setLoading(false);
  }

  // Helper: cari ticker terbaik untuk metric tertentu
  function findBest(results: CompareResult[], key: string, higherIsBetter: boolean = true): string | null {
    const valid = results.filter(r => !r.error && (r as any)[key] != null);
    if (valid.length === 0) return null;
    const best = valid.reduce((a, b) => {
      const va = (a as any)[key];
      const vb = (b as any)[key];
      return higherIsBetter ? (va > vb ? a : b) : (va < vb ? a : b);
    });
    return best.ticker;
  }

  // Helper untuk highlight cell yang terbaik
  function bestClass(results: CompareResult[], ticker: string, key: string, higherIsBetter: boolean = true) {
    const best = findBest(results, key, higherIsBetter);
    return best === ticker ? 'text-[var(--bull)] font-bold' : '';
  }

  // Helper untuk nested keys (indicators, returns)
  function findBestNested(results: CompareResult[], path: string[], higherIsBetter: boolean = true): string | null {
    const valid = results.filter(r => {
      let v: any = r;
      for (const p of path) {
        if (v == null) return false;
        v = v[p];
      }
      return v != null && !r.error;
    });
    if (valid.length === 0) return null;
    const best = valid.reduce((a, b) => {
      let va: any = a, vb: any = b;
      for (const p of path) { va = va[p]; vb = vb[p]; }
      return higherIsBetter ? (va > vb ? a : b) : (va < vb ? a : b);
    });
    return best.ticker;
  }

  function bestNestedClass(results: CompareResult[], ticker: string, path: string[], higherIsBetter: boolean = true) {
    const best = findBestNested(results, path, higherIsBetter);
    return best === ticker ? 'text-[var(--bull)] font-bold' : '';
  }

  // Prepare chart data
  function prepareChartData(results: CompareResult[]) {
    if (!results || results.length === 0) return [];
    const validResults = results.filter(r => r.priceHistory && r.priceHistory.length > 0);
    if (validResults.length === 0) return [];

    // Find common dates
    const dateMap: Record<string, any> = {};
    validResults.forEach(r => {
      r.priceHistory!.forEach((p: any) => {
        const dateStr = new Date(p.date).toISOString().split('T')[0];
        if (!dateMap[dateStr]) dateMap[dateStr] = { date: dateStr };
        dateMap[dateStr][r.ticker] = p.normalized;
      });
    });
    return Object.values(dateMap).sort((a: any, b: any) => a.date.localeCompare(b.date));
  }

  const chartData = data ? prepareChartData(data.results) : [];

  return (
    <div className="animate-fade-in">
      <PanelTitle
        title="⚖️ Comparison Tool"
        subtitle="// Bandingkan 2-4 saham side-by-side: chart, fundamental, technical, returns"
      />

      {/* Input form */}
      <Card className="mb-4">
        <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-3">
          Masukkan 2-4 Ticker untuk Dibandingkan
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {tickers.map((t, i) => (
            <div key={i} className="relative">
              <label className="block text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <span
                  className="inline-block w-2 h-2 rounded-full"
                  style={{ background: COLORS[i] }}
                />
                Saham #{i + 1}
              </label>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={t}
                  onChange={e => updateTicker(i, e.target.value)}
                  placeholder={['BBCA', 'BBRI', 'AAPL', 'NVDA'][i]}
                  className="flex-1 bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)] px-2.5 py-2 text-xs rounded focus:outline-none focus:border-[var(--accent)] uppercase"
                />
                {tickers.length > 2 && (
                  <button
                    onClick={() => removeSlot(i)}
                    className="px-2 text-[var(--text-secondary)] hover:text-[var(--bear)] border border-[var(--border)] rounded"
                    title="Hapus slot"
                  >×</button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 mt-4 items-end">
          {tickers.length < 4 && (
            <Button variant="secondary" onClick={addSlot}>+ Tambah Saham</Button>
          )}
          <div>
            <label className="block text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Periode</label>
            <select
              value={period}
              onChange={e => setPeriod(e.target.value)}
              className="bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)] px-2.5 py-2 text-xs rounded focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="1mo">1 Bulan</option>
              <option value="3mo">3 Bulan</option>
              <option value="6mo">6 Bulan</option>
              <option value="1y">1 Tahun</option>
              <option value="2y">2 Tahun</option>
              <option value="5y">5 Tahun</option>
            </select>
          </div>
          <Button onClick={compare} className="flex-1 sm:flex-initial">
            {loading ? <Spinner /> : '⚖️ BANDINGKAN'}
          </Button>
        </div>

        {/* Quick presets */}
        <div className="mt-4 pt-4 border-t border-[var(--border)]">
          <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-2">⚡ Quick Compare</div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setTickers(['BBCA', 'BBRI', 'BMRI', 'BBNI'])}
              className="px-2.5 py-1 text-[11px] bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] hover:text-[var(--bg-primary)] border border-[var(--border)] rounded transition"
            >🇮🇩 Big Banks IDX</button>
            <button
              onClick={() => setTickers(['AAPL', 'MSFT', 'GOOGL', 'META'])}
              className="px-2.5 py-1 text-[11px] bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] hover:text-[var(--bg-primary)] border border-[var(--border)] rounded transition"
            >🇺🇸 FAANG</button>
            <button
              onClick={() => setTickers(['NVDA', 'AMD', 'TSM', 'INTC'])}
              className="px-2.5 py-1 text-[11px] bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] hover:text-[var(--bg-primary)] border border-[var(--border)] rounded transition"
            >💻 Chip Makers</button>
            <button
              onClick={() => setTickers(['BTC-USD', 'ETH-USD', 'SOL-USD'])}
              className="px-2.5 py-1 text-[11px] bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] hover:text-[var(--bg-primary)] border border-[var(--border)] rounded transition"
            >₿ Top Crypto</button>
            <button
              onClick={() => setTickers(['^JKSE', '^GSPC', '^N225', '^HSI'])}
              className="px-2.5 py-1 text-[11px] bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] hover:text-[var(--bg-primary)] border border-[var(--border)] rounded transition"
            >🌐 World Index</button>
          </div>
        </div>
      </Card>

      <Alert>
        <span>💡</span>
        <span>
          <strong>Cara baca</strong>: Nilai <span className="text-[var(--bull)] font-bold">hijau</span> = paling baik di antara saham yang dibandingkan untuk metric tersebut.
          Chart dinormalisasi ke 100 di titik awal supaya bisa bandingkan % growth.
        </span>
      </Alert>

      {!data && !loading && (
        <div className="text-center py-12 text-[var(--text-secondary)]">
          <div className="text-4xl mb-3">⚖️</div>
          <div className="text-sm">Masukkan 2-4 ticker lalu klik BANDINGKAN</div>
        </div>
      )}

      {loading && (
        <div className="text-center py-12"><Spinner />
          <div className="text-sm text-[var(--text-secondary)] mt-3">Mengambil data semua saham...</div>
        </div>
      )}

      {data && (
        <>
          {/* Header cards */}
          <div className={clsx(
            'grid gap-3 mb-4',
            data.results.length === 2 && 'grid-cols-1 sm:grid-cols-2',
            data.results.length === 3 && 'grid-cols-1 sm:grid-cols-3',
            data.results.length === 4 && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          )}>
            {data.results.map((r: CompareResult, i: number) => (
              <Card key={r.ticker} className="border-l-4" style={{ borderLeftColor: COLORS[i] }}>
                {r.error ? (
                  <>
                    <div className="font-bold text-[var(--text-primary)]">{r.ticker.replace('.JK', '')}</div>
                    <div className="text-[10px] text-[var(--bear)] mt-1">{r.error}</div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between mb-1.5">
                      <button
                        onClick={() => onOpenTicker(r.ticker)}
                        className="font-display font-bold text-base text-[var(--accent)] hover:underline"
                      >
                        {r.ticker.replace('.JK', '')}
                      </button>
                      <button
                        onClick={() => onAddWatchlist(r.ticker)}
                        className="text-[10px] text-[var(--text-secondary)] hover:text-[var(--accent)]"
                        title="Add to watchlist"
                      >+ WL</button>
                    </div>
                    <div className="text-[10px] text-[var(--text-secondary)] mb-2 truncate">{r.name}</div>
                    <div className="font-display font-bold text-xl">
                      {fmt.num(r.currentPrice!, r.currency === 'IDR' ? 0 : 2)}
                      <span className="text-[10px] text-[var(--text-secondary)] ml-1.5">{r.currency}</span>
                    </div>
                    <div className={clsx(
                      'text-xs font-semibold',
                      r.changePercent! >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'
                    )}>
                      {r.changePercent! >= 0 ? '▲' : '▼'} {fmt.pct(r.changePercent!)}
                    </div>
                    {r.sector && (
                      <div className="text-[9px] text-[var(--text-secondary)] mt-1 truncate">
                        {r.sector}
                      </div>
                    )}
                  </>
                )}
              </Card>
            ))}
          </div>

          {/* Normalized chart */}
          {chartData.length > 0 && (
            <Card className="mb-4">
              <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                <div className="font-display font-bold text-base">
                  📊 Performance Comparison (Normalized to 100)
                </div>
                <div className="text-[10px] text-[var(--text-secondary)]">
                  Periode: {period}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="date"
                    stroke="var(--text-secondary)"
                    style={{ fontSize: 10 }}
                    tickFormatter={(d) => {
                      const date = new Date(d);
                      return date.toLocaleDateString('id-ID', { month: 'short', day: '2-digit' });
                    }}
                    minTickGap={50}
                  />
                  <YAxis stroke="var(--text-secondary)" style={{ fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      fontSize: 11
                    }}
                    formatter={(v: any) => v?.toFixed(2)}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {data.results.filter((r: CompareResult) => !r.error).map((r: CompareResult, i: number) => (
                    <Line
                      key={r.ticker}
                      type="monotone"
                      dataKey={r.ticker}
                      stroke={COLORS[i]}
                      strokeWidth={2}
                      dot={false}
                      name={r.ticker.replace('.JK', '')}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </Card>
          )}

          {/* Comparison Table */}
          <Card>
            <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-3">
              📋 Detailed Comparison
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px]">
                    <th className="text-left p-3 sticky left-0 bg-[var(--bg-tertiary)]">Metric</th>
                    {data.results.map((r: CompareResult, i: number) => (
                      <th key={r.ticker} className="text-left p-3">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-block w-2 h-2 rounded-full" style={{ background: COLORS[i] }} />
                          {r.ticker.replace('.JK', '')}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {/* === RETURNS === */}
                  <tr className="bg-[var(--bg-tertiary)]/40">
                    <td colSpan={data.results.length + 1} className="p-2 text-[10px] uppercase tracking-widest font-bold text-[var(--accent)]">
                      📈 Performance (Returns)
                    </td>
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">Return Periode</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className={clsx('p-3', bestNestedClass(data.results, r.ticker, ['returns', 'periodReturn']))}>
                        {r.returns?.periodReturn != null ? fmt.pct(r.returns.periodReturn) : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">Return 1 Bulan</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className={clsx('p-3', bestNestedClass(data.results, r.ticker, ['returns', 'return1m']))}>
                        {r.returns?.return1m != null ? fmt.pct(r.returns.return1m) : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">Return 3 Bulan</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className={clsx('p-3', bestNestedClass(data.results, r.ticker, ['returns', 'return3m']))}>
                        {r.returns?.return3m != null ? fmt.pct(r.returns.return3m) : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">Volatilitas (annual)</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className={clsx('p-3', bestNestedClass(data.results, r.ticker, ['returns', 'volatility'], false))}>
                        {r.returns?.volatility != null ? r.returns.volatility.toFixed(2) + '%' : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">Max Drawdown</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className={clsx('p-3', bestNestedClass(data.results, r.ticker, ['returns', 'maxDrawdown'], false))}>
                        {r.returns?.maxDrawdown != null ? '-' + r.returns.maxDrawdown.toFixed(2) + '%' : '—'}
                      </td>
                    ))}
                  </tr>

                  {/* === VALUATION === */}
                  <tr className="bg-[var(--bg-tertiary)]/40">
                    <td colSpan={data.results.length + 1} className="p-2 text-[10px] uppercase tracking-widest font-bold text-[var(--accent)]">
                      💰 Valuation
                    </td>
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">PER</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className={clsx('p-3', bestClass(data.results, r.ticker, 'per', false))}>
                        {r.per != null ? r.per.toFixed(2) + 'x' : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">PBV</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className={clsx('p-3', bestClass(data.results, r.ticker, 'pbv', false))}>
                        {r.pbv != null ? r.pbv.toFixed(2) + 'x' : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">Market Cap</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className={clsx('p-3', bestClass(data.results, r.ticker, 'marketCap'))}>
                        {r.marketCap != null ? fmt.big(r.marketCap) : '—'}
                      </td>
                    ))}
                  </tr>

                  {/* === PROFITABILITY === */}
                  <tr className="bg-[var(--bg-tertiary)]/40">
                    <td colSpan={data.results.length + 1} className="p-2 text-[10px] uppercase tracking-widest font-bold text-[var(--accent)]">
                      💎 Profitability & Quality
                    </td>
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">ROE</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className={clsx('p-3', bestClass(data.results, r.ticker, 'roe'))}>
                        {r.roe != null ? r.roe.toFixed(2) + '%' : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">EPS</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className={clsx('p-3', bestClass(data.results, r.ticker, 'eps'))}>
                        {r.eps != null ? fmt.num(r.eps, 2) : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">Dividend Yield</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className={clsx('p-3', bestClass(data.results, r.ticker, 'dividendYield'))}>
                        {r.dividendYield != null ? r.dividendYield.toFixed(2) + '%' : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">DER</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className={clsx('p-3', bestClass(data.results, r.ticker, 'debtToEquity', false))}>
                        {r.debtToEquity != null ? (r.debtToEquity / 100).toFixed(2) : '—'}
                      </td>
                    ))}
                  </tr>

                  {/* === TECHNICAL === */}
                  <tr className="bg-[var(--bg-tertiary)]/40">
                    <td colSpan={data.results.length + 1} className="p-2 text-[10px] uppercase tracking-widest font-bold text-[var(--accent)]">
                      📊 Technical
                    </td>
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">RSI (14)</td>
                    {data.results.map((r: CompareResult) => {
                      const rsi = r.indicators?.rsi;
                      let cls = '';
                      if (rsi != null) {
                        if (rsi < 30) cls = 'text-[var(--bull)] font-bold';
                        else if (rsi > 70) cls = 'text-[var(--bear)] font-bold';
                      }
                      return (
                        <td key={r.ticker} className={clsx('p-3', cls)}>
                          {rsi != null ? rsi.toFixed(2) : '—'}
                          {rsi != null && (
                            <span className="text-[9px] text-[var(--text-secondary)] ml-1">
                              {rsi < 30 ? '(oversold)' : rsi > 70 ? '(overbought)' : ''}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">Sinyal</td>
                    {data.results.map((r: CompareResult) => {
                      const sig = r.indicators?.signal;
                      const cls = sig === 'BUY' ? 'text-[var(--bull)]' : sig === 'SELL' ? 'text-[var(--bear)]' : 'text-[var(--warn)]';
                      return (
                        <td key={r.ticker} className={clsx('p-3 font-bold', cls)}>
                          {sig || '—'}
                        </td>
                      );
                    })}
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">52W High</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className="p-3">
                        {r.fiftyTwoWeekHigh != null ? fmt.num(r.fiftyTwoWeekHigh, 2) : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-[var(--border)]">
                    <td className="p-3 text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-secondary)]">52W Low</td>
                    {data.results.map((r: CompareResult) => (
                      <td key={r.ticker} className="p-3">
                        {r.fiftyTwoWeekLow != null ? fmt.num(r.fiftyTwoWeekLow, 2) : '—'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <div className="mt-4 text-center text-[10px] text-[var(--text-secondary)] tracking-wider">
            ⏱ Generated: {new Date(data.generated).toLocaleString('id-ID')} • Highlighted hijau = terbaik di metric tersebut
          </div>
        </>
      )}
    </div>
  );
}
