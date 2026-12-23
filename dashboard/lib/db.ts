export async function db(path: string, method: string, body: object) {
  const base = process.env.SUPABASE_URL!.replace(/\/(rest\/v1\/?)?$/, ""), key = process.env.SUPABASE_SERVICE_KEY!;
  const res = await fetch(`${base}/rest/v1/${path}`, {
    method, body: JSON.stringify(body), cache: "no-store",
    headers: { apikey: key, "Content-Type": "application/json", Prefer: "return=representation",
      ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}) },
  });
  if (!res.ok) throw new Error(`Database error ${res.status}`);
  return res.json();
}
