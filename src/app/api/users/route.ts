import bcrypt from "bcryptjs";
import { prisma } from "@/lib/stok";
import { Gagal, tangani, user } from "@/lib/auth";

export const GET = () => tangani(async () => {
  await user("BOSS");
  return prisma.user.findMany({ select: { id: true, nama: true, role: true, aktif: true }, orderBy: { nama: "asc" } });
});

// body: { nama, pin (4 angka), role }
export const POST = (req: Request) => tangani(async () => {
  await user("BOSS");
  const b = await req.json(), nama = String(b.nama ?? "").trim();
  if (!nama) throw new Gagal("Nama wajib diisi");
  if (!/^\d{4}$/.test(String(b.pin))) throw new Gagal("PIN harus 4 angka");
  return prisma.user.create({ data: { nama, pinHash: await bcrypt.hash(String(b.pin), 10), role: b.role === "BOSS" ? "BOSS" : "STAFF" }, select: { id: true, nama: true, role: true } });
});
