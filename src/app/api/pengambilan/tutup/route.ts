import { prisma, tutupShift } from "@/lib/stok";
import { tangani, user } from "@/lib/auth";

// daftar pengambilan yang belum ditutup
export const GET = () => tangani(async () => {
  await user();
  return prisma.pengambilan.findMany({ where: { status: "OPEN" }, include: { bahan: true, user: { select: { nama: true } } }, orderBy: { tanggal: "asc" } });
});

// body: { items: [{ pengambilanId, sisa }] }
export const POST = (req: Request) => tangani(async () => {
  const u = await user();
  const { items } = await req.json();
  await tutupShift(u.id, items.map((i: { pengambilanId: number; sisa: number }) => ({ pengambilanId: Number(i.pengambilanId), sisa: Number(i.sisa) || 0 })));
  return { ok: true };
});
