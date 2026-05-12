'use client';
import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { api, fmt } from '@/lib/api';
import { StatCard, Card, Alert, Button, Badge } from '../UI';
import { toast } from '../Toast';
import clsx from 'clsx';

export default function DashboardPanel({ onAddWatchlist, onOpenTicker }: {
  onAddWatchlist: (t: string) => void;
  onOpenTicker: (t: string) => void;
}) {
  const [ihsg, setIhsg] = useState<any>(null);
  const [topStocks, setTopStocks] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [chartPeriod, setChartPeriod] = useState('3mo');
  const [loadingChart, setLoadingChart] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const i = await api('/quote/^JKSE');
        setIhsg(i);
      } catch (e: any) { console.warn(e); }
    })();
    loadTop();
  }, []);

  useEffect(() => { loadChart(chartPeriod); }, [chartPeriod]);

  async function loadChart(period: string) {
    setLoadingChart(true);
    try {
      const h: any = await api(`/historical/^JKSE?period=${period}`);
      setChartData(h.data.map((d: any) => ({
        date: new Date(d.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
        close: d.close
      })));
    } catch (e: any) { toast('⚠ ' + e.message); }
    setLoadingChart(false);
  }

  async function loadTop() {
    try {
      const tickers = ['BBCA', 'BBRI', 'BMRI', 'TLKM', 'ASII', 'UNVR', 'GOTO', 'ADRO'];
      const data: any = await api('/quotes', { method: 'POST', body: JSON.stringify({ tickers }) });
      setTopStocks(data.filter((d: any) => !d.error));
    } catch (e: any) { console.warn(e); }
  }

  return (
    <div className="animate-fade-in">
      <Alert variant="success">
        ✓ Backend Next.js aktif. Multi-provider fallback: <code className="bg-black/30 px-1 rounded mx-1">Yahoo</code> →
        <code className="bg-black/30 px-1 rounded mx-1">Finnhub</code> →
        <code className="bg-black/30 px-1 rounded mx-1">Alpha Vantage</code>. Data otomatis di-cache 60s.
      </Alert>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <StatCard
          label="IHSG"
          value={ihsg ? fmt.num(ihsg.price, 2) : '...'}
          change={ihsg && `${ihsg.changePercent >= 0 ? '▲' : '▼'} ${fmt.pct(ihsg?.changePercent)}`}
          changeClass={ihsg?.changePercent >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'}
        />
        {topStocks.slice(0, 3).map(s => (
          <StatCard
            key={s.symbol}
            label={s.symbol.replace('.JK', '')}
            value={fmt.num(s.price)}
            change={fmt.pct(s.changePercent)}
            changeClass={s.changePercent >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'}
          />
        ))}
      </div>

      <Card className="mb-4">
        <div className="flex justify-between items-center flex-wrap gap-2 mb-4">
          <h3 className="font-display font-bold">IHSG Chart</h3>
          <div className="flex gap-1">
            {['1mo', '3mo', '6mo', '1y'].map(p => (
              <button
                key={p}
                onClick={() => setChartPeriod(p)}
                className={clsx(
                  'px-2.5 py-1 text-[10px] rounded border transition',
                  chartPeriod === p
                    ? 'bg-[var(--accent)] text-[var(--bg-primary)] border-[var(--accent)]'
                    : 'border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {p.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="h-[300px]">
          {loadingChart ? (
            <div className="flex items-center justify-center h-full text-[var(--text-secondary)] text-xs">Loading...</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#d4ff3a" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#d4ff3a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1a2128" strokeDasharray="3 3" />
                <XAxis dataKey="date" stroke="#8a96a3" fontSize={10} />
                <YAxis stroke="#8a96a3" fontSize={10} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ background: '#11161a', border: '1px solid #232b33', fontSize: 11 }}
                  labelStyle={{ color: '#8a96a3' }}
                />
                <Area type="monotone" dataKey="close" stroke="#d4ff3a" strokeWidth={2} fill="url(#g1)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card>
        <h3 className="font-display font-bold mb-4">Top Saham IDX</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px]">
                <th className="text-left p-3">Ticker</th>
                <th className="text-left p-3">Nama</th>
                <th className="text-left p-3">Harga</th>
                <th className="text-left p-3">Change</th>
                <th className="text-left p-3">Vol</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {topStocks.map(s => (
                <tr key={s.symbol} className="border-t border-[var(--border)] hover:bg-[var(--bg-tertiary)]">
                  <td className="p-3">
                    <button className="text-[var(--accent)] font-bold hover:underline" onClick={() => onOpenTicker(s.symbol.replace('.JK', ''))}>
                      {s.symbol.replace('.JK', '')}
                    </button>
                  </td>
                  <td className="p-3 text-[11px]">{s.shortName || '—'}</td>
                  <td className="p-3">{fmt.num(s.price)}</td>
                  <td className={clsx('p-3', s.changePercent >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]')}>
                    {fmt.pct(s.changePercent)}
                  </td>
                  <td className="p-3">{fmt.big(s.volume)}</td>
                  <td className="p-3">
                    <button
                      className="border border-[var(--border)] text-[var(--text-secondary)] px-2 py-0.5 text-[10px] rounded hover:text-[var(--text-primary)]"
                      onClick={() => onAddWatchlist(s.symbol.replace('.JK', ''))}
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
