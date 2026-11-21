import bcrypt from "bcryptjs";
import { prisma } from "@/lib/stok";
import { Gagal, tangani, user } from "@/lib/auth";

// ganti PIN sendiri: { lama, baru }
export const POST = (req: Request) => tangani(async () => {
  const u = await user();
  const { lama, baru } = await req.json();
  if (!(await bcrypt.compare(String(lama), u.pinHash))) throw new Gagal("PIN lama salah", 401);
  if (!/^\d{4}$/.test(String(baru))) throw new Gagal("PIN baru harus 4 angka");
  if (String(baru) === String(lama)) throw new Gagal("PIN baru harus berbeda");
  await prisma.user.update({ where: { id: u.id }, data: { pinHash: await bcrypt.hash(String(baru), 10) } });
  return { ok: true };
});
