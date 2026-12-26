"use client";
import { useRef, useState } from "react";
import { cap, dayLabel, timeLabel } from "@/lib/dates";
import { checkForm, fillTemplate, type FormInput } from "@/lib/leads";
import { copyOf, FEATURES } from "@/lib/offers";
import type { PublicBusiness } from "@/lib/sync";
import { TEXT } from "@/lib/text";
import type { Lang } from "@/lib/types";
import { Building } from "./Art";
import { Slots } from "./parts";

/** Where the form goes. The public page sends it to the server, and the owner's test keeps it in the app. */
export interface BuyerDoor {
  send: (form: FormInput, sawPrices: boolean) => Promise<{ problem: string } | { ok: true }>;
  /** The buyer opened the visit times. */
  opened: () => void;
  book: (at: Date) => Promise<{ problem: string } | { ok: true }>;
}
interface Props {
  ws: PublicBusiness;
  start?: FormInput;
  /** Without a door this is only a picture of the page. Used where the owner approves it. */
  door?: BuyerDoor;
  onPrices?: () => void;
}
const BLANK: FormInput = { name: "", phone: "", want: "Buy", when: "soon", agree: false };

/** What the buyer sees: landing page, form, instant reply, booking. */
export function BuyerFlow({ ws, start = BLANK, door, onPrices }: Props) {
  const still = !door;
  const [lang, setLang] = useState<Lang>(ws.lang);
  const [form, setForm] = useState(start);
  const [prices, setPrices] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [picking, setPicking] = useState(false);
  const [visit, setVisit] = useState<Date | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const shown = still ? ws.lang : lang;
  const t = TEXT[shown];
  const set = (part: Partial<FormInput>) => setForm((f) => ({ ...f, ...part }));

  /** Runs one step at a time and shows what went wrong. */
  async function run(step: () => Promise<{ problem: string } | { ok: true }>) {
    if (busy) return false;
    setBusy(true);
    setError("");
    const result = await step().catch(() => ({ problem: "No connection. Please try again." }));
    setBusy(false);
    if ("problem" in result) setError(result.problem);
    return !("problem" in result);
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const problem = checkForm(form);
    if (problem) return setError(problem);
    if (!door || !(await run(() => door.send(form, prices)))) return;
    setSent(true);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
  }
  async function pick(at: Date) {
    if (door && (await run(() => door.book(at)))) setVisit(at);
  }

  if (sent) {
    return <>
      <div className="wa-top" ref={top}>{ws.business.name}<br /><span className="small" style={{ fontWeight: 400 }}>{t.auto}</span></div>
      <div className="wa">
        <p className="msg">{fillTemplate(ws.instant[shown], { name: form.name.trim().split(" ")[0], area: ws.business.area, business: ws.business.name })}</p>
        {visit ? <>
          <p className="msg me">{cap(dayLabel(visit))}, {timeLabel(visit)}</p>
          <p className="msg">{t.done} {dayLabel(visit)}, {timeLabel(visit)}.{"\n\n"}{t.remind}</p>
        </> : picking
          ? <Slots onPick={pick} />
          : <button type="button" className="btn go" onClick={() => { door?.opened(); setPicking(true); }}>{t.pick}</button>}
        {error && <p className="msg err" role="alert">{error}</p>}
      </div>
    </>;
  }

  return <>
    <div className="lp-hero" ref={top}>
      <div className="lp-top"><span>{ws.business.name}</span>{!still && <button type="button" className="btn" onClick={() => setLang(lang === "en" ? "ne" : "en")}>{t.other}</button>}</div>
      <Building />
    </div>
    <div className="lp" lang={shown}>
      <h2>{copyOf(ws, "head", shown)}</h2>
      <p>{copyOf(ws, "sub", shown)}</p>
      <p className="dim">{ws.business.area}</p>
      <div className="chips">{ws.features.map((i) => <span key={i}>{FEATURES[shown][i]}</span>)}</div>
      {prices || still
        ? <div className="price"><div><span>{t.b3}</span><b>{ws.business.buy}</b></div><div><span>{t.r2}</span><b>{ws.business.rent}</b></div></div>
        : <button type="button" className="btn" onClick={() => { setPrices(true); onPrices?.(); }}>{t.see}</button>}
      {still ? <button type="button" className="btn go" tabIndex={-1}>{copyOf(ws, "cta", shown)}</button> : (
        <form className="lp" noValidate onSubmit={send}>
          <label>{t.name}<input id="buyer-name" maxLength={40} autoComplete="name" value={form.name} onChange={(e) => set({ name: e.target.value })} /></label>
          <label>{t.phone}<input id="buyer-phone" inputMode="tel" maxLength={18} autoComplete="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} /></label>
          <label>{t.want}<select id="buyer-want" value={form.want} onChange={(e) => set({ want: e.target.value as FormInput["want"] })}><option value="Buy">{t.buy}</option><option value="Rent">{t.rent}</option></select></label>
          <label>{t.when}<select id="buyer-when" value={form.when} onChange={(e) => set({ when: e.target.value as FormInput["when"] })}><option value="soon">{t.w1}</option><option value="later">{t.w2}</option><option value="looking">{t.w3}</option></select></label>
          <label className="check"><input type="checkbox" id="buyer-agree" checked={form.agree} onChange={(e) => set({ agree: e.target.checked })} />{t.ok}</label>
          {error && <p className="err" role="alert">{error}</p>}
          <button className="btn go big" disabled={busy}>{copyOf(ws, "cta", shown)}</button>
        </form>
      )}
    </div>
  </>;
}
