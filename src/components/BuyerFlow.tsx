"use client";
import { useRef, useState } from "react";
import { cap, dayLabel, timeLabel } from "@/lib/dates";
import { addEvent, checkForm, fillTemplate, setStage, submitForm, toSource, type FormInput } from "@/lib/leads";
import { copyOf, FEATURES } from "@/lib/offers";
import { updateWorkspace } from "@/lib/store";
import { TEXT } from "@/lib/text";
import type { Lang, Lead, Workspace } from "@/lib/types";
import { Building } from "./Art";
import { Slots } from "./parts";

interface Props {
  ws: Workspace;
  start?: FormInput;
  /** A picture of the page, with no form. Used where the owner approves it. */
  still?: boolean;
  onLead?: (lead: Lead, known: boolean) => void;
  onPrices?: () => void;
}
const BLANK: FormInput = { name: "", phone: "", want: "Buy", when: "soon", agree: false };

/** What the buyer sees: landing page, form, instant reply, booking. */
export function BuyerFlow({ ws, start = BLANK, still, onLead, onPrices }: Props) {
  const [lang, setLang] = useState<Lang>(ws.lang);
  const [form, setForm] = useState(start);
  const [prices, setPrices] = useState(false);
  const [error, setError] = useState("");
  const [leadId, setLeadId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const shown = still ? ws.lang : lang;
  const t = TEXT[shown];
  const set = (part: Partial<FormInput>) => setForm((f) => ({ ...f, ...part }));
  const lead = ws.leads.find((l) => l.id === leadId);

  function send(e: React.FormEvent) {
    e.preventDefault();
    const problem = checkForm(form);
    if (problem) return setError(problem);
    setError("");
    const source = toSource(new URLSearchParams(window.location.search).get("src"));
    const id = crypto.randomUUID();
    let result: ReturnType<typeof submitForm> | undefined;
    updateWorkspace(ws.id, (w) => { result = submitForm(w, form, { source, sawPrices: prices, id }); });
    if (!result) return;
    setLeadId(result.lead.id);
    onLead?.(result.lead, result.known);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
  }
  const changeLead = (fn: (l: Lead) => void) => updateWorkspace(ws.id, (w) => { const l = w.leads.find((x) => x.id === leadId); if (l) fn(l); });

  if (lead) {
    const booked = lead.stage === "booked" && lead.visit;
    return <>
      <div className="wa-top" ref={top}>{ws.business.name}<br /><span className="small" style={{ fontWeight: 400 }}>{t.auto}</span></div>
      <div className="wa">
        <p className="msg">{fillTemplate(ws.instant[shown], { name: lead.name.split(" ")[0], area: ws.business.area, business: ws.business.name })}</p>
        {booked ? <>
          <p className="msg me">{cap(dayLabel(lead.visit!.at))}, {timeLabel(lead.visit!.at)}</p>
          <p className="msg">{t.done} {dayLabel(lead.visit!.at)}, {timeLabel(lead.visit!.at)}.{"\n\n"}{t.remind}</p>
        </> : picking
          ? <Slots onPick={(visitAt) => changeLead((l) => setStage(l, "booked", { visitAt }))} />
          : <button type="button" className="btn go" onClick={() => { changeLead((l) => addEvent(l, "clicked")); setPicking(true); }}>{t.pick}</button>}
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
          <button className="btn go big">{copyOf(ws, "cta", shown)}</button>
        </form>
      )}
    </div>
  </>;
}
