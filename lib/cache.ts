// lib/cache.ts
import NodeCache from 'node-cache';

const TTL = {
  quote: parseInt(process.env.CACHE_TTL_QUOTE || '60'),
  historical: parseInt(process.env.CACHE_TTL_HISTORICAL || '300'),
  fundamental: parseInt(process.env.CACHE_TTL_FUNDAMENTAL || '3600')
};

const quoteCache = new NodeCache({ stdTTL: TTL.quote, checkperiod: 120 });
const histCache = new NodeCache({ stdTTL: TTL.historical, checkperiod: 600 });
const fundCache = new NodeCache({ stdTTL: TTL.fundamental, checkperiod: 1800 });

export async function cachedQuote<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const c = quoteCache.get<T>(key);
  if (c) return { ...(c as any), cached: true } as T;
  const data = await fn();
  quoteCache.set(key, data);
  return data;
}

export async function cachedHistorical<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const c = histCache.get<T>(key);
  if (c) return { ...(c as any), cached: true } as T;
  const data = await fn();
  histCache.set(key, data);
  return data;
}

export async function cachedFundamental<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const c = fundCache.get<T>(key);
  if (c) return { ...(c as any), cached: true } as T;
  const data = await fn();
  fundCache.set(key, data);
  return data;
}
