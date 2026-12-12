import sitemap, { SITEMAP_IDS } from "@/app/sitemaps/sitemap";
import { INDEXNOW_ENDPOINT, indexNowPayloads } from "@/lib/indexnow";

export const dynamic = "force-dynamic";

/**
 * Submits every sitemap URL to IndexNow. Vercel Cron calls it weekly (see
 * vercel.json) with `Authorization: Bearer $CRON_SECRET`; without that
 * environment variable the route stays closed.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const lists = await Promise.all(SITEMAP_IDS.map((id) => sitemap({ id: Promise.resolve(id) })));
  const urls = lists.flat().map((entry) => entry.url);

  const results: Array<{ urls: number; status: number }> = [];
  for (const payload of indexNowPayloads(urls)) {
    const response = await fetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    results.push({ urls: payload.urlList.length, status: response.status });
  }

  // 200 = accepted, 202 = accepted while the key is still being verified.
  const ok = results.every((r) => r.status === 200 || r.status === 202);
  if (!ok) console.error("IndexNow submission failed", results);
  return Response.json({ submitted: urls.length, results }, { status: ok ? 200 : 502 });
}
