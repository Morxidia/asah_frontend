"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function Pengguna({ toast }: { toast: (m: string) => void }) {
  const [list, setList] = useState<any[]>([]);
  const [n, setN] = useState({ nama: "", pin: "", role: "STAFF" });
  const [pin, setPin] = useState<Record<number, string>>({});
  const muat = () => api("/api/users").then(setList);
  useEffect(() => { muat(); }, []);
  const jalan = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); muat(); } catch (e: any) { toast(e.message); } };
  return <>
    <h2>Tambah pengguna</h2>
    <div className="card"><div className="row"><input placeholder="Nama" value={n.nama} onChange={(e) => setN({ ...n, nama: e.target.value })} />
      <input placeholder="PIN 4 angka" inputMode="numeric" maxLength={4} value={n.pin} onChange={(e) => setN({ ...n, pin: e.target.value.replace(/\D/g, "") })} />
      <select value={n.role} onChange={(e) => setN({ ...n, role: e.target.value })}><option value="STAFF">Karyawan</option><option value="BOSS">Bos</option></select></div>
      <button className="gbtn" style={{ marginTop: 10 }} onClick={() => jalan(async () => { await api("/api/users", n); setN({ nama: "", pin: "", role: "STAFF" }); }, "Pengguna ditambahkan")}>Simpan pengguna</button></div>
    <h2>Daftar pengguna</h2>
    {list.map((u) => <div className="card" key={u.id} style={{ opacity: u.aktif ? 1 : 0.55 }}>
      <b>{u.nama}</b> <span className="chip" style={{ background: u.role === "BOSS" ? "var(--o)" : "var(--b)" }}>{u.role === "BOSS" ? "Bos" : "Karyawan"}</span>{!u.aktif && <span className="mu"> nonaktif</span>}
      <div className="row" style={{ marginTop: 8 }}>
        <input placeholder="PIN baru (4 angka)" inputMode="numeric" maxLength={4} value={pin[u.id] ?? ""} onChange={(e) => setPin({ ...pin, [u.id]: e.target.value.replace(/\D/g, "") })} />
        <button className="btn" onClick={() => jalan(async () => { await api(`/api/users/${u.id}`, { pin: pin[u.id] }, "PUT"); setPin({ ...pin, [u.id]: "" }); }, "PIN diubah")}>Reset PIN</button>
        <button className="btn" onClick={() => jalan(() => api(`/api/users/${u.id}`, { aktif: !u.aktif }, "PUT"), u.aktif ? "Dinonaktifkan" : "Diaktifkan")}>{u.aktif ? "Nonaktifkan" : "Aktifkan"}</button></div></div>)}
  </>;
}
