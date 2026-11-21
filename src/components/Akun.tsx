"use client";
import { useState } from "react";
import { api } from "@/lib/api";

export default function Akun({ toast }: { toast: (m: string) => void }) {
  const [f, setF] = useState({ lama: "", baru: "" });
  const ubah = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value.replace(/\D/g, "") });
  async function simpan() {
    try { await api("/api/me/pin", f); toast("PIN berhasil diganti"); setF({ lama: "", baru: "" }); } catch (e: any) { toast(e.message); }
  }
  return <div className="card" style={{ maxWidth: 360 }}>
    <label className="mu">PIN lama</label><input type="password" inputMode="numeric" maxLength={4} value={f.lama} onChange={ubah("lama")} />
    <label className="mu">PIN baru (4 angka)</label><input type="password" inputMode="numeric" maxLength={4} value={f.baru} onChange={ubah("baru")} />
    <button className="gbtn" style={{ marginTop: 12 }} onClick={simpan}>Ganti PIN</button>
  </div>;
}
