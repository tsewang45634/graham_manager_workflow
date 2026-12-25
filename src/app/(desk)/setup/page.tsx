"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Building } from "@/components/Art";
import { Icon } from "@/components/Icon";
import { Steps } from "@/components/parts";
import { Head, useDesk } from "@/components/Shell";
import { FEATURES } from "@/lib/offers";
import type { Business } from "@/lib/types";

const WORK = ["Reading about your business", "Finding the best offer", "Finding your ideal customer"];

export default function Setup() {
  const { ws, edit } = useDesk();
  const router = useRouter();
  const [step, setStep] = useState(-1);

  useEffect(() => {
    if (step < 0) return;
    if (step >= WORK.length) return router.push("/offer");
    const t = setTimeout(() => setStep(step + 1), 650);
    return () => clearTimeout(t);
  }, [step, router]);
  // Next.js keeps this page in memory after you leave it, so start fresh next time.
  useEffect(() => () => setStep(-1), []);

  if (step >= 0) return <div className="build" role="status">{WORK.map((s, i) => <p key={s} className={i <= step ? "on" : ""}>{s}</p>)}</div>;

  const field = (key: keyof Business, max: number) => ({
    id: `business-${key}`, maxLength: max, value: ws.business[key],
    // The words changed, so the owner has to approve the ads again.
    onChange: (e: { target: { value: string } }) => { const { value } = e.target; edit((w) => { w.business[key] = value; w.approved = { page: false, ad: false, reel: false }; }); },
  });
  function finish() {
    edit((w) => { w.done = { ...w.done, setup: true }; });
    setStep(matchMedia("(prefers-reduced-motion: reduce)").matches ? WORK.length : 0);
  }

  return <>
    <Steps ws={ws} at="/setup" />
    <Head title="Tell us about your business" text="The AI uses this to make your ads. You can change it any time." />
    <div className="two">
      <div className="stack">
        <div className="card stack">
          <h2>Your business</h2>
          <label>Business name<input {...field("name", 40)} /></label>
          <label>Where are your apartments?<input {...field("area", 50)} /></label>
          <label>What do you do?<textarea rows={2} placeholder="For example: we rent 2-bedroom flats near the ring road" {...field("about", 300)} /></label>
          <div className="pair"><label>Lowest price to buy<input {...field("buy", 30)} /></label><label>Lowest price to rent<input {...field("rent", 30)} /></label></div>
        </div>
        <div className="card stack">
          <h2>What do your apartments have?</h2>
          <p>Press everything that is true.</p>
          <div className="row">{FEATURES.en.map((f, i) => {
            const on = ws.features.includes(i);
            return <button type="button" className="btn" key={f} aria-pressed={on} onClick={() => edit((w) => { w.features = on ? w.features.filter((x) => x !== i) : [...w.features, i].sort(); w.approved.page = false; })}>{on && <Icon name="check" />}{f}</button>;
          })}</div>
        </div>
        <div className="card stack">
          <h2>Which language do your buyers read?</h2>
          <div className="row">{(["en", "ne"] as const).map((l) => <button type="button" className="btn" key={l} aria-pressed={ws.lang === l} onClick={() => edit((w) => { if (w.lang !== l) { w.lang = l; w.approved.page = false; } })}>{ws.lang === l && <Icon name="check" />}{l === "en" ? "English" : "नेपाली"}</button>)}</div>
        </div>
      </div>
      <div className="art tall first"><Building /></div>
    </div>
    <div className="foot"><button type="button" className="btn go big" disabled={!ws.business.name.trim()} onClick={finish}>Next: pick an offer<Icon name="next" /></button></div>
  </>;
}
