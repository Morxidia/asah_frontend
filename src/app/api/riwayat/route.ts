import { prisma } from "@/lib/stok";
import { tangani, user } from "@/lib/auth";

// ?dari=2026-11-01&sampai=2026-11-09 -> ringkasan per barang + riwayat lengkap
export const GET = (req: Request) => tangani(async () => {
  await user("BOSS");
  const sp = new URL(req.url).searchParams;
  const where = { createdAt: { gte: new Date(sp.get("dari") + "T00:00:00+07:00"), lte: new Date(sp.get("sampai") + "T23:59:59+07:00") } };
  const [ringkasan, riwayat] = await Promise.all([
    prisma.stockMovement.groupBy({ by: ["bahanId", "tipe"], where, _sum: { jumlah: true } }),
    prisma.stockMovement.findMany({ where, orderBy: { createdAt: "desc" }, include: { bahan: { select: { nama: true, satuan: true } }, user: { select: { nama: true } } } }),
  ]);
  return { ringkasan, riwayat };
});
