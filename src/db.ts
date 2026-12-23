// Supabase REST, no SDK.
export async function db(path: string, method = "GET", body?: object): Promise<any> {
  const base = process.env.SUPABASE_URL?.replace(/\/(rest\/v1\/?)?$/, "");
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!base || !key) throw new Error("set SUPABASE_URL and SUPABASE_SERVICE_KEY in .env");
  const res = await fetch(`${base}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key, "Content-Type": "application/json", Prefer: "return=representation",
      ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}),  // legacy JWT keys
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  return res.json();
}
