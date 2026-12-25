"use client";
import { useState } from "react";
import { addByHand, SOURCES, toSource } from "@/lib/leads";
import { Icon } from "./Icon";
import { useDesk } from "./Shell";

/** For people who call or walk in, so they never touch the web form. */
export function AddLead({ onClose }: { onClose: () => void }) {
  const { ws, edit, toast, openLead } = useDesk();
  const [problem, setProblem] = useState<string | null>(null);

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "");
    const input = {
      name: text("name"), phone: text("phone"), want: text("want") === "Rent" ? "Rent" as const : "Buy" as const,
      bedrooms: Number(text("bedrooms")), source: toSource(text("source")), soon: form.has("soon"), talked: form.has("talked"),
    };
    const id = crypto.randomUUID();
    // Try it on a copy first, so a mistake never reaches the saved list.
    const result = addByHand(structuredClone(ws), input, id);
    if ("problem" in result) return setProblem(result.problem);
    if (!result.known) edit((w) => { addByHand(w, input, id); });
    onClose();
    openLead(result.lead.id);
    toast(result.known ? "This number is already in your list. Here it is." : `${result.lead.name} is in your list.`);
  }

  return (
    <form className="stack" onSubmit={save} onChange={() => setProblem(null)} noValidate>
      <div className="row between"><h2>Add a person</h2><button type="button" className="btn" onClick={onClose}><Icon name="close" />Close</button></div>
      <label>Name<input id="add-name" name="name" maxLength={60} autoFocus autoComplete="off" /></label>
      <label>Phone number<input id="add-phone" name="phone" type="tel" inputMode="tel" placeholder="98XXXXXXXX" autoComplete="off" /></label>
      <div className="pair" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <label>They want to<select id="add-want" name="want"><option value="Buy">Buy</option><option value="Rent">Rent</option></select></label>
        <label>Bedrooms<select id="add-bedrooms" name="bedrooms" defaultValue="2">{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></label>
      </div>
      <label>How did they find you?<select id="add-source" name="source" defaultValue="direct">{SOURCES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
      <div>
        <label className="check"><input id="add-talked" type="checkbox" name="talked" defaultChecked />We talked to them</label>
        <label className="check"><input id="add-soon" type="checkbox" name="soon" />They want to move soon</label>
      </div>
      {problem && <p className="problem" role="alert">{problem}</p>}
      <button className="btn go big"><Icon name="plus" />Add this person</button>
    </form>
  );
}
