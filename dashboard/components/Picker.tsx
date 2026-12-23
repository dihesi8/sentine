"use client";
import { useState } from "react";
type Option = { value: string; label: string };

export default function Picker({ label, options, onPick, custom }:
  { label: string; options: Option[]; onPick: (v: string) => void; custom?: boolean }) {
  const [q, setQ] = useState(""), [open, setOpen] = useState(false);
  const found = options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase()));
  const pick = (v: string) => { onPick(v); setQ(""); setOpen(false); };
  return (
    <div className="picker" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <input aria-label={label} placeholder={label} value={q} onFocus={() => setOpen(true)}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (e.key === "Enter") { e.preventDefault(); const v = found[0]?.value ?? (custom ? q.trim() : ""); if (v) pick(v); }
        }} />
      {open && (
        <ul>
          {found.map((o) => <li key={o.value}><button type="button" onClick={() => pick(o.value)}>{o.label}</button></li>)}
          {custom && q.trim() && !found.length && <li><button type="button" onClick={() => pick(q.trim())}>Add “{q.trim()}”</button></li>}
        </ul>
      )}
    </div>
  );
}
