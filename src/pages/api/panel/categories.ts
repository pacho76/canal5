import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import { can, getSession } from '../../../lib/auth';
import { readPortalDb, slugify, writePortalDb } from '../../../lib/portal-store';

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_categories')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    const name = String(body?.name ?? '').trim();
    if (!name) {
      return new Response(JSON.stringify({ error: 'El nombre de la categoría es obligatorio.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const slug = slugify(name);
    const db = await readPortalDb();
    db.categories = db.categories ?? [];

    if (db.categories.some((c) => c.slug === slug)) {
      return new Response(JSON.stringify({ error: 'Ya existe una categoría con ese nombre.' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const newCat = {
      id: `cat-${crypto.randomBytes(4).toString('hex')}`,
      slug,
      name,
    };

    db.categories.push(newCat);
    await writePortalDb(db);

    return new Response(JSON.stringify({ ok: true, category: newCat }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Error al crear categoría.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
