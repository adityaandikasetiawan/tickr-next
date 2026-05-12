# TICKR — Next.js Stock Analysis Terminal

Aplikasi full-stack Next.js 14 untuk analisis saham IDX & global dengan **multi-provider fallback** (Yahoo Finance → Finnhub → Alpha Vantage).

## ✨ Fitur

- 📊 **Dashboard** — IHSG live + top movers (recharts)
- 🎯 **AI Recommendation** — **BUY/SELL/HOLD** otomatis untuk **3 timeframe** (1 jam / 1 hari / 1 minggu) dengan target price, stop loss, dan breakdown alasan
- 🔥 **Top Picks Auto-Scanner** — Scan puluhan saham sekaligus dari multi-pasar + Save/Compare/Auto-alert/Scheduled
- ⚖️ **Comparison Tool** — Bandingkan 2-4 saham side-by-side (chart, fundamental, technical, returns)
- 📈 **Analisis Teknikal** — Chart + 6 indikator (MA20/50/200, RSI, MACD, Bollinger) + sinyal otomatis
- 💰 **Analisis Fundamental** — 16+ rasio dari multi-provider
- 🔍 **Stock Screener Multi-Market** — IDX, US, Asia, Eropa, Crypto, Index Global (8 pasar)
- ⭐ **Watchlist** — Auto-refresh 60s dengan localStorage
- 🔔 **Price Alerts** — Notifikasi browser, real-time check
- 🧪 **Backtest** — 3 strategi pada data historis REAL
- 💼 **Portfolio Tracker** — Harga current auto-fetch

## 🎨 UX Features
- 🌓 **Dark/Light Mode Toggle** — Klik icon matahari/bulan di header, theme tersimpan di browser
- 📱 **Mobile Responsive** — Optimal untuk HP (touch target besar, tab scroll, font readable)
- 🚀 **PWA Ready** — Bisa di-"Install" ke home screen HP (Chrome → menu → Add to Home Screen)

## 🎯 Cara Kerja Recommendation Engine

Engine menganalisis 5 faktor dengan bobot:
- **Trend (30%)** — MA short vs long, golden/death cross detection
- **Momentum (25%)** — RSI (oversold/overbought) + MACD crossover
- **Volatilitas (15%)** — Posisi harga di Bollinger Bands
- **Volume (15%)** — Akumulasi vs distribusi (volume + price action)
- **Support/Resistance (15%)** — Jarak ke level kunci

Score akhir: **-100 hingga +100**
- `≥+50` = STRONG BUY 🚀
- `+20 s/d +50` = BUY ▲
- `-20 s/d +20` = HOLD ⏸
- `-50 s/d -20` = SELL ▼
- `≤-50` = STRONG SELL 🔻

Setiap timeframe punya parameter berbeda (MA period, lookback, target multiplier) sehingga rekomendasi 1 jam ≠ 1 hari ≠ 1 minggu. Engine otomatis hitung **target price** dan **stop loss** berbasis volatilitas + support/resistance.

## 🏗 Arsitektur

```
Frontend (React Client Components)
   ↓
Next.js API Routes (/app/api/*)
   ↓
Multi-Provider Layer (lib/providers/)
   ↓
   ├─ Yahoo Finance (no key, primary)
   ├─ Finnhub (60 req/menit)
   └─ Alpha Vantage (25 req/hari)
   ↓
Cache Layer (node-cache, in-memory)
```

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. (Opsional) Setup API keys
cp .env.example .env.local
# Edit .env.local, isi FINNHUB_KEY dan/atau ALPHA_VANTAGE_KEY
# Tanpa key → Yahoo only (sudah cukup untuk personal use)

# 3. Development mode (with hot-reload)
npm run dev

