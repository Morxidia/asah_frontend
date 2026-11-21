import { terimaBarang } from "@/lib/stok";
import { tangani, user } from "@/lib/auth";

// body: { tokoId, items: [{ bahanId, jumlah, harga?, expiredAt? }] }
export const POST = (req: Request) => tangani(async () => {
  const u = await user();
  const { tokoId, items } = await req.json();
  return terimaBarang(u.id, Number(tokoId), items.map((i: { bahanId: number; jumlah: number; harga?: number; expiredAt?: string }) => ({
    bahanId: Number(i.bahanId), jumlah: Number(i.jumlah), harga: i.harga ? Number(i.harga) : undefined, expiredAt: i.expiredAt ? new Date(i.expiredAt) : undefined,
  })));
});
