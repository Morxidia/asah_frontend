import { kirimTelegram, prisma } from "@/lib/stok";
import { Gagal, tangani, user } from "@/lib/auth";

const include = { tokos: { include: { toko: true }, take: 1 } };

// saran belanja: barang di bawah minimum diisi sampai 2x minimum, bos boleh mengubah
export const GET = () => tangani(async () => {
  await user("BOSS");
  return (await prisma.bahanBaku.findMany({ include, orderBy: { nama: "asc" } })).map((b) => {
    const stok = b.stokTotal.toNumber(), min = b.stokMinimum.toNumber(), t = b.tokos[0]?.toko;
    return { bahanId: b.id, nama: b.nama, satuan: b.satuan, stok, minimum: min, saran: stok <= min ? Math.ceil(min * 2 - stok) : 0, toko: t && { id: t.id, nama: t.nama, link: t.linkToko } };
  });
});

// body: { items: [{ bahanId, jumlah }] } -> simpan pesanan + kirim ke pembeli lewat Telegram
export const POST = (req: Request) => tangani(async () => {
  const u = await user("BOSS");
  const { items } = (await req.json()) as { items: { bahanId: number; jumlah: number }[] };
  const pilih = items.filter((i) => Number(i.jumlah) > 0);
  if (!pilih.length) throw new Gagal("Belum ada barang yang dipilih");
  const bahan = await prisma.bahanBaku.findMany({ where: { id: { in: pilih.map((i) => Number(i.bahanId)) } }, include });
  const grup = new Map<number, { toko: { id: number; nama: string; linkToko: string | null }; baris: string[] }>();
  const rows: { bahanId: number; tokoId: number; jumlah: number }[] = [];
  for (const i of pilih) {
    const b = bahan.find((x) => x.id === Number(i.bahanId)), t = b?.tokos[0]?.toko;
    if (!b || !t) throw new Gagal("Barang belum punya toko");
    if (!grup.has(t.id)) grup.set(t.id, { toko: t, baris: [] });
    grup.get(t.id)!.baris.push(`- ${b.nama}: ${i.jumlah} ${b.satuan}`);
    rows.push({ bahanId: b.id, tokoId: t.id, jumlah: Number(i.jumlah) });
  }
  const teks = `Daftar belanja ${new Date().toISOString().slice(0, 10)}\n\n` +
    [...grup.values()].map((g) => `${g.toko.nama}\nToko: ${g.toko.linkToko ?? "-"}\n${g.baris.join("\n")}`).join("\n\n");
  const pesanan = await prisma.pesananBelanja.create({ data: { userId: u.id, teks, items: { create: rows } } });
  const terkirim = await kirimTelegram(process.env.TELEGRAM_CHAT_PEMBELI, teks);
  return { id: pesanan.id, teks, terkirim };
});
