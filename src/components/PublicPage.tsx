"use client";
import { useParams } from "next/navigation";
import { BuyerFlow } from "./BuyerFlow";
import { isLive } from "@/lib/offers";
import { useApp } from "@/lib/store";

/** The page a buyer opens from an ad. ?src=facebook records where they came from. */
export function PublicPage() {
  const { slug } = useParams<{ slug: string }>();
  const app = useApp();
  if (!app) return <div className="site"><div /></div>;
  const ws = app.workspaces.find((w) => w.slug === slug);
  return <div className="site"><div>{ws && isLive(ws) ? <BuyerFlow ws={ws} /> : <div className="lp"><h2>This page is not live yet</h2><p>The business has not approved it.</p></div>}</div></div>;
}
