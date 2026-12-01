import "server-only";
import { perdoruesiIm } from "./auth";
import { getSql } from "./db";
import { GabimGjendjeje } from "./gjendja";

export type Njoftim = {
  id: string;
  kerkesaId: string;
  udhetimiId: string;
  shoferi: string;
  lloji: "e_pranuar";
  createdAt: string;
  readAt: string | null;
};
export type HistoriaNjoftimeve = { perdoruesi: string; njoftimet: Njoftim[] };
export type DetajetKerkeses = {
  id: string;
  udhetimiId: string;
  nisja: string;
  destinacioni: string;
  ora: string;
  vende: number;
  statusi: "ne_pritje" | "e_pranuar";
  njoftimiId: string | null;
  readAt: string | null;
};

export const headersPersonale = { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" };

export function pergjigjjaGabim(error: unknown) {
  return Response.json(
    { error: error instanceof GabimGjendjeje ? error.message : "Shërbimi nuk është i disponueshëm. Provo përsëri." },
    { status: error instanceof GabimGjendjeje ? error.status : 503, headers: headersPersonale },
  );
}

function kontrolloId(id: string) {
  if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > BigInt("9223372036854775807")) {
    throw new GabimGjendjeje(400, "ID e pavlefshme.");
  }
}

async function marresiIm() {
  const user = await perdoruesiIm();
  if (!user) throw new GabimGjendjeje(401, "Hyr në llogari për njoftimet e tua.");
  return user.id;
}

export async function lexoNjoftimet(): Promise<HistoriaNjoftimeve> {
  const marresi = await marresiIm();
  const sql = getSql();
  const rows = await sql`
    SELECT n.id::text, n.kerkesa_id::text AS "kerkesaId", k.udhetimi_id AS "udhetimiId",
      COALESCE(p.emri, 'Shoferi') AS shoferi, n.lloji,
      n.created_at AS "createdAt", n.read_at AS "readAt"
    FROM njoftimet n JOIN kerkesat k ON k.id = n.kerkesa_id
      JOIN udhetimet u ON u.id = k.udhetimi_id
      LEFT JOIN profilet p ON p.github_id = u.shofer_id
    WHERE n.marresi_id = ${marresi} AND k.udhetari_id = ${marresi}
    ORDER BY n.created_at DESC, n.id DESC
  `;
  return { perdoruesi: marresi, njoftimet: rows as Njoftim[] };
}

export async function lexoKerkesen(id: string): Promise<DetajetKerkeses> {
  kontrolloId(id);
  const marresi = await marresiIm();
  const sql = getSql();
  const rows = await sql`
    SELECT k.id::text, k.udhetimi_id AS "udhetimiId", k.statusi,
      u.nisja, u.destinacioni, u.ora, u.vende,
      n.id::text AS "njoftimiId", n.read_at AS "readAt"
    FROM kerkesat k JOIN udhetimet u ON u.id = k.udhetimi_id
      LEFT JOIN njoftimet n ON n.kerkesa_id = k.id AND n.marresi_id = ${marresi}
    WHERE k.id = ${id}::bigint AND k.udhetari_id = ${marresi}
  `;
  if (!rows[0]) throw new GabimGjendjeje(404, "Kërkesa nuk u gjet për këtë përdorues.");
  return rows[0] as DetajetKerkeses;
}

export async function shenoLeximin(id: string) {
  kontrolloId(id);
  const marresi = await marresiIm();
  const sql = getSql();
  const rows = await sql`
    UPDATE njoftimet n SET read_at = COALESCE(n.read_at, NOW())
    WHERE n.id = ${id}::bigint AND n.marresi_id = ${marresi}
      AND EXISTS (SELECT 1 FROM kerkesat k WHERE k.id = n.kerkesa_id AND k.udhetari_id = ${marresi})
    RETURNING n.id::text, n.read_at AS "readAt"
  `;
  if (!rows[0]) throw new GabimGjendjeje(404, "Njoftimi nuk u gjet për këtë përdorues.");
  return rows[0] as { id: string; readAt: string };
}
