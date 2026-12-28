import type { APIRoute } from 'astro';
import { can, getSession } from '../../../lib/auth';
import { readPortalDb, writePortalDb } from '../../../lib/portal-store';

export const PUT: APIRoute = async ({ request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_trending')) {
    return new Response(JSON.stringify({ error: 'No autorizado.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    if (!Array.isArray(body?.trending)) {
      return new Response(JSON.stringify({ error: 'Formato inválido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = await readPortalDb();
    db.trending = body.trending.map((item: Record<string, unknown>, idx: number) => ({
      id: String(item.id || `trend-${idx + 1}`),
      rank: String(idx + 1).padStart(2, '0'),
      category: String(item.category || 'Actualidad').trim(),
      timeAgo: String(item.timeAgo || 'Ahora').trim(),
      title: String(item.title || '').trim(),
      href: String(item.href || '#noticias'),
      highlight: idx === 0,
    })).filter((item: { title: string }) => item.title.length > 0);

    await writePortalDb(db);
    return new Response(JSON.stringify({ ok: true, trending: db.trending }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Error al guardar tendencias.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
