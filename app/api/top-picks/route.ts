import { NextRequest, NextResponse } from 'next/server';
import { getHistorical, formatTicker } from '@/lib/providers';
import { generateRecommendation, type Recommendation } from '@/lib/recommendation';

interface PickResult {
  ticker: string;
  symbol: string;
  currentPrice: number;
  currency: string;
  overall: string;
  overallScore: number;
  riskLevel: string;
  timeframes: {
    timeframe: string;
    action: string;
    score: number;
    confidence: number;
    targetPrice: number | null;
    stopLoss: number | null;
  }[];
  topReason: string;
  notes: string[];
}

// Process satu ticker dengan timeout & error handling
async function analyzeOne(ticker: string, includeHourly: boolean): Promise<PickResult | null> {
  try {
    const symbol = formatTicker(ticker);

    // Fetch parallel — tapi hourly opsional supaya tidak block kalau gagal
    const promises: Promise<any>[] = [
      getHistorical(ticker, '1y', '1d').catch(() => null),
      getHistorical(ticker, '5y', '1wk').catch(() => null)
    ];

    if (includeHourly) {
      promises.push(getHistorical(ticker, '5d', '60m').catch(() => null));
    }

    const results = await Promise.all(promises);
    const dailyResult = results[0];
    const weeklyResult = results[1];
    const hourlyResult = includeHourly ? results[2] : null;

    if (!dailyResult || !dailyResult.data || dailyResult.data.length < 50) {
      return null; // skip kalau data tidak cukup
    }

    const rec = generateRecommendation(
      symbol,
      hourlyResult?.data || [],
      dailyResult.data,
      weeklyResult?.data || []
    );

    if ('error' in rec) return null;

    // Ambil harga & currency dari quote (pakai data terakhir)
    const lastBar = dailyResult.data[dailyResult.data.length - 1];

    // Cari alasan paling impactful dari timeframe daily (paling reliable)
    const dailyTf = rec.timeframes.find(t => t.timeframe === '1d');
    const topReason = dailyTf?.reasons[0] || rec.timeframes[1]?.reasons[0] || '';

    return {
      ticker: ticker.toUpperCase(),
      symbol,
      currentPrice: lastBar.close,
      currency: dailyResult.meta?.currency || 'USD',
      overall: rec.overall,
      overallScore: rec.overallScore,
      riskLevel: rec.riskLevel,
      timeframes: rec.timeframes.map(t => ({
        timeframe: t.timeframe,
        action: t.action,
        score: t.score,
        confidence: t.confidence,
        targetPrice: t.targetPrice,
        stopLoss: t.stopLoss
      })),
      topReason,
      notes: rec.notes
    };
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tickers, mode = 'fast', filterAction } = body;

    if (!Array.isArray(tickers) || tickers.length === 0) {
      return NextResponse.json({ error: 'tickers harus array dan tidak kosong' }, { status: 400 });
    }

    // Mode 'fast': skip data hourly untuk performa, batch parallel limit
    const includeHourly = mode === 'standard';

    // Concurrency limit supaya tidak overwhelm provider
    const CONCURRENCY = mode === 'fast' ? 5 : 3;
    const results: (PickResult | null)[] = [];

    for (let i = 0; i < tickers.length; i += CONCURRENCY) {
      const batch = tickers.slice(i, i + CONCURRENCY);
      const batchResults = await Promise.all(
        batch.map((t: string) => analyzeOne(t, includeHourly))
      );
      results.push(...batchResults);
    }

    let valid = results.filter((r): r is PickResult => r !== null);

    // Optional: filter by action (BUY only, SELL only, dll)
    if (filterAction) {
      const actionFilter = Array.isArray(filterAction) ? filterAction : [filterAction];
      valid = valid.filter(r => actionFilter.includes(r.overall));
    }

    // Sort: STRONG_BUY/BUY desc by score, STRONG_SELL/SELL asc by score, HOLD by abs score
    valid.sort((a, b) => {
      const aIsBuy = a.overall === 'STRONG_BUY' || a.overall === 'BUY';
      const bIsBuy = b.overall === 'STRONG_BUY' || b.overall === 'BUY';
      const aIsSell = a.overall === 'STRONG_SELL' || a.overall === 'SELL';
      const bIsSell = b.overall === 'STRONG_SELL' || b.overall === 'SELL';

      // BUY signals on top, then HOLD, then SELL
      const aRank = aIsBuy ? 0 : aIsSell ? 2 : 1;
      const bRank = bIsBuy ? 0 : bIsSell ? 2 : 1;
      if (aRank !== bRank) return aRank - bRank;

      // Within same rank, sort by absolute score desc
      return Math.abs(b.overallScore) - Math.abs(a.overallScore);
    });

    // Group by action
    const grouped = {
      strongBuy: valid.filter(r => r.overall === 'STRONG_BUY'),
      buy: valid.filter(r => r.overall === 'BUY'),
      hold: valid.filter(r => r.overall === 'HOLD'),
      sell: valid.filter(r => r.overall === 'SELL'),
      strongSell: valid.filter(r => r.overall === 'STRONG_SELL')
    };

    return NextResponse.json({
      generated: new Date().toISOString(),
      totalScanned: tickers.length,
      successCount: valid.length,
      failedCount: tickers.length - valid.length,
      mode,
      summary: {
        strongBuy: grouped.strongBuy.length,
        buy: grouped.buy.length,
        hold: grouped.hold.length,
        sell: grouped.sell.length,
        strongSell: grouped.strongSell.length
      },
      results: valid,
      grouped
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
