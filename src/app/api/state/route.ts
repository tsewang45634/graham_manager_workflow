import { connection } from "next/server";
import { getUser } from "@/server/auth";
import { businessesOf } from "@/server/businesses";
import { getDb } from "@/server/db";
import { fail, route } from "@/server/http";
import type { ServerState } from "@/lib/sync";

export const GET = route(async (request: Request) => {
  // Without this, the build would run it once and open the database.
  await connection();
  const user = await getUser(request);
  if (!user) return fail(401, "Please log in");
  const state: ServerState = { user: { id: user.id, name: user.name, email: user.email }, businesses: await businessesOf(await getDb(), user.id) };
  return Response.json(state, { headers: { "cache-control": "no-store" } });
});
