import type { APIRoute } from 'astro';
import { can, getSession } from '../../../../lib/auth';
import {
  AD_SLOT_LABELS,
  readPortalDb,
  saveUploadedImage,
  writePortalDb,
  type AdSlotId,
} from '../../../../lib/portal-store';

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_ads')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const ads = db.ads ?? [];
  const idx = ads.findIndex((a) => a.id === id);
  if (idx === -1) {
    return new Response(JSON.stringify({ error: 'Publicidad no encontrada.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const current = ads[idx];
    const form = await request.formData();
    const clientName = String(form.get('clientName') ?? current.clientName).trim() || current.clientName;
    const title = String(form.get('title') ?? current.title).trim() || current.title;
    const slotVal = String(form.get('slot') ?? current.slot) as AdSlotId;
    const slot = slotVal in AD_SLOT_LABELS ? slotVal : current.slot;
    const targetUrl = String(form.get('targetUrl') ?? current.targetUrl).trim() || current.targetUrl;
    const startDate = String(form.get('startDate') ?? '').trim();
    const endDate = String(form.get('endDate') ?? '').trim();
    const active = form.get('active') !== 'false';

    let image = current.image;
    const imageFile = form.get('imageFile');
    if (imageFile instanceof File && imageFile.size > 0) {
      image = await saveUploadedImage(imageFile, 'ads');
    }

    ads[idx] = {
      ...current,
      clientName,
      title,
      slot,
      image,
      targetUrl,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      active,
    };

    db.ads = ads;
    await writePortalDb(db);
    return new Response(JSON.stringify({ ok: true, ad: ads[idx] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al actualizar publicidad.';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_ads')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const ads = db.ads ?? [];
  const idx = ads.findIndex((a) => a.id === id);
  if (idx === -1) {
    return new Response(JSON.stringify({ error: 'Publicidad no encontrada.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    if (typeof body?.active === 'boolean') {
      ads[idx].active = body.active;
    }
    db.ads = ads;
    await writePortalDb(db);
    return new Response(JSON.stringify({ ok: true, ad: ads[idx] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Solicitud inválida.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_ads')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const ads = db.ads ?? [];
  const next = ads.filter((a) => a.id !== id);
  if (next.length === ads.length) {
    return new Response(JSON.stringify({ error: 'Publicidad no encontrada.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  db.ads = next;
  await writePortalDb(db);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
