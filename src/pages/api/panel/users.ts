import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import { can, getSession, hashPassword, type UserRole } from '../../../lib/auth';
import { readPortalDb, writePortalDb } from '../../../lib/portal-store';

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_users')) {
    return new Response(JSON.stringify({ error: 'Solo el Super Admin puede gestionar usuarios.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    const name = String(body?.name ?? '').trim();
    const email = String(body?.email ?? '').trim().toLowerCase();
    const password = String(body?.password ?? '');
    const role = (body?.role ?? 'editor') as UserRole;

    if (!name || !email || password.length < 6) {
      return new Response(
        JSON.stringify({ error: 'Nombre, correo y contraseña (mín. 6 caracteres) son obligatorios.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!['super_admin', 'admin', 'editor'].includes(role)) {
      return new Response(JSON.stringify({ error: 'Rol inválido.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = await readPortalDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return new Response(JSON.stringify({ error: 'Ya existe un usuario con ese correo.' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const newUser = {
      id: `usr-${crypto.randomBytes(4).toString('hex')}`,
      name,
      email,
      role,
      active: true,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    await writePortalDb(db);

    const { passwordHash: _, ...safeUser } = newUser;
    return new Response(JSON.stringify({ ok: true, user: safeUser }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Error al crear usuario.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
