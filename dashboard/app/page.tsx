"use client";
import { useEffect, useState } from "react";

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
  const step = async (label: string, fn: () => Promise<void>) => {
    setBusy(label); setError("");
    try { await fn(); } catch (e: any) { setError(e.message); }
    setBusy("");
  };
  const check = (link: string, text = "") => step("Reading and checking…", async () => {
    setUrl(link); setResult(null); setApp(null); setApproved(false);
    setResult(await call("/api/analyze", { url: link, pasted: text, profile }));
  });

  return (
    <main>
      <h1>SentinelScout</h1>
      <p>Find an opportunity, prove you qualify, apply with your approval.</p>
      <nav><a href="/runs">Run history</a> <a href="/how">How it works</a></nav>

      <section>
        <h2>1. Your profile</h2>
        <input aria-label="Name" placeholder="Name" value={profile.name} onChange={(e) => edit("name", e.target.value)} />
        <input aria-label="Country code" placeholder="Country code, e.g. NG" value={profile.country} onChange={(e) => edit("country", e.target.value)} />
        <input aria-label="Skills" placeholder="Skills, comma separated" value={profile.skills} onChange={(e) => edit("skills", e.target.value)} />
        <textarea aria-label="Experience" placeholder="Projects and experience" rows={5} value={profile.experience} onChange={(e) => edit("experience", e.target.value)} />
        <label><input type="checkbox" checked={profile.isStudent} onChange={(e) => edit("isStudent", e.target.checked)} /> I am a student</label>
        <label><input type="checkbox" checked={profile.isAdult} onChange={(e) => edit("isAdult", e.target.checked)} /> I am of legal age</label>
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
        <h3>Or check any link (hackathons too)</h3>
        <input aria-label="Link" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
        <textarea aria-label="Page text" placeholder="If the site blocks reading, paste its text here" rows={3} value={pasted} onChange={(e) => setPasted(e.target.value)} />
        <button disabled={!!busy || (!url && !pasted)} onClick={() => check(url, pasted)}>Check eligibility</button>
      </section>

      {busy && <p role="status">{busy}</p>}
      {error && <p role="alert">{error}</p>}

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
