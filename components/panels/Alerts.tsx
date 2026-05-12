'use client';
import { useEffect, useState } from 'react';
import { api, fmt } from '@/lib/api';
import { Card, Button, StatCard, Badge, Alert as UIAlert } from '../UI';
import { toast } from '../Toast';

interface Alert {
  id: number;
  ticker: string;
  cond: 'above' | 'below';
  target: number;
  note: string;
  status: 'active' | 'triggered';
  created: string;
  currentPrice: number | null;
  triggeredAt?: string;
}

export default function AlertsPanel({ alerts, setAlerts }: {
  alerts: Alert[]; setAlerts: (a: Alert[]) => void;
}) {
  const [form, setForm] = useState({ ticker: '', cond: 'above' as const, price: '', note: '' });
  const [lastCheck, setLastCheck] = useState<string>('—');

  useEffect(() => { check(); const t = setInterval(check, 60_000); return () => clearInterval(t); }, [alerts.length]);

  async function check() {
    const active = alerts.filter(a => a.status === 'active');
    if (active.length === 0) { setLastCheck(new Date().toLocaleTimeString('id-ID')); return; }
    try {
      const tickers = [...new Set(active.map(a => a.ticker))];
      const data: any = await api('/quotes', { method: 'POST', body: JSON.stringify({ tickers }) });
      const priceMap: Record<string, number> = {};
      data.forEach((q: any) => { if (!q.error) priceMap[q.symbol.replace('.JK', '')] = q.price; });

      let triggered = 0;
      const updated = alerts.map(a => {
        if (a.status !== 'active') return a;
        const price = priceMap[a.ticker];
        if (price == null) return a;
        const hit = (a.cond === 'above' && price >= a.target) || (a.cond === 'below' && price <= a.target);
        if (hit) {
          triggered++;
          const msg = `🔔 ${a.ticker} ${a.cond === 'above' ? '≥' : '≤'} ${fmt.num(a.target)} (now: ${fmt.num(price)})`;
          toast(msg, 6000);
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('TICKR Alert', { body: msg });
          }
          return { ...a, status: 'triggered' as const, triggeredAt: new Date().toISOString(), currentPrice: price };
        }
        return { ...a, currentPrice: price };
      });
      if (triggered > 0 || updated.some((a, i) => a.currentPrice !== alerts[i].currentPrice)) {
        setAlerts(updated);
      }
      setLastCheck(new Date().toLocaleTimeString('id-ID'));
    } catch (e) { console.warn(e); }
  }

  async function add() {
    const t = form.ticker.trim().toUpperCase();
    const target = parseFloat(form.price);
    if (!t || isNaN(target)) { toast('⚠ Lengkapi ticker & target'); return; }
    try {
      await api('/quote/' + t);
    } catch {
      toast('⚠ Ticker tidak valid: ' + t);
      return;
    }
    setAlerts([...alerts, {
      id: Date.now(),
      ticker: t, cond: form.cond, target, note: form.note,
      status: 'active', created: new Date().toISOString(), currentPrice: null
    }]);
    setForm({ ticker: '', cond: 'above', price: '', note: '' });
    toast('✓ Alert ditambahkan');
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  function remove(idx: number) {
    setAlerts(alerts.filter((_, i) => i !== idx));
  }

  const Field = ({ label, children }: any) => (
    <div>
      <label className="block text-[10px] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">{label}</label>
      {children}
    </div>
  );
  const inputCls = "w-full bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)] px-2.5 py-2 text-xs rounded focus:outline-none focus:border-[var(--accent)]";

  return (
    <div className="animate-fade-in">
      <UIAlert>
        ⚠ Alert berjalan saat tab terbuka. Browser akan minta izin notifikasi. Auto-check tiap 60 detik dengan harga real.
      </UIAlert>

      <Card className="mb-4 border-dashed">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Field label="Ticker">
            <input value={form.ticker} onChange={e => setForm({ ...form, ticker: e.target.value })} placeholder="BBCA" className={inputCls + ' uppercase'} />
          </Field>
          <Field label="Kondisi">
            <select value={form.cond} onChange={e => setForm({ ...form, cond: e.target.value as any })} className={inputCls}>
              <option value="above">Di atas (≥)</option>
              <option value="below">Di bawah (≤)</option>
            </select>
          </Field>
          <Field label="Target Price">
            <input type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="9500" className={inputCls} />
          </Field>
          <Field label="Catatan">
            <input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="Resistance" className={inputCls} />
          </Field>
          <div className="flex items-end"><Button onClick={add} className="w-full">+ ALERT</Button></div>
        </div>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <StatCard label="Total" value={alerts.length} />
        <StatCard label="Aktif" value={alerts.filter(a => a.status === 'active').length} valueClass="text-[var(--bull)]" />
        <StatCard label="Triggered" value={alerts.filter(a => a.status === 'triggered').length} valueClass="text-[var(--accent)]" />
        <StatCard label="Cek Terakhir" value={<span className="text-sm">{lastCheck}</span>} />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px]">
                <th className="text-left p-3">Status</th>
                <th className="text-left p-3">Ticker</th>
                <th className="text-left p-3">Kondisi</th>
                <th className="text-left p-3">Target</th>
                <th className="text-left p-3">Current</th>
                <th className="text-left p-3">Catatan</th>
                <th className="text-left p-3">Dibuat</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {alerts.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-[var(--text-secondary)]">Belum ada alert.</td></tr>
              ) : alerts.map((a, i) => (
                <tr key={a.id} className="border-t border-[var(--border)] hover:bg-[var(--bg-tertiary)]">
                  <td className="p-3"><Badge variant={a.status === 'active' ? 'active' : 'triggered'}>{a.status.toUpperCase()}</Badge></td>
                  <td className="p-3 text-[var(--accent)] font-bold">{a.ticker}</td>
                  <td className="p-3">{a.cond === 'above' ? '≥' : '≤'}</td>
                  <td className="p-3">{fmt.num(a.target)}</td>
                  <td className="p-3">{a.currentPrice ? fmt.num(a.currentPrice, 2) : '—'}</td>
                  <td className="p-3 text-[var(--text-secondary)] text-[11px]">{a.note || '—'}</td>
                  <td className="p-3 text-[var(--text-secondary)] text-[11px]">{new Date(a.created).toLocaleString('id-ID')}</td>
                  <td className="p-3"><button className="text-[var(--text-secondary)] hover:text-[var(--bear)]" onClick={() => remove(i)}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
