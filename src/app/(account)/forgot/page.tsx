import type { Metadata } from "next";
import { AccountForm } from "@/components/AccountForm";

export const metadata: Metadata = { title: "Forgot password" };

export default function Page() {
  return <AccountForm kind="forgot" />;
}
