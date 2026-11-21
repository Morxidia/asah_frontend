"use client";
import { useEffect, useState } from "react";
import { api, fmt, tgl } from "@/lib/api";

const SC = ({ c, i, l, n }: { c: string; i: string; l: string; n: number }) =>
  <div className="sc"><div className="ib" style={{ background: c }}>{i}</div><div className="tx"><small>{l}</small><b>{n}</b></div></div>;
const Tile = ({ c, i, l, n }: { c: string; i: string; l: string; n: number }) =>
  <div className="tile" style={{ borderColor: c }}><span style={{ fontSize: 26, color: c }}>{i}</span><div><b>{n}</b><small>{l}</small></div></div>;

const Rantai = ({ r }: { r: any }) => <div className="mu" style={{ margin: "4px 0 8px 12px" }}>
  {r.batch && <div>Batch asal: {r.batch.bahan.nama} dari {r.batch.restock.toko.nama}, masuk {tgl(r.batch.restock.tanggal)}{r.batch.expiredAt ? `, expired ${tgl(r.batch.expiredAt)}` : ""}</div>}
  {r.chain.map((c: any) => <div key={c.id}>↳ {c.kodeStiker}: sisa {fmt(c.jumlah)}, asal {tgl(c.tanggalAsal)}, status {c.status}</div>)}</div>;

