import { prisma } from "@/lib/stok";
import { Gagal, tangani, user } from "@/lib/auth";

export const GET = () => tangani(async () => { await user(); return prisma.toko.findMany({ orderBy: { nama: "asc" } }); });

export const POST = (req: Request) => tangani(async () => {
  await user("BOSS");
  const b = await req.json(), nama = String(b.nama ?? "").trim();
  if (!nama) throw new Gagal("Nama toko wajib diisi");
  return prisma.toko.create({ data: { nama, alamat: b.alamat || null, linkToko: b.linkToko || null } });
});
