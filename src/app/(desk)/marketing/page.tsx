"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Building, SCENES } from "@/components/Art";
import { BuyerFlow } from "@/components/BuyerFlow";
import { Icon, type IconName } from "@/components/Icon";
import { Steps } from "@/components/parts";
import { Head, useDesk } from "@/components/Shell";
import { copyOf, editKey, isLive, OFFERS } from "@/lib/offers";
import type { Field, Piece } from "@/lib/types";

const PIECES: { id: Piece; tab: string; name: string; icon: IconName; about: string }[] = [
  { id: "page", tab: "Web page", name: "web page", icon: "phone", about: "People land here after they press your ad. They fill in the form on it." },
  { id: "ad", tab: "Ad", name: "ad", icon: "ads", about: "This shows on Facebook and Instagram." },
  { id: "reel", tab: "Reel", name: "reel", icon: "play", about: "A short video for Instagram and Facebook, with four scenes." },
];
const FIELDS: Record<Piece, { id: Field; label: string; rows: number }[]> = {
  page: [{ id: "head", label: "Big text", rows: 2 }, { id: "sub", label: "Small text", rows: 3 }, { id: "cta", label: "Words on the button", rows: 1 }],
  ad: [{ id: "ad", label: "Words in the ad", rows: 7 }],
  reel: ([0, 1, 2, 3] as const).map((i) => ({ id: `r${i}` as Field, label: `Scene ${i + 1}`, rows: 1 })),
};

export default function Marketing() {
  const { ws, edit, toast } = useDesk();
  const [piece, setPiece] = useState<Piece>(() => PIECES.find((p) => !ws.approved[p.id])?.id ?? "page");
  const [editing, setEditing] = useState(false);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const live = isLive(ws);
  const now = PIECES.find((p) => p.id === piece)!;
  const approved = ws.approved[piece];
  const Scene = SCENES[frame];

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => (frame === 3 ? setPlaying(false) : setFrame(frame + 1)), 1800);
    return () => clearTimeout(t);
  }, [playing, frame]);

  const show = (p: Piece) => { setPiece(p); setPlaying(false); setFrame(0); setEditing(false); };
  const write = (field: Field, value: string) => edit((w) => { w.edits[editKey(w.offer, field, w.lang)] = value; w.approved[piece] = false; });

  function approve() {
    edit((w) => { w.approved[piece] = true; w.done = { setup: true, offer: true }; });
    const next = PIECES.find((p) => p.id !== piece && !ws.approved[p.id]);
    toast(next ? `Approved. Now check the ${next.name}.` : "All approved. Your page is live in this demo.");
    if (next) show(next.id);
    window.scrollTo(0, 0);
  }
  async function copyLink(src: string) {
    try { await navigator.clipboard.writeText(`${window.location.origin}/p/${ws.slug}?src=${src}`); toast("Link copied."); } catch { toast("Could not copy. Open the page and copy the address."); }
  }

  return <>
    <Steps ws={ws} at="/marketing" />
    {live ? <section className="next"><div><h2>Your page is live</h2><p>Open it, or copy the link for your ad.</p></div><div className="row">
      <a className="btn go" href={`/p/${ws.slug}`} target="_blank" rel="noopener"><Icon name="phone" />Open my page</a>
      <button type="button" className="btn" onClick={() => copyLink("facebook")}><Icon name="link" />Facebook link</button><button type="button" className="btn" onClick={() => copyLink("instagram")}><Icon name="link" />Instagram link</button>
    </div></section> : <Head title="Check your ads" text={`The AI made three things. Approve each one. ${PIECES.filter((p) => ws.approved[p.id]).length} of 3 done.`} />}

    <div className="pieces">{PIECES.map((p) => (
      <button type="button" className="btn" key={p.id} aria-pressed={piece === p.id} onClick={() => show(p.id)}><Icon name={p.icon} />{p.tab}<span className={`tag ${ws.approved[p.id] ? "ok" : "warm"}`}>{ws.approved[p.id] ? "Approved" : "To check"}</span></button>
    ))}</div>

    <div className="two">
      <div className="card stack">
        <h2>{editing ? `Change the ${now.name}` : approved ? `Your ${now.name}` : `Is this ${now.name} okay?`}</h2>
        {editing ? <>
          {FIELDS[piece].map((f) => <label key={f.id}>{f.label}<textarea id={`copy-${f.id}`} rows={f.rows} maxLength={600} value={copyOf(ws, f.id)} onFocus={() => { if (piece === "reel") { setPlaying(false); setFrame(Number(f.id[1])); } }} onChange={(e) => write(f.id, e.target.value)} /></label>)}
          {piece === "page" && ws.lang === "en" && <button type="button" className="btn" onClick={() => { const { heads } = OFFERS[ws.offer]; write("head", heads[(heads.indexOf(copyOf(ws, "head")) + 1) % heads.length]); }}><Icon name="again" />Give me another big text</button>}
          <button type="button" className="btn go" onClick={() => setEditing(false)}><Icon name="check" />I am done</button>
        </> : <>
          <p>{now.about}</p>
          {approved ? <p className="tag ok" style={{ justifySelf: "start" }}><Icon name="check" />You approved this</p> : <button type="button" className="btn go big" onClick={approve}><Icon name="check" />Yes, approve it</button>}
          <button type="button" className="btn" onClick={() => setEditing(true)}><Icon name="edit" />Change the words</button>
          {piece === "reel" && <button type="button" className="btn" onClick={() => { if (!playing) setFrame(0); setPlaying(!playing); }}><Icon name={playing ? "stop" : "play"} />{playing ? "Stop" : "Play the reel"}</button>}
          <p className="small dim">{approved ? "If you change the words, you approve it again." : "Nothing goes public until you approve it."}</p>
        </>}
      </div>
      {piece === "page" && <div className="phone first"><div className="scr"><BuyerFlow ws={ws} still /></div></div>}
      {piece === "ad" && <div className="ad first"><header><b>{ws.business.name}</b><br /><span className="small" style={{ background: "none", padding: 0, color: "#5c6066" }}>Sponsored</span></header><p style={{ whiteSpace: "pre-line" }}>{copyOf(ws, "ad")}</p><div className="art"><Building /></div><footer><b>{copyOf(ws, "head", "en")}</b><span>Book now</span></footer></div>}
      {piece === "reel" && <div className="art reel first"><Scene /><div className="dots">{SCENES.map((_, i) => <i key={i} className={i <= frame ? "on" : ""} />)}</div><p>{copyOf(ws, `r${frame}` as Field)}</p></div>}
    </div>
    <div className="foot"><Link className="btn plain" href="/offer"><Icon name="back" />Back</Link>{live && <Link className="btn go big" href="/buyer">Next: try it as a buyer<Icon name="next" /></Link>}</div>
  </>;
}
