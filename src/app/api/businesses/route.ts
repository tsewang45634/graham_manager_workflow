import { getUser } from "@/server/auth";
import { createBusiness, MAX_BUSINESSES } from "@/server/businesses";
import { getDb } from "@/server/db";
import { fail, readBody, route } from "@/server/http";
import { newBusinessSchema } from "@/server/validate";

export const POST = route(async (request: Request) => {
  const user = await getUser(request);
  if (!user) return fail(401, "Please log in");
  const read = await readBody(request, newBusinessSchema);
  if ("error" in read) return read.error;
  const made = await createBusiness(await getDb(), user.id, read.body.name, read.body.sample);
  return made ? Response.json(made) : fail(409, `You can have ${MAX_BUSINESSES} businesses.`);
});
