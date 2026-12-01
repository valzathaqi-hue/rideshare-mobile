import { lexoKerkesen, headersPersonale, pergjigjjaGabim } from "@/lib/njoftimet";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: RouteContext<"/api/kerkesat/[id]">) {
  try { return Response.json(await lexoKerkesen((await context.params).id), { headers: headersPersonale }); }
  catch (error) { return pergjigjjaGabim(error); }
}
