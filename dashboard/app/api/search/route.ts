export async function GET(req: Request) {
  const p = new URL(req.url).searchParams, q = (p.get("q") ?? "").slice(0, 80), type = p.get("type");
  const get = async (url: string, init?: RequestInit) => {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`Search source error ${res.status}`);
    return res.json();
  };
  try {
    let items: { title: string; url: string; from: string }[] = [];
    if (type === "jobs") {
      const j = await get(`https://remotive.com/api/remote-jobs?limit=10&search=${encodeURIComponent(q)}`);
      items = j.jobs.slice(0, 10).map((x: any) => ({ title: `${x.title} at ${x.company_name}`, url: x.url, from: "Remotive" }));
    } else if (type === "bounties") {
      const j = await get(`https://api.github.com/search/issues?per_page=10&sort=created&q=${encodeURIComponent(`label:bounty state:open type:issue ${q}`)}`,
        { headers: { "User-Agent": "SentinelScout" } });
      items = j.items.map((x: any) => ({ title: x.title, url: x.html_url, from: "GitHub" }));
    } else {
      const j = await get("https://api.grants.gov/v1/api/search2", { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ keyword: q, rows: 10, oppStatuses: "posted" }) });
      items = j.data.oppHits.map((x: any) => ({ title: x.title, url: `https://www.grants.gov/search-results-detail/${x.id}`, from: "Grants.gov" }));
    }
    return Response.json({ items });
  } catch (e: any) { return Response.json({ error: e.message }, { status: 400 }); }
}
