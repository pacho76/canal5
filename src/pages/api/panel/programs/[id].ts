import type { APIRoute } from 'astro';
import { can, getSession } from '../../../../lib/auth';
import {
  readPortalDb,
  saveUploadedImage,
  writePortalDb,
} from '../../../../lib/portal-store';

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_programs')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const list = db.programs ?? [];
  const idx = list.findIndex((p) => p.id === id);
  if (idx === -1) {
    return new Response(JSON.stringify({ error: 'Programa no encontrado.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const current = list[idx];
    const form = await request.formData();
    const title = String(form.get('title') ?? current.title).trim() || current.title;
    const host = String(form.get('host') ?? current.host ?? '').trim();
    const schedule = String(form.get('schedule') ?? current.schedule).trim() || current.schedule;
    const description =
      String(form.get('description') ?? current.description).trim() || current.description;
    const active = form.get('active') !== 'false';

    let image = current.image;
    const imageFile = form.get('imageFile');
    if (imageFile instanceof File && imageFile.size > 0) {
      image = await saveUploadedImage(imageFile, 'programs');
    }

    list[idx] = {
      ...current,
      title,
      host: host || undefined,
      schedule,
      description,
      image,
      active,
    };

    db.programs = list;
    await writePortalDb(db);
    return new Response(JSON.stringify({ ok: true, program: list[idx] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al actualizar el programa.';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_programs')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const list = db.programs ?? [];
  const next = list.filter((p) => p.id !== id);
  if (next.length === list.length) {
    return new Response(JSON.stringify({ error: 'Programa no encontrado.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  db.programs = next;
  await writePortalDb(db);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
