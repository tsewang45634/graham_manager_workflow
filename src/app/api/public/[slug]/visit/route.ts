import { redeemTicket } from "@/server/businesses";
import { getDb } from "@/server/db";
import { fail, readBody } from "@/server/http";
import { ticketSchema } from "@/server/validate";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const read = await readBody(request, ticketSchema);
  if ("error" in read) return read.error;
  const ok = await redeemTicket(await getDb(), (await params).slug, read.body.ticket, read.body.visitAt);
  return ok ? Response.json({ ok }) : fail(409, "We could not book this time. Please call us.");
}
