import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import { readPortalDb, writePortalDb } from '../../lib/portal-store';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const name = String(body?.name ?? '').trim();
    const email = String(body?.email ?? '').trim();
    const phone = String(body?.phone ?? '').trim();
    const subject = String(body?.subject ?? 'Consulta General').trim() || 'Consulta General';
    const message = String(body?.message ?? '').trim();

    if (!name || !email || !message) {
      return new Response(
        JSON.stringify({ error: 'Nombre, correo y mensaje son obligatorios.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const db = await readPortalDb();
    db.contactMessages = db.contactMessages ?? [];
    db.contactMessages.unshift({
      id: `msg-${crypto.randomBytes(4).toString('hex')}`,
      name,
      email,
      phone: phone || undefined,
      subject,
      message,
      read: false,
      createdAt: new Date().toISOString(),
    });

    await writePortalDb(db);
    return new Response(JSON.stringify({ ok: true }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'No se pudo enviar el mensaje.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
