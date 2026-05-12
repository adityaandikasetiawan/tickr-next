import { NextResponse } from 'next/server';
import { getProviderStatus } from '@/lib/providers';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    time: new Date().toISOString(),
    providers: getProviderStatus()
  });
}
