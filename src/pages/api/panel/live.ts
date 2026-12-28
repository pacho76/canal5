import type { APIRoute } from 'astro';
import { can, getSession } from '../../../lib/auth';
import { readPortalDb, writePortalDb } from '../../../lib/portal-store';

export const PUT: APIRoute = async ({ request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_live')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    const db = await readPortalDb();
    db.liveBroadcast = {
      ...db.liveBroadcast,
      eyebrow: String(body.eyebrow ?? db.liveBroadcast.eyebrow).trim(),
      updatedAt: String(body.updatedAt ?? db.liveBroadcast.updatedAt).trim(),
      headline: String(body.headline ?? db.liveBroadcast.headline).trim(),
      deck: String(body.deck ?? db.liveBroadcast.deck).trim(),
      hlsUrl: String(body.hlsUrl ?? db.liveBroadcast.hlsUrl).trim(),
      isLive: Boolean(body.isLive ?? db.liveBroadcast.isLive),
    };
    await writePortalDb(db);
    return new Response(JSON.stringify({ ok: true, liveBroadcast: db.liveBroadcast }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Datos inválidos.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
