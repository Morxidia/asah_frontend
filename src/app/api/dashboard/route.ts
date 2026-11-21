import { awalHari, hariIni, prisma, tglWIB } from "@/lib/stok";
import { tangani, user } from "@/lib/auth";

// data layar Beranda (bos); "hari ini" = 00:00 WIB
export const GET = () => tangani(async () => {
  await user("BOSS");
  const t = hariIni(), H = 864e5, awal = awalHari(), besok = new Date(+awal + H), minggu = new Date(+t + 7 * H);
  const nama = { select: { nama: true, satuan: true } };
  const [bahan, expired, sisa, hariAmbil, belumTutup, masuk, notif, mv] = await Promise.all([
    prisma.bahanBaku.findMany(),
    prisma.restockItem.findMany({ where: { jumlahTersisa: { gt: 0 }, expiredAt: { lt: minggu } }, include: { bahan: nama }, orderBy: { expiredAt: "asc" } }),
    prisma.sisaStok.findMany({ where: { jumlah: { gt: 0 }, status: { in: ["AKTIF", "DIPERPANJANG", "TERLAMBAT"] } }, include: { bahan: nama }, orderBy: { batasPakai: "asc" } }),
    prisma.pengambilan.count({ where: { tanggal: { gte: awal, lt: besok } } }),
    prisma.pengambilan.count({ where: { status: "OPEN" } }),
    prisma.stockMovement.count({ where: { tipe: "IN", createdAt: { gte: awal, lt: besok } } }),
    prisma.notifikasiLog.findMany({ orderBy: { dikirimAt: "desc" }, take: 10 }),
    prisma.stockMovement.findMany({ where: { tipe: { in: ["OUT", "RETURN"] }, createdAt: { gte: new Date(+awal - 13 * H) } }, select: { tipe: true, jumlah: true, createdAt: true } }),
  ]);
  // terpakai per hari WIB = keluar - kembali, 14 hari (7 pertama = minggu lalu)
  const grafik = Array.from({ length: 14 }, (_, i) => {
    const k = new Date(+t - (13 - i) * H).toISOString().slice(0, 10);
    const v = mv.filter((m) => tglWIB(m.createdAt) === k).reduce((a, m) => a + (m.tipe === "OUT" ? 1 : -1) * m.jumlah.toNumber(), 0);
    return { tgl: k, v };
  });
  return { jenis: bahan.length, rawan: bahan.filter((b) => b.rawanOpname).map((b) => ({ id: b.id, nama: b.nama })), menipis: bahan.filter((b) => b.stokTotal.lte(b.stokMinimum)).length, expired, sisa, hariAmbil, belumTutup, masuk, notif, grafik };
});
