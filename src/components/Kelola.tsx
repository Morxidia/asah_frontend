"use client";
import { useEffect, useState } from "react";
import { api, fmt } from "@/lib/api";

const B0 = { id: 0, nama: "", jenis: "", kategori: "PENTING", ketahanan: "AWET", satuan: "kg", stokMinimum: "", tokoId: "" };
const T0 = { id: 0, nama: "", linkToko: "" };

export default function Kelola({ toast }: { toast: (m: string) => void }) {
  const [bahan, setBahan] = useState<any[]>([]);
  const [toko, setToko] = useState<any[]>([]);
  const [f, setF] = useState<any>(B0);
  const [t, setT] = useState<any>(T0);
  const muat = () => { api("/api/bahan").then(setBahan); api("/api/toko").then(setToko); };
  useEffect(muat, []);
  const jalan = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); muat(); } catch (e: any) { toast(e.message); } };
  const simpanB = () => jalan(async () => { await api(f.id ? `/api/bahan/${f.id}` : "/api/bahan", f, f.id ? "PUT" : "POST"); setF(B0); }, "Barang tersimpan");
  const simpanT = () => jalan(async () => { await api(t.id ? `/api/toko/${t.id}` : "/api/toko", t, t.id ? "PUT" : "POST"); setT(T0); }, "Toko tersimpan");
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return <>
    <h2>{f.id ? "Ubah barang" : "Tambah barang"}</h2>
    <div className="card">
      <div className="row"><input placeholder="Nama barang" value={f.nama} onChange={set("nama")} /><input placeholder="Jenis (daging, rempah...)" value={f.jenis} onChange={set("jenis")} /></div>
      <div className="row" style={{ margin: "8px 0" }}>
        <select value={f.kategori} onChange={set("kategori")}><option value="PENTING">Penting</option><option value="ON_DEMAND">On demand</option></select>
        <select value={f.ketahanan} onChange={set("ketahanan")}><option value="AWET">Awet (sisa tanpa batas)</option><option value="SEGAR">Segar (sisa maks 3 hari)</option></select></div>
      <div className="row"><input placeholder="Satuan (kg, pak)" value={f.satuan} onChange={set("satuan")} /><input type="number" min="0" step="0.5" placeholder="Stok minimum" value={f.stokMinimum} onChange={set("stokMinimum")} />
        <select value={f.tokoId} onChange={set("tokoId")}><option value="">Toko langganan</option>{toko.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select></div>
      <div className="row" style={{ marginTop: 10 }}><button className="gbtn" onClick={simpanB}>Simpan barang</button>{f.id ? <button className="btn" onClick={() => setF(B0)}>Batal</button> : null}</div>
      <div className="mu" style={{ marginTop: 6 }}>Stok awal diisi lewat menu Terima Barang.</div>
    </div>
    <div className="card tw"><table><thead><tr><th>Barang</th><th>Jenis</th><th>Stok</th><th>Min</th><th></th></tr></thead><tbody>
      {bahan.map((b) => <tr key={b.id}><td>{b.nama}<div className="mu">{b.ketahanan === "SEGAR" ? "Segar" : "Awet"}, {b.kategori === "PENTING" ? "penting" : "on demand"}</div></td><td>{b.jenis}</td><td>{fmt(b.stokTotal)} {b.satuan}</td><td>{fmt(b.stokMinimum)}</td>
        <td style={{ whiteSpace: "nowrap" }}><button className="btn sm" onClick={() => setF({ id: b.id, nama: b.nama, jenis: b.jenis, kategori: b.kategori, ketahanan: b.ketahanan, satuan: b.satuan, stokMinimum: String(fmt(b.stokMinimum)), tokoId: String(b.tokos[0]?.tokoId ?? "") })}>Ubah</button>{" "}
          <button className="btn sm" onClick={() => confirm(`Hapus ${b.nama}?`) && jalan(() => api(`/api/bahan/${b.id}`, undefined, "DELETE"), "Barang dihapus")}>Hapus</button></td></tr>)}</tbody></table></div>
    <h2>{t.id ? "Ubah toko" : "Tambah toko"}</h2>
    <div className="card"><div className="row"><input placeholder="Nama toko" value={t.nama} onChange={(e) => setT({ ...t, nama: e.target.value })} /><input placeholder="Link toko (Maps atau website)" value={t.linkToko ?? ""} onChange={(e) => setT({ ...t, linkToko: e.target.value })} /></div>
      <div className="row" style={{ marginTop: 10 }}><button className="gbtn" onClick={simpanT}>Simpan toko</button>{t.id ? <button className="btn" onClick={() => setT(T0)}>Batal</button> : null}</div></div>
    <div className="card tw"><table><tbody>{toko.map((x) => <tr key={x.id}><td>{x.nama}<div className="mu">{x.linkToko ?? "tanpa link"}</div></td>
      <td style={{ whiteSpace: "nowrap", textAlign: "right" }}><button className="btn sm" onClick={() => setT({ id: x.id, nama: x.nama, linkToko: x.linkToko ?? "" })}>Ubah</button>{" "}
        <button className="btn sm" onClick={() => confirm(`Hapus ${x.nama}?`) && jalan(() => api(`/api/toko/${x.id}`, undefined, "DELETE"), "Toko dihapus")}>Hapus</button></td></tr>)}</tbody></table></div>
  </>;
}
