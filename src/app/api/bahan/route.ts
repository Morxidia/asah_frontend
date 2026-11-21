import { prisma } from "@/lib/stok";
import { tangani, user } from "@/lib/auth";
import { dataBahan } from "@/lib/bahan";

// layar Ambil dan Kelola: semua barang + stok + toko + sisa prioritas
export const GET = () => tangani(async () => {
  await user();
  const bahan = await prisma.bahanBaku.findMany({
    orderBy: { nama: "asc" },
    include: { tokos: true, sisa: { where: { jumlah: { gt: 0 }, status: { in: ["AKTIF", "DIPERPANJANG"] } }, orderBy: { tanggalAsal: "asc" } } },
  });
  return bahan.map((b) => ({ ...b, menipis: b.stokTotal.lte(b.stokMinimum) }));
});

// bos: tambah barang baru (stok awal diisi lewat Terima Barang)
export const POST = (req: Request) => tangani(async () => {
  await user("BOSS");
  const b = await req.json();
  return prisma.bahanBaku.create({ data: { ...dataBahan(b), tokos: b.tokoId ? { create: { tokoId: Number(b.tokoId) } } : undefined } });
});
