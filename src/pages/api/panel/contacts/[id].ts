import type { APIRoute } from 'astro';
import { can, getSession } from '../../../../lib/auth';
import { readPortalDb, writePortalDb } from '../../../../lib/portal-store';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_contacts')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const list = db.contactMessages ?? [];
  const idx = list.findIndex((m) => m.id === id);
  if (idx === -1) {
    return new Response(JSON.stringify({ error: 'Mensaje no encontrado.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const body = await request.json().catch(() => ({}));
  if (typeof body?.read === 'boolean') {
    list[idx].read = body.read;
  }
  db.contactMessages = list;
  await writePortalDb(db);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_contacts')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const list = db.contactMessages ?? [];
  db.contactMessages = list.filter((m) => m.id !== id);
  await writePortalDb(db);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
