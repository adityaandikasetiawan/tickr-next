'use client';
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Tabs from '@/components/Tabs';
import ToastContainer, { toast } from '@/components/Toast';
import DashboardPanel from '@/components/panels/Dashboard';
import RecommendationPanel from '@/components/panels/Recommendation';
import TopPicksPanel from '@/components/panels/TopPicks';
import ComparePanel from '@/components/panels/Compare';
import TechnicalPanel from '@/components/panels/Technical';
import FundamentalPanel from '@/components/panels/Fundamental';
import ScreenerPanel from '@/components/panels/Screener';
import WatchlistPanel from '@/components/panels/Watchlist';
import AlertsPanel from '@/components/panels/Alerts';
import BacktestPanel from '@/components/panels/Backtest';
import PortfolioPanel from '@/components/panels/Portfolio';

export default function Home() {
  const [tab, setTab] = useState('dashboard');
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [portfolio, setPortfolio] = useState<any[]>([]);
  const [techTicker, setTechTicker] = useState('BBCA');
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage on mount (client-only)
  useEffect(() => {
    try {
      const w = localStorage.getItem('tickr_watchlist');
      const a = localStorage.getItem('tickr_alerts');
      const p = localStorage.getItem('tickr_portfolio');
      setWatchlist(w ? JSON.parse(w) : ['BBCA', 'BBRI', 'TLKM']);
      setAlerts(a ? JSON.parse(a) : []);
      setPortfolio(p ? JSON.parse(p) : [{ ticker: 'BBCA', lot: 10, avg: 9000 }]);
    } catch {}
    setHydrated(true);
  }, []);

  // Persist
  useEffect(() => { if (hydrated) localStorage.setItem('tickr_watchlist', JSON.stringify(watchlist)); }, [watchlist, hydrated]);
  useEffect(() => { if (hydrated) localStorage.setItem('tickr_alerts', JSON.stringify(alerts)); }, [alerts, hydrated]);
  useEffect(() => { if (hydrated) localStorage.setItem('tickr_portfolio', JSON.stringify(portfolio)); }, [portfolio, hydrated]);

  function addToWatchlist(t: string) {
    const v = t.trim().toUpperCase();
    if (!v) return;
    if (watchlist.includes(v)) { toast('⚠ ' + v + ' sudah ada'); return; }
    setWatchlist([...watchlist, v]);
    toast('✓ ' + v + ' ditambahkan ke watchlist');
  }

  function openTicker(t: string) {
    setTechTicker(t);
    setTab('technical');
  }

  return (
    <>
      <Header />
      <Tabs active={tab} onChange={setTab} />
      <main className="p-3 sm:p-6 max-w-[1700px] mx-auto">
        {tab === 'dashboard' && <DashboardPanel onAddWatchlist={addToWatchlist} onOpenTicker={openTicker} />}
        {tab === 'recommend' && <RecommendationPanel onAddWatchlist={addToWatchlist} />}
        {tab === 'toppicks' && <TopPicksPanel onAddWatchlist={addToWatchlist} onOpenTicker={openTicker} />}
        {tab === 'compare' && <ComparePanel onAddWatchlist={addToWatchlist} onOpenTicker={openTicker} />}
        {tab === 'technical' && <TechnicalPanel onAddWatchlist={addToWatchlist} key={techTicker} />}
        {tab === 'fundamental' && <FundamentalPanel />}
        {tab === 'screener' && <ScreenerPanel onAddWatchlist={addToWatchlist} onOpenTicker={openTicker} />}
        {tab === 'watchlist' && <WatchlistPanel watchlist={watchlist} setWatchlist={setWatchlist} onOpenTicker={openTicker} />}
        {tab === 'alerts' && <AlertsPanel alerts={alerts} setAlerts={setAlerts} />}
        {tab === 'backtest' && <BacktestPanel />}
        {tab === 'portfolio' && <PortfolioPanel portfolio={portfolio} setPortfolio={setPortfolio} onOpenTicker={openTicker} />}
      </main>
      <footer className="text-center py-8 text-[var(--text-secondary)] text-[10px] tracking-wider border-t border-[var(--border)] mt-10 px-3">
        TICKR v1.0 // Next.js + Multi-Provider (Yahoo / Finnhub / Alpha Vantage) • Real-time data • Bukan saran investasi • DYOR
      </footer>
      <ToastContainer />
    </>
  );
}
