"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { isOpen, bandOf } from "@/lib/scoring";
import { emptyWorkspace } from "@/lib/seed";
import { currentOf, reset, update, updateWorkspace, useApp } from "@/lib/store";
import type { Workspace } from "@/lib/types";
import { LeadDialog, type LeadMode } from "./LeadDialog";

const NAV = [
  ["/setup", "Set up"], ["/offer", "AI offer"], ["/marketing", "Marketing"], ["/buyer", "Buyer’s phone"],
  ["/leads", "Leads"], ["/pipeline", "Pipeline"], ["/visits", "Visits"], ["/follow-ups", "Follow-ups"], ["/reports", "Reports"],
] as const;
const NOTE = "Demo with sample people and numbers. The AI text is already written, and no real message or ad is sent. What you type stays in this browser.";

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
  if (!app) return <p className="loading" style={{ padding: 40 }}>Opening Grahak Manager…</p>;
  const ws = currentOf(app);
  return <Desk key={ws.id} ws={ws} all={app.workspaces}>{children}</Desk>;
}

function Desk({ ws, all, children }: { ws: Workspace; all: Workspace[]; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState<{ id: string; mode: LeadMode } | null>(null);
  const [armed, setArmed] = useState(false);
  const [adding, setAdding] = useState(false);
  const toastBox = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const nav = useRef<HTMLElement>(null);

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

  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (el && nav.current) nav.current.scrollLeft = el.offsetLeft - nav.current.offsetLeft - 60;
  }, [path]);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);

  const hot = ws.leads.filter((l) => isOpen(l) && bandOf(l) === "Hot").length;
  const lead = open && ws.leads.find((l) => l.id === open.id);

  function addBusiness(form: FormData) {
    const name = String(form.get("name")).trim();
    if (!name) return;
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
          <div className="logo">grahak<br /> manager</div>
          <div className="switch">
            <label>Business
              <select id="business" value={ws.id} onChange={(e) => update((d) => { d.currentId = e.target.value; })}>
                {all.map((w) => <option key={w.id} value={w.id}>{w.business.name || "No name yet"}</option>)}
              </select>
            </label>
            {adding ? (
              <form action={addBusiness} className="stackv" style={{ gap: 6 }}>
                <label>New business name<input id="new-business" name="name" maxLength={40} required autoFocus /></label>
                <button className="go">Create</button>
              </form>
            ) : <button type="button" onClick={() => setAdding(true)}>Add business</button>}
          </div>
          <nav ref={nav} aria-label="Screens">
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
                {label}{href === "/leads" && hot > 0 && <b>{hot} hot</b>}
              </Link>
            ))}
          </nav>
          <div className="foot">
            <p>{NOTE}</p>
            <button type="button" onClick={() => {
              if (!armed) return setArmed(true);
              reset();
              router.push("/setup");
            }}>{armed ? "Press again to clear" : "Start again"}</button>
          </div>
        </header>
        <main>{children}</main>
        <p className="mnote dim">{NOTE}</p>
      </div>
      {lead && open && <LeadDialog key={lead.id + open.mode} lead={lead} start={open.mode} onClose={() => setOpen(null)} />}
      <div ref={toastBox} className="toast" role="status" popover="manual" />
    </DeskContext.Provider>
  );
}

export function Head({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return <div className="head"><div><h1>{title}</h1><p className="dim">{text}</p></div>{children}</div>;
}
