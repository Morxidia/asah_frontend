import { cronHarian } from "@/lib/stok";

// Vercel Cron otomatis mengirim: Authorization: Bearer <CRON_SECRET>
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return new Response("Forbidden", { status: 403 });
  return Response.json(await cronHarian());
}
