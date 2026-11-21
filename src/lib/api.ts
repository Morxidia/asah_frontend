export async function api<T = any>(url: string, body?: unknown, method?: string): Promise<T> {
  const r = await fetch(url, { method: method ?? (body ? "POST" : "GET"), headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "Terjadi kesalahan");
  return d;
}
export const fmt = (x: unknown) => Math.round(Number(x) * 100) / 100;
const WIB = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
export const tgl = (s: string) => WIB.format(new Date(s)); // tanggal menurut WIB
