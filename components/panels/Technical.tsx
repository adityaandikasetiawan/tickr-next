'use client';
import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { api, fmt } from '@/lib/api';
import { Card, StatCard, Badge, Button, Input, Spinner, Alert } from '../UI';
import { toast } from '../Toast';
import clsx from 'clsx';

export default function TechnicalPanel({ onAddWatchlist }: { onAddWatchlist: (t: string) => void }) {
  const [ticker, setTicker] = useState('BBCA');
  const [period, setPeriod] = useState('6mo');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const t = ticker.trim().toUpperCase() || 'BBCA';
      const res = await api(`/technical/${t}?period=${period}`);
      setData(res);
    } catch (e: any) {
      toast('⚠ ' + e.message);
      setData(null);
    }
    setLoading(false);
  }

  // Build chart data with MAs
  const chartData = data?.historical?.data ? (() => {
    const closes = data.historical.data.map((d: any) => d.close);
    return data.historical.data.map((d: any, i: number) => {
      const ma20 = i < 19 ? null : closes.slice(i - 19, i + 1).reduce((a: number, b: number) => a + b, 0) / 20;
      const ma50 = i < 49 ? null : closes.slice(i - 49, i + 1).reduce((a: number, b: number) => a + b, 0) / 50;
      return {
        date: new Date(d.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
        price: d.close,
        ma20,
        ma50
      };
    });
  })() : [];

  const indicators = data?.indicators;

  return (
    <div className="animate-fade-in">
      <div className="flex gap-3 mb-6 flex-wrap">
        <Input value={ticker} onChange={setTicker} placeholder="BBCA, AAPL, BTC-USD" />
        <Button onClick={load}>{loading ? <Spinner /> : 'ANALISIS'}</Button>
        <Button variant="secondary" onClick={() => onAddWatchlist(ticker)}>+ WATCHLIST</Button>
      </div>

      {!data && !loading && (
        <Alert>💡 Masukkan ticker dan klik ANALISIS. Untuk saham IDX langsung pakai kode (BBCA, BBRI). Saham AS: AAPL, MSFT. Crypto: BTC-USD.</Alert>
      )}

      {loading && (
        <div className="text-center py-16 text-[var(--text-secondary)]"><Spinner /> Memuat data...</div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <StatCard
              label={data.quote.shortName || data.quote.symbol}
              value={fmt.num(data.quote.price, 2)}
              change={`${data.quote.change >= 0 ? '▲' : '▼'} ${fmt.num(Math.abs(data.quote.change), 2)} (${fmt.pct(data.quote.changePercent)})`}
              changeClass={data.quote.changePercent >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'}
            />
            <StatCard label="Volume" value={fmt.big(data.quote.volume)} change="vs avg" />
            <StatCard label="52W Range" value={
              <span className="text-base">{fmt.num(data.quote.fiftyTwoWeekLow)} - {fmt.num(data.quote.fiftyTwoWeekHigh)}</span>
            } />
            <StatCard
              label="Sinyal"
              value={<Badge variant={(indicators?.signal || 'hold').toLowerCase() as any}>{indicators?.signal}</Badge>}
              change={indicators ? `${indicators.bullishCount} bull / ${indicators.bearishCount} bear` : '—'}
            />
          </div>

          <Card className="mb-4">
            <div className="flex justify-between items-center flex-wrap gap-2 mb-4">
              <h3 className="font-display font-bold">Price + Moving Averages</h3>
              <div className="flex gap-1">
                {['1mo', '3mo', '6mo', '1y'].map(p => (
                  <button
                    key={p}
                    onClick={() => { setPeriod(p); setTimeout(load, 0); }}
                    className={clsx(
                      'px-2.5 py-1 text-[10px] rounded border transition',
                      period === p
                        ? 'bg-[var(--accent)] text-[var(--bg-primary)] border-[var(--accent)]'
                        : 'border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {p.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid stroke="#1a2128" strokeDasharray="3 3" />
                  <XAxis dataKey="date" stroke="#8a96a3" fontSize={10} />
                  <YAxis stroke="#8a96a3" fontSize={10} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ background: '#11161a', border: '1px solid #232b33', fontSize: 11 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="price" stroke="#d4ff3a" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="ma20" stroke="#4dabf7" strokeWidth={1.5} strokeDasharray="5 5" dot={false} />
                  <Line type="monotone" dataKey="ma50" stroke="#ffb547" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {indicators && !indicators.error && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mt-4">
                <IndicatorCard
                  name="RSI (14)"
                  value={indicators.rsi.toFixed(1)}
                  sig={indicators.rsi < 30 ? '▲ Oversold' : indicators.rsi > 70 ? '▼ Overbought' : '→ Netral'}
                  variant={indicators.rsi < 30 ? 'bull' : indicators.rsi > 70 ? 'bear' : 'neutral'}
                />
                <IndicatorCard
                  name="MACD"
                  value={(indicators.macd >= 0 ? '+' : '') + indicators.macd.toFixed(2)}
                  sig={indicators.macd > 0 ? '▲ Bullish' : '▼ Bearish'}
                  variant={indicators.macd > 0 ? 'bull' : 'bear'}
                />
                <IndicatorCard
                  name="MA 20"
                  value={fmt.num(indicators.ma20)}
                  sig={data.quote.price > indicators.ma20 ? '▲ Above' : '▼ Below'}
                  variant={data.quote.price > indicators.ma20 ? 'bull' : 'bear'}
                />
                <IndicatorCard
                  name="MA 50"
                  value={fmt.num(indicators.ma50)}
                  sig={data.quote.price > indicators.ma50 ? '▲ Above' : '▼ Below'}
                  variant={data.quote.price > indicators.ma50 ? 'bull' : 'bear'}
                />
                <IndicatorCard
                  name="MA 200"
                  value={indicators.ma200 ? fmt.num(indicators.ma200) : 'N/A'}
                  sig={indicators.ma200 ? (data.quote.price > indicators.ma200 ? '▲ Above' : '▼ Below') : 'Data <200d'}
                  variant={indicators.ma200 ? (data.quote.price > indicators.ma200 ? 'bull' : 'bear') : 'neutral'}
                />
                <IndicatorCard
                  name="Bollinger"
                  value={`${fmt.num(indicators.bbLower)}-${fmt.num(indicators.bbUpper)}`}
                  smallValue
                  sig={data.quote.price < indicators.bbLower ? '▲ Below' : data.quote.price > indicators.bbUpper ? '▼ Above' : '→ In band'}
                  variant={data.quote.price < indicators.bbLower ? 'bull' : data.quote.price > indicators.bbUpper ? 'bear' : 'neutral'}
                />
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

function IndicatorCard({ name, value, sig, variant, smallValue }: {
  name: string; value: string; sig: string; variant: 'bull' | 'bear' | 'neutral'; smallValue?: boolean;
}) {
  const borderColor = variant === 'bull' ? 'border-[var(--bull)]' : variant === 'bear' ? 'border-[var(--bear)]' : 'border-[var(--warn)]';
  const sigColor = variant === 'bull' ? 'text-[var(--bull)]' : variant === 'bear' ? 'text-[var(--bear)]' : 'text-[var(--warn)]';
  return (
    <div className={`bg-[var(--bg-tertiary)] p-3 rounded border-l-[3px] ${borderColor}`}>
      <div className="text-[10px] text-[var(--text-secondary)] tracking-wider mb-1">{name}</div>
      <div className={`font-display font-bold ${smallValue ? 'text-[13px]' : 'text-lg'}`}>{value}</div>
      <div className={`text-[10px] ${sigColor}`}>{sig}</div>
    </div>
  );
}
