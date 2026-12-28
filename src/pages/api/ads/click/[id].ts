import type { APIRoute } from 'astro';
import { readPortalDb, writePortalDb } from '../../../../lib/portal-store';

export const GET: APIRoute = async ({ params }) => {
  const { id } = params;
  const db = await readPortalDb();
  const ads = db.ads ?? [];
  const ad = ads.find((a) => a.id === id);

  if (!ad) {
    return new Response(null, { status: 302, headers: { Location: '/' } });
  }

  ad.clicks = (ad.clicks || 0) + 1;
  db.ads = ads;
  await writePortalDb(db);

  return new Response(null, {
    status: 302,
    headers: { Location: ad.targetUrl },
  });
};
