"use client";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Head, useDesk } from "@/components/Shell";
import { fillTemplate } from "@/lib/leads";

export default function FollowUps() {
  const { ws, edit } = useDesk();
  const [open, setOpen] = useState<string | null>(null);
  const words = { name: "Aarati", area: ws.business.area, business: ws.business.name };

  const item = (id: string, title: string, text: string, save: (text: string) => void, on?: boolean, toggle?: () => void) => (
    <section className="card stack" key={id} style={{ marginBottom: 14 }}>
      <div className="row between"><h2>{title}</h2>{on !== undefined && <span className={`tag ${on ? "ok" : "cold"}`}>{on ? "On" : "Off"}</span>}</div>
      {open === id ? <>
        <label>Words in the message<textarea id={`text-${id}`} rows={4} maxLength={600} value={text} onChange={(e) => save(e.target.value)} /></label>
        <p className="small dim">{"{name}"} becomes the person’s name, {"{area}"} your area, and {"{business}"} your business name.</p>
      </> : <p className="msg" style={{ background: "var(--ok)", maxWidth: "60ch" }}>{fillTemplate(text, words)}</p>}
      <div className="row">
        <button type="button" className={`btn${open === id ? " go" : ""}`} onClick={() => setOpen(open === id ? null : id)}><Icon name={open === id ? "check" : "edit"} />{open === id ? "I am done" : "Change the words"}</button>
        {toggle && <button type="button" className="btn plain" onClick={toggle}>{on ? "Turn off" : "Turn on"}</button>}
      </div>
    </section>
  );

  return <>
    <Head title="Messages we send for you" text="They stop when the person writes back or books a visit. This shows how they look for Aarati." />
    {item("en", "Right away, in English", ws.instant.en, (t) => edit((w) => { w.instant.en = t; }))}
    {item("ne", "Right away, in Nepali", ws.instant.ne, (t) => edit((w) => { w.instant.ne = t; }))}
    {ws.followUps.map((r, i) => item(r.id, r.day === 30 ? "Every month" : `After ${r.day} day${r.day === 1 ? "" : "s"}`, r.text, (t) => edit((w) => { w.followUps[i].text = t; }), r.on, () => edit((w) => { w.followUps[i].on = !w.followUps[i].on; })))}
  </>;
}
