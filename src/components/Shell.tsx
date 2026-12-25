"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { bandOf, isOpen } from "@/lib/scoring";
import { emptyWorkspace } from "@/lib/seed";
import { currentOf, reset, update, updateWorkspace, useApp } from "@/lib/store";
import type { Workspace } from "@/lib/types";
import { AddLead } from "./AddLead";
import { Icon, type IconName } from "./Icon";
import { SearchBox } from "./SearchDialog";
import { LeadDialog, type LeadMode } from "./LeadDialog";
import { ThemeSwitch } from "./ThemeSwitch";

type Item = { href: string; label: string; icon: IconName };
const MENU: Item[][] = [
  [
    { href: "/", label: "Dashboard", icon: "dashboard" }, { href: "/leads", label: "Leads", icon: "people" },
    { href: "/visits", label: "Visits", icon: "calendar" }, { href: "/follow-ups", label: "Auto messages", icon: "message" },
    { href: "/reports", label: "Reports", icon: "chart" },
  ],
  [
    { href: "/setup", label: "My business", icon: "setup" }, { href: "/offer", label: "My offer", icon: "offer" },
    { href: "/marketing", label: "My ads", icon: "ads" }, { href: "/buyer", label: "Try as a buyer", icon: "phone" },
  ],
];
const PAGES = MENU.flat();
const TABS = ["/", "/leads", "/visits", "/marketing"].map((h) => PAGES.find((i) => i.href === h)!).map((i) => (i.href === "/" ? { ...i, label: "Home" } : i));
const HOW: { icon: IconName; title: string; text: string }[] = [
  { icon: "ads", title: "1. AI makes your ads", text: "You check them and press Approve." },
  { icon: "phone", title: "2. People ask you", text: "They see the ad and fill in a short form." },
  { icon: "people", title: "3. You call the best ones", text: "We mark each person Hot, Warm or Cold." },
  { icon: "calendar", title: "4. They visit and buy", text: "We send the reminders for you." },
];
const NOTE = "This is a demo. The people and numbers are samples, and nothing is sent by itself. What you type stays in this browser.";
type Window = "add" | "menu" | "find" | "help" | "settings";

function greeting(name: string, now = new Date()) {
  const hour = now.getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return name.trim() ? `${hello}, ${name.trim()}!` : `${hello}!`;
}

interface Desk {
  ws: Workspace;
  edit: (change: (ws: Workspace) => void) => void;
  toast: (text: string) => void;
  openLead: (id: string, mode?: LeadMode) => void;
}
const DeskContext = createContext<Desk | null>(null);
export function useDesk() {
  const desk = useContext(DeskContext);
  if (!desk) throw new Error("useDesk needs Shell");
  return desk;
}

export function Shell({ children }: { children: ReactNode }) {
  const app = useApp();
  if (!app) return <p className="loading">Opening Grahak Manager…</p>;
  const ws = currentOf(app);
  return <Desk key={ws.id + app.startedAt} ws={ws} all={app.workspaces}>{children}</Desk>;
}

