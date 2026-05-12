// lib/providers/finnhub.ts
// Finnhub API: 60 req/menit gratis
// Docs: https://finnhub.io/docs/api
import axios from 'axios';

const BASE = 'https://finnhub.io/api/v1';
const KEY = process.env.FINNHUB_KEY;

function checkKey() {
  if (!KEY) throw new Error('FINNHUB_KEY not configured');
}

// Finnhub menggunakan format ticker tanpa .JK untuk IDX
// IDX saham di Finnhub formatnya: BBCA.JK (sama dengan Yahoo)
function formatFh(ticker: string): string {
  return ticker.toUpperCase().replace('IDX:', '');
}

export async function finnhubQuote(ticker: string) {
  checkKey();
  const symbol = formatFh(ticker);
  // Finnhub /quote endpoint
  const { data } = await axios.get(`${BASE}/quote`, {
    params: { symbol, token: KEY },
    timeout: 8000
  });
  // Finnhub returns: c (current), d (change), dp (percent), h (high), l (low), o (open), pc (prev close)
  if (!data || data.c == null || data.c === 0) {
    throw new Error('Finnhub: data tidak tersedia untuk ' + symbol);
  }

  // Get profile for name & marketCap
  let profile: any = {};
  try {
    const p = await axios.get(`${BASE}/stock/profile2`, {
      params: { symbol, token: KEY },
      timeout: 5000
    });
    profile = p.data || {};
  } catch {}

  return {
    provider: 'finnhub',
    symbol,
    shortName: profile.name || symbol,
    price: data.c,
    change: data.d,
    changePercent: data.dp,
    previousClose: data.pc,
    open: data.o,
    dayHigh: data.h,
    dayLow: data.l,
    volume: null,
    marketCap: profile.marketCapitalization ? profile.marketCapitalization * 1e6 : null,
    currency: profile.currency,
    exchange: profile.exchange,
    fiftyTwoWeekHigh: null,
    fiftyTwoWeekLow: null,
    timestamp: new Date().toISOString()
  };
}

export async function finnhubHistorical(ticker: string, period = '6mo') {
  checkKey();
  const symbol = formatFh(ticker);
  const periodMap: Record<string, number> = {
    '1mo': 30, '3mo': 90, '6mo': 180, '1y': 365, '2y': 730, '5y': 1825
  };
  const days = periodMap[period] || 180;
  const to = Math.floor(Date.now() / 1000);
  const from = to - days * 86400;

  const { data } = await axios.get(`${BASE}/stock/candle`, {
    params: { symbol, resolution: 'D', from, to, token: KEY },
    timeout: 10000
  });

  if (!data || data.s !== 'ok') {
    throw new Error('Finnhub historical: ' + (data?.s || 'failed'));
  }

  const out = data.t.map((ts: number, i: number) => ({
    date: new Date(ts * 1000).toISOString(),
    open: data.o[i],
    high: data.h[i],
    low: data.l[i],
    close: data.c[i],
    volume: data.v[i]
  }));

  return { provider: 'finnhub', symbol, period, interval: '1d', data: out };
}

export async function finnhubFundamentals(ticker: string) {
  checkKey();
  const symbol = formatFh(ticker);
  const [metricRes, profileRes] = await Promise.all([
    axios.get(`${BASE}/stock/metric`, { params: { symbol, metric: 'all', token: KEY }, timeout: 8000 }),
    axios.get(`${BASE}/stock/profile2`, { params: { symbol, token: KEY }, timeout: 5000 }).catch(() => ({ data: {} }))
  ]);

  const m = metricRes.data?.metric || {};
  const p = profileRes.data || {};

  return {
    provider: 'finnhub',
    symbol,
    name: p.name,
    sector: p.finnhubIndustry,
    industry: p.finnhubIndustry,
    country: p.country,
    website: p.weburl,
    marketCap: p.marketCapitalization ? p.marketCapitalization * 1e6 : null,
    currency: p.currency,
    per: m.peTTM || m.peAnnual,
    forwardPE: m.peNormalizedAnnual,
    pbv: m.pbAnnual,
    psr: m.psTTM,
    peg: m.pegTTM,
    roe: m.roeTTM ? m.roeTTM / 100 : null,
    roa: m.roaTTM ? m.roaTTM / 100 : null,
    profitMargin: m.netProfitMarginTTM ? m.netProfitMarginTTM / 100 : null,
    grossMargin: m.grossMarginTTM ? m.grossMarginTTM / 100 : null,
    eps: m.epsTTM,
    bookValue: m.bookValuePerShareAnnual,
    dividendYield: m.dividendYieldIndicatedAnnual ? m.dividendYieldIndicatedAnnual / 100 : null,
    debtToEquity: m['totalDebt/totalEquityAnnual'],
    currentRatio: m.currentRatioAnnual,
    fiftyTwoWeekHigh: m['52WeekHigh'],
    fiftyTwoWeekLow: m['52WeekLow'],
    timestamp: new Date().toISOString()
  };
}

export async function finnhubSearch(query: string) {
  checkKey();
  const { data } = await axios.get(`${BASE}/search`, {
    params: { q: query, token: KEY },
    timeout: 5000
  });
  return (data?.result || []).slice(0, 10).map((r: any) => ({
    symbol: r.symbol,
    name: r.description,
    exchange: r.type,
    type: r.type,
    sector: null
  }));
}
