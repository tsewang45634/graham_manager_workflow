"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { bandOf, isOpen } from "@/lib/scoring";
import { emptyWorkspace } from "@/lib/seed";
import { currentOf, reset, update, updateWorkspace, useApp } from "@/lib/store";
import type { Workspace } from "@/lib/types";
import { Icon, type IconName } from "./Icon";
import { LeadDialog, type LeadMode } from "./LeadDialog";

type Item = { href: string; label: string; icon: IconName };
const HOME: Item = { href: "/", label: "Home", icon: "home" };
const GROUPS: { title: string; items: Item[] }[] = [
  { title: "Get customers", items: [
    { href: "/setup", label: "My business", icon: "setup" }, { href: "/offer", label: "My offer", icon: "offer" },
    { href: "/marketing", label: "My ads", icon: "ads" }, { href: "/buyer", label: "Try as a buyer", icon: "phone" },
  ] },
  { title: "Talk to customers", items: [
    { href: "/leads", label: "Leads", icon: "people" }, { href: "/visits", label: "Visits", icon: "calendar" },
    { href: "/follow-ups", label: "Auto messages", icon: "message" },
  ] },
  { title: "See results", items: [{ href: "/reports", label: "Reports", icon: "chart" }] },
];
const ALL = [HOME, ...GROUPS.flatMap((g) => g.items)];
const TABS = ["/", "/marketing", "/leads", "/visits"].map((h) => ALL.find((i) => i.href === h)!);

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
  const menu = useRef<HTMLDialogElement>(null);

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
  const closeMenu = () => menu.current?.close();
  const link = (i: Item) => (
    <Link key={i.href} href={i.href} onClick={closeMenu} aria-current={here === i.href ? "page" : undefined}>
      <Icon name={i.icon} />{i.label}{i.href === "/leads" && hot > 0 && <span className="count" title="Hot leads">{hot}</span>}
    </Link>
  );
  const links = <nav className="menu" aria-label="Main menu">{link(HOME)}{GROUPS.map((g) => <div key={g.title}><h2>{g.title}</h2>{g.items.map(link)}</div>)}</nav>;
  const logo = <Link href="/" className="logo">grahak<br /> manager</Link>;

  function addBusiness(form: FormData) {
    const name = String(form.get("name")).trim();
    if (!name) return;
    closeMenu();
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
          {logo}{links}
          <button type="button" className="btn" onClick={() => menu.current?.showModal()}><Icon name="setup" />Change business</button>
        </header>
        <header className="topbar">{logo}<span>{ws.business.name}</span></header>
        <main>{children}</main>
        <nav className="tabbar" aria-label="Main buttons">
          {TABS.map(link)}
          <button type="button" onClick={() => menu.current?.showModal()}><Icon name="menu" />More</button>
        </nav>
      </div>

      <dialog ref={menu} className="narrow" aria-label="Menu" onClick={(e) => e.target === e.currentTarget && closeMenu()}>
        <div className="stack">
          <div className="row between"><h2>Menu</h2><button type="button" className="btn" onClick={closeMenu}><Icon name="close" />Close</button></div>
          {links}
          <label>Business you are looking at
            <select id="business" value={ws.id} onChange={(e) => { const { value } = e.target; closeMenu(); update((d) => { d.currentId = value; }); }}>
              {all.map((w) => <option key={w.id} value={w.id}>{w.business.name || "No name yet"}</option>)}
            </select>
          </label>
          <form action={addBusiness} className="stack card">
            <label>Add another business<input id="new-business" name="name" maxLength={40} required placeholder="Business name" /></label>
            <button className="btn go"><Icon name="plus" />Add business</button>
          </form>
          <p className="small dim">This is a demo. The people and numbers are samples, and nothing is sent by itself. What you type stays in this browser.</p>
          <ResetButton onReset={() => { closeMenu(); reset(); router.push("/"); }} />
        </div>
      </dialog>
      {lead && open && <LeadDialog key={lead.id + open.mode} lead={lead} start={open.mode} onClose={() => setOpen(null)} />}
      <div ref={toastBox} className="toast" role="status" popover="manual" />
    </DeskContext.Provider>
  );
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
