import { NextRequest, NextResponse } from 'next/server';
import { getQuote, getHistorical, getFundamentals, formatTicker } from '@/lib/providers';
import { calculateIndicators } from '@/lib/indicators';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tickers: string[] = body.tickers;
    const period: string = body.period || '6mo';

    if (!Array.isArray(tickers) || tickers.length < 2 || tickers.length > 4) {
      return NextResponse.json(
        { error: 'Harus 2-4 ticker untuk dibandingkan' },
        { status: 400 }
      );
    }

    const results = await Promise.all(
      tickers.map(async (t) => {
        try {
          const [quote, historical, fundamental] = await Promise.all([
            getQuote(t).catch(() => null),
            getHistorical(t, period).catch(() => null),
            getFundamentals(t).catch(() => null)
          ]);

          if (!quote) {
            return { ticker: t, error: 'Quote tidak tersedia' };
          }

          let indicators = null;
          let priceHistory = null;
          let returns = null;

          if (historical && historical.data && historical.data.length >= 20) {
            indicators = calculateIndicators(historical.data);

            // Normalized price history (start = 100)
            const closes = historical.data.map((d: any) => d.close).filter((c: any) => c != null);
            if (closes.length > 0) {
              const base = closes[0];
              priceHistory = historical.data.map((d: any) => ({
                date: d.date,
                price: d.close,
                normalized: (d.close / base) * 100
              }));

              const first = closes[0];
              const last = closes[closes.length - 1];
              const lookback = (days: number) => {
                const idx = Math.max(0, closes.length - days);
                return closes[idx];
              };

              returns = {
                periodReturn: ((last - first) / first) * 100,
                return1m: closes.length >= 21 ? ((last - lookback(21)) / lookback(21)) * 100 : null,
                return3m: closes.length >= 63 ? ((last - lookback(63)) / lookback(63)) * 100 : null,
                return6m: closes.length >= 126 ? ((last - lookback(126)) / lookback(126)) * 100 : null,
                // Volatility (std dev of daily returns)
                volatility: (() => {
                  if (closes.length < 30) return null;
                  const dailyReturns: number[] = [];
                  for (let i = 1; i < closes.length; i++) {
                    dailyReturns.push((closes[i] - closes[i - 1]) / closes[i - 1]);
                  }
                  const mean = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;
                  const variance = dailyReturns.reduce((a, b) => a + (b - mean) ** 2, 0) / dailyReturns.length;
                  return Math.sqrt(variance) * Math.sqrt(252) * 100; // annualized %
                })(),
                // Max drawdown
                maxDrawdown: (() => {
                  let peak = closes[0];
                  let maxDD = 0;
                  for (const c of closes) {
                    if (c > peak) peak = c;
                    const dd = ((peak - c) / peak) * 100;
                    if (dd > maxDD) maxDD = dd;
                  }
                  return maxDD;
                })()
              };
            }
          }

          return {
            ticker: t,
            symbol: quote.symbol,
            name: quote.shortName || quote.symbol,
            currentPrice: quote.price,
            change: quote.change,
            changePercent: quote.changePercent,
            volume: quote.volume,
            marketCap: quote.marketCap,
            currency: quote.currency,
            sector: fundamental?.sector,
            industry: fundamental?.industry,
            // Fundamental
            per: fundamental?.per,
            pbv: fundamental?.pbv,
            roe: fundamental?.roe ? fundamental.roe * 100 : null,
            dividendYield: fundamental?.dividendYield ? fundamental.dividendYield * 100 : null,
            debtToEquity: fundamental?.debtToEquity,
            eps: fundamental?.eps,
            // Technical
            indicators,
            // Returns
            returns,
            // Chart data
            priceHistory,
            fiftyTwoWeekHigh: quote.fiftyTwoWeekHigh,
            fiftyTwoWeekLow: quote.fiftyTwoWeekLow
          };
        } catch (err: any) {
          return { ticker: t, error: err.message };
        }
      })
    );

    return NextResponse.json({
      generated: new Date().toISOString(),
      period,
      tickers,
      results
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
