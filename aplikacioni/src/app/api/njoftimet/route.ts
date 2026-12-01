import { lexoNjoftimet, headersPersonale, pergjigjjaGabim } from "@/lib/njoftimet";

export const dynamic = "force-dynamic";

export async function GET() {
  try { return Response.json(await lexoNjoftimet(), { headers: headersPersonale }); }
  catch (error) { return pergjigjjaGabim(error); }
}
