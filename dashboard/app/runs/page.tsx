import chaos from "../chaos.json";

export const dynamic = "force-dynamic";

type Run = {
  id: string; url: string; state: string; deadline: string | null; updated_at: string;
  draft: Record<string, string> | null;
  trace: { evidence: Record<string, string>; scoutMs: number; verifyMs: number;
    verdict: { status: string; reasons: string[] } } | null;
};

async function getRuns(): Promise<Run[]> {
  const base = process.env.SUPABASE_URL!.replace(/\/(rest\/v1\/?)?$/, "");
  const key = process.env.SUPABASE_SERVICE_KEY!;  // server only, never sent to the browser
  const res = await fetch(`${base}/rest/v1/runs?order=updated_at.desc&limit=20`, {
    cache: "no-store",
    headers: { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}) },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}`);
  return res.json();
}

const LABEL: Record<string, string> = {
  AWAITING_APPROVAL: "Waiting for you", SUBMITTING: "Approved (dry run)",
  REJECTED: "Rejected", EXPIRED: "Expired",
};
const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const when = (d: string) =>
  new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }) + " WAT";

export default async function Page() {
  const runs = await getRuns();
  return (
    <main>
      <meta httpEquiv="refresh" content="10" />
      <h1>SentinelScout</h1>
      <p>Nothing leaves without a human yes.</p>
      <section>
        <h2>Chaos tests: {chaos.results.filter((c) => c.pass).length} of {chaos.results.length} passed</h2>
        <p>Last run {when(chaos.ranAt)}, with a simulated model and offline.</p>
        <ul>
          {chaos.results.map((c) => (
            <li key={c.name} style={{ border: 0, padding: 0 }}>{c.pass ? "✅ Passed" : "❌ Failed"}: {c.name}</li>
          ))}
        </ul>
        <p>Not covered: text hidden by stylesheet classes.</p>
      </section>
      {runs.length === 0 && <p>No runs yet. Run the scout, then the gate.</p>}
      {runs.map((r) => (
        <article key={r.id}>
          <header>
            <h2>{r.url}</h2>
            <strong data-state={r.state}>{LABEL[r.state] ?? r.state}</strong>
          </header>
          <p>Deadline: {r.deadline ? when(r.deadline) : "unknown"}</p>
          <ol>
            <li>
              <h3>Scout</h3>
              <p>{r.trace ? `Read the pages in ${secs(r.trace.scoutMs)}` : "No trace recorded"}</p>
            </li>
            <li>
              <h3>Verify</h3>
              {r.trace && <p>{r.trace.verdict.status.replace("_", " ")} in {secs(r.trace.verifyMs)}. {r.trace.verdict.reasons.join(", ")}</p>}
              {Object.entries(r.trace?.evidence ?? {}).map(([k, q]) => (
                <blockquote key={k}><mark>{q}</mark><cite>{k}</cite></blockquote>
              ))}
            </li>
            <li>
              <h3>Approval</h3>
              {Object.entries(r.draft ?? {}).map(([k, v]) => <p key={k}>{k}: {v}</p>)}
              <p>Updated {when(r.updated_at)}</p>
            </li>
          </ol>
        </article>
      ))}
    </main>
  );
}
