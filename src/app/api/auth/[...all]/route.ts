import { connection } from "next/server";
import { getAuth } from "@/server/auth";

async function handle(request: Request) {
  await connection();
  return (await getAuth()).handler(request);
}
export { handle as GET, handle as POST };
