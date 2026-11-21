import { keputusanBos } from "@/lib/stok";
import { Gagal, tangani, user } from "@/lib/auth";

// body: { aksi: "WASTE" | "PERPANJANG", alasan }  (hanya BOSS)
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) => tangani(async () => {
  const u = await user("BOSS");
  const { aksi, alasan } = await req.json();
  if (aksi !== "WASTE" && aksi !== "PERPANJANG") throw new Gagal("Aksi tidak dikenal");
  await keputusanBos(u.id, Number((await params).id), aksi, String(alasan ?? ""));
  return { ok: true };
});
