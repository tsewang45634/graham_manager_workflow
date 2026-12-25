import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicPage } from "@/components/PublicPage";

export const metadata: Metadata = { title: { absolute: "Apartments" } };

export default function Page() {
  return <Suspense fallback={<div className="site"><div /></div>}><PublicPage /></Suspense>;
}
