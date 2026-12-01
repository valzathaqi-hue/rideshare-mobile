"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useNjoftimet } from "./NjoftimetProvider";
import type { DetajetKerkeses } from "@/lib/njoftimet";

export default function KerkesaPersonale({ id }: { id: string }) {
  const { konfirmoLeximin } = useNjoftimet();
  const [kerkesa, setKerkesa] = useState<DetajetKerkeses | null>(null);
  const [mesazhi, setMesazhi] = useState("Po lexojmë kërkesën…");
  const [nePritje, setNePritje] = useState(false);
  const [prova, setProva] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let mbyllur = false;
    const afati = setTimeout(() => controller.abort(), 15000);
    async function hap() {
      try {
        const response = await fetch(`/api/kerkesat/${encodeURIComponent(id)}`, {
          credentials: "same-origin", cache: "no-store", signal: controller.signal,
        });
        const data = await response.json();
        if (mbyllur) return;
        if (!response.ok) {
          setKerkesa(null);
          setMesazhi(data.error || "Kërkesa nuk mund të hapet.");
          return;
        }
        setKerkesa(data);
        if (!data.njoftimiId) { setMesazhi("Kërkesa ende nuk ka njoftim përgjigjeje."); return; }
        if (data.readAt) { konfirmoLeximin(data.njoftimiId, data.readAt); setMesazhi("Njoftimi është i lexuar."); return; }
        setNePritje(true);
        setMesazhi("Po ruajmë leximin…");
        const leximi = await fetch(`/api/njoftimet/${encodeURIComponent(data.njoftimiId)}/lexuar`, {
          method: "POST", credentials: "same-origin", cache: "no-store", signal: controller.signal,
        });
        const result = await leximi.json();
        if (mbyllur) return;
        if (!leximi.ok) throw new Error("Leximi nuk u ruajt.");
        konfirmoLeximin(result.id, result.readAt);
        setKerkesa({ ...data, readAt: result.readAt });
        setMesazhi(`Njoftimi N-${result.id} u shënua si i lexuar.`);
      } catch {
        if (!mbyllur) setMesazhi("Nuk u konfirmua leximi. Njoftimi mbetet i palexuar derisa serveri ta konfirmojë. Provo sërish.");
      } finally {
        clearTimeout(afati);
        if (!mbyllur) setNePritje(false);
      }
    }
    void hap();
    return () => { mbyllur = true; controller.abort(); clearTimeout(afati); };
  }, [id, prova, konfirmoLeximin]);

  return <main>
    <Link href="/njoftimet">← Kthehu te njoftimet</Link>
    <h1>Detajet · K-{id}</h1>
    {kerkesa && <article className="trip-card" data-testid="request-details" data-request-id={kerkesa.id}>
      <h2>Kërkesa K-{kerkesa.id} · udhëtimi {kerkesa.udhetimiId}</h2>
      <p>{kerkesa.nisja} → {kerkesa.destinacioni} · {kerkesa.ora}</p>
      <p>Statusi: <strong>{kerkesa.statusi === "e_pranuar" ? "U pranua" : "Në pritje"}</strong></p>
      <p>Vende të lira: <strong data-testid="request-seats">{kerkesa.vende}</strong></p>
      <Link href={`/udhetimi/${kerkesa.udhetimiId}`}>Shiko udhëtimin</Link>
    </article>}
    <p role="status" data-testid="read-status">{mesazhi}</p>
    <button className="action" disabled={nePritje} onClick={() => setProva(n => n + 1)}>Provo sërish</button>
  </main>;
}
