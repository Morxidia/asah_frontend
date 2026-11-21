import { prisma } from "@/lib/stok";
import { tangani, user } from "@/lib/auth";

// riwayat rantai sisa: dari batch asal sampai sisa ini (lama ke baru)
export const GET = (_: Request, { params }: { params: Promise<{ id: string }> }) => tangani(async () => {
  await user();
  let cur = await prisma.sisaStok.findUnique({ where: { id: Number((await params).id) } });
  const chain = [];
  while (cur && chain.length < 30) {
    chain.push(cur);
    cur = cur.indukId ? await prisma.sisaStok.findUnique({ where: { id: cur.indukId } }) : null;
  }
  const batchId = chain.map((c) => c.batchAsalId).find(Boolean);
  const batch = batchId ? await prisma.restockItem.findUnique({ where: { id: batchId }, include: { bahan: { select: { nama: true } }, restock: { include: { toko: true } } } }) : null;
  return { chain: chain.reverse(), batch };
});
