'use client';
import React, { createContext, useContext, useEffect, useRef } from 'react';
import { EngageConfig, EngageEvent } from '../types';

const Ctx = createContext<{log:(e:EngageEvent)=>void} | null>(null);

export function EngageProvider({ config, children }:{config?:EngageConfig; children:React.ReactNode}) {
  const batch = useRef<EngageEvent[]>([]);
  const lastFlush = useRef<number>(Date.now());
  const sessionId = useRef<string>(config?.sessionId ?? (typeof crypto !== 'undefined' ? crypto.randomUUID() : Math.random().toString(36).slice(2)));
  const apiBase = config?.apiBase ?? '/api/engage';
  const consent = config?.consent ?? true;

  const flush = async () => {
    if (!consent || batch.current.length===0) return;
    const payload = { userId: config?.userId ?? 'anon', sessionId: sessionId.current, events: batch.current };
    batch.current = [];
    try {
      await fetch(`${apiBase}/events`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload), keepalive:true });
    } catch {}
  };

  useEffect(() => {
    const batchMs = Number((globalThis as any).process?.env?.NEXT_PUBLIC_ENGAGE_BATCH_MS) || 1000;
    const id = setInterval(() => {
      if (Date.now() - lastFlush.current >= batchMs) {
        lastFlush.current = Date.now();
        flush();
      }
    }, 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const handleBeforeUnload = () => flush();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  const log = (e:EngageEvent) => {
    if (!consent) return;
    batch.current.push(e);
  };

  // Page + scroll + focus
  useEffect(() => {
    const onVis = () => log({ t: document.hidden ? 'BLUR' : 'FOCUS', ts: Date.now() });
    document.addEventListener('visibilitychange', onVis);
    log({ t:'PAGE_VIEW', url: location.pathname, ts: Date.now() });
    const onScroll = () => {
      const depth = Math.min(1, (window.scrollY + window.innerHeight) / (document.body.scrollHeight || window.innerHeight));
      log({ t:'SCROLL', depth, ts: Date.now() });
    };
    window.addEventListener('scroll', onScroll, { passive:true });
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Keystroke timing (no content)
  useEffect(() => {
    let last = Date.now();
    const onKey = (e:KeyboardEvent) => {
      const now = Date.now();
      const ms = now - last;
      last = now;
      if (ms < 5000) log({ t:'KEY_INTERVAL', ms, key: e.key === 'Backspace' ? 'Backspace': undefined, ts: now });
      if (e.key === 'Backspace') log({ t:'BACKSPACE', ts: Date.now() });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Mouse sampling (aggregates only: idle flag; speed/dist omitted for privacy)
  useEffect(() => {
    let lastT = Date.now(), moved = false;
    const onMove = () => { moved = true; lastT = Date.now(); };
    window.addEventListener('mousemove', onMove);
    const hz = Number((globalThis as any).process?.env?.NEXT_PUBLIC_ENGAGE_SAMPLE_HZ) || 8;
    const timer = setInterval(() => {
      const now = Date.now();
      const idle = !moved || (now - lastT) > 1500;
      moved = false;
      // speed/dist kept as zeros; adjust if you decide to compute them
      log({ t:'MOUSE_SAMPLE', speed: 0, dist: 0, idle, ts: now });
    }, 1000/hz);
    return () => { window.removeEventListener('mousemove', onMove); clearInterval(timer); };
  }, []);

  return <Ctx.Provider value={{ log }}>{children}</Ctx.Provider>;
}

export const useEngage = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('EngageProvider missing');
  return c.log;
};
