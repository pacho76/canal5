import type { APIRoute } from 'astro';
import crypto from 'node:crypto';
import { can, getSession } from '../../../lib/auth';
import {
  CATEGORY_LABELS,
  extractYouTubeId,
  readPortalDb,
  saveUploadedImage,
  slugify,
  writePortalDb,
  type StoredArticle,
} from '../../../lib/portal-store';
import type { ArticleCategory } from '../../../data/news';

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_articles')) {
    return new Response(JSON.stringify({ error: 'No autorizado.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const form = await request.formData();
    const title = String(form.get('title') ?? '').trim();
    const summary = String(form.get('summary') ?? '').trim();
    const content = String(form.get('content') ?? '').trim();
    let category = String(form.get('category') ?? 'mundo') as ArticleCategory;
    const categoryLabel = String(form.get('categoryLabel') ?? '').trim();
    const author = String(form.get('author') ?? session.name).trim() || session.name;
    const readTime = String(form.get('readTime') ?? '4 min lectura').trim() || '4 min lectura';
    const status = form.get('status') === 'draft' ? 'draft' : 'published';
    const youtubeUrl = String(form.get('youtubeUrl') ?? '').trim();
    const imageFile = form.get('imageFile');

    if (!title || !summary) {
      return new Response(JSON.stringify({ error: 'Título y resumen son obligatorios.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!(imageFile instanceof File) || imageFile.size === 0) {
      return new Response(
        JSON.stringify({ error: 'Debes subir una imagen de portada desde tu PC o celular.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (youtubeUrl && !extractYouTubeId(youtubeUrl)) {
      return new Response(
        JSON.stringify({ error: 'El enlace de YouTube no es válido.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const galleryEntries = form
      .getAll('galleryFiles')
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (galleryEntries.length > 4) {
      return new Response(
        JSON.stringify({ error: 'Puedes subir como máximo 4 imágenes para la galería.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const coverImage = await saveUploadedImage(imageFile);
    const gallery: string[] = [];
    for (const file of galleryEntries) {
      gallery.push(await saveUploadedImage(file));
    }

    const db = await readPortalDb();
    const categories = db.categories ?? [];
    const matchedCat = categories.find((c) => c.slug === category) ?? categories[0];
    const resolvedCategory = matchedCat ? matchedCat.slug : category || 'mundo';
    const resolvedLabel = categoryLabel || matchedCat?.name || CATEGORY_LABELS[resolvedCategory] || 'Actualidad';

    const now = new Date().toISOString();
    const id = `art-${crypto.randomBytes(4).toString('hex')}`;
    const newArticle: StoredArticle = {
      id,
      slug: `${slugify(title)}-${id.slice(-4)}`,
      category: resolvedCategory,
      categoryLabel: resolvedLabel,
      title,
      summary,
      content: content || summary,
      author,
      readTime,
      image: coverImage,
      imageAlt: title,
      youtubeUrl: youtubeUrl || undefined,
      gallery,
      status,
      createdAt: now,
      updatedAt: now,
    };

    db.articles.unshift(newArticle);
    await writePortalDb(db);

    return new Response(JSON.stringify({ ok: true, article: newArticle }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al crear la noticia.';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
