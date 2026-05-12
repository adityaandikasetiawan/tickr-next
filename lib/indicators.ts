// lib/indicators.ts
// Technical indicators & backtesting engine

export interface OHLC {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface Indicators {
  price: number;
  ma20: number | null;
  ma50: number | null;
  ma200: number | null;
  rsi: number;
  macd: number;
  bbUpper: number;
  bbMiddle: number;
  bbLower: number;
  signal: 'BUY' | 'HOLD' | 'SELL';
  bullishCount: number;
  bearishCount: number;
  totalIndicators: number;
}

export function calculateIndicators(data: OHLC[]): Indicators | { error: string } {
  const closes = data.map(d => d.close).filter(c => c != null);
  const n = closes.length;
  if (n < 50) return { error: 'Data kurang untuk hitung indikator (perlu minimal 50 hari)' } as any;

  const sma = (period: number, idx: number): number | null => {
    if (idx < period - 1) return null;
    const slice = closes.slice(idx - period + 1, idx + 1);
    return slice.reduce((a, b) => a + b, 0) / period;
  };

  const last = n - 1;
  const ma20 = sma(20, last);
  const ma50 = sma(50, last);
  const ma200 = n >= 200 ? sma(200, last) : null;

  // RSI 14
  let gains = 0, losses = 0;
  for (let i = last - 13; i <= last; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) gains += diff;
    else losses -= diff;
  }
  const avgGain = gains / 14;
  const avgLoss = losses / 14;
  const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  const rsi = 100 - 100 / (1 + rs);

  // MACD
  const ema = (period: number, idx: number): number => {
    const k = 2 / (period + 1);
    let val = closes[Math.max(0, idx - period + 1)];
    for (let i = Math.max(0, idx - period + 2); i <= idx; i++) {
      val = closes[i] * k + val * (1 - k);
    }
    return val;
  };
  const macd = ema(12, last) - ema(26, last);

  // Bollinger Bands (20, 2)
  const slice20 = closes.slice(-20);
  const mean20 = slice20.reduce((a, b) => a + b, 0) / 20;
  const variance = slice20.reduce((a, b) => a + (b - mean20) ** 2, 0) / 20;
  const std = Math.sqrt(variance);
  const bbUpper = mean20 + 2 * std;
  const bbLower = mean20 - 2 * std;

  const currentPrice = closes[last];

  let bullishCount = 0, bearishCount = 0;
  if (ma20 != null) currentPrice > ma20 ? bullishCount++ : bearishCount++;
  if (ma50 != null) currentPrice > ma50 ? bullishCount++ : bearishCount++;
  if (ma200 != null) currentPrice > ma200 ? bullishCount++ : bearishCount++;
  if (rsi < 30) bullishCount++;
  else if (rsi > 70) bearishCount++;
  if (macd > 0) bullishCount++; else bearishCount++;
  if (currentPrice < bbLower) bullishCount++;
  else if (currentPrice > bbUpper) bearishCount++;

  let signal: 'BUY' | 'HOLD' | 'SELL' = 'HOLD';
  if (bullishCount >= bearishCount + 2) signal = 'BUY';
  else if (bearishCount >= bullishCount + 2) signal = 'SELL';

  return {
    price: currentPrice,
    ma20, ma50, ma200,
    rsi: parseFloat(rsi.toFixed(2)),
    macd: parseFloat(macd.toFixed(2)),
    bbUpper, bbLower, bbMiddle: mean20,
    signal,
    bullishCount,
    bearishCount,
    totalIndicators: 6
  };
}

// ============ BACKTEST ============

export interface BacktestOptions {
  strategy: 'ma_cross' | 'rsi' | 'breakout';
  capital: number;
  stopLoss: number;
  takeProfit: number;
}

export interface Trade {
  action: string;
  date: string;
  price: number;
  pl: number;
}

export interface BacktestResult {
  strategy: string;
  capital: number;
  finalCapital: number;
  returnPct: number;
  buyHoldReturn: number;
  totalTrades: number;
  wins: number;
  losses: number;
  winRate: number;
  maxDrawdown: number;
  trades: Trade[];
  equity: { date: string; value: number }[];
}

