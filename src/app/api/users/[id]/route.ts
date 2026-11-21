import bcrypt from "bcryptjs";
import { prisma } from "@/lib/stok";
import { Gagal, tangani, user } from "@/lib/auth";

// body (semua opsional): { nama, role, aktif, pin } . Pengguna tidak dihapus, hanya dinonaktifkan.
export const PUT = (req: Request, { params }: { params: Promise<{ id: string }> }) => tangani(async () => {
  const me = await user("BOSS");
  const id = Number((await params).id), b = await req.json();
  const target = await prisma.user.findUniqueOrThrow({ where: { id } });
  const data: Record<string, unknown> = {};
  if (b.nama !== undefined) { const n = String(b.nama).trim(); if (!n) throw new Gagal("Nama wajib diisi"); data.nama = n; }
  if (b.role === "STAFF" || b.role === "BOSS") data.role = b.role;
  if (typeof b.aktif === "boolean") data.aktif = b.aktif;
  if (b.pin !== undefined) {
    if (!/^\d{4}$/.test(String(b.pin))) throw new Gagal("PIN harus 4 angka");
    data.pinHash = await bcrypt.hash(String(b.pin), 10); data.gagalN = 0; data.terkunciSampai = null;
  }
  const tetapBos = ((data.role ?? target.role) === "BOSS") && ((data.aktif ?? target.aktif) === true);
  if (target.role === "BOSS" && target.aktif && !tetapBos) {
    if (id === me.id) throw new Gagal("Tidak bisa menurunkan atau menonaktifkan akun sendiri");
    if ((await prisma.user.count({ where: { role: "BOSS", aktif: true, id: { not: id } } })) === 0) throw new Gagal("Harus ada minimal satu bos aktif");
  }
  return prisma.user.update({ where: { id }, data, select: { id: true, nama: true, role: true, aktif: true } });
});
