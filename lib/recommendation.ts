// lib/recommendation.ts
// Multi-timeframe recommendation engine: 1H, 1D, 1W
// Menggunakan kombinasi: trend (MA), momentum (RSI/MACD), volatility (BB), volume, dan support/resistance

import { OHLC } from './indicators';

export type Timeframe = '1h' | '1d' | '1w';
export type Action = 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL';

export interface TimeframeRec {
  timeframe: Timeframe;
  action: Action;
  score: number;          // -100 hingga +100
  confidence: number;     // 0-100
  targetPrice: number | null;
  stopLoss: number | null;
  reasons: string[];      // alasan utama (top 3)
  signals: {              // breakdown sinyal
    trend: number;        // -1 to 1
    momentum: number;
    volatility: number;
    volume: number;
    support: number;
  };
}

export interface Recommendation {
  ticker: string;
  currentPrice: number;
  generated: string;
  overall: Action;
  overallScore: number;
  timeframes: TimeframeRec[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  notes: string[];
}

// === Helper functions ===

function sma(arr: number[], period: number, idx: number): number | null {
  if (idx < period - 1) return null;
  const slice = arr.slice(idx - period + 1, idx + 1);
  return slice.reduce((a, b) => a + b, 0) / period;
}

function ema(arr: number[], period: number, idx: number): number {
  const k = 2 / (period + 1);
  let val = arr[Math.max(0, idx - period + 1)];
  for (let i = Math.max(0, idx - period + 2); i <= idx; i++) {
    val = arr[i] * k + val * (1 - k);
  }
  return val;
}

function calcRSI(closes: number[], idx: number, period = 14): number {
  if (idx < period) return 50;
  let gains = 0, losses = 0;
  for (let i = idx - period + 1; i <= idx; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) gains += diff;
    else losses -= diff;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function calcStdDev(arr: number[]): number {
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  const variance = arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length;
  return Math.sqrt(variance);
}

// Cari support & resistance dari pivot points
function findSupportResistance(data: OHLC[], lookback: number): { support: number; resistance: number } {
  const recent = data.slice(-lookback);
  const lows = recent.map(d => d.low);
  const highs = recent.map(d => d.high);
  return {
    support: Math.min(...lows),
    resistance: Math.max(...highs)
  };
}

// === Core: hitung sinyal untuk satu timeframe ===

interface AnalysisInput {
  data: OHLC[];
  timeframe: Timeframe;
  shortMA: number;
  longMA: number;
  rsiPeriod: number;
  bbPeriod: number;
  lookbackSR: number;     // support/resistance lookback
  targetMultiplier: number; // ATR multiplier untuk target
  stopMultiplier: number;
}

const TIMEFRAME_CONFIG: Record<Timeframe, Omit<AnalysisInput, 'data' | 'timeframe'>> = {
  '1h': {
    shortMA: 5, longMA: 20, rsiPeriod: 9, bbPeriod: 20,
    lookbackSR: 20, targetMultiplier: 1.5, stopMultiplier: 1.0
  },
  '1d': {
    shortMA: 20, longMA: 50, rsiPeriod: 14, bbPeriod: 20,
    lookbackSR: 30, targetMultiplier: 2.5, stopMultiplier: 1.5
  },
  '1w': {
    shortMA: 50, longMA: 200, rsiPeriod: 14, bbPeriod: 20,
    lookbackSR: 60, targetMultiplier: 4.0, stopMultiplier: 2.5
  }
};

function analyzeTimeframe(data: OHLC[], timeframe: Timeframe): TimeframeRec {
  const config = TIMEFRAME_CONFIG[timeframe];
  const closes = data.map(d => d.close);
  const volumes = data.map(d => d.volume || 0);
  const n = closes.length;
  const last = n - 1;
  const price = closes[last];
  const reasons: string[] = [];

  // ===== 1. TREND (MA-based) =====
  const shortMA = sma(closes, config.shortMA, last);
  const longMA = sma(closes, config.longMA, last) ?? sma(closes, Math.min(50, n - 1), last);
  let trendScore = 0;

  if (shortMA && longMA) {
    const priceAboveShort = price > shortMA;
    const priceAboveLong = price > longMA;
    const shortAboveLong = shortMA > longMA;

    if (priceAboveShort && priceAboveLong && shortAboveLong) {
      trendScore = 1;
      reasons.push(`Tren naik kuat: harga > MA${config.shortMA} > MA${config.longMA}`);
    } else if (!priceAboveShort && !priceAboveLong && !shortAboveLong) {
      trendScore = -1;
      reasons.push(`Tren turun kuat: harga < MA${config.shortMA} < MA${config.longMA}`);
    } else if (priceAboveLong && shortAboveLong) {
      trendScore = 0.5;
      reasons.push(`Tren naik moderat`);
    } else if (!priceAboveLong && !shortAboveLong) {
      trendScore = -0.5;
      reasons.push(`Tren turun moderat`);
    }

    // Detect crossover (golden/death cross)
    if (last > 0) {
      const shortPrev = sma(closes, config.shortMA, last - 1);
      const longPrev = sma(closes, config.longMA, last - 1);
      if (shortPrev && longPrev) {
        if (shortMA > longMA && shortPrev <= longPrev) {
          trendScore = Math.min(1, trendScore + 0.3);
          reasons.push(`🎯 Golden Cross terdeteksi`);
        } else if (shortMA < longMA && shortPrev >= longPrev) {
          trendScore = Math.max(-1, trendScore - 0.3);
          reasons.push(`⚠️ Death Cross terdeteksi`);
        }
      }
    }
  }

  // ===== 2. MOMENTUM (RSI + MACD) =====
  const rsi = calcRSI(closes, last, config.rsiPeriod);
  const ema12 = ema(closes, 12, last);
  const ema26 = ema(closes, 26, last);
  const macd = ema12 - ema26;
  let momentumScore = 0;

  // RSI scoring
  if (rsi < 30) {
    momentumScore += 0.6;
    reasons.push(`RSI ${rsi.toFixed(1)} - oversold (peluang beli)`);
  } else if (rsi > 70) {
    momentumScore -= 0.6;
    reasons.push(`RSI ${rsi.toFixed(1)} - overbought (waspada koreksi)`);
  } else if (rsi > 50 && rsi < 70) {
    momentumScore += 0.3;
  } else if (rsi < 50 && rsi > 30) {
    momentumScore -= 0.3;
  }

  // MACD scoring
  if (last > 0) {
    const ema12Prev = ema(closes, 12, last - 1);
    const ema26Prev = ema(closes, 26, last - 1);
    const macdPrev = ema12Prev - ema26Prev;
    if (macd > 0 && macdPrev <= 0) {
      momentumScore += 0.4;
      reasons.push(`MACD baru cross ke positif`);
    } else if (macd < 0 && macdPrev >= 0) {
      momentumScore -= 0.4;
      reasons.push(`MACD baru cross ke negatif`);
    } else if (macd > 0) {
      momentumScore += 0.2;
    } else {
      momentumScore -= 0.2;
    }
  }
  momentumScore = Math.max(-1, Math.min(1, momentumScore));

  // ===== 3. VOLATILITY (Bollinger Bands) =====
  const bbSlice = closes.slice(-config.bbPeriod);
  const bbMean = bbSlice.reduce((a, b) => a + b, 0) / config.bbPeriod;
  const bbStd = calcStdDev(bbSlice);
  const bbUpper = bbMean + 2 * bbStd;
  const bbLower = bbMean - 2 * bbStd;
  const bbPosition = (price - bbLower) / (bbUpper - bbLower); // 0 = lower, 1 = upper

  let volatilityScore = 0;
  if (bbPosition < 0.1) {
    volatilityScore = 0.7;
    reasons.push(`Harga di Bollinger Lower Band (potensi reversal naik)`);
  } else if (bbPosition > 0.9) {
    volatilityScore = -0.7;
    reasons.push(`Harga di Bollinger Upper Band (potensi reversal turun)`);
  } else if (bbPosition < 0.3) {
    volatilityScore = 0.3;
  } else if (bbPosition > 0.7) {
    volatilityScore = -0.3;
  }

  // ===== 4. VOLUME =====
  let volumeScore = 0;
  if (volumes[last] > 0 && n >= 20) {
    const avgVol = volumes.slice(-20).reduce((a, b) => a + b, 0) / 20;
    const volRatio = volumes[last] / avgVol;
    const priceChange = (closes[last] - closes[last - 1]) / closes[last - 1];

    if (volRatio > 1.5 && priceChange > 0) {
      volumeScore = 0.5;
      reasons.push(`Volume ${volRatio.toFixed(1)}x rata-rata + harga naik (akumulasi)`);
    } else if (volRatio > 1.5 && priceChange < 0) {
      volumeScore = -0.5;
      reasons.push(`Volume ${volRatio.toFixed(1)}x + harga turun (distribusi)`);
    } else if (volRatio < 0.5) {
      volumeScore = -0.1; // low volume = lemah
    }
  }

  // ===== 5. SUPPORT / RESISTANCE =====
  const sr = findSupportResistance(data, config.lookbackSR);
  const distFromSupport = (price - sr.support) / sr.support;
  const distFromResistance = (sr.resistance - price) / sr.resistance;
  let supportScore = 0;

  if (distFromSupport < 0.02) {
    supportScore = 0.6;
    reasons.push(`Dekat support kuat di ${sr.support.toFixed(2)}`);
  } else if (distFromResistance < 0.02) {
    supportScore = -0.6;
    reasons.push(`Dekat resistance di ${sr.resistance.toFixed(2)}`);
  }

  // ===== AGGREGATE SCORING =====
  const weights = {
    trend: 0.30,
    momentum: 0.25,
    volatility: 0.15,
    volume: 0.15,
    support: 0.15
  };

  const rawScore = (
    trendScore * weights.trend +
    momentumScore * weights.momentum +
    volatilityScore * weights.volatility +
    volumeScore * weights.volume +
    supportScore * weights.support
  );

  const score = Math.round(rawScore * 100); // -100 to +100

  // Determine action
  let action: Action;
  if (score >= 50) action = 'STRONG_BUY';
  else if (score >= 20) action = 'BUY';
  else if (score >= -20) action = 'HOLD';
  else if (score >= -50) action = 'SELL';
  else action = 'STRONG_SELL';

  // Confidence: based on signal alignment (semua sinyal searah = high confidence)
  const signals = [trendScore, momentumScore, volatilityScore, volumeScore, supportScore];
  const positives = signals.filter(s => s > 0.1).length;
  const negatives = signals.filter(s => s < -0.1).length;
  const aligned = Math.max(positives, negatives);
  const confidence = Math.min(100, Math.round((aligned / 5) * 100 + Math.abs(score) * 0.3));

  // Target & stop loss based on volatility (using BB width as proxy for ATR)
  const volatility = bbUpper - bbLower;
  let targetPrice: number | null = null;
  let stopLoss: number | null = null;

  if (action === 'STRONG_BUY' || action === 'BUY') {
    targetPrice = price + volatility * config.targetMultiplier * 0.5;
    stopLoss = Math.max(price - volatility * config.stopMultiplier * 0.5, sr.support * 0.99);
  } else if (action === 'STRONG_SELL' || action === 'SELL') {
    targetPrice = price - volatility * config.targetMultiplier * 0.5;
    stopLoss = Math.min(price + volatility * config.stopMultiplier * 0.5, sr.resistance * 1.01);
  }

  return {
    timeframe,
    action,
    score,
    confidence,
    targetPrice,
    stopLoss,
    reasons: reasons.slice(0, 4),
    signals: {
      trend: parseFloat(trendScore.toFixed(2)),
      momentum: parseFloat(momentumScore.toFixed(2)),
      volatility: parseFloat(volatilityScore.toFixed(2)),
      volume: parseFloat(volumeScore.toFixed(2)),
      support: parseFloat(supportScore.toFixed(2))
    }
  };
}

// === Main: generate full recommendation ===

export function generateRecommendation(
  ticker: string,
  hourlyData: OHLC[],
  dailyData: OHLC[],
  weeklyData: OHLC[]
): Recommendation | { error: string } {
  if (!dailyData || dailyData.length < 50) {
    return { error: 'Data harian tidak cukup (minimum 50 hari)' };
  }

  const currentPrice = dailyData[dailyData.length - 1].close;
  const timeframes: TimeframeRec[] = [];

  // 1 Hour analysis (kalau ada data hourly)
  if (hourlyData && hourlyData.length >= 30) {
    timeframes.push(analyzeTimeframe(hourlyData, '1h'));
  } else {
    // Fallback: derive from recent daily
    timeframes.push({
      timeframe: '1h',
      action: 'HOLD',
      score: 0,
      confidence: 30,
      targetPrice: null,
      stopLoss: null,
      reasons: ['Data intraday tidak tersedia - gunakan timeframe harian/mingguan'],
      signals: { trend: 0, momentum: 0, volatility: 0, volume: 0, support: 0 }
    });
  }

  // 1 Day analysis
  timeframes.push(analyzeTimeframe(dailyData, '1d'));

  // 1 Week analysis
  if (weeklyData && weeklyData.length >= 30) {
    timeframes.push(analyzeTimeframe(weeklyData, '1w'));
  } else {
    // Aggregate daily into weekly
    const weekly = aggregateToWeekly(dailyData);
    if (weekly.length >= 30) {
      timeframes.push(analyzeTimeframe(weekly, '1w'));
    } else {
      timeframes.push(analyzeTimeframe(dailyData, '1w')); // best effort
    }
  }

  // Overall score = weighted average dari 3 timeframe
  // Daily punya bobot tertinggi karena paling reliable
  const overallScore = Math.round(
    timeframes[0].score * 0.20 +  // 1h
    timeframes[1].score * 0.50 +  // 1d
    timeframes[2].score * 0.30    // 1w
  );

  let overall: Action;
  if (overallScore >= 50) overall = 'STRONG_BUY';
  else if (overallScore >= 20) overall = 'BUY';
  else if (overallScore >= -20) overall = 'HOLD';
  else if (overallScore >= -50) overall = 'SELL';
  else overall = 'STRONG_SELL';

  // Risk level dari volatility daily
  const recentCloses = dailyData.slice(-20).map(d => d.close);
  const dailyStd = calcStdDev(recentCloses);
  const meanPrice = recentCloses.reduce((a, b) => a + b, 0) / recentCloses.length;
  const cv = dailyStd / meanPrice;
  let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  if (cv < 0.02) riskLevel = 'LOW';
  else if (cv < 0.04) riskLevel = 'MEDIUM';
  else riskLevel = 'HIGH';

  // Notes (alignment check)
  const notes: string[] = [];
  const allBullish = timeframes.every(t => t.score > 20);
  const allBearish = timeframes.every(t => t.score < -20);
  const mixed = timeframes.some(t => t.score > 20) && timeframes.some(t => t.score < -20);

  if (allBullish) {
    notes.push('✅ Semua timeframe bullish - sinyal kuat');
  } else if (allBearish) {
    notes.push('🔴 Semua timeframe bearish - hindari atau exit');
  } else if (mixed) {
    notes.push('⚠️ Sinyal antar timeframe berbeda - tunggu konfirmasi');
  }

  if (riskLevel === 'HIGH') {
    notes.push('⚠️ Volatilitas tinggi - perkecil position size');
  }
  if (timeframes[1].confidence < 50) {
    notes.push('ℹ️ Confidence harian rendah - sinyal belum jelas');
  }

  return {
    ticker,
    currentPrice,
    generated: new Date().toISOString(),
    overall,
    overallScore,
    timeframes,
    riskLevel,
    notes
  };
}

// Helper: aggregate daily OHLC ke weekly
function aggregateToWeekly(daily: OHLC[]): OHLC[] {
  const weeks: OHLC[] = [];
  let currentWeek: OHLC[] = [];
  let currentWeekNum = -1;

  for (const d of daily) {
    const date = new Date(d.date);
    const weekNum = getWeekNumber(date);

    if (weekNum !== currentWeekNum) {
      if (currentWeek.length > 0) {
        weeks.push(combineWeek(currentWeek));
      }
      currentWeek = [d];
      currentWeekNum = weekNum;
    } else {
      currentWeek.push(d);
    }
  }

  if (currentWeek.length > 0) {
    weeks.push(combineWeek(currentWeek));
  }

  return weeks;
}

function getWeekNumber(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7) + d.getFullYear() * 100;
}

function combineWeek(days: OHLC[]): OHLC {
  return {
    date: days[days.length - 1].date,
    open: days[0].open,
    high: Math.max(...days.map(d => d.high)),
    low: Math.min(...days.map(d => d.low)),
    close: days[days.length - 1].close,
    volume: days.reduce((sum, d) => sum + (d.volume || 0), 0)
  };
}
