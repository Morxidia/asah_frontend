"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import Login from "./Login";
import Beranda from "./Beranda";
import Ambil from "./Ambil";
import Terima from "./Terima";
import Tutup from "./Tutup";
import Riwayat from "./Riwayat";
import Belanja from "./Belanja";
import Kelola from "./Kelola";
import Opname from "./Opname";
import Pengguna from "./Pengguna";
import Akun from "./Akun";

export type Me = { id: number; nama: string; role: "STAFF" | "BOSS" };
// [id, ikon, label, hanya bos]
const MENU: [string, string, string, boolean][] = [
  ["dash", "▦", "Beranda", true], ["ambil", "↗", "Ambil Barang", false], ["terima", "↙", "Terima Barang", false],
  ["tutup", "✔", "Tutup Shift", false], ["flow", "☰", "Riwayat", true], ["belanja", "▣", "Belanja", true], ["data", "⚙", "Kelola Data", true], ["opname", "☑", "Opname", true], ["user", "☻", "Pengguna", true], ["akun", "⚿", "Ganti PIN", false],
];

export default function App() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [tab, setTab] = useState("ambil");
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const masuk = (u: Me) => { setMe(u); setTab(u.role === "BOSS" ? "dash" : "ambil"); };
  useEffect(() => { api("/api/me").then(masuk).catch(() => setMe(null)); }, []);
  const toast = useCallback((m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2600); }, []);
  if (me === undefined) return null;
  if (!me) return <Login onLogin={masuk} />;
  const boss = me.role === "BOSS", t = { toast };
  const halaman: Record<string, React.ReactNode> = {
    dash: <Beranda go={setTab} {...t} />, ambil: <Ambil {...t} />, terima: <Terima {...t} />,
    tutup: <Tutup {...t} />, flow: <Riwayat />, belanja: <Belanja {...t} />, data: <Kelola {...t} />, opname: <Opname {...t} />, user: <Pengguna {...t} />, akun: <Akun {...t} />,
  };
  const menu = MENU.filter((m) => boss || !m[3]);
  const cur = menu.find((m) => m[0] === tab) ?? menu[0];
  return (
    <div className="layout">
      <aside className={"side" + (open ? " open" : "")}>
        <div className="lg"><i>✿</i> Gudang Resto</div>
        <div className="us"><div className="av">{me.nama[0]}</div><div><b style={{ color: "#fff", fontSize: 13 }}>{me.nama}</b><small>{boss ? "Bos" : "Karyawan"}</small></div></div>
        <div className="lb">MENU UTAMA</div>
        {menu.map(([id, ic, label]) => <a key={id} className={id === cur[0] ? "on" : ""} onClick={() => { setTab(id); setOpen(false); }}><span>{ic}</span>{label}</a>)}
      </aside>
      <div className="main">
        <div className="top">
          <button className="ham" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button><span className="mu">{boss ? "Bos" : "Karyawan"}: {me.nama}</span>
          <button className="out" onClick={async () => { await api("/api/auth/pin", undefined, "DELETE"); setMe(null); }}>Keluar</button>
        </div>
        <div className="content"><h1>{cur[2]}</h1>{halaman[cur[0]]}</div>
      </div>
      <div id="toast">{msg && <span>{msg}</span>}</div>
    </div>
  );
}
