import { prisma } from "@/lib/stok";
import { Gagal, tangani, user } from "@/lib/auth";
import { dataBahan } from "@/lib/bahan";

type P = { params: Promise<{ id: string }> };

export const PUT = (req: Request, { params }: P) => tangani(async () => {
  await user("BOSS");
  const id = Number((await params).id), b = await req.json();
  return prisma.$transaction(async (tx) => {
    const r = await tx.bahanBaku.update({ where: { id }, data: dataBahan(b) });
    if (b.tokoId) {
      await tx.bahanToko.deleteMany({ where: { bahanId: id } });
      await tx.bahanToko.create({ data: { bahanId: id, tokoId: Number(b.tokoId) } });
    }
    return r;
  });
});

// hanya boleh hapus barang yang belum punya riwayat (agar jejak audit tidak rusak)
export const DELETE = (_: Request, { params }: P) => tangani(async () => {
  await user("BOSS");
  const id = Number((await params).id);
  if ((await prisma.stockMovement.count({ where: { bahanId: id } })) > 0) throw new Gagal("Barang sudah punya riwayat, tidak bisa dihapus");
  await prisma.$transaction([prisma.bahanToko.deleteMany({ where: { bahanId: id } }), prisma.bahanBaku.delete({ where: { id } })]);
  return { ok: true };
});