# 4. Production build & run
npm run build
npm start
```

Buka http://localhost:3000

## 🔑 API Keys (Semua Gratis)

| Provider | Key Required? | Free Tier | Daftar |
|---|---|---|---|
| Yahoo Finance | ❌ | Unlimited (rate-limited fair-use) | — |
| Finnhub | ✅ | 60 req/menit | https://finnhub.io/register |
| Alpha Vantage | ✅ | 25 req/hari | https://www.alphavantage.co/support/#api-key |

**Tanpa konfigurasi apapun → Yahoo Finance otomatis aktif**, sudah cukup untuk personal use.

## 📡 API Endpoints

```
GET  /api/quote/:ticker              — Quote real-time
POST /api/quotes                      — Multiple quotes ({tickers:[]})
GET  /api/historical/:ticker          — Data historis (?period=1y)
GET  /api/fundamentals/:ticker        — Rasio fundamental
GET  /api/technical/:ticker           — Quote + chart + indikator
GET  /api/recommend/:ticker           — 🎯 Rekomendasi BUY/SELL/HOLD multi-timeframe
GET  /api/search?q=keyword            — Cari saham
POST /api/backtest                    — Run backtest
POST /api/screener                    — Filter saham
POST /api/top-picks                   — 🔥 Auto-scan multi-pasar, ranking BUY/SELL/HOLD
POST /api/compare                     — ⚖️ Bandingkan 2-4 saham side-by-side
GET  /api/health                      — Health check + provider status
```

Period values: `1d` `5d` `1mo` `3mo` `6mo` `1y` `2y` `5y`

## 🎯 Format Ticker (Multi-Market Support)

| Pasar | Format | Contoh |
|---|---|---|
| 🇮🇩 **Saham IDX** | Auto-detect (atau .JK) | `BBCA`, `BBRI`, `TLKM`, `BBCA.JK` |
| 🇺🇸 **Saham AS** | Langsung | `AAPL`, `MSFT`, `NVDA`, `TSLA` |
| 🇺🇸 **US ETF** | Langsung | `SPY`, `QQQ`, `VOO`, `XLK` |
| 🇭🇰 **Hong Kong** | `XXXX.HK` | `0700.HK` (Tencent), `9988.HK` (Alibaba) |
| 🇯🇵 **Jepang** | `XXXX.T` | `7203.T` (Toyota), `6758.T` (Sony) |
| 🇰🇷 **Korea** | `XXXXXX.KS` | `005930.KS` (Samsung) |
| 🇬🇧 **London** | `XXXX.L` | `HSBA.L`, `SHEL.L`, `AZN.L` |
| 🇩🇪 **Jerman** | `XXX.DE` | `SAP.DE`, `SIE.DE`, `BMW.DE` |
| 🇫🇷 **Prancis** | `XX.PA` | `MC.PA` (LVMH), `OR.PA` (L'Oreal) |
| 🇳🇱 **Belanda** | `XXXX.AS` | `ASML.AS`, `PRX.AS` |
| ₿ **Crypto** | `XXX-USD` | `BTC-USD`, `ETH-USD`, `SOL-USD` |
| 💱 **Forex** | `XXXXX=X` | `IDR=X`, `EURUSD=X`, `JPYUSD=X` |
| 🌐 **Index** | Pakai `^` | `^JKSE` (IHSG), `^GSPC` (S&P 500), `^N225` (Nikkei), `^HSI` (Hang Seng) |

**Screener support 8 pasar**: IDX, US Tech, US Blue Chip, US ETF, Asia, Eropa, Crypto, dan Index Global.

## 🛡 Mitigasi Risiko Built-in

- ✅ **Multi-provider fallback** → kalau Yahoo down, otomatis ke Finnhub/Alpha Vantage
- ✅ **Caching cerdas** → 60s quote, 5m historical, 1h fundamental
- ✅ **Error handling** di setiap endpoint
- ✅ **Concurrent fetch** untuk screener (paralel, bukan serial)
- ✅ **localStorage persistence** → watchlist/alerts/portfolio tidak hilang
- ✅ **Type-safe** dengan TypeScript

## 🚢 Deploy ke Production (Gratis)

📖 **Panduan lengkap step-by-step**: lihat [PANDUAN_DEPLOY.md](./PANDUAN_DEPLOY.md)

### Quick Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USERNAME/tickr-next&env=FINNHUB_KEY,ALPHA_VANTAGE_KEY,PROVIDER_PRIORITY)

### Vercel (Rekomendasi untuk Next.js)
```bash
npm i -g vercel
vercel
```
Atau push ke GitHub, lalu import di vercel.com. Auto-detect Next.js.
Tambahkan env vars (`FINNHUB_KEY`, `ALPHA_VANTAGE_KEY`, `PROVIDER_PRIORITY=finnhub,alphavantage,yahoo`) di Vercel dashboard.

⚠️ **Catatan**: Yahoo Finance kadang block IP datacenter Vercel. Set urutan prioritas dengan Finnhub dulu untuk reliability maksimal.

### Railway.app
1. Push ke GitHub
2. Buka https://railway.app → New Project → Deploy from GitHub repo
3. Pilih repo, auto-detect Next.js
4. (Opsional) tambah env vars
5. Generate domain di Settings → Networking

### Render.com
1. New Web Service → Connect GitHub
2. Build: `npm install && npm run build`
3. Start: `npm start`
4. Region: Singapore (terdekat ke Indonesia)
5. Tambah env vars sesuai kebutuhan

## 🧪 Test API

```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/quote/BBCA
curl http://localhost:3000/api/quote/^JKSE
curl http://localhost:3000/api/quote/AAPL
```

## 📝 Struktur Folder

```
tickr-next/
├── app/
│   ├── api/                 # API routes
│   │   ├── quote/[ticker]/route.ts
│   │   ├── quotes/route.ts
│   │   ├── historical/[ticker]/route.ts
│   │   ├── fundamentals/[ticker]/route.ts
│   │   ├── technical/[ticker]/route.ts
│   │   ├── search/route.ts
│   │   ├── screener/route.ts
│   │   ├── backtest/route.ts
│   │   └── health/route.ts
│   ├── layout.tsx
│   ├── page.tsx             # Main page
│   └── globals.css
├── components/
│   ├── Header.tsx
│   ├── Tabs.tsx
│   ├── Toast.tsx
│   ├── UI.tsx               # Reusable components
│   └── panels/              # Each feature panel
├── lib/
│   ├── providers/           # Multi-provider layer
│   │   ├── yahoo.ts
│   │   ├── finnhub.ts
│   │   ├── alphavantage.ts
│   │   └── index.ts         # Orchestrator
│   ├── cache.ts
│   ├── indicators.ts
│   └── api.ts               # Client helper
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.js
└── .env.example
```

## 📜 License

MIT — **BUKAN saran investasi.** DYOR.
