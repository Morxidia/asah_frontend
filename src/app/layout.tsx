import "./globals.css";
export const metadata = { title: "Gudang Resto Timur Tengah" };
export const viewport = { themeColor: "#1c2128", width: "device-width", initialScale: 1 };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="id"><body>{children}</body></html>;
}
