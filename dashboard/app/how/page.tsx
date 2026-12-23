export default function How() {
  return (
    <main>
      <h1>How it works</h1>
      <nav><a href="/">Back to the app</a></nav>
      <h2>Walkthrough</h2>
      <ol>
        <li>Fill in your profile. It is saved in your browser and sent to the server and model when you check or draft.</li>
        <li>Search jobs, bounties or grants, or paste any link or page text.</li>
        <li>Read the verdict, the quotes behind it, your skill match and any hidden text.</li>
        <li>Generate the application, edit it, approve it, then submit it on the site.</li>
      </ol>
      <h2>Architecture</h2>
      <p>Source search → page reader → extractor agent → quote check and rule engine → draft agent → critic agent (one revision) → human approval → Supabase.</p>
      <h2>Guardrails</h2>
      <p>Hidden text is kept away from the model. Unquoted eligibility claims are discarded. Nothing is sent to a third party’s form.</p>
      <h2>Limits</h2>
      <p>It does not submit forms itself. Some sites block reading or need JavaScript. Text hidden by stylesheet classes is not detected. Always confirm eligibility yourself.</p>
    </main>
  );
}
