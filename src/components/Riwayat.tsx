"use client";
import { useEffect, useState } from "react";
import { api, fmt, tgl } from "@/lib/api";

const iso = (d: Date) => tgl(d.toISOString());
export default function Riwayat() {
  const [dari, setDari] = useState(iso(new Date(Date.now() - 7 * 864e5)));
  const [sampai, setSampai] = useState(iso(new Date()));
  const [d, setD] = useState<any>(null);
  useEffect(() => { api(`/api/riwayat?dari=${dari}&sampai=${sampai}`).then(setD).catch(() => setD(null)); }, [dari, sampai]);
  const ring: Record<string, any> = {};
  d?.riwayat.forEach((r: any) => { const k = r.bahan.nama; ring[k] ??= { satuan: r.bahan.satuan, IN: 0, OUT: 0, RETURN: 0, WASTE: 0 }; if (ring[k][r.tipe] !== undefined) ring[k][r.tipe] += Number(r.jumlah); });
  return <>
    <div className="card"><div className="row"><div><label className="mu">Dari tanggal</label><input type="date" value={dari} onChange={(e) => setDari(e.target.value)} /></div>
      <div><label className="mu">Sampai tanggal</label><input type="date" value={sampai} onChange={(e) => setSampai(e.target.value)} /></div></div></div>
    <h2>Ringkasan masuk dan keluar</h2><div className="card tw"><table><thead><tr><th>Barang</th><th>Masuk</th><th>Keluar</th><th>Kembali</th><th>Terpakai</th><th>Waste</th></tr></thead><tbody>
      {Object.entries(ring).map(([n, v]) => <tr key={n}><td>{n}</td><td>{fmt(v.IN)}</td><td>{fmt(v.OUT)}</td><td>{fmt(v.RETURN)}</td><td>{fmt(v.OUT - v.RETURN)} {v.satuan}</td><td>{fmt(v.WASTE)}</td></tr>)}</tbody></table></div>
    <h2>Riwayat lengkap</h2><div className="card tw"><table><thead><tr><th>Tanggal</th><th>Jenis</th><th>Barang</th><th>Jumlah</th><th>Oleh</th><th>Catatan</th></tr></thead><tbody>
      {d?.riwayat.map((r: any) => <tr key={r.id}><td>{tgl(r.createdAt)}</td><td>{r.tipe}</td><td>{r.bahan.nama}</td><td>{fmt(r.jumlah)}</td><td>{r.user.nama}</td><td>{r.catatan}</td></tr>)}</tbody></table></div>
  </>;
}
