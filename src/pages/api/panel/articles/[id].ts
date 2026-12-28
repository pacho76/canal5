import type { APIRoute } from 'astro';
import { can, getSession } from '../../../../lib/auth';
import {
  CATEGORY_LABELS,
  extractYouTubeId,
  readPortalDb,
  saveUploadedImage,
  writePortalDb,
} from '../../../../lib/portal-store';
import type { ArticleCategory } from '../../../../data/news';

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'manage_articles')) {
    return new Response(JSON.stringify({ error: 'No autorizado.' }), {
      status: session ? 403 : 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { id } = params;
  const db = await readPortalDb();
  const index = db.articles.findIndex((a) => a.id === id);
  if (index === -1) {
    return new Response(JSON.stringify({ error: 'Noticia no encontrada.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const current = db.articles[index];
    const form = await request.formData();

    const title = String(form.get('title') ?? current.title).trim() || current.title;
    const summary = String(form.get('summary') ?? current.summary).trim() || current.summary;
    const content = String(form.get('content') ?? current.content).trim() || current.content;

    const categories = db.categories ?? [];
    const catVal = String(form.get('category') ?? current.category).trim();
    const matchedCat = categories.find((c) => c.slug === catVal);
    const category: ArticleCategory = matchedCat ? matchedCat.slug : catVal || current.category;

    const categoryLabel =
      String(form.get('categoryLabel') ?? '').trim() ||
      matchedCat?.name ||
      CATEGORY_LABELS[category] ||
      current.categoryLabel;
    const author = String(form.get('author') ?? current.author).trim() || current.author;
    const readTime = String(form.get('readTime') ?? current.readTime).trim() || current.readTime;
    const status = form.get('status') === 'draft' ? 'draft' : 'published';
    const youtubeUrl = String(form.get('youtubeUrl') ?? '').trim();

    if (youtubeUrl && !extractYouTubeId(youtubeUrl)) {
      return new Response(
        JSON.stringify({ error: 'El enlace de YouTube no es válido.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    let image = current.image;
    const imageFile = form.get('imageFile');
    if (imageFile instanceof File && imageFile.size > 0) {
      image = await saveUploadedImage(imageFile);
    }

    let gallery = current.gallery ?? [];
    const galleryEntries = form
      .getAll('galleryFiles')
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (galleryEntries.length > 4) {
      return new Response(
        JSON.stringify({ error: 'Puedes subir como máximo 4 imágenes para la galería.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (galleryEntries.length > 0) {
      const uploaded: string[] = [];
      for (const file of galleryEntries) {
        uploaded.push(await saveUploadedImage(file));
      }
      gallery = uploaded;
    } else if (form.get('clearGallery') === 'true') {
      gallery = [];
    }

    db.articles[index] = {
      ...current,
      title,
      summary,
      content,
      category,
      categoryLabel,
      author,
      readTime,
      status,
      image,
      imageAlt: title,
      youtubeUrl: youtubeUrl || undefined,
      gallery,
      updatedAt: new Date().toISOString(),
    };

    await writePortalDb(db);
    return new Response(JSON.stringify({ ok: true, article: db.articles[index] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al actualizar.';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const session = getSession(cookies);
  if (!session || !can(session.role, 'delete_articles')) {
    return new Response(
      JSON.stringify({ error: 'Solo Admin o Super Admin pueden eliminar noticias.' }),
      {
        status: session ? 403 : 401,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  const { id } = params;
  const db = await readPortalDb();
  const next = db.articles.filter((a) => a.id !== id);
  if (next.length === db.articles.length) {
    return new Response(JSON.stringify({ error: 'Noticia no encontrada.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  db.articles = next;
  await writePortalDb(db);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
