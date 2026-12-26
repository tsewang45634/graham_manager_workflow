import type { Metadata } from "next";
import { AccountForm } from "@/components/AccountForm";

export const metadata: Metadata = { title: "Make your account" };

export default function Page() {
  return <AccountForm kind="signup" />;
}
