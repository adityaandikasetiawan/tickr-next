'use client';
import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { api, fmt } from '@/lib/api';
import { Card, StatCard, Button, Spinner, Badge } from '../UI';
import { toast } from '../Toast';

export default function BacktestPanel() {
  const [params, setParams] = useState({
    ticker: 'BBCA',
    strategy: 'ma_cross',
    capital: 10_000_000,
    period: '1y',
    stopLoss: 5,
    takeProfit: 10
  });
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    try {
      const data = await api('/backtest', { method: 'POST', body: JSON.stringify(params) });
      setResult(data);
      toast('✓ Backtest selesai: ' + (data as any).returnPct + '%');
    } catch (e: any) {
      toast('⚠ ' + e.message);
    }
    setLoading(false);
  }

  const Field = ({ label, children }: any) => (
    <div>
      <label className="block text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">{label}</label>
      {children}
    </div>
  );
  const inputCls = "w-full bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)] px-2.5 py-2 text-xs rounded focus:outline-none focus:border-[var(--accent)]";

  const equityChart = result?.equity ? result.equity.map((e: any) => ({
    date: new Date(e.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
    value: e.value
  })) : [];

  return (
    <div className="animate-fade-in">
      <Card className="mb-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
          <Field label="Strategi">
            <select value={params.strategy} onChange={e => setParams({ ...params, strategy: e.target.value })} className={inputCls}>
              <option value="ma_cross">MA Cross</option>
              <option value="rsi">RSI</option>
              <option value="breakout">20D Breakout</option>
            </select>
          </Field>
          <Field label="Ticker">
            <input value={params.ticker} onChange={e => setParams({ ...params, ticker: e.target.value })} className={inputCls + ' uppercase'} />
          </Field>
          <Field label="Modal (Rp)">
            <input type="number" value={params.capital} onChange={e => setParams({ ...params, capital: parseFloat(e.target.value) })} className={inputCls} />
          </Field>
          <Field label="Periode">
            <select value={params.period} onChange={e => setParams({ ...params, period: e.target.value })} className={inputCls}>
              <option value="6mo">6 Bulan</option>
              <option value="1y">1 Tahun</option>
              <option value="2y">2 Tahun</option>
              <option value="5y">5 Tahun</option>
            </select>
          </Field>
          <Field label="Stop Loss %">
            <input type="number" value={params.stopLoss} onChange={e => setParams({ ...params, stopLoss: parseFloat(e.target.value) })} className={inputCls} />
          </Field>
          <Field label="Take Profit %">
            <input type="number" value={params.takeProfit} onChange={e => setParams({ ...params, takeProfit: parseFloat(e.target.value) })} className={inputCls} />
          </Field>
          <div className="flex items-end"><Button onClick={run} className="w-full">{loading ? <Spinner /> : '▶ RUN'}</Button></div>
        </div>
      </Card>

      {result && !result.error && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <StatCard
              label="Final Capital"
              value={'Rp ' + fmt.num(result.finalCapital)}
              change={(result.returnPct >= 0 ? '▲ +' : '▼ ') + result.returnPct + '%'}
              changeClass={result.returnPct >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'}
            />
            <StatCard
              label="vs Buy & Hold"
              value={(result.returnPct - result.buyHoldReturn >= 0 ? '+' : '') + (result.returnPct - result.buyHoldReturn).toFixed(2) + '%'}
              valueClass={result.returnPct - result.buyHoldReturn >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'}
              change={`B&H: ${result.buyHoldReturn >= 0 ? '+' : ''}${result.buyHoldReturn}%`}
            />
            <StatCard
              label="Win Rate"
              value={result.winRate + '%'}
              change={`${result.wins} win / ${result.losses} loss / ${result.totalTrades} trades`}
            />
            <StatCard label="Max Drawdown" value={'-' + result.maxDrawdown + '%'} valueClass="text-[var(--bear)]" change="Penurunan terdalam" />
          </div>

          <Card className="mb-4">
            <h3 className="font-display font-bold mb-4">Equity Curve (Real Data)</h3>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={equityChart}>
                  <defs>
                    <linearGradient id="bt-g" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d4ff3a" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#d4ff3a" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1a2128" strokeDasharray="3 3" />
                  <XAxis dataKey="date" stroke="#8a96a3" fontSize={10} />
                  <YAxis stroke="#8a96a3" fontSize={10} tickFormatter={v => 'Rp ' + (v / 1e6).toFixed(0) + 'M'} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ background: '#11161a', border: '1px solid #232b33', fontSize: 11 }} formatter={(v: any) => 'Rp ' + fmt.num(v)} />
                  <Area type="monotone" dataKey="value" stroke="#d4ff3a" strokeWidth={2} fill="url(#bt-g)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <h3 className="font-display font-bold mb-4">Trade History</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px]">
                    <th className="text-left p-3">#</th>
                    <th className="text-left p-3">Aksi</th>
                    <th className="text-left p-3">Tanggal</th>
                    <th className="text-left p-3">Harga</th>
                    <th className="text-left p-3">P/L</th>
                  </tr>
                </thead>
                <tbody>
                  {result.trades.map((t: any, i: number) => (
                    <tr key={i} className="border-t border-[var(--border)]">
                      <td className="p-3">{i + 1}</td>
                      <td className="p-3"><Badge variant={t.action === 'BUY' ? 'buy' : 'sell'}>{t.action}</Badge></td>
                      <td className="p-3">{new Date(t.date).toLocaleDateString('id-ID')}</td>
                      <td className="p-3">{fmt.num(t.price, 2)}</td>
                      <td className={`p-3 ${t.pl > 0 ? 'text-[var(--bull)]' : t.pl < 0 ? 'text-[var(--bear)]' : ''}`}>
                        {t.pl ? (t.pl > 0 ? '+' : '') + fmt.num(Math.round(t.pl)) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
