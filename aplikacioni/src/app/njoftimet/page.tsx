"use client";

import Link from "next/link";
import { useNjoftimet } from "@/components/NjoftimetProvider";

export default function Njoftimet() {
  const { historia, lidhja, rilexo } = useNjoftimet();
  return (
    <main>
      <Link href="/">← Kthehu te udhëtimet</Link>
      <h1>Njoftimet e mia</h1>
      {lidhja === "loading" && <p role="status">Po lexojmë njoftimet…</p>}
      {lidhja === "login" && <p><Link href="/panel">Hyr në llogari</Link> për njoftimet e tua.</p>}
      {lidhja === "reconnecting" && <p role="alert">Po rilidhemi · të dhënat mund të jenë të vjetra.</p>}
      {historia && <>
        {historia.njoftimet.length === 0 && <p>Ende pa njoftime.</p>}
        <div className="trip-list" data-testid="notifications-list">
          {historia.njoftimet.map(n => <article className="trip-card" key={n.id} data-notification-id={n.id}>
            <p>N-{n.id} · <strong>{n.readAt ? "I lexuar" : "I palexuar"}</strong></p>
            <h2>{n.shoferi} e pranoi kërkesën</h2>
            <p>Kërkesa K-{n.kerkesaId} · udhëtimi {n.udhetimiId}</p>
            <p><time dateTime={n.createdAt}>{new Date(n.createdAt).toLocaleString("sq-AL")}</time></p>
            <Link className="action" href={`/kerkesa/${n.kerkesaId}`}>Hap kërkesën K-{n.kerkesaId}</Link>
          </article>)}
        </div>
      </>}
      <button className="action" onClick={rilexo}>Rilexo njoftimet</button>
      <p>Njoftimi mbetet në histori pasi lexohet.</p>
    </main>
  );
}
