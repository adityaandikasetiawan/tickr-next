'use client';
import { useState } from 'react';
import { api, fmt } from '@/lib/api';
import { Card, Button, Input, Spinner } from '../UI';
import { toast } from '../Toast';

export default function FundamentalPanel() {
  const [ticker, setTicker] = useState('BBCA');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const t = ticker.trim().toUpperCase() || 'BBCA';
      const res = await api(`/fundamentals/${t}`);
      setData(res);
    } catch (e: any) {
      toast('⚠ ' + e.message);
      setData(null);
    }
    setLoading(false);
  }

  const ratios = data ? [
    { label: 'PER (TTM)', val: data.per ? data.per.toFixed(2) + 'x' : '—', desc: data.forwardPE ? `Fwd: ${data.forwardPE.toFixed(2)}x` : '' },
    { label: 'PBV', val: data.pbv ? data.pbv.toFixed(2) + 'x' : '—' },
    { label: 'ROE', val: data.roe ? (data.roe * 100).toFixed(2) + '%' : '—', desc: data.roe > 0.15 ? 'Sangat baik' : data.roe > 0.1 ? 'Baik' : 'Rendah', cls: data.roe > 0.15 ? 'text-[var(--bull)]' : '' },
    { label: 'ROA', val: data.roa ? (data.roa * 100).toFixed(2) + '%' : '—' },
    { label: 'EPS', val: data.eps ? fmt.num(data.eps, 2) : '—', desc: data.forwardEps ? `Fwd: ${fmt.num(data.forwardEps, 2)}` : '' },
    { label: 'Div Yield', val: data.dividendYield ? (data.dividendYield * 100).toFixed(2) + '%' : '—', desc: data.payoutRatio ? `Payout: ${(data.payoutRatio * 100).toFixed(0)}%` : '' },
    { label: 'Profit Margin', val: data.profitMargin ? (data.profitMargin * 100).toFixed(2) + '%' : '—' },
    { label: 'DER', val: data.debtToEquity ? (data.debtToEquity / 100).toFixed(2) : '—', desc: data.currentRatio ? `Curr: ${data.currentRatio.toFixed(2)}` : '' },
    { label: 'Rev Growth', val: data.revenueGrowth ? (data.revenueGrowth * 100).toFixed(2) + '%' : '—', cls: data.revenueGrowth > 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]' },
    { label: 'EPS Growth', val: data.earningsGrowth ? (data.earningsGrowth * 100).toFixed(2) + '%' : '—', cls: data.earningsGrowth > 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]' },
    { label: '52W High', val: fmt.num(data.fiftyTwoWeekHigh) },
    { label: '52W Low', val: fmt.num(data.fiftyTwoWeekLow) },
    { label: 'Total Cash', val: fmt.big(data.totalCash) },
    { label: 'Total Debt', val: fmt.big(data.totalDebt) },
    { label: 'Recommendation', val: (data.recommendation || '—').toUpperCase(), desc: data.targetMeanPrice ? `Target: ${fmt.num(data.targetMeanPrice)}` : '' },
    { label: 'Provider', val: data.provider?.toUpperCase() || '—' }
  ] : [];

  return (
    <div className="animate-fade-in">
      <div className="flex gap-3 mb-6 flex-wrap">
        <Input value={ticker} onChange={setTicker} placeholder="BBCA, AAPL" />
        <Button onClick={load}>{loading ? <Spinner /> : 'ANALISIS'}</Button>
      </div>

      {loading && <div className="text-center py-16 text-[var(--text-secondary)]"><Spinner /> Loading fundamentals...</div>}

      {data && !loading && (
        <>
          <Card className="mb-4">
            <h2 className="font-display font-bold text-xl mb-2">{data.name || data.symbol}</h2>
            <div className="text-[var(--text-secondary)] text-xs">
              {data.sector || '—'} • {data.industry || '—'} • {data.country || '—'} • Market Cap: {fmt.big(data.marketCap)} {data.currency || ''}
            </div>
          </Card>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {ratios.map((r, i) => (
              <Card key={i}>
                <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-2">{r.label}</div>
                <div className={`font-display font-bold text-xl ${r.cls || ''}`}>{r.val}</div>
                {r.desc && <div className="text-[11px] mt-1 text-[var(--text-secondary)]">{r.desc}</div>}
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
