"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Me } from "./App";

export default function Login({ onLogin }: { onLogin: (u: Me) => void }) {
  const [users, setUsers] = useState<{ id: number; nama: string }[]>([]);
  const [uid, setUid] = useState<number | null>(null);
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { api("/api/auth/pin").then(setUsers); }, []);
  async function tekan(k: string) {
    const p = k === "<" ? pin.slice(0, -1) : (pin + k).slice(0, 4);
    setPin(p); setErr("");
    if (p.length === 4 && uid) {
      try { onLogin(await api("/api/auth/pin", { userId: uid, pin: p })); } catch (e: any) { setErr(e.message); setPin(""); }
    }
  }
  return (
    <div className="card login">
      <h1>Gudang Resto</h1>
      {!uid ? (<><div className="mu">Pilih nama Anda</div><div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        {users.map((u) => <button key={u.id} className="btn" onClick={() => setUid(u.id)}>{u.nama}</button>)}</div></>) : (<>
        <div className="mu">Masukkan PIN, {users.find((u) => u.id === uid)?.nama}</div>
        <div className="dots">{[0, 1, 2, 3].map((i) => <i key={i} className={i < pin.length ? "on" : ""} />)}</div>
        {err && <div style={{ color: "var(--r)", marginBottom: 8 }}>{err}</div>}
        <div className="pad">{["1","2","3","4","5","6","7","8","9","","0","<"].map((k, i) => k ? <button key={i} className="btn" onClick={() => tekan(k)}>{k === "<" ? "⌫" : k}</button> : <span key={i} />)}</div>
        <p><button className="btn sm" onClick={() => { setUid(null); setPin(""); }}>Ganti pengguna</button></p></>)}
    </div>
  );
}
