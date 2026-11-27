"use client";

import { createAuthClient } from "@neon/auth/next";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const auth = createAuthClient();

export default function NeonHyrja({ brenda }: { brenda: boolean }) {
  const router = useRouter();
  const [regjistrim, setRegjistrim] = useState(false);
  const [dukePritur, setDukePritur] = useState(false);
  const [mesazhi, setMesazhi] = useState("");

  async function dergo(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const forma = event ? new FormData(event.currentTarget) : null;
    const email = String(forma?.get("email") ?? "").trim();
    const password = String(forma?.get("password") ?? "");
    setDukePritur(true);
    setMesazhi("");

    try {
      const { error } = brenda
        ? await auth.signOut()
        : regjistrim
          ? await auth.signUp.email({ name: String(forma?.get("emri") ?? "").trim(), email, password })
          : await auth.signIn.email({ email, password });

      if (error) {
        setMesazhi(error.message || "Veprimi dështoi. Provo përsëri.");
        return;
      }

      if (regjistrim) {
        const { data } = await auth.getSession();
        if (!data?.user) {
          setRegjistrim(false);
          setMesazhi("Llogaria u krijua. Kontrollo emailin për verifikim, pastaj hyr.");
          return;
        }
      }
      router.refresh();
    } catch {
      setMesazhi("Nuk u lidhëm me shërbimin e hyrjes. Provo përsëri.");
    } finally {
      setDukePritur(false);
    }
  }

  return (
    <>
      {brenda ? (
        <button className="action" disabled={dukePritur} onClick={() => void dergo()}>Dil</button>
      ) : (
        <form className="panel-form" onSubmit={dergo}>
          {regjistrim && <label>Emri <input name="emri" autoComplete="name" required /></label>}
          <label>Email <input name="email" type="email" autoComplete="email" required /></label>
          <label>Fjalëkalimi <input name="password" type="password" minLength={8} autoComplete={regjistrim ? "new-password" : "current-password"} required /></label>
          <button className="action" disabled={dukePritur} type="submit">
            {regjistrim ? "Krijo llogari" : "Hyr"}
          </button>
          <button className="action" disabled={dukePritur} type="button" onClick={() => {
            setMesazhi("");
            setRegjistrim(!regjistrim);
          }}>
            {regjistrim ? "Kam llogari" : "Regjistrohu"}
          </button>
        </form>
      )}
      {mesazhi && <p role="status">{mesazhi}</p>}
    </>
  );
}
