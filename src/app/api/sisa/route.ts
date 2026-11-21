import { prisma } from "@/lib/stok";
import { tangani, user } from "@/lib/auth";

// bos: semua sisa yang masih ada (termasuk TERLAMBAT yang menunggu keputusan) + rantai induknya
export const GET = () => tangani(async () => {
  await user("BOSS");
  return prisma.sisaStok.findMany({
    where: { jumlah: { gt: 0 }, status: { in: ["AKTIF", "DIPERPANJANG", "TERLAMBAT"] } },
    include: { bahan: true, induk: { select: { id: true, kodeStiker: true, tanggalAsal: true } } },
    orderBy: [{ status: "desc" }, { batasPakai: "asc" }],
  });
});
