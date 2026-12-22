"use client";
import { useEffect, useState } from "react";
type Lead = { id: string; name: string; mobile: string; city: string; serviceId: number; description: string; createdAt: string };
type P = { id: number; name: string; active: boolean; services: number[]; quota: number; remaining: number; total: number; hasMore: boolean; leads: Lead[] };
export default function Page() {
  const [q, setQ] = useState(""), [service, setService] = useState(""), [page, setPage] = useState(1);
  const [data, setData] = useState<P[] | null>(null), [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    const load = () => fetch(`/api/dashboard?${new URLSearchParams({ q, service, page: String(page) })}`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d) => { if (live) { setData(d.providers); setError(""); } })
      .catch(() => live && setError("Could not load. Retrying..."));
    load(); const t = setInterval(load, 3000);
    return () => { live = false; clearInterval(t); };
  }, [q, service, page]);
  return <>
    <div className="mb-4 flex flex-col gap-2 sm:flex-row">
      <input placeholder="Search leads" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      <select aria-label="Service filter" value={service} onChange={(e) => { setService(e.target.value); setPage(1); }}>
        <option value="">All services</option>{[1, 2, 3].map((i) => <option key={i} value={i}>Service {i}</option>)}</select>
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
      <button disabled={!data?.some((p) => p.hasMore)} onClick={() => setPage(page + 1)}>Next</button>
    </div>
    <p className="text-red-600">{error}</p>{!data && !error && <p>Loading...</p>}
    <div className="grid gap-4 md:grid-cols-2">{data?.map((p) => <section key={p.id} className="rounded-lg border bg-white p-4">
      <h2 className="font-bold">{p.name} <span className="text-sm font-normal">({p.active ? "Active" : "Inactive"})</span></h2>
      <p className="text-sm text-slate-600">Services {p.services.join(", ")} · Quota {p.quota} · Remaining {p.remaining} · Total received {p.total}</p>
      {p.leads.length ? p.leads.map((l) => <div key={l.id} className="mt-2 border-t pt-2 text-sm break-words">
        <b>{l.name}</b> · {l.mobile} · {l.city} · Service {l.serviceId}<br />{l.description}<br /><small>{new Date(l.createdAt).toLocaleString()}</small></div>) : <p className="mt-2 text-sm">No leads here.</p>}
    </section>)}</div>
  </>;
}
