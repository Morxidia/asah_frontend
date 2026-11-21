"use client";
import { useEffect, useState } from "react";
import { api, fmt, tgl } from "@/lib/api";

export default function Opname({ toast }: { toast: (m: string) => void }) {
  const [bahan, setBahan] = useState<any[]>([]);
  const [riw, setRiw] = useState<any[]>([]);
  const [f, setF] = useState<Record<number, string>>({});
  const muat = () => { api("/api/bahan").then(setBahan); api("/api/opname").then(setRiw); };
  useEffect(muat, []);
  async function simpan() {
    try { const r = await api("/api/opname", { items: bahan.map((b) => ({ bahanId: b.id, jumlahFisik: f[b.id] ?? "" })) }); toast(`Opname tersimpan (${r.length} barang)`); setF({}); muat(); }
    catch (e: any) { toast(e.message); }
  }
  return <>
    <div className="card mu">Hitung stok fisik di rak (termasuk sisa), isi barang yang dihitung, lalu simpan. Sistem menyesuaikan stok dan mencatat selisihnya.</div>
    <div className="card tw"><table><thead><tr><th>Barang</th><th>Stok sistem</th><th style={{ width: 120 }}>Fisik</th><th>Selisih</th></tr></thead><tbody>
      {bahan.map((b) => { const sel = f[b.id] !== undefined && f[b.id] !== "" ? Number(f[b.id]) - Number(b.stokTotal) : null;
        return <tr key={b.id}><td>{b.nama} {b.rawanOpname && <span className="chip" style={{ background: "var(--o)" }}>rawan</span>}</td><td>{fmt(b.stokTotal)} {b.satuan}</td>
          <td><input type="number" min="0" step="0.5" inputMode="decimal" value={f[b.id] ?? ""} onChange={(e) => setF({ ...f, [b.id]: e.target.value })} /></td>
          <td style={{ color: sel ? (sel < 0 ? "var(--r)" : "var(--ac)") : undefined }}>{sel === null ? "-" : fmt(sel)}</td></tr>; })}</tbody></table></div>
    <button className="gbtn" onClick={simpan}>Simpan opname</button>
    <h2>Riwayat opname</h2><div className="card tw"><table><thead><tr><th>Tanggal</th><th>Barang</th><th>Sistem</th><th>Fisik</th><th>Selisih</th><th>Oleh</th></tr></thead><tbody>
      {riw.map((o) => <tr key={o.id}><td>{tgl(o.tanggal)}</td><td>{o.bahan.nama}</td><td>{fmt(o.jumlahSistem)}</td><td>{fmt(o.jumlahFisik)}</td><td style={{ color: Number(o.selisih) < 0 ? "var(--r)" : undefined }}>{fmt(o.selisih)} {o.bahan.satuan}</td><td>{o.user.nama}</td></tr>)}</tbody></table></div>
  </>;
}
