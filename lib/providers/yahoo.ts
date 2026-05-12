// lib/providers/yahoo.ts
import yahooFinance from 'yahoo-finance2';

yahooFinance.suppressNotices(['yahooSurvey']);

const IDX_TICKERS = ['BBCA','BBRI','BMRI','BBNI','TLKM','ASII','UNVR','ICBP','INDF',
  'GOTO','ADRO','PTBA','SMGR','BSDE','KLBF','MNCN','EXCL','ANTM','PGAS','HMSP',
  'ARTO','BUKA','EMTK','MEDC','INKP','TKIM','JPFA','CPIN','MAPI','ACES','ERAA',
  'BRIS','TPIA','AMRT','MIKA'];

export function formatTicker(symbol: string): string {
  symbol = symbol.toUpperCase().trim();
  if (symbol.startsWith('IDX:')) return symbol.replace('IDX:', '') + '.JK';
  if (symbol.startsWith('^') || symbol.includes('=') || symbol.includes('-') || symbol.includes('.')) return symbol;
  if (IDX_TICKERS.includes(symbol)) return symbol + '.JK';
  return symbol;
}

export async function yahooQuote(ticker: string) {
  const symbol = formatTicker(ticker);
  const q: any = await yahooFinance.quote(symbol);
  return {
    provider: 'yahoo',
    symbol: q.symbol,
    shortName: q.shortName || q.longName,
    price: q.regularMarketPrice,
    change: q.regularMarketChange,
    changePercent: q.regularMarketChangePercent,
    previousClose: q.regularMarketPreviousClose,
    open: q.regularMarketOpen,
    dayHigh: q.regularMarketDayHigh,
    dayLow: q.regularMarketDayLow,
    volume: q.regularMarketVolume,
    marketCap: q.marketCap,
    currency: q.currency,
    exchange: q.fullExchangeName,
    fiftyTwoWeekHigh: q.fiftyTwoWeekHigh,
    fiftyTwoWeekLow: q.fiftyTwoWeekLow,
    timestamp: new Date().toISOString()
  };
}

export async function yahooHistorical(ticker: string, period = '6mo', interval = '1d') {
  const symbol = formatTicker(ticker);
  const periodMap: Record<string, number> = {
    '1d': 1, '5d': 5, '1mo': 30, '3mo': 90,
    '6mo': 180, '1y': 365, '2y': 730, '5y': 1825
  };
  const days = periodMap[period] || 90;
  const period1 = new Date();
  period1.setDate(period1.getDate() - days);

  const data: any = await yahooFinance.chart(symbol, { period1, interval: interval as any });
  const quotes = (data.quotes || [])
    .map((q: any) => ({
      date: q.date instanceof Date ? q.date.toISOString() : q.date,
      open: q.open, high: q.high, low: q.low, close: q.close, volume: q.volume
    }))
    .filter((q: any) => q.close !== null && q.close !== undefined);

  return { provider: 'yahoo', symbol, period, interval, data: quotes, meta: data.meta };
}

export async function yahooFundamentals(ticker: string) {
  const symbol = formatTicker(ticker);
  const modules = ['summaryDetail', 'defaultKeyStatistics', 'financialData', 'price', 'assetProfile'];
  const data: any = await yahooFinance.quoteSummary(symbol, { modules: modules as any });

  const sd = data.summaryDetail || {};
  const ks = data.defaultKeyStatistics || {};
  const fd = data.financialData || {};
  const pr = data.price || {};
  const ap = data.assetProfile || {};

  return {
    provider: 'yahoo',
    symbol,
    name: pr.longName || pr.shortName,
    sector: ap.sector, industry: ap.industry,
    country: ap.country, website: ap.website,
    employees: ap.fullTimeEmployees,
    marketCap: pr.marketCap, currency: pr.currency,
    per: sd.trailingPE || ks.trailingPE,
    forwardPE: sd.forwardPE || ks.forwardPE,
    pbv: ks.priceToBook,
    psr: sd.priceToSalesTrailing12Months,
    peg: ks.pegRatio,
    roe: fd.returnOnEquity,
    roa: fd.returnOnAssets,
    profitMargin: fd.profitMargins,
    operatingMargin: fd.operatingMargins,
    grossMargin: fd.grossMargins,
    revenueGrowth: fd.revenueGrowth,
    earningsGrowth: fd.earningsGrowth,
    eps: ks.trailingEps,
    forwardEps: ks.forwardEps,
    bookValue: ks.bookValue,
    dividendRate: sd.dividendRate,
    dividendYield: sd.dividendYield,
    payoutRatio: sd.payoutRatio,
    debtToEquity: fd.debtToEquity,
    currentRatio: fd.currentRatio,
    quickRatio: fd.quickRatio,
    totalCash: fd.totalCash,
    totalDebt: fd.totalDebt,
    totalRevenue: fd.totalRevenue,
    revenuePerShare: fd.revenuePerShare,
    fiftyTwoWeekHigh: sd.fiftyTwoWeekHigh,
    fiftyTwoWeekLow: sd.fiftyTwoWeekLow,
    recommendation: fd.recommendationKey,
    targetMeanPrice: fd.targetMeanPrice,
    timestamp: new Date().toISOString()
  };
}

export async function yahooSearch(query: string) {
  const result: any = await yahooFinance.search(query, { quotesCount: 10, newsCount: 0 });
  return (result.quotes || []).map((q: any) => ({
    symbol: q.symbol,
    name: q.shortname || q.longname,
    exchange: q.exchange,
    type: q.quoteType,
    sector: q.sector
  }));
}
