"use client";
import { useEffect, useState } from "react";
import { api, fmt, tgl } from "@/lib/api";

export default function Ambil({ toast }: { toast: (m: string) => void }) {
  const [list, setList] = useState<any[]>([]);
  const [q, setQ] = useState<Record<number, string>>({});
  const muat = () => api("/api/bahan").then(setList);
  useEffect(() => { muat(); }, []);
  const tambah = (id: number, n: number) => setQ({ ...q, [id]: String((Number(q[id]) || 0) + n) });
  async function ambil(b: any) {
    try { await api("/api/pengambilan", { bahanId: b.id, jumlah: Number(q[b.id]) }); toast(`Tercatat: ${q[b.id]} ${b.satuan} ${b.nama}`); setQ({ ...q, [b.id]: "" }); muat(); }
    catch (e: any) { toast(e.message); }
  }
  return <div className="grid">{list.map((b) => {
    const sisa = b.sisa.reduce((a: number, s: any) => a + Number(s.jumlah), 0), n = Number(q[b.id]) || 0, dariSisa = Math.min(n, sisa);
    return <div className="card" key={b.id}>
      <b>{b.nama}</b> {b.menipis && <span className="chip" style={{ background: "var(--r)" }}>Menipis</span>}
      <div className="mu">Stok {fmt(b.stokTotal)} {b.satuan}</div>
      {sisa > 0 && <div style={{ margin: "6px 0" }}><b>Sisa {fmt(sisa)} {b.satuan}, pakai dulu</b><br />{b.sisa.map((s: any) => <span key={s.id} className="chip" style={{ background: s.batasPakai ? "var(--y)" : "var(--b)" }}>{s.kodeStiker}{s.batasPakai ? ", batas " + tgl(s.batasPakai) : ""}</span>)}</div>}
      <input type="number" min="0" step="0.5" inputMode="decimal" placeholder={`Jumlah (${b.satuan})`} value={q[b.id] ?? ""} onChange={(e) => setQ({ ...q, [b.id]: e.target.value })} />
      <div className="row" style={{ margin: "6px 0" }}>{[1, 5, 10].map((x) => <button key={x} className="btn sm" onClick={() => tambah(b.id, x)}>+{x}</button>)}</div>
      <div className="mu" style={{ minHeight: 20 }}>{n > 0 && `Ambil ${fmt(dariSisa)} ${b.satuan} dari wadah sisa, lalu ${fmt(n - dariSisa)} ${b.satuan} dari stok biasa`}</div>
      <button className="gbtn" onClick={() => ambil(b)}>Ambil</button>
    </div>;
  })}</div>;
}
