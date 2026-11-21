import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const p = new PrismaClient();
const hari = (n: number) => new Date(Date.now() + n * 864e5);

async function main() {
  const users: [string, string, "STAFF" | "BOSS"][] = [["Budi", "1111", "STAFF"], ["Sari", "2222", "STAFF"], ["Bos", "0000", "BOSS"]];
  let bosId = 0;
  for (const [nama, pin, role] of users) {
    const u = await p.user.create({ data: { nama, pinHash: await bcrypt.hash(pin, 10), role } });
    if (role === "BOSS") bosId = u.id;
  }
  const toko: Record<string, number> = {};
  for (const n of ["Pasar Beringharjo", "Toko Timur Tengah", "Supermarket"])
    toko[n] = (await p.toko.create({ data: { nama: n, linkToko: "https://www.google.com/maps/search/" + encodeURIComponent(n + " Yogyakarta") } })).id;

  // nama, jenis, kategori, ketahanan, satuan, minimum, toko, stok awal, expired (hari)
  const data: [string, string, "PENTING" | "ON_DEMAND", "AWET" | "SEGAR", string, number, string, number, number][] = [
    ["Daging kambing", "daging", "PENTING", "SEGAR", "kg", 10, "Pasar Beringharjo", 30, 6],
    ["Daging ayam", "daging", "PENTING", "SEGAR", "kg", 8, "Pasar Beringharjo", 20, 4],
    ["Beras basmati", "bahan pokok", "PENTING", "AWET", "kg", 15, "Toko Timur Tengah", 40, 300],
    ["Tahini", "pasta", "PENTING", "AWET", "kg", 3, "Toko Timur Tengah", 8, 150],
    ["Kacang arab", "kacang", "PENTING", "AWET", "kg", 5, "Toko Timur Tengah", 12, 200],
    ["Za’atar", "rempah", "ON_DEMAND", "AWET", "kg", 1, "Toko Timur Tengah", 2, 120],
    ["Roti pita", "roti", "ON_DEMAND", "SEGAR", "pak", 10, "Supermarket", 25, 3],
    ["Selada", "sayur", "ON_DEMAND", "SEGAR", "kg", 4, "Pasar Beringharjo", 6, 3],
  ];
  for (const [nama, jenis, kategori, ketahanan, satuan, min, tk, q, exp] of data) {
    const b = await p.bahanBaku.create({ data: {
      nama, jenis, kategori, ketahanan, satuan, stokMinimum: min, stokTotal: q,
      maksHariSisa: ketahanan === "SEGAR" ? 3 : null, tokos: { create: { tokoId: toko[tk] } },
    } });
    await p.restock.create({ data: { tokoId: toko[tk], userId: bosId, items: { create: { bahanId: b.id, jumlah: q, jumlahTersisa: q, expiredAt: hari(exp) } } } });
    await p.stockMovement.create({ data: { bahanId: b.id, userId: bosId, tipe: "IN", jumlah: q, catatan: "stok awal" } });
  }
}
main().finally(() => p.$disconnect());
