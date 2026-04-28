import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET() {
  const csv = await readFile(path.join(process.cwd(), "demo-export.csv"), "utf8");

  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
    },
  });
}
