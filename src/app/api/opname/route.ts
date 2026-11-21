import { catatOpname, prisma } from "@/lib/stok";
import { Gagal, tangani, user } from "@/lib/auth";

export const GET = () => tangani(async () => {
  await user("BOSS");
  return prisma.opname.findMany({ orderBy: { tanggal: "desc" }, take: 50, include: { bahan: { select: { nama: true, satuan: true } }, user: { select: { nama: true } } } });
});

// body: { items: [{ bahanId, jumlahFisik }] }, baris kosong dilewati
export const POST = (req: Request) => tangani(async () => {
  const u = await user("BOSS");
  const { items } = await req.json();
  const pilih = items.filter((i: any) => i.jumlahFisik !== "" && i.jumlahFisik != null).map((i: any) => ({ bahanId: Number(i.bahanId), jumlahFisik: Number(i.jumlahFisik) }));
  if (!pilih.length) throw new Gagal("Isi minimal satu hitungan fisik");
  return catatOpname(u.id, pilih);
});
