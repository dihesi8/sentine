import "./globals.css";
export const metadata = { title: "SentinelScout runs" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Source+Sans+3:wght@400;600&display=swap" /></head>
    <body><div className="top"><a className="brand" href="/">SentinelScout</a><a href="/app">Workspace</a><a href="/runs">Run history</a><a href="/how">Docs</a></div>{children}</body></html>;
}
