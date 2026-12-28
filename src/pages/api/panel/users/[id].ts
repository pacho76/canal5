import type { APIRoute } from 'astro';
import { can, getSession, hashPassword, type UserRole } from '../../../../lib/auth';
import { readPortalDb, writePortalDb } from '../../../../lib/portal-store';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_users')) {
    return new Response(JSON.stringify({ error: 'Solo el Super Admin puede modificar usuarios.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const idx = db.users.findIndex((u) => u.id === id);
  if (idx === -1) {
    return new Response(JSON.stringify({ error: 'Usuario no encontrado.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    const target = db.users[idx];

    if (target.id === session.userId && body.role && body.role !== 'super_admin') {
      return new Response(JSON.stringify({ error: 'No puedes quitarte el rol Super Admin a ti mismo.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (target.id === session.userId && body.active === false) {
      return new Response(JSON.stringify({ error: 'No puedes desactivar tu propia cuenta.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (body.role && ['super_admin', 'admin', 'editor'].includes(body.role)) {
      target.role = body.role as UserRole;
    }
    if (typeof body.active === 'boolean') {
      target.active = body.active;
    }
    if (body.password && String(body.password).length >= 6) {
      target.passwordHash = hashPassword(String(body.password));
    }

    await writePortalDb(db);
    const { passwordHash: _, ...safeUser } = target;
    return new Response(JSON.stringify({ ok: true, user: safeUser }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Error al actualizar usuario.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_users')) {
    return new Response(JSON.stringify({ error: 'Solo el Super Admin puede eliminar usuarios.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  if (id === session.userId) {
    return new Response(JSON.stringify({ error: 'No puedes eliminar tu propia cuenta.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const db = await readPortalDb();
  const next = db.users.filter((u) => u.id !== id);
  if (next.length === db.users.length) {
    return new Response(JSON.stringify({ error: 'Usuario no encontrado.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  db.users = next;
  await writePortalDb(db);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
