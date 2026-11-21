import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { prisma } from "./stok";

export class Gagal extends Error {
  constructor(m: string, public status = 400) { super(m); }
}
type Sesi = { userId?: number };
const opts = {
  password: process.env.SESSION_SECRET as string, // minimal 32 karakter
  cookieName: "gudang",
  cookieOptions: { secure: process.env.NODE_ENV === "production", httpOnly: true, sameSite: "lax" as const, maxAge: 60 * 60 * 12 },
};
export const sesi = async () => getIronSession<Sesi>(await cookies(), opts);

// pengguna yang sedang login; role dicek di SERVER
export async function user(role?: "BOSS") {
  const s = await sesi();
  const u = s.userId ? await prisma.user.findUnique({ where: { id: s.userId } }) : null;
  if (!u || !u.aktif) throw new Gagal("Belum login", 401);
  if (role === "BOSS" && u.role !== "BOSS") throw new Gagal("Hanya bos yang boleh", 403);
  return u;
}
// bungkus handler: sukses -> JSON, gagal -> { error } + status
export const tangani = (fn: () => Promise<unknown>) =>
  fn().then((d) => Response.json(d)).catch((e: { message: string; status?: number }) =>
    Response.json({ error: e.message }, { status: e.status ?? 400 }));
