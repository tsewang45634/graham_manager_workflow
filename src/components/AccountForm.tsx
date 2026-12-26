"use client";
import Link from "next/link";
import { useState } from "react";
import { NO_DATABASE } from "@/lib/store";
import { ThemeSwitch } from "./ThemeSwitch";

type Kind = "login" | "signup" | "forgot" | "reset";
const TEXTS: Record<Kind, { title: string; text: string; button: string }> = {
  login: { title: "Welcome back", text: "Log in to see your people and visits.", button: "Log in" },
  signup: { title: "Make your account", text: "It takes one minute.", button: "Make my account" },
  forgot: { title: "Forgot your password?", text: "Write your email, and we make a link for a new password.", button: "Make a link" },
  reset: { title: "Choose a new password", text: "You will be logged out on other computers.", button: "Save new password" },
};
/** Better Auth answers with codes. These are the ones a person can do something about. */
const PROBLEMS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "The email or password is not right.",
  INVALID_EMAIL: "Please check the email.",
  USER_ALREADY_EXISTS: "This email already has an account. Please log in.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "This email already has an account. Please log in.",
  PASSWORD_TOO_SHORT: "The password needs 8 letters or more.",
  PASSWORD_TOO_LONG: "The password is too long.",
  INVALID_TOKEN: "This link is too old. Please make a new one.",
};

async function call(path: string, body: object): Promise<string | null> {
  try {
    const answer = await fetch(`/api/auth/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (answer.ok) return null;
    if (answer.status === 429) return "Too many tries. Please wait one minute.";
    if (answer.status === 503) return NO_DATABASE;
    const { code } = await answer.json().catch(() => ({ code: "" }));
    return PROBLEMS[code] ?? "Something went wrong. Please try again.";
  } catch {
    return "No connection. Please try again.";
  }
}

/** `canReset` is false online, because the new password link cannot be sent until email is connected. */
export function AccountForm({ kind, canReset = true }: { kind: Kind; canReset?: boolean }) {
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const t = TEXTS[kind];

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "");
    const email = text("email").trim(), password = text("password");
    if (kind === "signup" && !text("name").trim()) return setProblem("Please write your name.");
    if (kind !== "reset" && !email.includes("@")) return setProblem("Please check the email.");
    if ((kind === "signup" || kind === "reset") && password.length < 8) return setProblem("The password needs 8 letters or more.");
    setBusy(true);
    setProblem(null);
    const failed = await (kind === "login" ? call("sign-in/email", { email, password })
      : kind === "signup" ? call("sign-up/email", { name: text("name").trim(), email, password })
      : kind === "forgot" ? call("request-password-reset", { email, redirectTo: "/reset" })
      : call("reset-password", { newPassword: password, token: new URLSearchParams(window.location.search).get("token") ?? "" }));
    // The whole page loads again, so nothing from an earlier login stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (!failed && (kind === "login" || kind === "signup")) return window.location.assign("/");
    setBusy(false);
    setProblem(failed);
    setDone(!failed);
  }

  return (
    <div className="gate">
      <header><span className="logo">grahak manager</span><ThemeSwitch /></header>
      <main>
        {done ? <div className="card stack">
          <h1>{kind === "reset" ? "Your new password is saved" : "Your link is ready"}</h1>
          <p>{kind === "reset" ? "You can log in with it now." : "We cannot send emails yet. If this email has an account, the link is in the Terminal window where Grahak Manager runs. Open it within one hour."}</p>
          <Link className="btn go big" href="/login">Log in</Link>
        </div> : !canReset ? <div className="card stack">
          <h1>{t.title}</h1>
          <p>We cannot send emails yet, so you cannot make a new password here. Please ask the person who gave you this app for help.</p>
        </div> : <form className="card stack" onSubmit={submit} onChange={() => setProblem(null)} noValidate>
          <div><h1>{t.title}</h1><p className="dim">{t.text}</p></div>
          {kind === "signup" && <label>Your name<input id="name" name="name" autoComplete="name" maxLength={60} /></label>}
          {kind !== "reset" && <label>Email<input id="email" name="email" type="email" autoComplete="email" maxLength={200} /></label>}
          {kind !== "forgot" && <label>{kind === "reset" ? "New password" : "Password"}<input id="password" name="password" type="password" autoComplete={kind === "login" ? "current-password" : "new-password"} maxLength={128} aria-describedby={kind === "login" ? undefined : "password-help"} /></label>}
          {(kind === "signup" || kind === "reset") && <p id="password-help" className="small dim">Use 8 letters or more.</p>}
          {problem && <p className="problem" role="alert">{problem}</p>}
          <button className="btn go big" disabled={busy}>{busy ? "Please wait…" : t.button}</button>
        </form>}
        {!done && <p className="row">
          {kind === "login" ? <><Link className="btn" href="/signup">I am new here</Link><Link className="btn plain" href="/forgot">Forgot password</Link></> : <Link className="btn" href="/login">I have an account</Link>}
        </p>}
      </main>
    </div>
  );
}
