"use client";
import { useEffect, useRef, useState } from "react";
import { agoLabel, dayLabel, timeLabel } from "@/lib/dates";
import { addNote, advice, fillTemplate, followUpPlan, LOST_REASONS, ONBOARDING, setStage, sourceLabel } from "@/lib/leads";
import { bandOf, isOpen, scoreOf } from "@/lib/scoring";
import type { Lead } from "@/lib/types";
import { Icon } from "./Icon";
import { LeadActions } from "./LeadActions";
import { BandTag, Meter, ScoreList, Slots } from "./parts";
import { useDesk } from "./Shell";

export type LeadMode = "view" | "book" | "lost" | "delete";

export function LeadDialog({ lead, start, onClose }: { lead: Lead; start: LeadMode; onClose: () => void }) {
  const { ws, edit, toast } = useDesk();
  const [mode, setMode] = useState(start);
  const [note, setNote] = useState("");
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!box.current?.open) box.current?.showModal(); }, []);

  const change = (fn: (l: Lead) => void) => edit((w) => { const l = w.leads.find((x) => x.id === lead.id); if (l) fn(l); });
  const open = isOpen(lead);
  const plan = followUpPlan(lead, ws.followUps);
  const words = { name: lead.name.split(" ")[0], area: ws.business.area, business: ws.business.name };
  const back = <button type="button" className="btn plain" onClick={() => setMode("view")}><Icon name="back" />Back</button>;

  return (
    <dialog ref={box} onClose={onClose} onClick={(e) => e.target === e.currentTarget && box.current?.close()} aria-label={`Details of ${lead.name}`}>
      <div className="row between" style={{ flexWrap: "nowrap", alignItems: "start" }}>
        <div>
          <h1 style={{ fontSize: 30 }}>{lead.name}</h1>
          <p>Wants to {lead.want.toLowerCase()} a {lead.bedrooms}-bedroom</p>
          <p className="dim">{lead.phone}. {sourceLabel(lead.source)}, {agoLabel(lead.createdAt)}</p>
        </div>
        <button type="button" className="btn" onClick={() => box.current?.close()}><Icon name="close" />Close</button>
      </div>

      {mode === "lost" && <div className="card stack" style={{ marginBlock: 18 }}>
        <h2>Why did they say no?</h2>
        <div className="actions" style={{ margin: 0 }}>{LOST_REASONS.map((reason) => <button type="button" className="btn" key={reason} onClick={() => { change((l) => setStage(l, "lost", { reason })); setMode("view"); toast("Saved. They now get monthly messages."); }}>{reason}</button>)}</div>
        <div>{back}</div>
      </div>}
      {mode === "delete" && <div className="card stack" style={{ marginBlock: 18 }}>
        <h2>Delete {lead.name}?</h2><p>Their number, notes and visit are deleted too. You cannot get them back.</p>
        <div className="row"><button type="button" className="btn go" onClick={() => { edit((w) => { w.leads = w.leads.filter((l) => l.id !== lead.id); }); onClose(); toast(`${lead.name} is deleted.`); }}><Icon name="trash" />Yes, delete</button>{back}</div>
      </div>}
      {mode === "book" && <div className="card stack" style={{ marginBlock: 18 }}>
        <h2>Pick a time for the visit</h2>
        <Slots onPick={(visitAt) => { change((l) => setStage(l, "booked", { visitAt })); setMode("view"); toast("The visit is booked."); }} />
        <div>{back}</div>
      </div>}
      {mode === "view" && (open ? <div className="actions">
        <LeadActions lead={lead} />
        <button type="button" className="btn" onClick={() => setMode("book")}><Icon name="calendar" />{lead.visit ? "Change time" : "Book visit"}</button>
        <button type="button" className="btn ok" onClick={() => { change((l) => setStage(l, "won")); toast("Well done! Now welcome the new customer."); }}><Icon name="check" />They said yes</button>
        <button type="button" className="btn plain" onClick={() => setMode("lost")}><Icon name="close" />They said no</button>
      </div> : <div className="actions"><button type="button" className="btn" onClick={() => change((l) => setStage(l, "contacted"))}><Icon name="again" />They are interested again</button></div>)}

      <div className="two">
        <div className="stack">
          <div className="card stack">
            <div className="row"><span className="big-n">{scoreOf(lead)}</span><span className="dim">points</span>{open ? <BandTag band={bandOf(lead)} /> : <span className={`tag ${lead.stage === "won" ? "ok" : "cold"}`}>{lead.stage === "won" ? "Customer" : "Said no"}</span>}</div>
            <p><b>{advice(lead)}</b></p>
            <Meter lead={lead} />
            <h2>Why they have these points</h2>
            <ScoreList lead={lead} />
          </div>
        </div>
        <div className="stack">
          {lead.stage === "won" && <div className="card">
            <h2>Welcome the new customer</h2>
            {ONBOARDING.map((step, i) => (
              <label key={step} className="check"><input type="checkbox" id={`step-${i}`} checked={lead.onboarding[i]} onChange={(e) => { const on = e.target.checked; change((l) => { l.onboarding[i] = on; }); }} />{step}</label>
            ))}
          </div>}
          <h2>Messages and notes</h2>
          <ul className="notes">
            {lead.notes.map((n, i) => <li key={i}><b>{n.text}</b><br />{agoLabel(n.at)}, {timeLabel(n.at)}</li>)}
            {lead.visit && <li><b>Visit {dayLabel(lead.visit.at)}, {timeLabel(lead.visit.at)}</b><br />We remind them 24 hours and 1 hour before</li>}
            {plan.status === "running"
              ? plan.steps.map(({ rule, at, sent }) => <li key={rule.id}><b>{sent ? `Sent on ${rule.label.toLowerCase()}` : `We send this ${dayLabel(at)}`}</b><br />{fillTemplate(rule.text, words)}</li>)
              : <li><b>{plan.status === "failed" ? "A message failed" : "Auto messages stopped"}</b><br />{plan.why}</li>}
          </ul>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); const text = note.trim(); if (text) { change((l) => addNote(l, text)); setNote(""); } }}>
            <label>Write a note<input id="note" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></label>
            <button className="btn" disabled={!note.trim()}>Save note</button>
          </form>
          {mode === "view" && <button type="button" className="btn plain" onClick={() => { setMode("delete"); box.current?.scrollTo(0, 0); }}><Icon name="trash" />Delete this person</button>}
        </div>
      </div>
    </dialog>
  );
}
