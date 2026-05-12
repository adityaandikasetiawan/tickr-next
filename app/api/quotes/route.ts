import { NextRequest, NextResponse } from 'next/server';
import { getQuotes } from '@/lib/providers';

export async function POST(req: NextRequest) {
  try {
    const { tickers } = await req.json();
    if (!Array.isArray(tickers) || tickers.length === 0) {
      return NextResponse.json({ error: 'tickers harus array' }, { status: 400 });
    }
    const data = await getQuotes(tickers);
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
