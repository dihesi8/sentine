const norm = (s: string) =>
  s.normalize("NFKC").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
   .replace(/\s+/g, " ").trim().toLowerCase();

/** True only if the LLM's "verbatim" quote really is on the scraped page. */
export function quoteExists(quote: string, pageText: string): boolean {
  const q = norm(quote);
  return q.length >= 12 && norm(pageText).includes(q);
}
