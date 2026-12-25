"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Building } from "@/components/Art";
import { Head, useDesk } from "@/components/Shell";
import { FEATURES } from "@/lib/offers";
import type { Business } from "@/lib/types";

const STEPS = ["Reading your business", "Choosing the best offer", "Finding your ideal customer"];

export default function Setup() {
  const { ws, edit } = useDesk();
  const router = useRouter();
  const [step, setStep] = useState(-1);

  useEffect(() => {
    if (step < 0) return;
    if (step >= STEPS.length) return router.push("/offer");
    const t = setTimeout(() => setStep(step + 1), 650);
    return () => clearTimeout(t);
  }, [step, router]);

  if (step >= 0) return <div className="build" role="status">{STEPS.map((s, i) => <p key={s} className={i <= step ? "on" : ""}>{s}</p>)}</div>;

  const field = (key: keyof Business, max: number) => ({
    id: `business-${key}`, maxLength: max, value: ws.business[key],
    // The words changed, so the owner has to approve the pieces again.
    onChange: (e: { target: { value: string } }) => { const { value } = e.target; edit((w) => { w.business[key] = value; w.approved = { page: false, ad: false, reel: false }; }); },
  });

  return <>
    <Head title="Tell the AI about your business" text="You do this once. The AI uses it for every offer, page and ad.">
      <button type="button" className="go" disabled={!ws.business.name.trim()} onClick={() => setStep(matchMedia("(prefers-reduced-motion: reduce)").matches ? STEPS.length : 0)}>Let the AI build my plan</button>
    </Head>
    <div className="two start">
      <div className="stackv">
        <div className="pair"><label>Business name<input {...field("name", 40)} /></label><label>Area<input {...field("area", 50)} /></label></div>
        <label>What do you do?<textarea rows={2} placeholder="For example: we rent 2-bedroom flats near the ring road" {...field("about", 300)} /></label>
        <div className="pair"><label>To buy, from<input {...field("buy", 30)} /></label><label>To rent, from<input {...field("rent", 30)} /></label></div>
        <div className="zone stackv">
          <h2>The AI asks what is missing</h2>
          <p>Buyers often ask about these. Which ones do you have?</p>
          <div className="row">{FEATURES.en.map((f, i) => (
            <button type="button" key={f} aria-pressed={ws.features.includes(i)} onClick={() => edit((w) => {
              w.features = w.features.includes(i) ? w.features.filter((x) => x !== i) : [...w.features, i].sort();
              w.approved.page = false;
            })}>{f}</button>
          ))}</div>
          <p>Which language should buyers see first?</p>
          <div className="row">{(["en", "ne"] as const).map((l) => <button type="button" key={l} aria-pressed={ws.lang === l} onClick={() => edit((w) => { if (w.lang !== l) { w.lang = l; w.approved.page = false; } })}>{l === "en" ? "English" : "नेपाली"}</button>)}</div>
        </div>
      </div>
      <div className="art" style={{ height: "100%", minHeight: 460 }}><div style={{ position: "absolute", inset: 0 }}><Building /></div></div>
    </div>
  </>;
}
