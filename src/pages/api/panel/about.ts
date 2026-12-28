import type { APIRoute } from 'astro';
import { can, getSession } from '../../../lib/auth';
import { readPortalDb, saveUploadedImage, writePortalDb } from '../../../lib/portal-store';

export const PUT: APIRoute = async ({ request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_about')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const form = await request.formData();
    const db = await readPortalDb();
    const current = db.about!;

    const headline = String(form.get('headline') ?? current.headline).trim() || current.headline;
    const subtitle = String(form.get('subtitle') ?? current.subtitle).trim();
    const foundedYear = String(form.get('foundedYear') ?? current.foundedYear).trim();
    const history = String(form.get('history') ?? current.history).trim();
    const mission = String(form.get('mission') ?? current.mission).trim();
    const vision = String(form.get('vision') ?? current.vision).trim();

    let image = current.image;
    const imageFile = form.get('imageFile');
    if (imageFile instanceof File && imageFile.size > 0) {
      image = await saveUploadedImage(imageFile, 'about');
    }

    db.about = {
      headline,
      subtitle,
      foundedYear,
      history,
      mission,
      vision,
      image,
    };

    await writePortalDb(db);
    return new Response(JSON.stringify({ ok: true, about: db.about }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al guardar Quiénes Somos.';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
