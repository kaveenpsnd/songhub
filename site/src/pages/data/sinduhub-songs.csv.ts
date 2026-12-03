import type { APIRoute } from "astro";
import { loadDataset } from "../../lib/data";
import { exportRows, toCsv } from "../../lib/export";

export const GET: APIRoute = ({ site }) =>
  new Response(toCsv(exportRows(loadDataset(), site!)), {
    headers: { "Content-Type": "text/csv; charset=utf-8" },
  });
