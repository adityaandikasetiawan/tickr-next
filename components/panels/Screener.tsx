'use client';
import { useState } from 'react';
import { api, fmt } from '@/lib/api';
import { Card, Button, Spinner, Alert, Badge } from '../UI';
import { toast } from '../Toast';
import { MARKETS } from '@/lib/markets';
import clsx from 'clsx';

export default function ScreenerPanel({ onAddWatchlist, onOpenTicker }: {
  onAddWatchlist: (t: string) => void;
  onOpenTicker: (t: string) => void;
}) {
  const [marketId, setMarketId] = useState('idx');
  const [filters, setFilters] = useState({ maxPer: '', minRoe: '', minDivYield: '', signal: '' });
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const market = MARKETS[marketId];

  async function run() {
    setLoading(true);
    setResults([]);
    try {
      const f: any = {};
      if (filters.maxPer) f.maxPer = parseFloat(filters.maxPer);
      if (filters.minRoe) f.minRoe = parseFloat(filters.minRoe);
      if (filters.minDivYield) f.minDivYield = parseFloat(filters.minDivYield);
      if (filters.signal) f.signal = filters.signal;

      const data: any = await api('/screener', {
        method: 'POST',
        body: JSON.stringify({ tickers: market.tickers, filters: f })
      });
      setResults(data.results);
      toast(`✓ ${data.count} saham lolos filter`);
    } catch (e: any) {
      toast('⚠ ' + e.message);
    }
    setLoading(false);
  }

  const FilterInput = ({ label, value, onChange, placeholder, type = 'number' }: any) => (
    <div>
      <label className="block text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)] px-2.5 py-2 text-xs rounded focus:outline-none focus:border-[var(--accent)]"
      />
    </div>
  );

  return (
    <div className="animate-fade-in">
      {/* Market Selector */}
      <div className="mb-4">
        <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-2">Pilih Pasar</div>
        <div className="flex flex-wrap gap-2">
          {Object.values(MARKETS).map(m => (
            <button
              key={m.id}
              onClick={() => setMarketId(m.id)}
              className={clsx(
                'px-3 py-2 rounded text-xs font-semibold transition flex items-center gap-1.5 border',
                marketId === m.id
                  ? 'bg-[var(--accent)] text-[var(--bg-primary)] border-[var(--accent)]'
                  : 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] border-[var(--border)] hover:border-[var(--text-secondary)]'
              )}
            >
              <span className="text-base leading-none">{m.flag}</span>
              <span>{m.label}</span>
              <span className="opacity-60 text-[10px]">({m.tickers.length})</span>
            </button>
          ))}
        </div>
      </div>

      <Alert>
        <span>⚠</span>
        <span>
          Screener akan memproses <strong>{market.tickers.length} saham di {market.label}</strong> ({market.description}).
          Pertama kali ~10-30 detik. Hasil di-cache 1 jam.
        </span>
      </Alert>

      <Card className="mb-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <FilterInput label="PER Maks" value={filters.maxPer} onChange={(v: string) => setFilters({ ...filters, maxPer: v })} placeholder="20" />
          <FilterInput label="ROE Min (%)" value={filters.minRoe} onChange={(v: string) => setFilters({ ...filters, minRoe: v })} placeholder="15" />
          <FilterInput label="Div Yield Min (%)" value={filters.minDivYield} onChange={(v: string) => setFilters({ ...filters, minDivYield: v })} placeholder="2" />
          <div>
            <label className="block text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Sinyal</label>
            <select
              value={filters.signal}
              onChange={e => setFilters({ ...filters, signal: e.target.value })}
              className="w-full bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)] px-2.5 py-2 text-xs rounded focus:outline-none focus:border-[var(--accent)]"
            >
              <option value="">Semua</option>
              <option value="BUY">BUY</option>
              <option value="HOLD">HOLD</option>
              <option value="SELL">SELL</option>
            </select>
          </div>
          <div className="flex items-end">
            <Button onClick={run} className="w-full">{loading ? <Spinner /> : '▶ SCAN'}</Button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px]">
                <th className="text-left p-3">Ticker</th>
                <th className="text-left p-3">Nama</th>
                <th className="text-left p-3">Sektor</th>
                <th className="text-left p-3">Harga</th>
                <th className="text-left p-3">Change</th>
                <th className="text-left p-3">PER</th>
                <th className="text-left p-3">PBV</th>
                <th className="text-left p-3">ROE</th>
                <th className="text-left p-3">Div%</th>
                <th className="text-left p-3">Sinyal</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={11} className="text-center py-8"><Spinner /> Scanning {market.label}...</td></tr>
              ) : results.length === 0 ? (
                <tr><td colSpan={11} className="text-center py-8 text-[var(--text-secondary)]">Pilih pasar dan klik SCAN untuk mulai screening...</td></tr>
              ) : results.map((r: any) => (
                <tr key={r.ticker} className="border-t border-[var(--border)] hover:bg-[var(--bg-tertiary)]">
                  <td className="p-3">
                    <button className="text-[var(--accent)] font-bold hover:underline" onClick={() => onOpenTicker(r.ticker)}>
                      {r.ticker}
                    </button>
                  </td>
                  <td className="p-3 text-[11px]">{r.name || '—'}</td>
                  <td className="p-3 text-[11px] text-[var(--text-secondary)]">{r.sector || '—'}</td>
                  <td className="p-3">{fmt.num(r.price, 2)}</td>
                  <td className={clsx('p-3', r.changePercent >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]')}>
                    {fmt.pct(r.changePercent)}
                  </td>
                  <td className="p-3">{r.per ? r.per.toFixed(1) : '—'}</td>
                  <td className="p-3">{r.pbv ? r.pbv.toFixed(2) : '—'}</td>
                  <td className={clsx('p-3', r.roe > 15 && 'text-[var(--bull)]')}>{r.roe ? r.roe.toFixed(1) + '%' : '—'}</td>
                  <td className="p-3">{r.dividendYield ? r.dividendYield.toFixed(2) + '%' : '—'}</td>
                  <td className="p-3">{r.signal && <Badge variant={r.signal.toLowerCase() as any}>{r.signal}</Badge>}</td>
                  <td className="p-3">
                    <button
                      className="border border-[var(--border)] text-[var(--text-secondary)] px-2 py-0.5 text-[10px] rounded hover:text-[var(--text-primary)]"
                      onClick={() => onAddWatchlist(r.ticker)}
                    >
                      + WL
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
