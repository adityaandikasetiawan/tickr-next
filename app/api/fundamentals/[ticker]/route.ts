import { NextRequest, NextResponse } from 'next/server';
import { getFundamentals, formatTicker } from '@/lib/providers';
import { cachedFundamental } from '@/lib/cache';

export async function GET(req: NextRequest, { params }: { params: { ticker: string } }) {
  try {
    const symbol = formatTicker(params.ticker);
    const data = await cachedFundamental(symbol, () => getFundamentals(params.ticker));
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
