import bcrypt from "bcryptjs";
import { prisma } from "@/lib/stok";
import { Gagal, sesi, tangani } from "@/lib/auth";

// daftar nama pengguna aktif untuk layar pilih pengguna (tanpa PIN)
export const GET = () => tangani(() => prisma.user.findMany({ where: { aktif: true }, select: { id: true, nama: true }, orderBy: { nama: "asc" } }));

// 5 PIN salah berturut-turut: dikunci 5 menit (tersimpan di database, aman untuk serverless)
export const POST = (req: Request) => tangani(async () => {
  const { userId, pin } = await req.json();
  const u = await prisma.user.findUnique({ where: { id: Number(userId) } });
  if (!u || !u.aktif) throw new Gagal("Pengguna tidak ditemukan", 401);
  if (u.terkunciSampai && u.terkunciSampai > new Date()) throw new Gagal("Terlalu banyak percobaan, coba lagi beberapa menit lagi", 429);
  if (!(await bcrypt.compare(String(pin), u.pinHash))) {
    const n = u.gagalN + 1;
    await prisma.user.update({ where: { id: u.id }, data: n >= 5 ? { gagalN: 0, terkunciSampai: new Date(Date.now() + 5 * 60e3) } : { gagalN: n } });
    throw new Gagal("PIN salah", 401);
  }
  await prisma.user.update({ where: { id: u.id }, data: { gagalN: 0, terkunciSampai: null } });
  const s = await sesi(); s.userId = u.id; await s.save();
  return { id: u.id, nama: u.nama, role: u.role };
});

export const DELETE = () => tangani(async () => { (await sesi()).destroy(); return { ok: true }; });
