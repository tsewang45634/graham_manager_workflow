import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublicPage } from "@/components/PublicPage";
import { publicBusiness } from "@/server/businesses";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: { absolute: "Apartments" } };

async function Live({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const ws = await publicBusiness(await getDb(), (await params).slug);
  return ws ? <PublicPage ws={ws} /> : <div className="lp"><h2>This page is not open yet</h2><p>The business has not approved it.</p></div>;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <div className="site"><div><Suspense><Live params={params} /></Suspense></div></div>;
}
