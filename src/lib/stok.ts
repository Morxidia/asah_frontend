import { Prisma, PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();
type Tx = Prisma.TransactionClient;
const D = (x: Prisma.Decimal.Value) => new Prisma.Decimal(x);
const SER = { isolationLevel: Prisma.TransactionIsolationLevel.Serializable };
const addDays = (d: Date, n: number) => { const r = new Date(d); r.setUTCDate(r.getUTCDate() + n); return r; };
const WIB = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
export const tglWIB = (d: Date) => WIB.format(d); // "2026-11-09" menurut WIB
export const hariDari = (d: Date) => new Date(tglWIB(d) + "T00:00:00Z"); // tanggal WIB sebagai 00:00Z (untuk kolom tanggal)
export const hariIni = () => hariDari(new Date());
export const awalHari = () => new Date(+hariIni() - 7 * 3600e3); // 00:00 WIB sebagai waktu sebenarnya (untuk membandingkan createdAt)
const kode = () => "S-" + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase();

/* ---------- notifikasi Telegram + anti-ganda ---------- */
async function kirim(kunci: string, pesan: string, bahanId?: number) {
  try { await prisma.notifikasiLog.create({ data: { kunci, jenis: kunci.split(":")[0], pesan, bahanId } }); }
  catch { return false; } // kunci sudah ada: sudah pernah dikirim
  const t = process.env.TELEGRAM_BOT_TOKEN, c = process.env.TELEGRAM_CHAT_ID;
  if (t && c) await fetch(`https://api.telegram.org/bot${t}/sendMessage`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: c, text: pesan }),
  });
  return true;
}
async function cekMenipis(bahanId: number) {
  const b = await prisma.bahanBaku.findUniqueOrThrow({ where: { id: bahanId } });
  if (b.stokTotal.lte(b.stokMinimum))
    await kirim(`menipis:${b.id}:${hariIni().toISOString().slice(0, 10)}`, `Stok menipis: ${b.nama} tersisa ${b.stokTotal} ${b.satuan} (minimum ${b.stokMinimum})`, b.id);
}

/* ---------- batas pakai = min(asal + maks hari - 1, expired batch) ---------- */
async function hitungBatas(tx: Tx, bahan: { ketahanan: string; maksHariSisa: number | null }, asal: Date, batchId?: number | null) {
  if (bahan.ketahanan !== "SEGAR" || !bahan.maksHariSisa) return null;
  let batas = addDays(asal, bahan.maksHariSisa - 1);
  if (batchId) {
    const r = await tx.restockItem.findUnique({ where: { id: batchId } });
    if (r?.expiredAt && r.expiredAt < batas) batas = r.expiredAt;
  }
  return batas;
}

/* ---------- terima barang ---------- */
export async function terimaBarang(userId: number, tokoId: number, items: { bahanId: number; jumlah: number; harga?: number; expiredAt?: Date }[]) {
  return prisma.$transaction(async (tx) => {
    const r = await tx.restock.create({
      data: { tokoId, userId, items: { create: items.map((i) => ({ bahanId: i.bahanId, jumlah: i.jumlah, jumlahTersisa: i.jumlah, harga: i.harga, expiredAt: i.expiredAt })) } },
    });
    for (const i of items) {
      await tx.bahanBaku.update({ where: { id: i.bahanId }, data: { stokTotal: { increment: i.jumlah } } });
      await tx.stockMovement.create({ data: { bahanId: i.bahanId, userId, tipe: "IN", jumlah: i.jumlah } });
    }
    return r;
  }, SER);
}

