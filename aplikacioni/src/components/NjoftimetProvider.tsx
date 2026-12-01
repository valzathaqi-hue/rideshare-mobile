"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { HistoriaNjoftimeve, Njoftim } from "@/lib/njoftimet";

type Lidhja = "loading" | "online" | "reconnecting" | "login";
type Konteksti = {
  historia: HistoriaNjoftimeve | null;
  lidhja: Lidhja;
  rilexo: () => void;
  konfirmoLeximin: (id: string, readAt: string) => void;
};
const KontekstiNjoftimeve = createContext<Konteksti | null>(null);

export function useNjoftimet() {
  const context = useContext(KontekstiNjoftimeve);
  if (!context) throw new Error("Mungon konteksti i njoftimeve.");
  return context;
}

export default function NjoftimetProvider({ children }: { children: React.ReactNode }) {
  const [historia, setHistoria] = useState<HistoriaNjoftimeve | null>(null);
  const [lidhja, setLidhja] = useState<Lidhja>("loading");
  const [toast, setToast] = useState<Njoftim | null>(null);
  const kontrolli = useRef({ rilexo: () => {} });

  const rilexo = useCallback(() => kontrolli.current.rilexo(), []);
  const konfirmoLeximin = useCallback((id: string, readAt: string) => {
    setHistoria(old => old ? { ...old, njoftimet: old.njoftimet.map(n => n.id === id ? { ...n, readAt } : n) } : old);
    setToast(old => old?.id === id ? null : old);
    kontrolli.current.rilexo();
  }, []);

  useEffect(() => {
    let mbyllur = false;
    let leximi: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let versioni = 0;
    let perserite = false;
    let perdoruesi: string | null = null;
    let pare = new Set<string>();

    function rilexoTani() {
      clearTimeout(timer);
      versioni++;
      if (leximi) { perserite = true; leximi.abort(); }
      else void lexo();
    }
    async function lexo() {
      if (mbyllur || leximi) return;
      if (!navigator.onLine) {
        setLidhja("reconnecting");
        timer = setTimeout(rilexoTani, 5000);
        return;
      }
      const controller = new AbortController();
      leximi = controller;
      const kyVersion = ++versioni;
      const afati = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch("/api/njoftimet", {
          credentials: "same-origin", cache: "no-store", signal: controller.signal,
        });
        if (mbyllur || kyVersion !== versioni) return;
        if (response.status === 401) {
          perdoruesi = null;
          pare = new Set();
          setHistoria(null);
          setToast(null);
          setLidhja("login");
          return;
        }
        if (!response.ok) throw new Error("Leximi dështoi.");
        const data: HistoriaNjoftimeve = await response.json();
        if (mbyllur || kyVersion !== versioni) return;
        if (typeof data.perdoruesi !== "string" || !Array.isArray(data.njoftimet)) throw new Error("Histori e pavlefshme.");
        if (perdoruesi !== data.perdoruesi) {
          // Ngarkimi fillestar per secilin identitet eshte histori, jo alarm.
          perdoruesi = data.perdoruesi;
          pare = new Set(data.njoftimet.map(n => n.id));
          setToast(null);
        } else {
          const teReja = data.njoftimet.filter(n => !pare.has(n.id));
          data.njoftimet.forEach(n => pare.add(n.id));
          if (teReja.length) setToast(teReja[0]);
        }
        setHistoria(data);
        setLidhja("online");
      } catch {
        if (!mbyllur && kyVersion === versioni) setLidhja("reconnecting");
      } finally {
        clearTimeout(afati);
        leximi = null;
        if (!mbyllur) {
          if (perserite) { perserite = false; void lexo(); }
          else timer = setTimeout(rilexoTani, 5000);
        }
      }
    }
    function offline() {
      clearTimeout(timer);
      versioni++;
      leximi?.abort();
      setLidhja("reconnecting");
    }
    kontrolli.current = { rilexo: rilexoTani };
    window.addEventListener("online", rilexoTani);
    window.addEventListener("offline", offline);
    void lexo();
    return () => {
      mbyllur = true;
      versioni++;
      clearTimeout(timer);
      leximi?.abort();
      kontrolli.current = { rilexo: () => {} };
      window.removeEventListener("online", rilexoTani);
      window.removeEventListener("offline", offline);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(timer);
  }, [toast]);

  const palexuar = historia?.njoftimet.filter(n => !n.readAt).length;
  return (
    <KontekstiNjoftimeve.Provider value={{ historia, lidhja, rilexo, konfirmoLeximin }}>
      <nav className="notifications-nav" aria-label="Njoftimet personale">
        <Link href="/">RideShare</Link>
        <Link href="/njoftimet">Njoftimet <strong data-testid="unread-count">{palexuar ?? "—"}</strong></Link>
        {lidhja === "reconnecting" && <span role="status">Pa lidhje · pamja e fundit</span>}
      </nav>
      {toast && <aside className="notification-toast" role="status" data-testid="notification-toast" data-notification-id={toast.id}>
        <p>{toast.shoferi} e pranoi kërkesën K-{toast.kerkesaId}.</p>
        <Link href={`/kerkesa/${toast.kerkesaId}`}>Hap kërkesën K-{toast.kerkesaId}</Link>
        <button type="button" onClick={() => setToast(null)} aria-label="Mbyll njoftimin">×</button>
      </aside>}
      {children}
    </KontekstiNjoftimeve.Provider>
  );
}
