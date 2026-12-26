import { getUser } from "@/server/auth";
import { isMember, saveChange } from "@/server/businesses";
import { getDb } from "@/server/db";
import { fail, readBody } from "@/server/http";
import { changeSchema } from "@/server/validate";

export async function POST(request: Request) {
  const user = await getUser(request);
  if (!user) return fail(401, "Please log in");
  const read = await readBody(request, changeSchema);
  if ("error" in read) return read.error;
  const db = await getDb();
  if (!(await isMember(db, user.id, read.body.businessId))) return fail(404, "Business not found");
  return Response.json(await saveChange(db, read.body));
}
