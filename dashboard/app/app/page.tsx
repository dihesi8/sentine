"use client";
import { useEffect, useState } from "react";
import Picker from "@/components/Picker";
import { SKILLS, CODES } from "@/components/lists";

const names = new Intl.DisplayNames(["en"], { type: "region" });
const COUNTRIES = CODES.map((c) => ({ value: c, label: names.of(c) ?? c })).sort((a, b) => a.label.localeCompare(b.label));

const EMPTY = { name: "", country: "", skills: "", experience: "", isStudent: false, isAdult: true };
async function call(url: string, body?: object) {
  const res = await fetch(url, body ? { method: "POST", body: JSON.stringify(body) } : undefined);
  const data = await res.json().catch(() => ({ error: `Request failed (${res.status})` }));
  if (data.error) throw new Error(data.error);
  return data;
}

export default function Home() {
  const [profile, setProfile] = useState(EMPTY);
  const [type, setType] = useState("jobs"), [q, setQ] = useState(""), [items, setItems] = useState<any[] | null>(null);
  const [url, setUrl] = useState(""), [pasted, setPasted] = useState("");
  const [result, setResult] = useState<any>(null), [app, setApp] = useState<any>(null);
  const [busy, setBusy] = useState(""), [error, setError] = useState(""), [approved, setApproved] = useState(false);

  useEffect(() => { try { setProfile({ ...EMPTY, ...JSON.parse(localStorage.getItem("profile") ?? "{}") }); } catch {} }, []);
  const edit = (k: string, v: string | boolean) => {
    const next = { ...profile, [k]: v };
    setProfile(next);
    try { localStorage.setItem("profile", JSON.stringify(next)); } catch {}
  };
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(""), 2000);
    return () => clearTimeout(t);
  }, [error]);
  const [blocked, setBlocked] = useState(false);
  const step = async (label: string, fn: () => Promise<void>) => {
    setBusy(label); setError("");
    try { await fn(); } catch (e: any) { setError(e.message); }
    setBusy("");
  };
  const check = (link: string, text = "") => step("Reading and checking…", async () => {
    setUrl(link); setBlocked(false); setResult(null); setApp(null); setApproved(false);
    try { setResult(await call("/api/analyze", { url: link, pasted: text, profile })); }
    catch (e: any) { if (/refused|readable|Paste/.test(e.message)) setBlocked(true); throw e; }
  });

  const [ranked, setRanked] = useState<any[]>([]);
  const autoCheck = () => step("Agent is checking the top 3…", async () => {
    setRanked([]);
    const out: any[] = [];
    for (const i of (items ?? []).slice(0, 3)) {
      try {
        const r = await call("/api/analyze", { url: i.url, profile });
        out.push({ ...i, verdict: r.verdict.status, score: r.matched.length });
      } catch { out.push({ ...i, verdict: "could not read", score: -1 }); }
      const rank = (v: string) => ["eligible", "needs_review"].indexOf(v) + 1 || 3;
      setRanked([...out].sort((a, b) => rank(a.verdict) - rank(b.verdict) || b.score - a.score));
    }
  });
  const upload = (file?: File) => file && step("Reading your CV…", async () => {
    const form = new FormData();
    form.append("cv", file);
    const res = await fetch("/api/resume", { method: "POST", body: form });
    const found = await res.json().catch(() => ({ error: `Upload failed (${res.status})` }));
    if (found.error) throw new Error(found.error);
    const next = { ...profile, isStudent: found.isStudent };
    for (const k of ["name", "country", "skills", "experience"] as const) if (found[k]) next[k] = found[k];
    setProfile(next);
    try { localStorage.setItem("profile", JSON.stringify(next)); } catch {}
  });
  const skills = profile.skills.split(",").map((x) => x.trim()).filter(Boolean);
  const [saved, setSaved] = useState("");
  const save = () => {
    try { localStorage.setItem("profile", JSON.stringify(profile)); setSaved("Saved on this device."); }
    catch { setSaved("Your browser blocked saving."); }
  };
  return (
    <main>
      <h1>Workspace</h1>
      <p>Find an opportunity, prove you qualify, apply with your approval.</p>
      

      <section>
        <h2>1. Your profile</h2>
        <label>Upload your CV (PDF, DOCX or TXT) to fill this in
          <input type="file" accept=".pdf,.docx,.txt" disabled={!!busy} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} /></label>
        <small>The file is not saved. Its text goes to the AI model, with emails and phone numbers removed where detected. Check every field.</small>
        <input aria-label="Name" placeholder="Name" value={profile.name} onChange={(e) => edit("name", e.target.value)} />
        <Picker label="Search your country" options={COUNTRIES} onPick={(v) => edit("country", v)} />
        {profile.country && <p>Country: <strong>{COUNTRIES.find((c) => c.value === profile.country.toUpperCase())?.label ?? profile.country}</strong></p>}
        <Picker label="Search and add skills" custom options={SKILLS.filter((x) => !skills.includes(x)).map((x) => ({ value: x, label: x }))}
          onPick={(v) => edit("skills", [...new Set([...skills, v])].join(", "))} />
        <div>{skills.map((x) => <button key={x} type="button" className="chip" aria-label={`Remove ${x}`}
          onClick={() => edit("skills", skills.filter((y) => y !== x).join(", "))}>{x} ×</button>)}</div>
        <textarea aria-label="Experience" placeholder="Projects and experience" rows={5} value={profile.experience} onChange={(e) => edit("experience", e.target.value)} />
        <label><input type="checkbox" checked={profile.isStudent} onChange={(e) => edit("isStudent", e.target.checked)} /> I am a student</label>
        <label><input type="checkbox" checked={profile.isAdult} onChange={(e) => edit("isAdult", e.target.checked)} /> I am of legal age</label>
        <button type="button" onClick={save}>Save my details</button>
        <button type="button" onClick={() => { try { localStorage.removeItem("profile"); } catch {} setProfile(EMPTY); setSaved("Cleared."); }}>Clear</button>
        <small>{saved}</small>
      </section>

      <section>
        <h2>2. Find an opportunity</h2>
        <select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="jobs">Remote jobs</option><option value="bounties">Code bounties</option><option value="grants">US grants</option>
        </select>
        <input aria-label="Keyword" placeholder="Keyword, e.g. react" value={q} onChange={(e) => setQ(e.target.value)} />
        <button disabled={!!busy} onClick={() => step("Searching…", async () => setItems((await call(`/api/search?type=${type}&q=${encodeURIComponent(q)}`)).items))}>Search</button>
        {items?.length === 0 && <p>No results. Try a broader keyword.</p>}
        {items?.map((i) => (
          <div key={i.url} className="row">
            <a href={i.url} target="_blank" rel="noreferrer">{i.title}</a><small>{i.from}</small>
            <button disabled={!!busy} onClick={() => check(i.url)}>Check</button>
          </div>
        ))}
        {!!items?.length && <button disabled={!!busy} onClick={autoCheck}>Auto-check top 3</button>}
        {ranked.map((r) => <div key={r.url} className="row"><strong>{r.verdict.replace("_", " ")}</strong> {r.title} <small>{r.score > 0 ? `${r.score} skills matched` : ""}</small></div>)}
        <h3>Or check any link (hackathons too)</h3>
        <input aria-label="Link" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
        {blocked && (
          <div role="status">
            <p>This site does not let the app read it. Open the page, select all, copy, then come back.</p>
            {url.startsWith("https://") && <a href={url} target="_blank" rel="noreferrer">Open the page</a>}
            <button type="button" onClick={async () => {
              try { const t = await navigator.clipboard.readText(); if (t.trim()) { setPasted(t); check(url, t); } else setError("Your clipboard is empty."); }
              catch { setError("Clipboard not allowed. Press and hold the box below, then Paste."); }
            }}>Paste and check</button>
          </div>
        )}
        <textarea aria-label="Page text" placeholder="If the site blocks reading, paste its text here" rows={3} value={pasted} onChange={(e) => setPasted(e.target.value)} />
        <button disabled={!!busy || (!url && !pasted)} onClick={() => check(url, pasted)}>Check eligibility</button>
      </section>

      {(busy || error) && <p className="toast" role={error ? "alert" : "status"}>{busy || error}</p>}

      {result && (
        <section>
          <h2>3. {result.info.title}</h2>
          <strong>{result.verdict.status.replace("_", " ")}</strong> <span>{result.verdict.reasons.join(", ")}</span>
          <p>{result.info.summary}</p>
          {result.info.reward && <p>Reward: {result.info.reward}</p>}
          <p>Skills you have: {result.matched.join(", ") || "none matched"}</p>
          <p>Skills to check: {result.missing.join(", ") || "none"}</p>
          <ul>{result.info.requirements.map((r: string, n: number) => <li key={n}>{r}</li>)}</ul>
          <p>How to apply: {result.info.howToApply}</p>
          {Object.entries(result.evidence).map(([k, v]) => <blockquote key={k}><mark>{v as string}</mark><cite>{k}</cite></blockquote>)}
          {result.hidden.length > 0 && (<div role="alert"><h3>Hidden text found on this page</h3>
            <ul>{result.hidden.map((h: string, n: number) => <li key={n}>{h}</li>)}</ul></div>)}
          <button disabled={!!busy || result.verdict.status === "ineligible"}
            onClick={() => step("Drafting and reviewing…", async () => { setApproved(false); setApp(await call("/api/draft", { profile, result })); })}>
            Write my application</button>
        </section>
      )}

      {app && (
        <section>
          <h2>4. Review and apply</h2>
          {app.notified && <p>Sent to Telegram too. You can approve there, then check Run history.</p>}
          {app.fixed.length > 0 && <p>Critic asked for fixes: {app.fixed.join("; ")}</p>}
          {app.problems.length > 0 && <p role="alert">Still check: {app.problems.join("; ")}</p>}
          <textarea aria-label="Application" rows={12} value={app.draft} readOnly={approved} onChange={(e) => setApp({ ...app, draft: e.target.value })} />
          {!approved ? (
            <button disabled={!!busy} onClick={() => step("Saving approval…", async () => { await call("/api/approve", { id: app.id, draft: app.draft }); setApproved(true); })}>Approve</button>
          ) : (<>
            <button onClick={() => step("", async () => navigator.clipboard.writeText(app.draft))}>Copy application</button>
            {url.startsWith("https://") && <a href={url} target="_blank" rel="noreferrer">Open the application page</a>}
            <p>Approved. Paste it into the site’s form and submit it there.</p>
          </>)}
        </section>
      )}
    </main>
  );
}