/* ---------- ambil: sisa dulu (tertua), lalu batch FEFO ---------- */
export async function ambilBarang(userId: number, bahanId: number, qty: number) {
  const q = D(qty);
  if (q.lte(0)) throw new Error("Jumlah harus lebih dari 0");
  const hasil = await prisma.$transaction(async (tx) => {
    const sisa = await tx.sisaStok.findMany({
      where: { bahanId, jumlah: { gt: 0 }, status: { in: ["AKTIF", "DIPERPANJANG"] } }, orderBy: { tanggalAsal: "asc" },
    });
    const batch = await tx.restockItem.findMany({
      where: { bahanId, jumlahTersisa: { gt: 0 } }, orderBy: { expiredAt: { sort: "asc", nulls: "last" } },
    });
    let perlu = q, dariSisa = D(0);
    let lama: { id: number; asal: Date; batch: number | null } | null = null;
    for (const s of sisa) {
      if (perlu.lte(0)) break;
      const t = Prisma.Decimal.min(s.jumlah, perlu);
      await tx.sisaStok.update({ where: { id: s.id }, data: { jumlah: { decrement: t }, status: s.jumlah.minus(t).isZero() ? "HABIS" : s.status } });
      dariSisa = dariSisa.plus(t); perlu = perlu.minus(t);
      if (!lama) lama = { id: s.id, asal: s.tanggalAsal, batch: s.batchAsalId };
    }
    const dariStok = perlu; let batchBaru: number | null = null;
    for (const b of batch) {
      if (perlu.lte(0)) break;
      const t = Prisma.Decimal.min(b.jumlahTersisa, perlu);
      await tx.restockItem.update({ where: { id: b.id }, data: { jumlahTersisa: { decrement: t } } });
      perlu = perlu.minus(t); if (!batchBaru) batchBaru = b.id;
    }
    if (perlu.gt(0)) throw new Error("Stok tidak cukup");
    await tx.bahanBaku.update({ where: { id: bahanId }, data: { stokTotal: { decrement: q } } });
    await tx.stockMovement.create({ data: { bahanId, userId, tipe: "OUT", jumlah: q } });
    return tx.pengambilan.create({
      data: { bahanId, userId, dariSisa, dariStokBiasa: dariStok, tanggalAsal: lama?.asal, indukSisaId: lama?.id, batchAsalLama: lama?.batch, batchAsalBaru: batchBaru },
    });
  }, SER);
  await cekMenipis(bahanId);
  return hasil;
}

/* ---------- tutup shift: ID dan stiker BARU, tanggal asal diwariskan ---------- */
export async function tutupShift(userId: number, items: { pengambilanId: number; sisa: number }[]) {
  return prisma.$transaction(async (tx) => {
    for (const it of items) {
      const a = await tx.pengambilan.findUniqueOrThrow({ where: { id: it.pengambilanId } });
      if (a.status !== "OPEN") continue;
      const bahan = await tx.bahanBaku.findUniqueOrThrow({ where: { id: a.bahanId } });
      const total = a.dariSisa.plus(a.dariStokBiasa);
      const s = Prisma.Decimal.min(Prisma.Decimal.max(D(it.sisa), 0), total);
      const lama = Prisma.Decimal.min(s, a.dariSisa), baru = s.minus(lama);
      const mk = async (jumlah: Prisma.Decimal, asal: Date, indukId: number | null, batchId: number | null) =>
        tx.sisaStok.create({ data: {
          bahanId: bahan.id, pengambilanId: a.id, indukId, batchAsalId: batchId, jumlah, tanggalAsal: asal,
          batasPakai: await hitungBatas(tx, bahan, asal, batchId), kodeStiker: kode(),
        } });
      if (lama.gt(0) && a.tanggalAsal) await mk(lama, a.tanggalAsal, a.indukSisaId, a.batchAsalLama);
      if (baru.gt(0)) await mk(baru, hariDari(a.tanggal), null, a.batchAsalBaru); // tanggal asal = tanggal WIB
      if (s.gt(0)) {
        await tx.bahanBaku.update({ where: { id: bahan.id }, data: { stokTotal: { increment: s } } });
        await tx.stockMovement.create({ data: { bahanId: bahan.id, userId, tipe: "RETURN", jumlah: s } });
      }
      await tx.pengambilan.update({ where: { id: a.id }, data: { jumlahSisa: s, status: "CLOSED", closedAt: new Date() } });
    }
  }, SER);
}

