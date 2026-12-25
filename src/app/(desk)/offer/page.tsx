"use client";
import { useRouter } from "next/navigation";
import { Head, useDesk } from "@/components/Shell";
import { OFFERS } from "@/lib/offers";

export default function OfferPage() {
  const { ws, edit } = useDesk();
  const router = useRouter();
  const offer = OFFERS[ws.offer];
  return <>
    <Head title="The AI picked an offer for you" text="It suggests three. Choose the one you like, then approve it.">
      <button type="button" className="go" onClick={() => router.push("/marketing")}>Approve this offer</button>
    </Head>
    <div className="offers">{OFFERS.map((o, i) => (
      <button type="button" key={o.name} aria-pressed={ws.offer === i} onClick={() => edit((w) => { if (w.offer !== i) { w.offer = i; w.approved = { page: false, ad: false, reel: false }; } })}>
        <h2>{o.name}</h2><span>{o.why}</span>{i === 0 && <b>AI’s first choice</b>}
      </button>
    ))}</div>
    <div className="two">
      <div className="zone stackv"><h2>Ideal customer: {offer.who}</h2><dl className="pair">{offer.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
      <div className="stackv"><h2>What the AI makes next</h2><ul className="ev"><li>A landing page with a form</li><li>An ad for Facebook and Instagram</li><li>A short reel with four scenes</li></ul><p className="dim">Nothing goes public until you approve it.</p></div>
    </div>
  </>;
}
