// lib/providers/alphavantage.ts
// Alpha Vantage: 25 req/hari (gratis), 5 req/menit
// Docs: https://www.alphavantage.co/documentation/
import axios from 'axios';

const BASE = 'https://www.alphavantage.co/query';
const KEY = process.env.ALPHA_VANTAGE_KEY;

function checkKey() {
  if (!KEY) throw new Error('ALPHA_VANTAGE_KEY not configured');
}

// Alpha Vantage IDX format: BBCA.JKT (sometimes works), or use search first
function formatAv(ticker: string): string {
  return ticker.toUpperCase().replace('IDX:', '');
}

export async function alphaVantageQuote(ticker: string) {
  checkKey();
  const symbol = formatAv(ticker);
  const { data } = await axios.get(BASE, {
    params: { function: 'GLOBAL_QUOTE', symbol, apikey: KEY },
    timeout: 10000
  });
  const q = data?.['Global Quote'];
  if (!q || !q['05. price']) throw new Error('Alpha Vantage: data tidak tersedia / limit terlampaui');

  const price = parseFloat(q['05. price']);
  const change = parseFloat(q['09. change']);
  const changePercent = parseFloat(q['10. change percent']?.replace('%', '') || '0');

  return {
    provider: 'alphavantage',
    symbol: q['01. symbol'],
    shortName: q['01. symbol'],
    price,
    change,
    changePercent,
    previousClose: parseFloat(q['08. previous close']),
    open: parseFloat(q['02. open']),
    dayHigh: parseFloat(q['03. high']),
    dayLow: parseFloat(q['04. low']),
    volume: parseInt(q['06. volume']),
    marketCap: null,
    currency: null,
    exchange: null,
    fiftyTwoWeekHigh: null,
    fiftyTwoWeekLow: null,
    timestamp: new Date().toISOString()
  };
}

export async function alphaVantageHistorical(ticker: string, period = '6mo') {
  checkKey();
  const symbol = formatAv(ticker);
  const fn = period === '5y' || period === '2y' ? 'TIME_SERIES_WEEKLY' : 'TIME_SERIES_DAILY';
  const { data } = await axios.get(BASE, {
    params: { function: fn, symbol, outputsize: 'full', apikey: KEY },
    timeout: 15000
  });

  const seriesKey = Object.keys(data).find(k => k.includes('Time Series'));
  if (!seriesKey) throw new Error('Alpha Vantage: ' + (data?.Note || data?.['Error Message'] || 'no data'));

  const series = data[seriesKey];
  const periodMap: Record<string, number> = {
    '1mo': 30, '3mo': 90, '6mo': 180, '1y': 365, '2y': 730, '5y': 1825
  };
  const days = periodMap[period] || 180;
  const cutoff = Date.now() - days * 86400 * 1000;

  const out = Object.entries(series)
    .map(([date, vals]: [string, any]) => ({
      date: new Date(date).toISOString(),
      open: parseFloat(vals['1. open']),
      high: parseFloat(vals['2. high']),
      low: parseFloat(vals['3. low']),
      close: parseFloat(vals['4. close']),
      volume: parseInt(vals['5. volume'])
    }))
    .filter(d => new Date(d.date).getTime() >= cutoff)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return { provider: 'alphavantage', symbol, period, interval: '1d', data: out };
}

export async function alphaVantageFundamentals(ticker: string) {
  checkKey();
  const symbol = formatAv(ticker);
  const { data } = await axios.get(BASE, {
    params: { function: 'OVERVIEW', symbol, apikey: KEY },
    timeout: 10000
  });
  if (!data || !data.Symbol) throw new Error('Alpha Vantage fundamentals: tidak tersedia');

  const f = (k: string) => {
    const v = data[k];
    if (v == null || v === 'None' || v === '-') return null;
    const n = parseFloat(v);
    return isNaN(n) ? v : n;
  };

  return {
    provider: 'alphavantage',
    symbol: data.Symbol,
    name: data.Name,
    sector: data.Sector,
    industry: data.Industry,
    country: data.Country,
    marketCap: f('MarketCapitalization'),
    currency: data.Currency,
    per: f('PERatio'),
    forwardPE: f('ForwardPE'),
    pbv: f('PriceToBookRatio'),
    psr: f('PriceToSalesRatioTTM'),
    peg: f('PEGRatio'),
    roe: f('ReturnOnEquityTTM'),
    roa: f('ReturnOnAssetsTTM'),
    profitMargin: f('ProfitMargin'),
    operatingMargin: f('OperatingMarginTTM'),
    eps: f('EPS'),
    bookValue: f('BookValue'),
    dividendYield: f('DividendYield'),
    payoutRatio: f('PayoutRatio'),
    fiftyTwoWeekHigh: f('52WeekHigh'),
    fiftyTwoWeekLow: f('52WeekLow'),
    targetMeanPrice: f('AnalystTargetPrice'),
    timestamp: new Date().toISOString()
  };
}

export async function alphaVantageSearch(query: string) {
  checkKey();
  const { data } = await axios.get(BASE, {
    params: { function: 'SYMBOL_SEARCH', keywords: query, apikey: KEY },
    timeout: 8000
  });
  return (data?.bestMatches || []).slice(0, 10).map((r: any) => ({
    symbol: r['1. symbol'],
    name: r['2. name'],
    exchange: r['4. region'],
    type: r['3. type'],
    sector: null
  }));
}
