const STEPS = [
  ["Scout", "Searches jobs, bounties and grants, or reads any link. Hidden text is set aside and shown to you."],
  ["Verify", "A model extracts the rules. Code throws out any claim whose quote is not on the page."],
  ["Draft", "An agent writes your application from your profile."],
  ["Critique", "A second agent challenges unsupported claims and asks for one rewrite."],
  ["Approve", "You decide, on the web or in Telegram. The run is recorded."],
];
const CRITERIA = [
  ["Technical architecture", "35%", "Staged agent pipeline, live search sources, state in Supabase, and an approval that can only be used once."],
  ["Innovation", "25%", "Proof-carrying eligibility: the model has to quote the page, and code checks the quote."],
  ["Real-world utility", "25%", "Saves applicants from writing for things they cannot enter, and keeps a human in charge."],
  ["Execution and demo", "15%", "A live app, run history with evidence, and written docs."],
];

export default function Home() {
  return (
    <main className="wide">
      <div className="hero">
        <div>
          <p className="kicker">Proof-first opportunity agent</p>
          <h1>Search.<br />Prove.<br />Apply.</h1>
          <p>Qualify finds opportunities, proves your eligibility with quotes from the page, and drafts the application. Nothing goes further without your yes.</p>
          <a className="cta" href="/app">Open the workspace ↗</a>
          <dl><div><dt>3</dt><dd>live search sources</dd></div><div><dt>2</dt><dd>writing agents</dd></div><div><dt>1</dt><dd>human yes required</dd></div></dl>
        </div>
        <figure>
          <figcaption>Example check</figcaption>
          <blockquote><mark>Students only</mark><cite>Quote found on the page</cite></blockquote>
          <blockquote><mark>Deadline: Dec 31, 2026 @ 8:45pm IST</mark><cite>4:15pm in Lagos</cite></blockquote>
        </figure>
      </div>
      <section>
        <h2>How a run works</h2>
        <ol className="grid">{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </section>
      <section>
        <h2>Built for the judging criteria</h2>
        <div className="grid two">{CRITERIA.map(([t, w, d]) => <article key={t}><h3>{t} <small>{w}</small></h3><p>{d}</p></article>)}</div>
      </section>
      <section>
        <h2>What it does not do</h2>
        <p>It does not submit forms on other sites. Some pages block automated reading, so you can paste their text. Always confirm eligibility yourself.</p>
      </section>
    </main>
  );
}
