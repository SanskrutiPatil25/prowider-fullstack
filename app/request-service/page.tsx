"use client";
import { useState, type FormEvent } from "react";
export default function Page() {
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/leads", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      const d = await r.json();
      if (r.ok) { form.reset(); setMsg(d.status === "ALLOCATED" ? "Enquiry submitted and sent to providers." : "Enquiry saved. Allocation is pending."); }
      else setMsg(typeof d.error === "string" ? d.error : Object.values(d.error.fieldErrors).flat().join(". "));
    } catch { setMsg("Network error. Please try again."); }
    setBusy(false);
  }
  return <form onSubmit={submit} className="mx-auto max-w-md space-y-3">
    <h1 className="text-2xl font-bold">Request a service</h1>
    <input name="name" placeholder="Customer name" required minLength={2} />
    <input name="mobile" placeholder="Mobile number (10 digits)" required pattern="[6-9][0-9]{9}" />
    <input name="city" placeholder="City" required minLength={2} />
    <select name="serviceId" aria-label="Service type">{[1, 2, 3].map((i) => <option key={i} value={i}>Service {i}</option>)}</select>
    <textarea name="description" placeholder="Describe your requirement" required minLength={5} />
    <button disabled={busy}>{busy ? "Submitting..." : "Submit"}</button>
    <p role="status">{msg}</p>
  </form>;
}
