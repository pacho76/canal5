import type { APIRoute } from 'astro';
import { setSessionCookie, verifyPassword } from '../../../lib/auth';
import { readPortalDb } from '../../../lib/portal-store';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const email = String(body?.email ?? '').trim().toLowerCase();
    const password = String(body?.password ?? '');

    if (!email || !password) {
      return new Response(JSON.stringify({ error: 'Ingresa tu correo y contraseña.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = await readPortalDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return new Response(JSON.stringify({ error: 'Credenciales inválidas.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!user.active) {
      return new Response(JSON.stringify({ error: 'Tu cuenta está desactivada. Contacta al Super Admin.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    setSessionCookie(cookies, {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    return new Response(
      JSON.stringify({
        ok: true,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Solicitud inválida.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
