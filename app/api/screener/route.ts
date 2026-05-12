import { NextRequest, NextResponse } from 'next/server';
import { getQuote, getFundamentals, getHistorical, formatTicker } from '@/lib/providers';
import { calculateIndicators } from '@/lib/indicators';
import { cachedQuote, cachedFundamental, cachedHistorical } from '@/lib/cache';

interface Filters {
  maxPer?: number;
  minRoe?: number;
  minDivYield?: number;
  signal?: string;
  sector?: string;
}

export async function POST(req: NextRequest) {
  try {
    const { tickers, filters = {} } = await req.json();
    if (!Array.isArray(tickers)) {
      return NextResponse.json({ error: 'tickers harus array' }, { status: 400 });
    }
    const f: Filters = filters;

    // Process semua paralel
    const results = await Promise.all(tickers.map(async (t: string) => {
      try {
        const symbol = formatTicker(t);
        const [quote, fund] = await Promise.all([
          cachedQuote(symbol, () => getQuote(t)) as any,
          cachedFundamental(symbol, () => getFundamentals(t)).catch(() => null) as any
        ]);

        let indicators: any = null;
        try {
          const hist = await cachedHistorical(`${symbol}_6mo_1d`, () => getHistorical(t, '6mo', '1d')) as any;
          indicators = calculateIndicators(hist.data);
        } catch {}

        return {
          ticker: t,
          symbol: quote.symbol,
          name: quote.shortName || fund?.name,
          price: quote.price,
          changePercent: quote.changePercent,
          marketCap: quote.marketCap || fund?.marketCap,
          per: fund?.per,
          pbv: fund?.pbv,
          roe: fund?.roe ? fund.roe * 100 : null,
          dividendYield: fund?.dividendYield ? fund.dividendYield * 100 : null,
          sector: fund?.sector,
          signal: indicators?.signal,
          rsi: indicators?.rsi
        };
      } catch (err: any) {
        return { ticker: t, error: err.message };
      }
    }));

    let filtered = results.filter(r => !('error' in r) || !r.error) as any[];
    if (f.maxPer != null) filtered = filtered.filter(r => r.per != null && r.per <= f.maxPer!);
    if (f.minRoe != null) filtered = filtered.filter(r => r.roe != null && r.roe >= f.minRoe!);
    if (f.minDivYield != null) filtered = filtered.filter(r => r.dividendYield != null && r.dividendYield >= f.minDivYield!);
    if (f.signal) filtered = filtered.filter(r => r.signal === f.signal);
    if (f.sector) filtered = filtered.filter(r => r.sector === f.sector);

    return NextResponse.json({ count: filtered.length, results: filtered });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
