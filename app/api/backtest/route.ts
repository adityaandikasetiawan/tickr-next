import { NextRequest, NextResponse } from 'next/server';
import { getHistorical, formatTicker } from '@/lib/providers';
import { runBacktest } from '@/lib/indicators';
import { cachedHistorical } from '@/lib/cache';

export const runtime = 'nodejs';
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      ticker,
      strategy = 'ma_cross',
      capital = 10_000_000,
      period = '1y',
      stopLoss = 5,
      takeProfit = 10
    } = body;
    if (!ticker) return NextResponse.json({ error: 'ticker required' }, { status: 400 });

    const symbol = formatTicker(ticker);
    const historical = await cachedHistorical(
      `${symbol}_${period}_1d`,
      () => getHistorical(ticker, period, '1d')
    ) as any;

    const result = runBacktest(historical.data, { strategy, capital, stopLoss, takeProfit });
    return NextResponse.json({ ticker: symbol, ...(result as any) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
