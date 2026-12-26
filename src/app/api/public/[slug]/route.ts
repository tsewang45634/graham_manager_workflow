import { checkForm } from "@/lib/leads";
import { sendPublicForm } from "@/server/businesses";
import { getDb } from "@/server/db";
import { fail, ipOf, readBody, route } from "@/server/http";
import { publicFormSchema } from "@/server/validate";

export const POST = route(async (request: Request, { params }: { params: Promise<{ slug: string }> }) => {
  const read = await readBody(request, publicFormSchema);
  if ("error" in read) return read.error;
  const problem = read.body.website ? "Please try again." : checkForm(read.body.form);
  if (problem) return fail(400, problem);
  const sent = await sendPublicForm(await getDb(), (await params).slug, read.body, ipOf(request));
  if ("ticket" in sent) return Response.json(sent);
  return sent.problem === "busy" ? fail(429, "Too many tries. Please wait a few minutes.") : fail(404, "This page is closed now.");
});