/* ---------- keputusan bos: role dicek di SERVER ---------- */
export async function keputusanBos(userId: number, sisaId: number, aksi: "WASTE" | "PERPANJANG", alasan: string) {
  if (!alasan.trim()) throw new Error("Alasan wajib diisi");
  return prisma.$transaction(async (tx) => {
    const u = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    if (u.role !== "BOSS") throw new Error("Hanya bos yang boleh memutuskan");
    const s = await tx.sisaStok.findUniqueOrThrow({ where: { id: sisaId } });
    if (s.status !== "TERLAMBAT") throw new Error("Sisa ini tidak menunggu keputusan");
    const cat = { diputuskanOleh: userId, catatanKeputusan: alasan.trim(), diputuskanAt: new Date() };
    if (aksi === "WASTE") {
      await tx.sisaStok.update({ where: { id: sisaId }, data: { status: "WASTE", ...cat } });
      await tx.bahanBaku.update({ where: { id: s.bahanId }, data: { stokTotal: { decrement: s.jumlah } } });
      await tx.stockMovement.create({ data: { bahanId: s.bahanId, userId, tipe: "WASTE", jumlah: s.jumlah, catatan: alasan } });
    } else {
      await tx.sisaStok.update({ where: { id: sisaId }, data: { status: "DIPERPANJANG", batasPakai: addDays(hariIni(), 1), ...cat } });
    }
  }, SER);
}

/* ---------- cron harian: terlambat, expired, menipis, belum ditutup ---------- */
export async function cronHarian() {
  const t = hariIni(), tgl = t.toISOString().slice(0, 10);
  const AKTIF = ["AKTIF", "DIPERPANJANG"] as ("AKTIF" | "DIPERPANJANG")[];
  const late = await prisma.sisaStok.findMany({ where: { status: { in: AKTIF }, jumlah: { gt: 0 }, batasPakai: { lt: t } }, include: { bahan: true } });
  for (const s of late) {
    await prisma.sisaStok.update({ where: { id: s.id }, data: { status: "TERLAMBAT" } });
    await kirim(`terlambat:${s.id}`, `Sisa ${s.bahan.nama} ${s.jumlah} ${s.bahan.satuan} lewat batas pakai. Menunggu keputusan bos.`, s.bahanId);
  }
  for (const h of [7, 3, 1, 0]) {
    const rs = await prisma.restockItem.findMany({ where: { jumlahTersisa: { gt: 0 }, expiredAt: { gte: addDays(t, h), lt: addDays(t, h + 1) } }, include: { bahan: true } });
    for (const r of rs) await kirim(`expired:${r.id}:${h}`, `Hampir expired (H-${h}): ${r.bahan.nama} ${r.jumlahTersisa} ${r.bahan.satuan}`, r.bahanId);
  }
  for (const b of await prisma.bahanBaku.findMany()) if (b.stokTotal.lte(b.stokMinimum)) await cekMenipis(b.id);
  const open = await prisma.pengambilan.findMany({ where: { status: "OPEN", tanggal: { lt: awalHari() } }, include: { bahan: true } });
  for (const p of open) await kirim(`belumtutup:${p.id}:${tgl}`, `Shift belum ditutup: ${p.bahan.nama} (${tglWIB(p.tanggal)})`, p.bahanId);
  const aktif = await prisma.sisaStok.findMany({ where: { status: { in: AKTIF }, jumlah: { gt: 0 } }, include: { bahan: true } });
  if (aktif.length) await kirim(`sisa:${tgl}`, "Sisa wajib keluar hari ini: " + aktif.map((s) => `${s.bahan.nama} ${s.jumlah} ${s.bahan.satuan}`).join(", "));
  return { terlambat: late.length, belumDitutup: open.length, sisaAktif: aktif.length };
}