export default function Beranda({ go, toast }: { go: (t: string) => void; toast: (m: string) => void }) {
  const [d, setD] = useState<any>(null);
  const [al, setAl] = useState<Record<number, string>>({});
  const [rantai, setRantai] = useState<Record<number, any>>({});
  const bukaRantai = async (id: number) => {
    if (rantai[id]) { const { [id]: _, ...sisa } = rantai; setRantai(sisa); return; }
    setRantai({ ...rantai, [id]: await api(`/api/sisa/${id}/rantai`) });
  };
  const muat = () => api("/api/dashboard").then(setD);
  useEffect(() => { muat(); }, []);
  if (!d) return <p className="mu">Memuat...</p>;
  const putus = async (id: number, aksi: string) => {
    try { await api(`/api/sisa/${id}/keputusan`, { aksi, alasan: al[id] ?? "" }); toast(aksi === "WASTE" ? "Dicatat sebagai waste" : "Sisa diperpanjang 1 hari"); muat(); }
    catch (e: any) { toast(e.message); }
  };
  const late = d.sisa.filter((s: any) => s.status === "TERLAMBAT"), wajib = d.sisa.filter((s: any) => s.status !== "TERLAMBAT");
  const mx = Math.max(1, ...d.grafik.map((g: any) => g.v));
  const pts = (a: any[]) => a.map((g, i) => `${40 + i * 90},${150 - (g.v / mx) * 120}`).join(" ");
  const sisaHari = (x: string) => Math.ceil((Date.parse(x) - Date.now()) / 864e5);
  return (<>
    <div className="cards">
      <SC c="var(--ac)" i="↓" l="Stok menipis" n={d.menipis} /><SC c="var(--o)" i="⌛" l="Hampir expired" n={d.expired.length} />
      <SC c="var(--r)" i="!" l="Menunggu keputusan bos" n={late.length} /><SC c="var(--b)" i="↻" l="Sisa wajib keluar" n={wajib.length} />
    </div>
    <div className="two">
      <div>
        <div className="card"><div className="mu">PERLU DIBELI</div><div className="big" style={{ margin: "4px 0 12px" }}>{d.menipis} barang</div>
          <button className="gbtn" onClick={() => go("belanja")}>Susun daftar belanja</button><button className="obtn" onClick={() => go("flow")}>Lihat riwayat</button></div>
        <div className="card"><div className="row" style={{ flexWrap: "nowrap" }}><div className="av" style={{ flex: "none", width: 48, height: 48, background: "#1c2128", color: "#34c27b" }}>✿</div>
          <div><b>Gudang Resto Timur Tengah</b><div className="mu">{d.jenis} jenis barang</div></div><span className="badge" style={{ flex: "none" }}>Aktif</span></div>
          <div className="row" style={{ marginTop: 12 }}><button className="ybtn" onClick={() => go("terima")}>Terima barang</button><button className="ybtn" onClick={() => go("ambil")}>Ambil barang</button></div></div>
      </div>
      <div className="card"><b>Aktivitas gudang hari ini</b><div className="tiles" style={{ marginTop: 12 }}>
        <Tile c="var(--ac)" i="▤" l="Pengambilan" n={d.hariAmbil} /><Tile c="var(--r)" i="◔" l="Belum ditutup" n={d.belumTutup} />
        <Tile c="var(--o)" i="↻" l="Sisa wajib keluar" n={wajib.length} /><Tile c="var(--b)" i="↙" l="Barang masuk" n={d.masuk} /></div></div>
    </div>
    <div className="card"><div className="row" style={{ flexWrap: "nowrap" }}><b>Pemakaian barang</b>
      <span className="mu" style={{ textAlign: "right" }}><span style={{ color: "var(--ac)" }}>▬</span> Minggu lalu <span style={{ color: "var(--o)" }}>▬</span> Minggu ini</span></div>
      <svg viewBox="0 0 620 172" width="100%" role="img" aria-label="Grafik pemakaian barang">
        <polyline points={pts(d.grafik.slice(0, 7))} fill="none" stroke="var(--ac)" strokeWidth="2.5" />
        <polyline points={pts(d.grafik.slice(7))} fill="none" stroke="var(--o)" strokeWidth="2.5" />
        {d.grafik.slice(7).map((g: any, i: number) => <text key={i} x={40 + i * 90} y="168" fontSize="11" textAnchor="middle" fill="currentColor">{g.tgl.slice(5)}</text>)}
      </svg></div>
    {late.length > 0 && <><h2>Sisa lewat batas: putuskan</h2>{late.map((s: any) =>
      <div className="card" key={s.id}><b>{s.bahan.nama}</b> {fmt(s.jumlah)} {s.bahan.satuan} <span className="mu">batas pakai {tgl(s.batasPakai)}, stiker {s.kodeStiker}</span>
        <div className="row" style={{ marginTop: 8 }}><input placeholder="Alasan keputusan (wajib)" value={al[s.id] ?? ""} onChange={(e) => setAl({ ...al, [s.id]: e.target.value })} />
          <button className="btn" onClick={() => putus(s.id, "WASTE")}>Waste</button><button className="gbtn" style={{ width: "auto" }} onClick={() => putus(s.id, "PERPANJANG")}>Perpanjang</button></div></div>)}</>}
    <h2>Sisa di rak (pakai duluan)</h2><div className="card">{wajib.length ? wajib.map((s: any) => <div key={s.id}>{s.bahan.nama} {fmt(s.jumlah)} {s.bahan.satuan} <span className="chip" style={{ background: s.batasPakai ? "var(--y)" : "var(--b)" }}>{s.batasPakai ? "batas " + tgl(s.batasPakai) : "Awet, prioritas"}</span> <span className="mu">stiker {s.kodeStiker}</span> <button className="btn sm" onClick={() => bukaRantai(s.id)}>Rantai</button>{rantai[s.id] && <Rantai r={rantai[s.id]} />}</div>) : <span className="mu">Tidak ada sisa.</span>}</div>
    <h2>Hampir expired (7 hari)</h2><div className="card">{d.expired.length ? d.expired.map((e: any) => { const h = sisaHari(e.expiredAt); return <div key={e.id}>{e.bahan.nama} {fmt(e.jumlahTersisa)} {e.bahan.satuan} <span className="chip" style={{ background: h <= 1 ? "var(--r)" : "var(--o)" }}>{h < 0 ? "EXPIRED" : "H-" + h}</span></div>; }) : <span className="mu">Aman.</span>}</div>
    <h2>Barang rawan opname</h2><div className="card">{d.rawan.length ? d.rawan.map((r: any) => <span key={r.id} className="chip" style={{ background: "var(--o)" }}>{r.nama}</span>) : <span className="mu">Tidak ada. Selisih opname besar akan menandai barang di sini.</span>}</div>
    <h2>Notifikasi Telegram terakhir</h2><div className="card">{d.notif.length ? d.notif.map((n: any) => <div key={n.id}>{n.pesan} <span className="mu">{tgl(n.dikirimAt)}</span></div>) : <span className="mu">Belum ada.</span>}</div>
  </>);
}
