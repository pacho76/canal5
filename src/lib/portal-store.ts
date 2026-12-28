import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  ARTICLES,
  LIVE_BROADCAST,
  TRENDING_TOPICS,
  type Article,
  type ArticleCategory,
  type TrendingItem,
} from '../data/news';
import { hashPassword, type UserRole } from './auth';
import { uploadImageAsset, type ImageFolder } from './storage';
import {
  isInsforgeConfigured,
  readDatabaseFromInsforge,
  writeDatabaseToInsforge,
} from './insforge';

export interface PortalUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  passwordHash: string;
  createdAt: string;
}

export interface StoredArticle extends Article {
  status: 'published' | 'draft';
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface LiveBroadcastConfig {
  channelTag: string;
  statusLabel: string;
  viewers: string;
  quality: string;
  hlsUrl: string;
  eyebrow: string;
  updatedAt: string;
  headline: string;
  deck: string;
  isLive: boolean;
}

export interface PortalSettings {
  siteName: string;
  tagline: string;
  footerDescription: string;
  copyright: string;
  facebook?: string;
  instagram?: string;
  youtube?: string;
  whatsapp?: string;
  email?: string;
  phone?: string;
  address?: string;
  schedule?: string;
  mapEmbedUrl?: string;
}

export interface AboutPageData {
  headline: string;
  subtitle: string;
  foundedYear: string;
  history: string;
  mission: string;
  vision: string;
  image: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export type AdSlotId =
  | 'hero_top'
  | 'home_between'
  | 'sidebar_live'
  | 'article_sidebar'
  | 'article_bottom';

export const AD_SLOT_LABELS: Record<AdSlotId, string> = {
  hero_top: 'Portada · Banner Superior (970×90)',
  home_between: 'Portada · Entre En Vivo y Noticias (1200×150)',
  sidebar_live: 'Portada · Lateral bajo Tendencias (300×250)',
  article_sidebar: 'Nota · Barra Lateral (300×250)',
  article_bottom: 'Nota · Pie del Artículo (970×120)',
};

export interface AdBanner {
  id: string;
  clientName: string;
  title: string;
  slot: AdSlotId;
  image: string;
  targetUrl: string;
  startDate?: string;
  endDate?: string;
  active: boolean;
  clicks: number;
  impressions: number;
  createdAt: string;
}

export interface Interview {
  id: string;
  title: string;
  guest?: string;
  description: string;
  youtubeUrl: string;
  youtubeId: string;
  thumbnail: string;
  published: boolean;
  createdAt: string;
}

export interface ProgramItem {
  id: string;
  title: string;
  host?: string;
  schedule: string;
  description: string;
  image: string;
  active: boolean;
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
}

export interface PortalDatabase {
  users: PortalUser[];
  articles: StoredArticle[];
  trending: TrendingItem[];
  liveBroadcast: LiveBroadcastConfig;
  settings: PortalSettings;
  ads?: AdBanner[];
  interviews?: Interview[];
  programs?: ProgramItem[];
  categories?: CategoryItem[];
  about?: AboutPageData;
  contactMessages?: ContactMessage[];
}

const DB_PATH = path.resolve(process.cwd(), 'data', 'portal-db.json');

let writeQueue = Promise.resolve();

function buildInitialDatabase(): PortalDatabase {
  const now = new Date().toISOString();
  return {
    users: [
      {
        id: 'usr-super',
        name: 'Director General',
        email: 'superadmin@canal5.tv',
        role: 'super_admin',
        active: true,
        passwordHash: hashPassword('Canal5Super!'),
        createdAt: now,
      },
      {
        id: 'usr-admin',
        name: 'Jefe de Redacción',
        email: 'admin@canal5.tv',
        role: 'admin',
        active: true,
        passwordHash: hashPassword('Canal5Admin!'),
        createdAt: now,
      },
      {
        id: 'usr-editor',
        name: 'Editor de Turno',
        email: 'editor@canal5.tv',
        role: 'editor',
        active: true,
        passwordHash: hashPassword('Canal5Editor!'),
        createdAt: now,
      },
    ],
    articles: ARTICLES.map((a) => ({
      ...a,
      status: 'published' as const,
      content: `${a.summary}\n\nCobertura completa de la redacción de Canal 5.`,
      createdAt: now,
      updatedAt: now,
    })),
    trending: TRENDING_TOPICS,
    liveBroadcast: {
      ...LIVE_BROADCAST,
      isLive: true,
    },
    settings: {
      siteName: 'CANAL 5',
      tagline: 'Noticias en Vivo y Análisis',
      footerDescription:
        'Periodismo independiente, transmisiones en vivo y análisis verificado desde nuestras corresponsalías.',
      copyright: '© 2026 Canal 5 Noticias. Todos los derechos reservados.',
      phone: '+56 65 200 0000',
      address: 'Puerto Montt, Región de Los Lagos, Chile',
      schedule: 'Lunes a Viernes · 08:30 a 20:00 hrs',
      mapEmbedUrl: 'https://www.openstreetmap.org/export/embed.html?bbox=-72.975%2C-41.488%2C-72.905%2C-41.448&layer=mapnik&marker=-41.4689%2C-72.9411',
    },
    ads: [],
    interviews: [
      {
        id: 'int-1',
        title: 'Desafíos energéticos y transición eléctrica en la región',
        guest: 'Dra. Sofía Mendoza · Especialista en Energía',
        description:
          'Conversamos sobre las inversiones en redes de alta tensión, energías renovables y el impacto en la industria local.',
        youtubeUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        youtubeId: 'aqz-KE-bpKQ',
        thumbnail: 'https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg',
        published: true,
        createdAt: now,
      },
      {
        id: 'int-2',
        title: 'El futuro del comercio digital y la logística portuaria',
        guest: 'Carlos Villalobos · Cámara de Comercio',
        description:
          'Análisis en profundidad sobre digitalización aduanera, corredores marítimos y proyecciones económicas para 2027.',
        youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
        youtubeId: 'M7lc1UVf-VE',
        thumbnail: 'https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg',
        published: true,
        createdAt: now,
      },
    ],
    programs: [
      {
        id: 'prog-1',
        title: 'Canal 5 Noticias · Edición Central',
        host: 'Equipo de Prensa Canal 5',
        schedule: 'Lunes a Viernes · 20:00 hrs',
        description:
          'El resumen informativo más completo de Puerto Montt y la Región de Los Lagos, con despachos en vivo y entrevistas.',
        image: 'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1200&q=80',
        active: true,
        createdAt: now,
      },
      {
        id: 'prog-2',
        title: 'Buenos Días Puerto Montt',
        host: 'Conducción Matinal',
        schedule: 'Lunes a Viernes · 08:30 hrs',
        description:
          'Actualidad local, estado de rutas, conversación ciudadana y música para comenzar la jornada en el sur.',
        image: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=1200&q=80',
        active: true,
        createdAt: now,
      },
      {
        id: 'prog-3',
        title: 'Mesa Regional en Vivo',
        host: 'Panel de Análisis',
        schedule: 'Miércoles · 21:30 hrs',
        description:
          'Debate profundo sobre desarrollo regional, economía marítima, infraestructura y cultura del sur de Chile.',
        image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80',
        active: true,
        createdAt: now,
      },
    ],
    categories: [
      { id: 'cat-mundo', slug: 'mundo', name: 'Mundo' },
      { id: 'cat-economia', slug: 'economia', name: 'Economía' },
      { id: 'cat-tecnologia', slug: 'tecnologia', name: 'Tecnología' },
      { id: 'cat-cultura', slug: 'cultura', name: 'Cultura' },
    ],
    about: {
      headline: 'Nuestra Historia en Puerto Montt',
      subtitle: 'Más de una década informando, acompañando y conectando a la Región de Los Lagos.',
      foundedYear: 'Canal 5 · Puerto Montt',
      history:
        'Canal 5 nace en Puerto Montt con la vocación de dar voz a las comunidades del sur de Chile, cubriendo el acontecer local, regional y nacional con cercanía y rigor periodístico.\n\nA lo largo de nuestra trayectoria hemos evolucionado desde la televisión abierta regional hacia una señal multiplataforma en vivo, integrando transmisión digital, entrevistas en estudio y cobertura informativa en terreno.',
      mission:
        'Informar con veracidad, independencia y cercanía a los vecinos de Puerto Montt y la Región de Los Lagos, fortaleciendo la identidad cultural y el debate ciudadano.',
      vision:
        'Consolidarnos como el medio audiovisual y digital de referencia en el sur de Chile, combinando periodismo de calidad con tecnología de transmisión abierta.',
      image: 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=1400&q=80',
    },
    contactMessages: [],
  };
}

export function isAdCurrentlyActive(ad: AdBanner): boolean {
  if (!ad.active) return false;
  const today = new Date().toISOString().slice(0, 10);
  if (ad.startDate && today < ad.startDate) return false;
  if (ad.endDate && today > ad.endDate) return false;
  return true;
}

export async function readPortalDb(): Promise<PortalDatabase> {
  if (isInsforgeConfigured()) {
    try {
      return await readDatabaseFromInsforge(buildInitialDatabase());
    } catch (err) {
      console.error('[InsForge] Error leyendo BD, usando respaldo local:', err);
    }
  }

  try {
    const raw = await fs.readFile(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as PortalDatabase;
    if (!parsed.programs) {
      parsed.programs = buildInitialDatabase().programs;
    }
    if (!parsed.categories) {
      parsed.categories = buildInitialDatabase().categories;
    }
    if (!parsed.about) {
      parsed.about = buildInitialDatabase().about;
    }
    if (!parsed.contactMessages) {
      parsed.contactMessages = [];
    }
    return parsed;
  } catch {
    const initial = buildInitialDatabase();
    await writePortalDb(initial);
    return initial;
  }
}

export async function writePortalDb(db: PortalDatabase): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    if (isInsforgeConfigured()) {
      await writeDatabaseToInsforge(db);
    }
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
  });
  return writeQueue;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70) || `noticia-${Date.now()}`;
}

export const CATEGORY_LABELS: Record<ArticleCategory, string> = {
  mundo: 'Mundo',
  economia: 'Economía',
  tecnologia: 'Tecnología',
  cultura: 'Cultura',
};

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

export async function saveUploadedImage(
  file: File,
  folder: ImageFolder = 'articles'
): Promise<string> {
  return uploadImageAsset(file, folder);
}
