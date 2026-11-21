"use client";
import { useEffect, useState } from "react";
import { api, fmt, tgl } from "@/lib/api";

export default function Tutup({ toast }: { toast: (m: string) => void }) {
  const [open, setOpen] = useState<any[]>([]);
  const [s, setS] = useState<Record<number, string>>({});
  const muat = () => api("/api/pengambilan/tutup").then(setOpen);
  useEffect(() => { muat(); }, []);
  async function tutup() {
    try { await api("/api/pengambilan/tutup", { items: open.map((a) => ({ pengambilanId: a.id, sisa: Number(s[a.id]) || 0 })) }); toast("Shift ditutup, sisa kembali ke rak"); setS({}); muat(); }
    catch (e: any) { toast(e.message); }
  }
  if (!open.length) return <div className="card mu">Tidak ada pengambilan yang perlu ditutup.</div>;
  return <>
    <div className="card mu">Isi sisa yang kembali ke rak. Kosongkan jika habis.</div>
    {open.map((a) => <div className="card" key={a.id}><b>{a.bahan.nama}</b> <span className="mu">diambil {fmt(Number(a.dariSisa) + Number(a.dariStokBiasa))} {a.bahan.satuan} oleh {a.user.nama}, {tgl(a.tanggal)}</span>
      <input style={{ marginTop: 8 }} type="number" min="0" step="0.5" inputMode="decimal" placeholder="Sisa" value={s[a.id] ?? ""} onChange={(e) => setS({ ...s, [a.id]: e.target.value })} /></div>)}
    <button className="gbtn" onClick={tutup}>Tutup shift</button>
  </>;
}
