"use client";
export default function Error({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1>Runs could not load</h1>
      <p>Check SUPABASE_URL and SUPABASE_SERVICE_KEY, then try again.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
