import { NextRequest, NextResponse } from 'next/server';
import { searchStock } from '@/lib/providers';

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get('q');
    if (!q) return NextResponse.json({ error: 'q required' }, { status: 400 });
    const data = await searchStock(q);
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
