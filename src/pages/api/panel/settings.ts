import type { APIRoute } from 'astro';
import { can, getSession } from '../../../lib/auth';
import { readPortalDb, writePortalDb } from '../../../lib/portal-store';

export const PUT: APIRoute = async ({ request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_settings')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    const db = await readPortalDb();
    db.settings = {
      siteName: String(body.siteName ?? db.settings.siteName).trim() || 'CANAL 5',
      tagline: String(body.tagline ?? db.settings.tagline).trim(),
      footerDescription: String(body.footerDescription ?? db.settings.footerDescription).trim(),
      copyright: String(body.copyright ?? db.settings.copyright).trim(),
      facebook: String(body.facebook ?? db.settings.facebook ?? '').trim(),
      instagram: String(body.instagram ?? db.settings.instagram ?? '').trim(),
      youtube: String(body.youtube ?? db.settings.youtube ?? '').trim(),
      whatsapp: String(body.whatsapp ?? db.settings.whatsapp ?? '').trim(),
      email: String(body.email ?? db.settings.email ?? '').trim(),
      phone: String(body.phone ?? db.settings.phone ?? '').trim(),
      address: String(body.address ?? db.settings.address ?? '').trim(),
      schedule: String(body.schedule ?? db.settings.schedule ?? '').trim(),
      mapEmbedUrl: String(body.mapEmbedUrl ?? db.settings.mapEmbedUrl ?? '').trim(),
    };
    await writePortalDb(db);
    return new Response(JSON.stringify({ ok: true, settings: db.settings }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Datos inválidos.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
