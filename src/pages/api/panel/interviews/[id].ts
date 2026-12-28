import type { APIRoute } from 'astro';
import { can, getSession } from '../../../../lib/auth';
import { extractYouTubeId, readPortalDb, writePortalDb } from '../../../../lib/portal-store';

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_interviews')) {
    return new Response(JSON.stringify({ error: 'No autorizado.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const list = db.interviews ?? [];
  const idx = list.findIndex((i) => i.id === id);
  if (idx === -1) {
    return new Response(JSON.stringify({ error: 'Entrevista no encontrada.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const current = list[idx];
    const body = await request.json();
    const title = String(body?.title ?? current.title).trim() || current.title;
    const guest = String(body?.guest ?? current.guest ?? '').trim();
    const description = String(body?.description ?? current.description).trim() || current.description;
    const youtubeUrl = String(body?.youtubeUrl ?? current.youtubeUrl).trim() || current.youtubeUrl;
    const published = typeof body?.published === 'boolean' ? body.published : current.published;

    const youtubeId = extractYouTubeId(youtubeUrl);
    if (!youtubeId) {
      return new Response(JSON.stringify({ error: 'El enlace de YouTube no es válido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    list[idx] = {
      ...current,
      title,
      guest: guest || undefined,
      description,
      youtubeUrl,
      youtubeId,
      thumbnail: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
      published,
    };

    db.interviews = list;
    await writePortalDb(db);
    return new Response(JSON.stringify({ ok: true, interview: list[idx] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Error al actualizar entrevista.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_interviews')) {
    return new Response(JSON.stringify({ error: 'No autorizado.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const list = db.interviews ?? [];
  const next = list.filter((i) => i.id !== id);
  if (next.length === list.length) {
    return new Response(JSON.stringify({ error: 'Entrevista no encontrada.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  db.interviews = next;
  await writePortalDb(db);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
