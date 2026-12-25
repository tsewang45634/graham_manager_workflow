"use client";
import Link from "next/link";
import { nextSetupStep } from "@/lib/offers";
import { bandOf, isOpen } from "@/lib/scoring";
import { Icon, type IconName } from "./Icon";
import { useDesk } from "./Shell";

const HOW: { icon: IconName; title: string; text: string }[] = [
  { icon: "ads", title: "1. AI makes your ads", text: "You check them and press Approve." },
  { icon: "phone", title: "2. People ask you", text: "They see the ad and fill in a short form." },
  { icon: "people", title: "3. You call the best ones", text: "We mark each person Hot, Warm or Cold." },
  { icon: "calendar", title: "4. They visit and buy", text: "We send the reminders for you." },
];

export function Home() {
  const { ws } = useDesk();
  const step = nextSetupStep(ws);
  const open = ws.leads.filter(isOpen);
  const call = open.filter((l) => bandOf(l) === "Hot" && !l.visit).length;
  const visits = open.filter((l) => l.visit).length;
  const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

  const next = {
    setup: { title: "Tell us about your business", text: "Step 1 of 3. It takes about two minutes.", href: "/setup", button: "Start" },
    offer: { title: "Pick your offer", text: "Step 2 of 3. The AI has three ideas for you.", href: "/offer", button: "See the ideas" },
    marketing: { title: "Check your ads", text: "Step 3 of 3. Approve the page, the ad and the reel.", href: "/marketing", button: "Check my ads" },
    live: call ? { title: `Call ${people(call)} now`, text: "They are Hot, so they are most likely to buy.", href: "/leads", button: "See who to call" }
      : { title: "Try your page as a buyer", text: "Fill in the form and see the lead arrive.", href: "/buyer", button: "Try it" },
  }[step];
  const tiles: { href: string; icon: IconName; title: string; text: string }[] = [
    { href: "/leads", icon: "people", title: "See my leads", text: call ? `${people(call)} to call now` : `${open.length} open` },
    { href: "/visits", icon: "calendar", title: "See my visits", text: `${visits} booked` },
    { href: "/marketing", icon: "ads", title: "Change my ads", text: step === "live" ? "Your page is live" : "Not live yet" },
    { href: "/buyer", icon: "phone", title: "Try as a buyer", text: "See what your customers see" },
    { href: "/reports", icon: "chart", title: "See my results", text: "Which ads work best" },
    { href: "/follow-ups", icon: "message", title: "Auto messages", text: "What we send for you" },
  ];

  return <>
    <div className="head"><div><h1>Namaste, {ws.business.name || "welcome"}</h1><p className="dim">What do you want to do today?</p></div></div>
    <section className="next" aria-label="Do this next"><div><p><b>Do this next</b></p><h2>{next.title}</h2><p>{next.text}</p></div><Link className="btn go big" href={next.href}>{next.button}<Icon name="next" /></Link></section>
    <div className="tiles">{tiles.map((t) => <Link className="tile" key={t.href} href={t.href}><Icon name={t.icon} /><b>{t.title}</b><span className="dim">{t.text}</span></Link>)}</div>
    <section className="card"><h2>How it works</h2><ol className="how">{HOW.map((h) => <li key={h.title}><Icon name={h.icon} /><b>{h.title}</b><span>{h.text}</span></li>)}</ol></section>
    <p className="small dim" style={{ marginTop: 20 }}>This is a demo with sample people and numbers. The AI text is already written.</p>
  </>;
}
