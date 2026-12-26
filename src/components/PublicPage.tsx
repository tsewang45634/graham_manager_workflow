"use client";
import { useRef } from "react";
import type { PublicBusiness } from "@/lib/sync";
import { BuyerFlow, type BuyerDoor } from "./BuyerFlow";

/** The page a buyer opens from an ad. ?src=facebook records where they came from. */
export function PublicPage({ ws }: { ws: PublicBusiness }) {
  const ticket = useRef("");
  const trap = useRef<HTMLInputElement>(null);

  async function post(path: string, body: unknown): Promise<{ problem: string } | { ok: true; ticket?: string }> {
    const answer = await fetch(`/api/public/${ws.slug}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const result = await answer.json().catch(() => ({}));
    return answer.ok ? { ok: true, ticket: result.ticket } : { problem: answer.status < 500 && result.error ? result.error : "Something went wrong. Please try again." };
  }
  const door: BuyerDoor = {
    send: async (form, sawPrices) => {
      const source = new URLSearchParams(window.location.search).get("src")?.slice(0, 30) ?? null;
      const result = await post("", { form, source, sawPrices, website: trap.current?.value ?? "" });
      if ("ticket" in result) ticket.current = result.ticket ?? "";
      return result;
    },
    opened: () => { void post("/visit", { ticket: ticket.current, visitAt: null }).catch(() => {}); },
    book: (at) => post("/visit", { ticket: ticket.current, visitAt: at.toISOString() }),
  };
  return <>
    <BuyerFlow ws={ws} door={door} />
    <input ref={trap} className="hidden" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
  </>;
}
