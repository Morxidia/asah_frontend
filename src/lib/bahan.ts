import { Gagal } from "./auth";

// validasi input barang (dipakai POST dan PUT)
export function dataBahan(b: any) {
  const nama = String(b.nama ?? "").trim();
  if (!nama) throw new Gagal("Nama barang wajib diisi");
  const segar = b.ketahanan === "SEGAR";
  return {
    nama,
    jenis: String(b.jenis ?? "").trim() || "lainnya",
    kategori: b.kategori === "ON_DEMAND" ? ("ON_DEMAND" as const) : ("PENTING" as const),
    ketahanan: segar ? ("SEGAR" as const) : ("AWET" as const),
    satuan: String(b.satuan ?? "").trim() || "kg",
    stokMinimum: Math.max(0, Number(b.stokMinimum) || 0),
    maksHariSisa: segar ? Number(b.maksHariSisa) || 3 : null,
  };
}
