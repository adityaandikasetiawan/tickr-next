import { NextRequest, NextResponse } from 'next/server';
import { getQuote, getHistorical, formatTicker } from '@/lib/providers';
import { calculateIndicators } from '@/lib/indicators';
import { cachedQuote, cachedHistorical } from '@/lib/cache';

export async function GET(req: NextRequest, { params }: { params: { ticker: string } }) {
  try {
    const period = req.nextUrl.searchParams.get('period') || '6mo';
    const symbol = formatTicker(params.ticker);

    const [quote, historical] = await Promise.all([
      cachedQuote(symbol, () => getQuote(params.ticker)),
      cachedHistorical(`${symbol}_${period}_1d`, () => getHistorical(params.ticker, period, '1d'))
    ]);

    const indicators = calculateIndicators((historical as any).data);
    return NextResponse.json({ quote, historical, indicators });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
