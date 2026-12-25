"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Building, SCENES } from "@/components/Art";
import { BuyerFlow } from "@/components/BuyerFlow";
import { Head, useDesk } from "@/components/Shell";
import { copyOf, editKey, isLive, OFFERS } from "@/lib/offers";
import type { Field, Piece } from "@/lib/types";

const PIECES: { id: Piece; tab: string; name: string }[] = [
  { id: "page", tab: "Landing page", name: "landing page" }, { id: "ad", tab: "Meta ad", name: "Meta ad" }, { id: "reel", tab: "Reel", name: "reel" },
];
const FIELDS: Record<Piece, { id: Field; label: string; rows: number }[]> = {
  page: [{ id: "head", label: "Headline", rows: 2 }, { id: "sub", label: "Text under it", rows: 3 }, { id: "cta", label: "Button", rows: 1 }],
  ad: [{ id: "ad", label: "Ad text", rows: 7 }],
  reel: ([0, 1, 2, 3] as const).map((i) => ({ id: `r${i}` as Field, label: `Scene ${i + 1}`, rows: 1 })),
};

export default function Marketing() {
  const { ws, edit, toast } = useDesk();
  const [piece, setPiece] = useState<Piece>("page");
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const live = isLive(ws);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => (frame === 3 ? setPlaying(false) : setFrame(frame + 1)), 1800);
    return () => clearTimeout(t);
  }, [playing, frame]);

  const show = (p: Piece) => { setPiece(p); setPlaying(false); setFrame(0); };
  const write = (field: Field, value: string) => edit((w) => { w.edits[editKey(w.offer, field, w.lang)] = value; w.approved[piece] = false; });
  const now = PIECES.find((p) => p.id === piece)!;
  const Scene = SCENES[frame];

  function approve() {
    edit((w) => { w.approved[piece] = true; });
    const next = PIECES.find((p) => p.id !== piece && !ws.approved[p.id]);
    toast(next ? `Approved. Next, check the ${next.name}.` : "All approved. Your page is live in this demo.");
    if (next) show(next.id);
    window.scrollTo(0, 0);
  }
  async function copyLink(src: string) {
    try { await navigator.clipboard.writeText(`${window.location.origin}/p/${ws.slug}?src=${src}`); toast("Link copied."); } catch { toast("Could not copy. Open the page and copy the address."); }
  }

  return <>
    <Head title="Check what the AI made" text="Change any words you want. Approve all three to go live.">{live && <Link className="linkbtn go" href="/buyer">You are live. See it as a buyer</Link>}</Head>
    {live && <div className="note row"><b>Public page:</b><a href={`/p/${ws.slug}`} target="_blank" rel="noopener" style={{ color: "inherit" }}>/p/{ws.slug}</a>
      <button type="button" onClick={() => copyLink("facebook")}>Copy link for Facebook</button><button type="button" onClick={() => copyLink("instagram")}>Copy link for Instagram</button></div>}
    <div className="tabs">{PIECES.map((p) => <button type="button" key={p.id} aria-pressed={piece === p.id} onClick={() => show(p.id)}>{p.tab}{ws.approved[p.id] && " ✓"}</button>)}</div>
    <div className="two">
      <div className="stackv">
        {FIELDS[piece].map((f) => <label key={f.id}>{f.label}<textarea id={`copy-${f.id}`} rows={f.rows} maxLength={600} value={copyOf(ws, f.id)} onFocus={() => { if (piece === "reel") { setPlaying(false); setFrame(Number(f.id[1])); } }} onChange={(e) => write(f.id, e.target.value)} /></label>)}
        <div className="row">
          <button type="button" className="go" disabled={ws.approved[piece]} onClick={approve}>{ws.approved[piece] ? "Approved ✓" : `Approve the ${now.name}`}</button>
          {piece === "page" && ws.lang === "en" && <button type="button" onClick={() => { const { heads } = OFFERS[ws.offer]; write("head", heads[(heads.indexOf(copyOf(ws, "head")) + 1) % heads.length]); }}>Try another headline</button>}
          {piece === "reel" && <button type="button" onClick={() => { if (!playing) setFrame(0); setPlaying(!playing); }}>{playing ? "Stop" : "Play the reel"}</button>}
        </div>
        <p className="dim">{ws.approved[piece] ? "If you change the words, you approve it again." : "Waiting for your approval."}</p>
      </div>
      {piece === "page" && <div className="phone"><div className="scr"><BuyerFlow ws={ws} still /></div></div>}
      {piece === "ad" && <div className="ad"><header><b>{ws.business.name}</b><br /><span className="small" style={{ color: "#5c6066" }}>Sponsored</span></header><p style={{ whiteSpace: "pre-line" }}>{copyOf(ws, "ad")}</p><div className="art" style={{ borderRadius: 0, aspectRatio: 1.25 }}><Building /></div><footer><b>{copyOf(ws, "head", "en")}</b><span>Book now</span></footer></div>}
      {piece === "reel" && <div className="art reel"><Scene /><div className="dots">{SCENES.map((_, i) => <i key={i} className={i <= frame ? "on" : ""} />)}</div><p>{copyOf(ws, `r${frame}` as Field)}</p></div>}
    </div>
  </>;
}
