import { connection } from "next/server";
import { getAuth } from "@/server/auth";
import { route } from "@/server/http";

const handle = route(async (request) => {
  await connection();
  return (await getAuth()).handler(request);
});
export { handle as GET, handle as POST };
