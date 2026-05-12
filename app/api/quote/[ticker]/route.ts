import { NextRequest, NextResponse } from 'next/server';
import { getQuote, formatTicker } from '@/lib/providers';
import { cachedQuote } from '@/lib/cache';

export async function GET(req: NextRequest, { params }: { params: { ticker: string } }) {
  try {
    const ticker = params.ticker;
    const symbol = formatTicker(ticker);
    const data = await cachedQuote(symbol, () => getQuote(ticker));
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