export function runBacktest(data: OHLC[], opts: BacktestOptions): BacktestResult | { error: string } {
  const valid = data.filter(d => d.close != null);
  if (valid.length < 50) return { error: 'Data tidak cukup (minimal 50 hari)' } as any;

  const closes = valid.map(d => d.close);
  const n = closes.length;
  const { strategy, capital, stopLoss, takeProfit } = opts;

  const ma20 = closes.map((_, i) => i < 19 ? null : closes.slice(i - 19, i + 1).reduce((a, b) => a + b, 0) / 20);
  const ma50 = closes.map((_, i) => i < 49 ? null : closes.slice(i - 49, i + 1).reduce((a, b) => a + b, 0) / 50);
  const high20 = closes.map((_, i) => i < 20 ? null : Math.max(...closes.slice(i - 20, i)));

  const rsi: number[] = [];
  for (let i = 0; i < n; i++) {
    if (i < 14) { rsi.push(50); continue; }
    let g = 0, l = 0;
    for (let j = i - 13; j <= i; j++) {
      const d = closes[j] - closes[j - 1];
      if (d > 0) g += d; else l -= d;
    }
    const rs = l === 0 ? 100 : (g / 14) / (l / 14);
    rsi.push(100 - 100 / (1 + rs));
  }

  let cash = capital;
  let position = 0;
  let entryPrice = 0;
  const trades: Trade[] = [];
  const equity: { date: string; value: number }[] = [];

  for (let i = 0; i < n; i++) {
    const price = closes[i];
    const date = valid[i].date;
    let signal: 'buy' | 'sell' | null = null;

    if (strategy === 'ma_cross') {
      if (i > 0 && ma20[i] != null && ma50[i] != null && ma20[i - 1] != null && ma50[i - 1] != null) {
        if (ma20[i]! > ma50[i]! && ma20[i - 1]! <= ma50[i - 1]!) signal = 'buy';
        else if (ma20[i]! < ma50[i]! && ma20[i - 1]! >= ma50[i - 1]!) signal = 'sell';
      }
    } else if (strategy === 'rsi') {
      if (rsi[i] < 30 && (i === 0 || rsi[i - 1] >= 30)) signal = 'buy';
      else if (rsi[i] > 70 && (i === 0 || rsi[i - 1] <= 70)) signal = 'sell';
    } else if (strategy === 'breakout') {
      if (i > 0 && high20[i] != null && price > high20[i]! && closes[i - 1] <= high20[i - 1]!) signal = 'buy';
    }

    if (position > 0) {
      const pnlPct = ((price - entryPrice) / entryPrice) * 100;
      if (pnlPct <= -stopLoss || pnlPct >= takeProfit) signal = 'sell';
    }

    if (signal === 'buy' && position === 0) {
      position = Math.floor(cash / price);
      if (position > 0) {
        entryPrice = price;
        cash -= position * price;
        trades.push({ action: 'BUY', date, price, pl: 0 });
      }
    } else if (signal === 'sell' && position > 0) {
      const proceeds = position * price;
      const pl = proceeds - position * entryPrice;
      cash += proceeds;
      trades.push({ action: 'SELL', date, price, pl });
      position = 0;
    }
    equity.push({ date, value: cash + position * price });
  }

  if (position > 0) {
    const last = closes[n - 1];
    cash += position * last;
    trades.push({
      action: 'SELL (close)',
      date: valid[n - 1].date,
      price: last,
      pl: position * (last - entryPrice)
    });
  }

  const finalCapital = cash;
  const returnPct = ((finalCapital - capital) / capital) * 100;
  const sells = trades.filter(t => t.action.startsWith('SELL'));
  const wins = sells.filter(t => t.pl > 0).length;
  const winRate = sells.length ? (wins / sells.length) * 100 : 0;

  let peak = equity[0].value, maxDD = 0;
  equity.forEach(e => {
    if (e.value > peak) peak = e.value;
    const dd = ((peak - e.value) / peak) * 100;
    if (dd > maxDD) maxDD = dd;
  });

  const buyHoldReturn = ((closes[n - 1] - closes[0]) / closes[0]) * 100;

  return {
    strategy,
    capital,
    finalCapital: Math.round(finalCapital),
    returnPct: parseFloat(returnPct.toFixed(2)),
    buyHoldReturn: parseFloat(buyHoldReturn.toFixed(2)),
    totalTrades: trades.length,
    wins,
    losses: sells.length - wins,
    winRate: parseFloat(winRate.toFixed(2)),
    maxDrawdown: parseFloat(maxDD.toFixed(2)),
    trades: trades.slice(0, 50),
    equity
  };
}
