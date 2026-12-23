import { readFile } from "node:fs/promises";
import { load } from "cheerio";

/** Visible text only. Catches inline hiding, not CSS-class hiding. */
export function visibleText(html: string): string {
  const $ = load(html);
  $("script,style,noscript,template,[hidden],[aria-hidden=true]").remove();
  $("[style]").filter((_, el) =>
    /display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?![.\d])|font-size\s*:\s*0(?![.\d])/i
      .test($(el).attr("style") ?? "")).remove();
  $("br,p,div,li,tr,td,h1,h2,h3,h4").append(" ");
  return $("body").text().replace(/\s+/g, " ").trim();
}

export async function scout(url: string): Promise<string> {
  if (!url.startsWith("https://"))  // saved page on disk
    return visibleText(await readFile(url, "utf8")).slice(0, 40_000);
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`fetch ${res.status}`);
  return visibleText(await res.text()).slice(0, 40_000);
}
