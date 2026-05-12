// lib/markets.ts
// Daftar saham per pasar untuk screener & quick access

export interface MarketPreset {
  id: string;
  label: string;
  flag: string;
  description: string;
  tickers: string[];
}

export const MARKETS: Record<string, MarketPreset> = {
  idx: {
    id: 'idx',
    label: 'IDX (Indonesia)',
    flag: '🇮🇩',
    description: 'Saham blue-chip Indonesia',
    tickers: [
      'BBCA','BBRI','BMRI','BBNI','TLKM','ASII','UNVR','ICBP','INDF',
      'GOTO','ADRO','PTBA','SMGR','BSDE','KLBF','EXCL','ANTM','PGAS','HMSP',
      'MAPI','ACES','CPIN','JPFA','ERAA','MEDC'
    ]
  },
  us_tech: {
    id: 'us_tech',
    label: 'US Tech',
    flag: '🇺🇸',
    description: 'Magnificent 7 + popular tech stocks',
    tickers: [
      'AAPL','MSFT','GOOGL','AMZN','META','NVDA','TSLA',
      'NFLX','AMD','INTC','CRM','ORCL','ADBE','PYPL','UBER','SHOP'
    ]
  },
  us_blue: {
    id: 'us_blue',
    label: 'US Blue Chip',
    flag: '🇺🇸',
    description: 'Dow Jones giants + finance + healthcare',
    tickers: [
      'JPM','BAC','WFC','GS','V','MA','BRK-B',
      'JNJ','PFE','UNH','LLY','ABBV',
      'KO','PEP','WMT','HD','MCD','DIS','PG','XOM','CVX'
    ]
  },
  us_etf: {
    id: 'us_etf',
    label: 'US ETF',
    flag: '🇺🇸',
    description: 'ETF index & sektor populer',
    tickers: [
      'SPY','QQQ','DIA','IWM','VOO','VTI','VEA','VWO',
      'XLK','XLF','XLE','XLV','XLI','XLY','XLP','XLU','GLD','SLV','TLT'
    ]
  },
  asia: {
    id: 'asia',
    label: 'Asia',
    flag: '🌏',
    description: 'Saham besar Hong Kong, Jepang, Korea, Taiwan',
    tickers: [
      // Hong Kong
      '0700.HK',  // Tencent
      '9988.HK',  // Alibaba
      '3690.HK',  // Meituan
      '1299.HK',  // AIA
      '0005.HK',  // HSBC
      '0939.HK',  // CCB
      // Japan
      '7203.T',   // Toyota
      '6758.T',   // Sony
      '9984.T',   // SoftBank
      '6861.T',   // Keyence
      '8306.T',   // Mitsubishi UFJ
      // Korea
      '005930.KS', // Samsung Electronics
      '000660.KS', // SK Hynix
      // Taiwan ADR
      'TSM',       // TSMC
      'BABA',      // Alibaba ADR
      'PDD',       // Pinduoduo
      'JD',        // JD.com
      'NIO',       // NIO
      'BIDU'       // Baidu
    ]
  },
  europe: {
    id: 'europe',
    label: 'Eropa',
    flag: '🇪🇺',
    description: 'Saham besar UK, Jerman, Prancis, Belanda',
    tickers: [
      // UK
      'HSBA.L',   // HSBC
      'SHEL.L',   // Shell
      'AZN.L',    // AstraZeneca
      'ULVR.L',   // Unilever
      'BP.L',     // BP
      // Germany
      'SAP.DE',   // SAP
      'SIE.DE',   // Siemens
      'VOW3.DE',  // VW
      'BMW.DE',   // BMW
      'BAS.DE',   // BASF
      // France
      'MC.PA',    // LVMH
      'OR.PA',    // L'Oreal
      'AIR.PA',   // Airbus
      'TTE.PA',   // TotalEnergies
      // Netherlands
      'ASML.AS',  // ASML
      'PRX.AS',   // Prosus
      // ADR (US-listed European)
      'NVO',      // Novo Nordisk
      'NVS',      // Novartis
      'SAP',      // SAP ADR
      'TM'        // Toyota ADR
    ]
  },
  crypto: {
    id: 'crypto',
    label: 'Crypto',
    flag: '₿',
    description: 'Cryptocurrency utama',
    tickers: [
      'BTC-USD','ETH-USD','BNB-USD','SOL-USD','XRP-USD',
      'ADA-USD','AVAX-USD','DOT-USD','MATIC-USD','LINK-USD',
      'DOGE-USD','SHIB-USD','LTC-USD','ATOM-USD','UNI-USD'
    ]
  },
  index: {
    id: 'index',
    label: 'Index Global',
    flag: '🌐',
    description: 'Index saham seluruh dunia',
    tickers: [
      '^JKSE',     // IHSG
      '^GSPC',     // S&P 500
      '^IXIC',     // NASDAQ
      '^DJI',      // Dow Jones
      '^FTSE',     // FTSE 100
      '^GDAXI',    // DAX
      '^FCHI',     // CAC 40
      '^N225',     // Nikkei 225
      '^HSI',      // Hang Seng
      '000001.SS', // Shanghai Composite
      '^KS11',     // KOSPI
      '^STI',      // Straits Times
      '^AXJO',     // ASX 200
      '^BSESN'     // BSE Sensex
    ]
  }
};

// Quick access: ticker populer untuk dashboard / quick pick
export const POPULAR_TICKERS = {
  idx: ['BBCA', 'BBRI', 'TLKM', 'ASII', 'GOTO'],
  us: ['AAPL', 'MSFT', 'GOOGL', 'NVDA', 'TSLA'],
  asia: ['TSM', '0700.HK', '7203.T'],
  crypto: ['BTC-USD', 'ETH-USD', 'SOL-USD']
};

export function getMarketByTicker(ticker: string): string {
  const t = ticker.toUpperCase();
  if (t.endsWith('.JK') || /^[A-Z]{4}$/.test(t)) return 'idx';
  if (t.endsWith('.HK')) return 'asia';
  if (t.endsWith('.T') || t.endsWith('.KS')) return 'asia';
  if (t.endsWith('.L')) return 'europe';
  if (t.endsWith('.DE') || t.endsWith('.PA') || t.endsWith('.AS')) return 'europe';
  if (t.endsWith('-USD')) return 'crypto';
  if (t.startsWith('^')) return 'index';
  return 'us';
}
