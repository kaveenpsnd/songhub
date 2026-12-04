import type { APIRoute } from "astro";
import { loadDataset } from "../../lib/data";
import { exportRows } from "../../lib/export";

export const GET: APIRoute = ({ site }) =>
  new Response(JSON.stringify(exportRows(loadDataset(), site!)), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
