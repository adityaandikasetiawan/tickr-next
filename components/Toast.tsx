'use client';
import { useEffect, useState } from 'react';

type ToastMsg = { id: number; message: string };

let push: (msg: string, ms?: number) => void = () => {};

export function toast(msg: string, ms = 3500) {
  push(msg, ms);
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  useEffect(() => {
    push = (message: string, ms = 3500) => {
      const id = Date.now() + Math.random();
      setToasts(t => [...t, { id, message }]);
      setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), ms);
    };
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map(t => (
        <div
          key={t.id}
          className="bg-[var(--bg-secondary)] border border-[var(--accent)] border-l-4 px-5 py-3 rounded text-xs animate-slide-in shadow-lg"
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
