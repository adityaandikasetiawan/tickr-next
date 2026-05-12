import { NextRequest, NextResponse } from 'next/server';
import { getHistorical, formatTicker } from '@/lib/providers';
import { cachedHistorical } from '@/lib/cache';

export async function GET(req: NextRequest, { params }: { params: { ticker: string } }) {
  try {
    const period = req.nextUrl.searchParams.get('period') || '6mo';
    const interval = req.nextUrl.searchParams.get('interval') || '1d';
    const symbol = formatTicker(params.ticker);
    const key = `${symbol}_${period}_${interval}`;
    const data = await cachedHistorical(key, () => getHistorical(params.ticker, period, interval));
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
