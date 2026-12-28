import type { APIRoute } from 'astro';
import { can, getSession } from '../../../../lib/auth';
import { readPortalDb, slugify, writePortalDb } from '../../../../lib/portal-store';

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_categories')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const list = db.categories ?? [];
  const idx = list.findIndex((c) => c.id === id);
  if (idx === -1) {
    return new Response(JSON.stringify({ error: 'Categoría no encontrada.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    const name = String(body?.name ?? '').trim();
    if (!name) {
      return new Response(JSON.stringify({ error: 'El nombre es obligatorio.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const oldSlug = list[idx].slug;
    const newSlug = slugify(name);
    if (list.some((c, i) => i !== idx && c.slug === newSlug)) {
      return new Response(JSON.stringify({ error: 'Ya existe otra categoría con ese nombre.' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    list[idx] = { ...list[idx], name, slug: newSlug };
    // Keep existing articles aligned with the renamed category
    db.articles.forEach((art) => {
      if (art.category === oldSlug) {
        art.category = newSlug;
      }
    });

    db.categories = list;
    await writePortalDb(db);
    return new Response(JSON.stringify({ ok: true, category: list[idx] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Error al actualizar categoría.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_categories')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const list = db.categories ?? [];
  if (list.length <= 1) {
    return new Response(JSON.stringify({ error: 'Debe existir al menos una categoría.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const next = list.filter((c) => c.id !== id);
  if (next.length === list.length) {
    return new Response(JSON.stringify({ error: 'Categoría no encontrada.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  db.categories = next;
  await writePortalDb(db);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
