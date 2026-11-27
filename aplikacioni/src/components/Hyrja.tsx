"use client";

import { signIn, signOut } from "next-auth/react";

import NeonHyrja from "./NeonHyrja";

export default function Hyrja({ brenda, neon }: { brenda: boolean; neon: boolean }) {
  if (neon) return <NeonHyrja brenda={brenda} />;
  return brenda ? (
    <button className="action" onClick={() => signOut({ callbackUrl: "/panel" })}>
      Dil
    </button>
  ) : (
    <button className="action" onClick={() => signIn("github", { callbackUrl: "/panel" })}>
      Hyr me GitHub
    </button>
  );
}
