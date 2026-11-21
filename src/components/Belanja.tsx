"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function Belanja({ toast }: { toast: (m: string) => void }) {
  const [list, setList] = useState<any[]>([]);
  const [q, setQ] = useState<Record<number, string>>({});
  const [hasil, setHasil] = useState<any>(null);
  useEffect(() => { api("/api/belanja").then((l) => { setList(l); setQ(Object.fromEntries(l.map((b: any) => [b.bahanId, String(b.saran)]))); }); }, []);
  const toko = [...new Map(list.filter((b) => b.toko).map((b) => [b.toko.id, b.toko])).values()];
  async function kirim() {
    try { const r = await api("/api/belanja", { items: list.map((b) => ({ bahanId: b.bahanId, jumlah: Number(q[b.bahanId]) || 0 })) }); setHasil(r); toast(r.terkirim ? "Terkirim ke pembeli via Telegram" : "Tersimpan, tapi Telegram belum terkirim (cek token/chat ID)"); }
    catch (e: any) { toast(e.message); }
  }
  return <>
    <div className="card"><b>Keputusan belanja</b><div className="mu">Atur jumlah beli. Barang di bawah minimum sudah terisi saran. Isi 0 jika tidak dibeli.</div></div>
    {toko.map((t: any) => <div className="card" key={t.id}><b>{t.nama}</b> <a className="mu" href={t.link ?? "#"} target="_blank" rel="noopener">{t.link ? "buka link toko" : ""}</a>
      <table><tbody>{list.filter((b) => b.toko?.id === t.id).map((b) => <tr key={b.bahanId}><td>{b.nama}<div className="mu">stok {b.stok}, minimum {b.minimum}</div></td>
        <td style={{ width: 110 }}><input type="number" min="0" step="0.5" value={q[b.bahanId] ?? ""} onChange={(e) => setQ({ ...q, [b.bahanId]: e.target.value })} /></td><td>{b.satuan}</td></tr>)}</tbody></table></div>)}
    <button className="gbtn" onClick={kirim}>Kirim ke pembeli via Telegram</button>
    {hasil && <div className="card" style={{ marginTop: 12 }}><div className="mu">Pesan yang dikirim</div><pre style={{ whiteSpace: "pre-wrap", font: "inherit", margin: "6px 0 0" }}>{hasil.teks}</pre></div>}
  </>;
}