/* ---------- kirim pesan Telegram ke chat tertentu (bos, grup, atau pembeli) ---------- */
export async function kirimTelegram(chatId: string | undefined, teks: string) {
  const t = process.env.TELEGRAM_BOT_TOKEN;
  if (!t || !chatId) return false;
  const r = await fetch(`https://api.telegram.org/bot${t}/sendMessage`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: teks, disable_web_page_preview: true }),
  });
  return r.ok;
}

/* ---------- opname: samakan stok sistem dengan hitungan fisik ---------- */
export async function catatOpname(userId: number, items: { bahanId: number; jumlahFisik: number }[]) {
  return prisma.$transaction(async (tx) => {
    const hasil: { bahanId: number; selisih: string }[] = [];
    for (const it of items) {
      const fisik = D(it.jumlahFisik);
      if (fisik.lt(0)) throw new Error("Jumlah fisik tidak boleh negatif");
      const b = await tx.bahanBaku.findUniqueOrThrow({ where: { id: it.bahanId } });
      const sisa = await tx.sisaStok.findMany({ where: { bahanId: b.id, jumlah: { gt: 0 }, status: { in: ["AKTIF", "DIPERPANJANG", "TERLAMBAT"] } } });
      const sisaTotal = sisa.reduce((a, s) => a.plus(s.jumlah), D(0));
      const batch = await tx.restockItem.findMany({ where: { bahanId: b.id, jumlahTersisa: { gt: 0 } }, orderBy: { expiredAt: { sort: "asc", nulls: "last" } } });
      const batchTotal = batch.reduce((a, x) => a.plus(x.jumlahTersisa), D(0));
      const sistem = batchTotal.plus(sisaTotal);
      const target = fisik.minus(sisaTotal); // bagian stok biasa menurut hitungan fisik
      if (target.lt(0)) throw new Error(`${b.nama}: hitungan fisik lebih kecil dari sisa tercatat, selesaikan sisa dulu`);
      const diff = target.minus(batchTotal); // positif = lebih, negatif = kurang
      if (diff.gt(0)) {
        const akhir = batch[batch.length - 1];
        if (akhir) await tx.restockItem.update({ where: { id: akhir.id }, data: { jumlahTersisa: { increment: diff } } });
        else {
          const tk = (await tx.bahanToko.findFirst({ where: { bahanId: b.id } }))?.tokoId ?? (await tx.toko.findFirst())?.id;
          if (!tk) throw new Error("Tambahkan toko dulu");
          await tx.restock.create({ data: { tokoId: tk, userId, items: { create: { bahanId: b.id, jumlah: diff, jumlahTersisa: diff } } } });
        }
      } else if (diff.lt(0)) {
        let kurang = diff.abs();
        for (const x of batch) {
          if (kurang.lte(0)) break;
          const t = Prisma.Decimal.min(x.jumlahTersisa, kurang);
          await tx.restockItem.update({ where: { id: x.id }, data: { jumlahTersisa: { decrement: t } } });
          kurang = kurang.minus(t);
        }
      }
      // rawan opname: selisih lebih dari 5% dari stok sistem
      const rawan = !diff.isZero() && diff.abs().div(sistem.lte(0) ? 1 : sistem).gt(0.05);
      await tx.bahanBaku.update({ where: { id: b.id }, data: { stokTotal: fisik, rawanOpname: rawan } });
      await tx.opname.create({ data: { bahanId: b.id, userId, jumlahFisik: fisik, jumlahSistem: sistem, selisih: diff } });
      if (!diff.isZero()) await tx.stockMovement.create({ data: { bahanId: b.id, userId, tipe: "ADJUST", jumlah: diff, catatan: "opname" } });
      hasil.push({ bahanId: b.id, selisih: diff.toString() });
    }
    return hasil;
  }, SER);
}
