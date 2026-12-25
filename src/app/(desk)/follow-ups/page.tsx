"use client";
import { Head, useDesk } from "@/components/Shell";

export default function FollowUps() {
  const { ws, edit } = useDesk();
  return <>
    <Head title="Messages that send themselves" text="They stop when a person replies, opens the booking link or books a visit." />
    <p className="note">Write {"{name}"}, {"{area}"} or {"{business}"} and the right words are filled in for each person.</p>
    {(["en", "ne"] as const).map((lang) => (
      <div className="rule" key={lang}><div><h2>Instant reply</h2><p className="dim">{lang === "en" ? "English" : "नेपाली"}</p></div>
        <textarea id={`instant-${lang}`} aria-label={`Instant reply, ${lang === "en" ? "English" : "Nepali"}`} rows={4} maxLength={600} value={ws.instant[lang]} onChange={(e) => { const { value } = e.target; edit((w) => { w.instant[lang] = value; }); }} /></div>
    ))}
    {ws.followUps.map((r, i) => (
      <div className="rule" key={r.id}>
        <div><h2>{r.label}</h2><label className="check" style={{ alignItems: "center", minHeight: 44 }}><input type="checkbox" id={`on-${r.id}`} checked={r.on} onChange={(e) => { const { checked } = e.target; edit((w) => { w.followUps[i].on = checked; }); }} />{r.on ? "On" : "Off"}</label></div>
        <textarea id={`text-${r.id}`} aria-label={`${r.label} message`} rows={3} maxLength={600} disabled={!r.on} value={r.text} onChange={(e) => { const { value } = e.target; edit((w) => { w.followUps[i].text = value; }); }} />
      </div>
    ))}
  </>;
}
