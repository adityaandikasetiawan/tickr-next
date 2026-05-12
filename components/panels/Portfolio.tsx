'use client';
import { useEffect, useState } from 'react';
import { api, fmt } from '@/lib/api';
import { Card, StatCard, Button } from '../UI';
import { toast } from '../Toast';

interface Position { ticker: string; lot: number; avg: number; }

export default function PortfolioPanel({ portfolio, setPortfolio, onOpenTicker }: {
  portfolio: Position[]; setPortfolio: (p: Position[]) => void; onOpenTicker: (t: string) => void;
}) {
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [form, setForm] = useState({ ticker: '', lot: '', avg: '' });

  useEffect(() => { refresh(); const t = setInterval(refresh, 60_000); return () => clearInterval(t); }, [portfolio.length]);

  async function refresh() {
    if (portfolio.length === 0) return;
    try {
      const tickers = portfolio.map(p => p.ticker);
      const data: any = await api('/quotes', { method: 'POST', body: JSON.stringify({ tickers }) });
      const map: Record<string, number> = {};
      data.forEach((q: any) => { if (!q.error) map[q.symbol.replace('.JK', '')] = q.price; });
      setPrices(map);
    } catch (e: any) { console.warn(e); }
  }

  function add() {
    const t = form.ticker.trim().toUpperCase();
    const lot = parseInt(form.lot);
    const avg = parseFloat(form.avg);
    if (!t || !lot || !avg) { toast('⚠ Lengkapi semua field'); return; }
    setPortfolio([...portfolio, { ticker: t, lot, avg }]);
    setForm({ ticker: '', lot: '', avg: '' });
    toast('✓ Posisi ' + t + ' ditambahkan');
  }

  function remove(idx: number) {
    setPortfolio(portfolio.filter((_, i) => i !== idx));
  }

  let totalCost = 0, totalValue = 0;
  portfolio.forEach(p => {
    const cur = prices[p.ticker] || p.avg;
    totalCost += p.lot * 100 * p.avg;
    totalValue += p.lot * 100 * cur;
  });
  const totalPnl = totalValue - totalCost;
  const totalPct = totalCost ? (totalPnl / totalCost) * 100 : 0;
  const positions = portfolio.length;
  const risk = positions >= 5 ? 'LOW' : positions >= 3 ? 'MED' : 'HIGH';
  const riskColor = positions >= 5 ? 'text-[var(--bull)]' : positions >= 3 ? 'text-[var(--warn)]' : 'text-[var(--bear)]';

  const inputCls = "w-full bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)] px-2.5 py-2 text-xs rounded focus:outline-none focus:border-[var(--accent)]";

  return (
    <div className="animate-fade-in">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Modal" value={'Rp ' + fmt.num(totalCost)} />
        <StatCard label="Nilai Sekarang" value={'Rp ' + fmt.num(totalValue)} />
        <StatCard
          label="Profit/Loss"
          value={(totalPnl >= 0 ? '+' : '') + 'Rp ' + fmt.num(totalPnl)}
          valueClass={totalPnl >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'}
          change={totalPct.toFixed(2) + '%'}
          changeClass={totalPnl >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'}
        />
        <StatCard
          label="Risk"
          value={risk}
          valueClass={riskColor}
          change={positions >= 5 ? 'Diversifikasi baik' : positions >= 3 ? 'Tambah variasi' : 'Konsentrasi tinggi'}
        />
      </div>

      <Card className="mb-4 border-dashed">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Ticker</label>
            <input value={form.ticker} onChange={e => setForm({ ...form, ticker: e.target.value })} placeholder="BBCA" className={inputCls + ' uppercase'} />
          </div>
          <div>
            <label className="block text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Lot</label>
            <input type="number" value={form.lot} onChange={e => setForm({ ...form, lot: e.target.value })} placeholder="10" className={inputCls} />
          </div>
          <div>
            <label className="block text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Avg Price</label>
            <input type="number" value={form.avg} onChange={e => setForm({ ...form, avg: e.target.value })} placeholder="9000" className={inputCls} />
          </div>
          <div className="flex items-end"><Button onClick={add} className="w-full">+ ADD</Button></div>
        </div>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px]">
                <th className="text-left p-3">Ticker</th>
                <th className="text-left p-3">Lot</th>
                <th className="text-left p-3">Avg</th>
                <th className="text-left p-3">Current</th>
                <th className="text-left p-3">Modal</th>
                <th className="text-left p-3">Nilai</th>
                <th className="text-left p-3">P/L</th>
                <th className="text-left p-3">%</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {portfolio.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-8 text-[var(--text-secondary)]">Portfolio kosong.</td></tr>
              ) : portfolio.map((p, idx) => {
                const cur = prices[p.ticker] || p.avg;
                const cost = p.lot * 100 * p.avg;
                const value = p.lot * 100 * cur;
                const pnl = value - cost;
                const pct = (pnl / cost) * 100;
                return (
                  <tr key={idx} className="border-t border-[var(--border)] hover:bg-[var(--bg-tertiary)]">
                    <td className="p-3">
                      <button className="text-[var(--accent)] font-bold hover:underline" onClick={() => onOpenTicker(p.ticker)}>
                        {p.ticker}
                      </button>
                    </td>
                    <td className="p-3">{p.lot}</td>
                    <td className="p-3">{fmt.num(p.avg)}</td>
                    <td className="p-3">{fmt.num(cur)}</td>
                    <td className="p-3">{fmt.num(cost)}</td>
                    <td className="p-3">{fmt.num(value)}</td>
                    <td className={`p-3 ${pnl >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'}`}>
                      {pnl >= 0 ? '+' : ''}{fmt.num(pnl)}
                    </td>
                    <td className={`p-3 ${pnl >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'}`}>{pct.toFixed(2)}%</td>
                    <td className="p-3"><button className="text-[var(--text-secondary)] hover:text-[var(--bear)]" onClick={() => remove(idx)}>✕</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
