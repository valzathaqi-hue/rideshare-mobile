import { shenoLeximin, headersPersonale, pergjigjjaGabim } from "@/lib/njoftimet";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: RouteContext<"/api/njoftimet/[id]/lexuar">) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return Response.json({ error: "Origjinë e palejuar." }, { status: 403, headers: headersPersonale });
  }
  try { return Response.json(await shenoLeximin((await context.params).id), { headers: headersPersonale }); }
  catch (error) { return pergjigjjaGabim(error); }
}
