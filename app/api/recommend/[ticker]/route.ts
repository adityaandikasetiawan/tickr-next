import { NextRequest, NextResponse } from 'next/server';
import { getHistorical, getQuote, formatTicker } from '@/lib/providers';
import { cachedQuote } from '@/lib/cache';
import { generateRecommendation } from '@/lib/recommendation';

export async function GET(req: NextRequest, { params }: { params: { ticker: string } }) {
  try {
    const ticker = params.ticker;
    const symbol = formatTicker(ticker);

    // Fetch data parallel untuk efisiensi
    const [quote, hourlyResult, dailyResult, weeklyResult] = await Promise.all([
      cachedQuote(symbol, () => getQuote(ticker)),
      // 1 hour: ambil data 5 hari terakhir interval 60m
      getHistorical(ticker, '5d', '60m').catch(() => null),
      // 1 day: ambil data 1 tahun interval harian
      getHistorical(ticker, '1y', '1d'),
      // 1 week: ambil data 5 tahun interval mingguan
      getHistorical(ticker, '5y', '1wk').catch(() => null)
    ]);

    if (!dailyResult || !dailyResult.data || dailyResult.data.length < 50) {
      return NextResponse.json(
        { error: 'Data historis tidak cukup untuk analisis (minimum 50 hari diperlukan)' },
        { status: 400 }
      );
    }

    const recommendation = generateRecommendation(
      symbol,
      hourlyResult?.data || [],
      dailyResult.data,
      weeklyResult?.data || []
    );

    if ('error' in recommendation) {
      return NextResponse.json({ error: recommendation.error }, { status: 400 });
    }

    return NextResponse.json({
      ...recommendation,
      quote: {
        symbol: quote.symbol,
        shortName: quote.shortName,
        price: quote.price,
        change: quote.change,
        changePercent: quote.changePercent,
        volume: quote.volume,
        currency: quote.currency
      },
      dataAvailability: {
        hourly: !!hourlyResult?.data?.length,
        daily: dailyResult.data.length,
        weekly: !!weeklyResult?.data?.length
      }
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
