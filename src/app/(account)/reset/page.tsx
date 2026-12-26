import type { Metadata } from "next";
import { AccountForm } from "@/components/AccountForm";

export const metadata: Metadata = { title: "New password" };

export default function Page() {
  return <AccountForm kind="reset" />;
}
