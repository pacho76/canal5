import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import { can, getSession } from '../../../lib/auth';
import {
  readPortalDb,
  saveUploadedImage,
  writePortalDb,
  type ProgramItem,
} from '../../../lib/portal-store';

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_programs')) {
    return new Response(JSON.stringify({ error: 'Requiere rol Admin o Super Admin.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const form = await request.formData();
    const title = String(form.get('title') ?? '').trim();
    const host = String(form.get('host') ?? '').trim();
    const schedule = String(form.get('schedule') ?? '').trim();
    const description = String(form.get('description') ?? '').trim();
    const active = form.get('active') !== 'false';
    const imageFile = form.get('imageFile');

    if (!title || !schedule || !description) {
      return new Response(
        JSON.stringify({ error: 'Nombre del programa, horario y descripción son obligatorios.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    let image =
      'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1200&q=80';
    if (imageFile instanceof File && imageFile.size > 0) {
      image = await saveUploadedImage(imageFile, 'programs');
    }

    const newProgram: ProgramItem = {
      id: `prog-${crypto.randomBytes(4).toString('hex')}`,
      title,
      host: host || undefined,
      schedule,
      description,
      image,
      active,
      createdAt: new Date().toISOString(),
    };

    const db = await readPortalDb();
    db.programs = db.programs ?? [];
    db.programs.unshift(newProgram);
    await writePortalDb(db);

    return new Response(JSON.stringify({ ok: true, program: newProgram }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al crear el programa.';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
