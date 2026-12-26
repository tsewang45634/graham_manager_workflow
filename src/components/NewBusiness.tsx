"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addBusiness } from "@/lib/store";
import { Icon } from "./Icon";

export function NewBusiness({ first, onDone }: { first?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    if (!name) return setProblem("Please write a name.");
    setBusy(true);
    const failed = await addBusiness(name, form.has("sample"));
    setBusy(false);
    setProblem(failed);
    if (failed) return;
    onDone?.();
    router.push("/setup");
  }
  return (
    <form onSubmit={add} onChange={() => setProblem(null)} className="stack card" noValidate>
      {first && <div><h1>What is your business called?</h1><p className="dim">You can change it later.</p></div>}
      <label>{first ? "Business name" : "Add another business"}<input id="new-business" name="name" maxLength={40} placeholder="Business name" /></label>
      <label className="check"><input id="new-sample" type="checkbox" name="sample" defaultChecked={first} />Add made-up people, so I can try it</label>
      {problem && <p className="problem" role="alert">{problem}</p>}
      <button className={`btn go${first ? " big" : ""}`} disabled={busy}><Icon name={first ? "next" : "plus"} />{busy ? "Please wait…" : first ? "Start" : "Add business"}</button>
    </form>
  );
}
