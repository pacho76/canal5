import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import { can, getSession } from '../../../lib/auth';
import {
  extractYouTubeId,
  readPortalDb,
  writePortalDb,
  type Interview,
} from '../../../lib/portal-store';

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_interviews')) {
    return new Response(JSON.stringify({ error: 'No autorizado.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    const title = String(body?.title ?? '').trim();
    const guest = String(body?.guest ?? '').trim();
    const description = String(body?.description ?? '').trim();
    const youtubeUrl = String(body?.youtubeUrl ?? '').trim();
    const published = body?.published !== false;

    if (!title || !description || !youtubeUrl) {
      return new Response(
        JSON.stringify({ error: 'Título, descripción y enlace de YouTube son obligatorios.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const youtubeId = extractYouTubeId(youtubeUrl);
    if (!youtubeId) {
      return new Response(JSON.stringify({ error: 'El enlace de YouTube no es válido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const newInterview: Interview = {
      id: `int-${crypto.randomBytes(4).toString('hex')}`,
      title,
      guest: guest || undefined,
      description,
      youtubeUrl,
      youtubeId,
      thumbnail: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
      published,
      createdAt: new Date().toISOString(),
    };

    const db = await readPortalDb();
    db.interviews = db.interviews ?? [];
    db.interviews.unshift(newInterview);
    await writePortalDb(db);

    return new Response(JSON.stringify({ ok: true, interview: newInterview }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Error al crear la entrevista.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
