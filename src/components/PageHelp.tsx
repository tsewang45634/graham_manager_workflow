"use client";
import { GUIDES } from "@/lib/guide";
import { setHelp, useApp } from "@/lib/store";
import { Icon } from "./Icon";

export function PageHelp({ path }: { path: string }) {
  const app = useApp();
  const guide = GUIDES[path];
  if (!app || !guide) return null;
  const show = (on: boolean) => setHelp(path, on);
  if (!(app.help[path] ?? guide.open)) {
    return <div className="ask"><button type="button" className="btn" onClick={() => show(true)}><Icon name="help" />Help with this page</button></div>;
  }
  return (
    <section className="help" aria-label="Help with this page">
      <header><p>{guide.what}</p><button type="button" className="btn" onClick={() => show(false)}><Icon name="check" />I understand</button></header>
      <ol>{guide.steps.map((s, i) => <li key={s}><i>{i + 1}</i><span>{s}</span></li>)}</ol>
    </section>
  );
}
