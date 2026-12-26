import type { Metadata } from "next";
import { connection } from "next/server";
import { AccountForm } from "@/components/AccountForm";
import { isLocal } from "@/server/db";

export const metadata: Metadata = { title: "Forgot password" };

export default async function Page() {
  await connection();
  return <AccountForm kind="forgot" canReset={isLocal()} />;
}
