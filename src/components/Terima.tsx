"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function Terima({ toast }: { toast: (m: string) => void }) {
  const [bahan, setBahan] = useState<any[]>([]);
  const [toko, setToko] = useState<any[]>([]);
  const [f, setF] = useState({ bahanId: "", tokoId: "", jumlah: "", expiredAt: "" });
  useEffect(() => { api("/api/bahan").then(setBahan); api("/api/toko").then(setToko); }, []);
  async function simpan() {
    try {
      await api("/api/restock", { tokoId: f.tokoId || toko[0]?.id, items: [{ bahanId: f.bahanId || bahan[0]?.id, jumlah: f.jumlah, expiredAt: f.expiredAt || undefined }] });
      toast("Barang masuk tercatat"); setF({ ...f, jumlah: "" });
    } catch (e: any) { toast(e.message); }
  }
  return <div className="card">
    <label className="mu">Barang</label><select value={f.bahanId} onChange={(e) => setF({ ...f, bahanId: e.target.value })}>{bahan.map((b) => <option key={b.id} value={b.id}>{b.nama} ({b.satuan})</option>)}</select>
    <label className="mu">Dibeli dari toko</label><select value={f.tokoId} onChange={(e) => setF({ ...f, tokoId: e.target.value })}>{toko.map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}</select>
    <div className="row" style={{ margin: "10px 0" }}>
      <div><label className="mu">Jumlah</label><input type="number" min="0" step="0.5" inputMode="decimal" value={f.jumlah} onChange={(e) => setF({ ...f, jumlah: e.target.value })} /></div>
      <div><label className="mu">Tanggal expired</label><input type="date" value={f.expiredAt} onChange={(e) => setF({ ...f, expiredAt: e.target.value })} /></div></div>
    <button className="gbtn" onClick={simpan}>Simpan barang masuk</button>
  </div>;
}
