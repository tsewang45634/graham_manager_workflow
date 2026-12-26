import "server-only";
import type { z } from "zod";
import { NoDatabase } from "./db";

export const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Wraps every route, so a missing online database gives a clear answer. */
export const route = <A extends unknown[]>(work: (request: Request, ...rest: A) => Promise<Response>) => async (request: Request, ...rest: A) => {
  try { return await work(request, ...rest); } catch (e) {
    if (!(e instanceof NoDatabase)) throw e;
    console.error(e.message);
    return fail(503, "The database is not connected yet.");
  }
};

/** Another website must not be able to save things with this person's login. */
function sameSite(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try { return new URL(origin).host === host; } catch { return false; }
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<{ body: T } | { error: Response }> {
  if (!sameSite(request) || !request.headers.get("content-type")?.startsWith("application/json")) return { error: fail(403, "Not allowed") };
  const raw = await request.text();
  if (raw.length > 2_000_000) return { error: fail(413, "Too big") };
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return { error: fail(400, "Not readable") }; }
  const parsed = schema.safeParse(json);
  return parsed.success ? { body: parsed.data } : { error: fail(400, parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")) };
}

export const ipOf = (request: Request) => request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
