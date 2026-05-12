'use client';
import { useEffect, useState } from 'react';
import { api, fmt } from '@/lib/api';
import { Card, Button, Spinner, Alert, Input } from '../UI';
import { toast } from '../Toast';
import clsx from 'clsx';

export default function WatchlistPanel({
  watchlist, setWatchlist, onOpenTicker
}: {
  watchlist: string[]; setWatchlist: (w: string[]) => void; onOpenTicker: (t: string) => void;
}) {
  const [quotes, setQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState('');

  useEffect(() => { refresh(); }, [watchlist.length]);

  useEffect(() => {
    const t = setInterval(refresh, 60_000);
    return () => clearInterval(t);
  }, [watchlist]);

  async function refresh() {
    if (watchlist.length === 0) { setQuotes([]); return; }
    setLoading(true);
    try {
      const data: any = await api('/quotes', { method: 'POST', body: JSON.stringify({ tickers: watchlist }) });
      setQuotes(data);
    } catch (e: any) {
      toast('⚠ ' + e.message);
    }
    setLoading(false);
  }

  function add() {
    const v = input.trim().toUpperCase();
    if (!v) return;
    if (watchlist.includes(v)) { toast('⚠ ' + v + ' sudah ada'); return; }
    setWatchlist([...watchlist, v]);
    setInput('');
    toast('✓ ' + v + ' ditambahkan');
  }

  function remove(idx: number) {
    const t = watchlist[idx];
    setWatchlist(watchlist.filter((_, i) => i !== idx));
    toast('Removed: ' + t);
  }

  function clear() {
    if (!confirm('Hapus semua watchlist?')) return;
    setWatchlist([]);
  }

  return (
    <div className="animate-fade-in">
      <div className="flex gap-3 mb-6 flex-wrap">
        <Input value={input} onChange={setInput} placeholder="Tambah ticker (BBCA)" />
        <Button onClick={add}>+ TAMBAH</Button>
        <Button variant="secondary" onClick={refresh}>{loading ? <Spinner /> : '⟳ REFRESH'}</Button>
        <Button variant="danger" onClick={clear}>CLEAR</Button>
      </div>

      <Alert>💡 Auto-refresh setiap 60 detik. Data tersimpan di browser (localStorage).</Alert>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px]">
                <th className="text-left p-3">Ticker</th>
                <th className="text-left p-3">Nama</th>
                <th className="text-left p-3">Harga</th>
                <th className="text-left p-3">Change</th>
                <th className="text-left p-3">Volume</th>
                <th className="text-left p-3">Update</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {watchlist.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-[var(--text-secondary)]">Watchlist kosong.</td></tr>
              ) : quotes.map((q: any, i: number) => q.error ? (
                <tr key={i} className="border-t border-[var(--border)]">
                  <td className="p-3">{watchlist[i]}</td>
                  <td colSpan={5} className="p-3 text-[var(--bear)] text-[11px]">{q.error}</td>
                  <td className="p-3"><button className="text-[var(--text-secondary)]" onClick={() => remove(i)}>✕</button></td>
                </tr>
              ) : (
                <tr key={i} className="border-t border-[var(--border)] hover:bg-[var(--bg-tertiary)]">
                  <td className="p-3">
                    <button className="text-[var(--accent)] font-bold hover:underline" onClick={() => onOpenTicker(q.symbol.replace('.JK', ''))}>
                      {q.symbol.replace('.JK', '')}
                    </button>
                  </td>
                  <td className="p-3 text-[11px]">{q.shortName || '—'}</td>
                  <td className="p-3">{fmt.num(q.price, 2)}</td>
                  <td className={clsx('p-3', q.changePercent >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]')}>
                    {fmt.pct(q.changePercent)}
                  </td>
                  <td className="p-3">{fmt.big(q.volume)}</td>
                  <td className="p-3 text-[var(--text-secondary)] text-[11px]">{new Date(q.timestamp).toLocaleTimeString('id-ID')}</td>
                  <td className="p-3">
                    <button className="text-[var(--text-secondary)] hover:text-[var(--bear)]" onClick={() => remove(i)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
