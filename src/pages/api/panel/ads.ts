import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import { can, getSession } from '../../../lib/auth';
import {
  AD_SLOT_LABELS,
  readPortalDb,
  saveUploadedImage,
  writePortalDb,
  type AdBanner,
  type AdSlotId,
} from '../../../lib/portal-store';

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_ads')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const form = await request.formData();
    const clientName = String(form.get('clientName') ?? '').trim();
    const title = String(form.get('title') ?? '').trim();
    const slot = String(form.get('slot') ?? 'home_between') as AdSlotId;
    const targetUrl = String(form.get('targetUrl') ?? '').trim();
    const startDate = String(form.get('startDate') ?? '').trim();
    const endDate = String(form.get('endDate') ?? '').trim();
    const active = form.get('active') !== 'false';
    const imageFile = form.get('imageFile');

    if (!clientName || !title || !targetUrl) {
      return new Response(
        JSON.stringify({ error: 'Cliente, nombre de campaña y URL de destino son obligatorios.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!(slot in AD_SLOT_LABELS)) {
      return new Response(JSON.stringify({ error: 'Ubicación de banner inválida.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!(imageFile instanceof File) || imageFile.size === 0) {
      return new Response(
        JSON.stringify({ error: 'Debes subir la imagen del banner desde tu PC o celular.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const image = await saveUploadedImage(imageFile, 'ads');
    const newAd: AdBanner = {
      id: `ad-${crypto.randomBytes(4).toString('hex')}`,
      clientName,
      title,
      slot,
      image,
      targetUrl,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      active,
      clicks: 0,
      impressions: 0,
      createdAt: new Date().toISOString(),
    };

    const db = await readPortalDb();
    db.ads = db.ads ?? [];
    db.ads.unshift(newAd);
    await writePortalDb(db);

    return new Response(JSON.stringify({ ok: true, ad: newAd }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al crear la publicidad.';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