function Desk({ ws, all, children }: { ws: Workspace; all: Workspace[]; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState<{ id: string; mode: LeadMode } | null>(null);
  const toastBox = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [win, setWin] = useState<Window | null>(null);

  const id = ws.id;
  const edit = useCallback((change: (w: Workspace) => void) => updateWorkspace(id, change), [id]);
  // A popover sits above an open dialog, so the message is always seen.
  const toast = useCallback((text: string) => {
    const box = toastBox.current;
    if (!box) return;
    box.textContent = text;
    if (box.matches(":popover-open")) box.hidePopover();
    box.showPopover();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => box.isConnected && box.hidePopover(), 3800);
  }, []);
  const openLead = useCallback((lead: string, mode: LeadMode = "view") => setOpen({ id: lead, mode }), []);

  const hot = ws.leads.filter((l) => isOpen(l) && bandOf(l) === "Hot").length;
  const lead = open && ws.leads.find((l) => l.id === open.id);
  const here = path === "/pipeline" ? "/leads" : path;
  const close = useCallback(() => setWin(null), []);
  const count = hot > 0 && <span className="count" title="Hot leads">{hot}</span>;
  const link = (i: Item) => (
    <Link key={i.href} href={i.href} onClick={close} aria-current={here === i.href ? "page" : undefined}><Icon name={i.icon} />{i.label}{i.href === "/leads" && count}<Icon name="right" /></Link>
  );
  const menu = (
    <nav className="menu" aria-label="Main menu">
      {MENU[0].map(link)}<hr />{MENU[1].map(link)}
      <div className="last">
        <button type="button" onClick={() => setWin("help")}><Icon name="help" />How it works</button>
        <button type="button" onClick={() => setWin("settings")}><Icon name="settings" />Settings</button>
      </div>
    </nav>
  );
  const makers = (
    <div className="makers">
      <button type="button" className="btn" onClick={() => setWin("add")}><Icon name="plus" />Add a person</button>
      <Link className="btn" href="/marketing" onClick={close}><Icon name="ads" />Make an ad</Link>
    </div>
  );
  const picker = (id: string) => (
    <select id={id} aria-label="Business" value={ws.id} onChange={(e) => { const { value } = e.target; close(); update((d) => { d.currentId = value; }); }}>
      {all.map((w) => <option key={w.id} value={w.id}>{w.business.name || "No name yet"}</option>)}
    </select>
  );
  const logo = <Link href="/" className="logo" onClick={close}>grahak manager</Link>;
  const title = path === "/pipeline" ? "Leads" : PAGES.find((p) => p.href === path)?.label;

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setWin("find"); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  function addBusiness(form: FormData) {
    const name = String(form.get("name")).trim();
    if (!name) return;
    close();
    update((d) => {
      const next = emptyWorkspace(crypto.randomUUID(), name, d.workspaces);
      d.workspaces.push(next);
      d.currentId = next.id;
    });
    router.push("/setup");
  }

  return (
    <DeskContext.Provider value={{ ws, edit, toast, openLead }}>
      <div className="app">
        <header className="rail">
          {logo}
          <div className="tools">{picker("business")}</div>
          {makers}
          {menu}
        </header>
        <div>
          <div className="top">
            <button type="button" className="round bare only-phone" aria-label="Menu" onClick={() => setWin("menu")}><Icon name="menu" /></button>
            {path === "/" ? <h1>{greeting(ws.business.name)}</h1> : <p className="title">{title}</p>}
            <button type="button" className="find" aria-label="Search" onClick={() => setWin("find")}><Icon name="search" /><span>Search</span><kbd>⌘ K</kbd></button>
            <Link className="pill only-wide" href="/visits" title="See my visits"><Icon name="calendar" />{new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</Link>
            <ThemeSwitch />
            <button type="button" className="round only-wide" title="Settings" aria-label="Settings" onClick={() => setWin("settings")}>{(ws.business.name.trim()[0] ?? "G").toUpperCase()}</button>
          </div>
          <main>{children}</main>
        </div>
        <nav className="tabbar" aria-label="Main buttons">{TABS.map(link)}<button type="button" onClick={() => setWin("menu")}><Icon name="menu" />More</button></nav>
      </div>

      {win === "menu" && <Modal label="Menu" className="drawer" onClose={close}>
        <div className="shut">{logo}<button type="button" className="round bare" aria-label="Close menu" onClick={close}><Icon name="close" /></button></div>
        <div className="tools">{picker("business-phone")}</div>
        {makers}
        {menu}
      </Modal>}
      {win === "find" && <Modal label="Search" className="narrow" onClose={close}><SearchBox ws={ws} pages={PAGES} onLead={openLead} onClose={close} /></Modal>}
      {win === "add" && <Modal label="Add a person" className="narrow" onClose={close}><AddLead onClose={close} /></Modal>}
      {win === "help" && <Modal label="How it works" className="narrow" onClose={close}>
        <div className="stack"><div className="row between"><h2>How it works</h2><button type="button" className="btn" onClick={close}><Icon name="close" />Close</button></div>
          <ol className="how">{HOW.map((h) => <li key={h.title}><Icon name={h.icon} /><b>{h.title}</b><span>{h.text}</span></li>)}</ol><p className="dim">{NOTE}</p></div>
      </Modal>}
      {win === "settings" && <Modal label="Settings" className="narrow" onClose={close}>
        <div className="stack">
          <div className="row between"><h2>Settings</h2><button type="button" className="btn" onClick={close}><Icon name="close" />Close</button></div>
          <label>Business you are looking at{picker("business-settings")}</label>
          <form action={addBusiness} className="stack card">
            <label>Add another business<input id="new-business" name="name" maxLength={40} required placeholder="Business name" /></label>
            <button className="btn go"><Icon name="plus" />Add business</button>
          </form>
          <p className="dim">{NOTE}</p>
          <ResetButton onReset={() => { close(); reset(); router.push("/"); }} />
        </div>
      </Modal>}
      {lead && open && <LeadDialog key={lead.id + open.mode} lead={lead} start={open.mode} onClose={() => setOpen(null)} />}
      <div ref={toastBox} className="toast" role="status" popover="manual" />
    </DeskContext.Provider>
  );
}

function Modal({ label, className, onClose, children }: { label: string; className: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!box.current?.open) box.current?.showModal(); }, []);
  return <dialog ref={box} className={className} aria-label={label} onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>{children}</dialog>;
}

function ResetButton({ onReset }: { onReset: () => void }) {
  const [sure, setSure] = useState(false);
  if (!sure) return <button type="button" className="btn plain" onClick={() => setSure(true)}><Icon name="again" />Start the demo again</button>;
  return (
    <div className="card stack">
      <p><b>Clear everything you typed?</b> The sample data comes back.</p>
      <div className="row"><button type="button" className="btn go" onClick={onReset}>Yes, clear it</button><button type="button" className="btn" onClick={() => setSure(false)}>No, keep it</button></div>
    </div>
  );
}

export function Head({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return <div className="head"><div><h1>{title}</h1><p className="dim">{text}</p></div>{children}</div>;
}
