import { prisma } from "@/lib/stok";
import { Gagal, tangani, user } from "@/lib/auth";

type P = { params: Promise<{ id: string }> };

export const PUT = (req: Request, { params }: P) => tangani(async () => {
  await user("BOSS");
  const b = await req.json(), nama = String(b.nama ?? "").trim();
  if (!nama) throw new Gagal("Nama toko wajib diisi");
  return prisma.toko.update({ where: { id: Number((await params).id) }, data: { nama, alamat: b.alamat || null, linkToko: b.linkToko || null } });
});

export const DELETE = (_: Request, { params }: P) => tangani(async () => {
  await user("BOSS");
  const id = Number((await params).id);
  if ((await prisma.bahanToko.count({ where: { tokoId: id } })) + (await prisma.restock.count({ where: { tokoId: id } })) > 0)
    throw new Gagal("Toko masih dipakai barang atau riwayat belanja");
  await prisma.toko.delete({ where: { id } });
  return { ok: true };
});
