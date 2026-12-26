"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { Steps } from "@/components/parts";
import { Head, useDesk } from "@/components/Shell";
import { OFFERS } from "@/lib/offers";

export default function OfferPage() {
  const { ws, edit } = useDesk();
  const router = useRouter();
  const offer = OFFERS[ws.offer];
  return <>
    <Steps ws={ws} at="/offer" />
    <Head title="Pick one offer" text="An offer is a good reason to call you, like a free ride. The AI has three ideas." />
    <div className="offers">{OFFERS.map((o, i) => {
      const on = ws.offer === i;
      return (
        <section key={o.name} className={`card offer${on ? " on" : ""}`}>
          {i === 0 && <div><span className="tag warm">AI’s first choice</span></div>}
          <h2>{o.name}</h2><p>{o.why}</p>
          <button type="button" className={`btn${on ? " ok" : ""}`} aria-pressed={on} onClick={() => edit((w) => { if (w.offer !== i) { w.offer = i; w.approved = { page: false, ad: false, reel: false }; } })}>{on ? <><Icon name="check" />Chosen</> : "Choose this"}</button>
        </section>
      );
    })}</div>
    <section className="card stack"><h2>Best for {offer.who}</h2><dl className="pair">{offer.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
    <div className="foot">
      <Link className="btn plain" href="/setup"><Icon name="back" />Back</Link>
      <button type="button" className="btn go big" onClick={() => { edit((w) => { w.done = { ...w.done, setup: true, offer: true }; }); router.push("/marketing"); }}>Next: check the ads<Icon name="next" /></button>
    </div>
  </>;
}
