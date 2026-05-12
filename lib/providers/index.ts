// lib/providers/index.ts
// Multi-provider orchestrator dengan fallback strategy
// Urutan: Yahoo (primary, free, no-key) → Finnhub → Alpha Vantage

import * as yahoo from './yahoo';
import * as finnhub from './finnhub';
import * as alphavantage from './alphavantage';

type Provider = 'yahoo' | 'finnhub' | 'alphavantage';

function getProviderOrder(): Provider[] {
  const env = process.env.PROVIDER_PRIORITY || 'yahoo,finnhub,alphavantage';
  return env.split(',').map(s => s.trim().toLowerCase()).filter(p =>
    ['yahoo', 'finnhub', 'alphavantage'].includes(p)
  ) as Provider[];
}

const providerMap = {
  quote: { yahoo: yahoo.yahooQuote, finnhub: finnhub.finnhubQuote, alphavantage: alphavantage.alphaVantageQuote },
  historical: { yahoo: yahoo.yahooHistorical, finnhub: finnhub.finnhubHistorical, alphavantage: alphavantage.alphaVantageHistorical },
  fundamentals: { yahoo: yahoo.yahooFundamentals, finnhub: finnhub.finnhubFundamentals, alphavantage: alphavantage.alphaVantageFundamentals },
  search: { yahoo: yahoo.yahooSearch, finnhub: finnhub.finnhubSearch, alphavantage: alphavantage.alphaVantageSearch }
};

async function tryProviders<T>(
  type: keyof typeof providerMap,
  args: any[]
): Promise<T> {
  const order = getProviderOrder();
  const errors: string[] = [];
  for (const p of order) {
    try {
      const fn = (providerMap[type] as any)[p];
      if (!fn) continue;
      // Skip provider yang butuh key tapi tidak diset
      if (p === 'finnhub' && !process.env.FINNHUB_KEY) {
        errors.push(`${p}: no API key`); continue;
      }
      if (p === 'alphavantage' && !process.env.ALPHA_VANTAGE_KEY) {
        errors.push(`${p}: no API key`); continue;
      }
      const result = await fn(...args);
      return result as T;
    } catch (err: any) {
      errors.push(`${p}: ${err.message}`);
      continue;
    }
  }
  throw new Error('Semua provider gagal: ' + errors.join(' | '));
}

export const formatTicker = yahoo.formatTicker;
export const getQuote = (ticker: string) => tryProviders('quote', [ticker]);
export const getHistorical = (ticker: string, period?: string, interval?: string) =>
  tryProviders('historical', [ticker, period, interval]);
export const getFundamentals = (ticker: string) => tryProviders('fundamentals', [ticker]);
export const searchStock = (query: string) => tryProviders('search', [query]);

export async function getQuotes(tickers: string[]) {
  const promises = tickers.map(t =>
    getQuote(t).catch((err: any) => ({ symbol: formatTicker(t), error: err.message }))
  );
  return Promise.all(promises);
}

export function getProviderStatus() {
  return {
    yahoo: { enabled: true, requiresKey: false },
    finnhub: { enabled: !!process.env.FINNHUB_KEY, requiresKey: true },
    alphavantage: { enabled: !!process.env.ALPHA_VANTAGE_KEY, requiresKey: true },
    priority: getProviderOrder()
  };
}
