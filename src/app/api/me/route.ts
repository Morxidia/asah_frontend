import { tangani, user } from "@/lib/auth";
export const GET = () => tangani(async () => { const u = await user(); return { id: u.id, nama: u.nama, role: u.role }; });
