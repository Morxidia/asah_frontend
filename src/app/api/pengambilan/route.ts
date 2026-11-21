import { ambilBarang } from "@/lib/stok";
import { tangani, user } from "@/lib/auth";

export const POST = (req: Request) => tangani(async () => {
  const u = await user();
  const { bahanId, jumlah } = await req.json();
  return ambilBarang(u.id, Number(bahanId), Number(jumlah));
});
