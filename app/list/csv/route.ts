import { isIn, readSignups, when } from "@/lib/list";

export const dynamic = "force-dynamic";

// Visitors can type anything, so a value that Excel would run as a formula is kept as text.
function cell(value: string) {
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET() {
  if (!(await isIn())) return new Response("Sign in at /list first.", { status: 401 });
  const rows = (await readSignups()).map((p) => [p.email, p.source ?? "", p.lang, when(p.created_at)]);
  const csv = [["email", "source", "language", "joined"], ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  // The first character tells Excel that the file is UTF-8.
  return new Response(`\uFEFF${csv}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="moson-hun-50-waitlist-${when(new Date()).slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
