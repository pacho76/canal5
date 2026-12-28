import type {
  AboutPageData,
  AdBanner,
  CategoryItem,
  ContactMessage,
  Interview,
  LiveBroadcastConfig,
  PortalDatabase,
  PortalSettings,
  PortalUser,
  ProgramItem,
  StoredArticle,
} from './portal-store';
import type { TrendingItem } from '../data/news';

function getEnv(name: string): string {
  const fromProcess = typeof process !== 'undefined' ? process.env[name] : undefined;
  const fromMeta = (import.meta.env as Record<string, string | undefined>)[name];
  return (fromProcess || fromMeta || '').trim();
}

export function getInsforgeConfig() {
  const url = getEnv('INSFORGE_URL').replace(/\/+$/, '');
  const anonKey = getEnv('INSFORGE_ANON_KEY');
  return { url, anonKey };
}

export function isInsforgeConfigured(): boolean {
  const { url, anonKey } = getInsforgeConfig();
  return Boolean(url && anonKey && !anonKey.startsWith('http'));
}

async function insforgeFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const { url, anonKey } = getInsforgeConfig();
  const res = await fetch(`${url}/api/database/records/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${anonKey}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`InsForge error (${res.status}): ${errText}`);
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : []) as T;
}

async function syncTableById(
  table: string,
  rows: Record<string, unknown>[],
  keyCol = 'id'
): Promise<void> {
  const existing = await insforgeFetch<Record<string, unknown>[]>(
    `${table}?select=${keyCol}&limit=1000`
  );
  const nextKeys = new Set(rows.map((r) => String(r[keyCol])));
  const toDelete = existing
    .map((r) => String(r[keyCol]))
    .filter((k) => !nextKeys.has(k));

  if (toDelete.length > 0) {
    const quoted = toDelete.map((k) => `"${k.replace(/"/g, '')}"`).join(',');
    await insforgeFetch(`${table}?${keyCol}=in.(${encodeURIComponent(quoted)})`, {
      method: 'DELETE',
    });
  }

  if (rows.length > 0) {
    await insforgeFetch(table, {
      method: 'POST',
      headers: {
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify(rows),
    });
  }
}

export async function readDatabaseFromInsforge(
  defaults: PortalDatabase
): Promise<PortalDatabase> {
  const [
    usersRaw,
    categoriesRaw,
    articlesRaw,
    trendingRaw,
    interviewsRaw,
    programsRaw,
    adsRaw,
    messagesRaw,
    configRaw,
  ] = await Promise.all([
    insforgeFetch<Record<string, any>[]>('c5_users?limit=1000&order=created_at.asc'),
    insforgeFetch<Record<string, any>[]>('c5_categories?limit=1000&order=sort_order.asc'),
    insforgeFetch<Record<string, any>[]>('c5_articles?limit=1000&order=created_at.desc'),
    insforgeFetch<Record<string, any>[]>('c5_trending?limit=1000&order=rank.asc'),
    insforgeFetch<Record<string, any>[]>('c5_interviews?limit=1000&order=created_at.desc'),
    insforgeFetch<Record<string, any>[]>('c5_programs?limit=1000&order=created_at.desc'),
    insforgeFetch<Record<string, any>[]>('c5_ads?limit=1000&order=created_at.desc'),
    insforgeFetch<Record<string, any>[]>('c5_contact_messages?limit=1000&order=created_at.desc'),
    insforgeFetch<Record<string, any>[]>('c5_config?limit=100'),
  ]);

  const configMap = new Map<string, any>();
  for (const row of configRaw) {
    configMap.set(row.key, row.value);
  }

  const users: PortalUser[] = usersRaw.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    active: Boolean(u.active),
    passwordHash: u.password_hash,
    createdAt: u.created_at,
  }));

  const categories: CategoryItem[] = categoriesRaw.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
  }));

  const articles: StoredArticle[] = articlesRaw.map((a) => ({
    id: a.id,
    slug: a.slug,
    category: a.category,
    categoryLabel: a.category_label,
    title: a.title,
    summary: a.summary,
    content: a.content,
    author: a.author,
    readTime: a.read_time,
    image: a.image,
    imageAlt: a.image_alt,
    youtubeUrl: a.youtube_url || undefined,
    gallery: Array.isArray(a.gallery) ? a.gallery : [],
    status: a.status,
    createdAt: a.created_at,
    updatedAt: a.updated_at,
  }));

  const trending: TrendingItem[] = trendingRaw.map((t) => ({
    id: t.id,
    rank: t.rank,
    category: t.category,
    timeAgo: t.time_ago,
    title: t.title,
    href: t.href,
    highlight: Boolean(t.highlight),
  }));

  const interviews: Interview[] = interviewsRaw.map((i) => ({
    id: i.id,
    title: i.title,
    guest: i.guest || undefined,
    description: i.description,
    youtubeUrl: i.youtube_url,
    youtubeId: i.youtube_id,
    thumbnail: i.thumbnail,
    published: Boolean(i.published),
    createdAt: i.created_at,
  }));

  const programs: ProgramItem[] = programsRaw.map((p) => ({
    id: p.id,
    title: p.title,
    host: p.host || undefined,
    schedule: p.schedule,
    description: p.description,
    image: p.image,
    active: Boolean(p.active),
    createdAt: p.created_at,
  }));

  const ads: AdBanner[] = adsRaw.map((ad) => ({
    id: ad.id,
    clientName: ad.client_name,
    title: ad.title,
    slot: ad.slot,
    image: ad.image,
    targetUrl: ad.target_url,
    startDate: ad.start_date || undefined,
    endDate: ad.end_date || undefined,
    active: Boolean(ad.active),
    clicks: Number(ad.clicks || 0),
    impressions: Number(ad.impressions || 0),
    createdAt: ad.created_at,
  }));

  const contactMessages: ContactMessage[] = messagesRaw.map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
    phone: m.phone || undefined,
    subject: m.subject,
    message: m.message,
    read: Boolean(m.read),
    createdAt: m.created_at,
  }));

  return {
    users: users.length > 0 ? users : defaults.users,
    categories: categories.length > 0 ? categories : defaults.categories,
    articles,
    trending,
    interviews,
    programs,
    ads,
    contactMessages,
    liveBroadcast: (configMap.get('live_broadcast') as LiveBroadcastConfig) || defaults.liveBroadcast,
    settings: (configMap.get('settings') as PortalSettings) || defaults.settings,
    about: (configMap.get('about') as AboutPageData) || defaults.about,
  };
}

export async function writeDatabaseToInsforge(db: PortalDatabase): Promise<void> {
  await Promise.all([
    syncTableById(
      'c5_users',
      db.users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        active: u.active,
        password_hash: u.passwordHash,
        created_at: u.createdAt,
      }))
    ),
    syncTableById(
      'c5_categories',
      (db.categories ?? []).map((c, idx) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        sort_order: idx + 1,
      }))
    ),
    syncTableById(
      'c5_articles',
      db.articles.map((a) => ({
        id: a.id,
        slug: a.slug,
        category: a.category,
        category_label: a.categoryLabel,
        title: a.title,
        summary: a.summary,
        content: a.content,
        author: a.author,
        read_time: a.readTime,
        image: a.image,
        image_alt: a.imageAlt,
        youtube_url: a.youtubeUrl ?? null,
        gallery: a.gallery ?? [],
        status: a.status,
        created_at: a.createdAt,
        updated_at: a.updatedAt,
      }))
    ),
    syncTableById(
      'c5_trending',
      db.trending.map((t) => ({
        id: t.id,
        rank: t.rank,
        category: t.category,
        time_ago: t.timeAgo,
        title: t.title,
        href: t.href,
        highlight: Boolean(t.highlight),
      }))
    ),
    syncTableById(
      'c5_interviews',
      (db.interviews ?? []).map((i) => ({
        id: i.id,
        title: i.title,
        guest: i.guest ?? null,
        description: i.description,
        youtube_url: i.youtubeUrl,
        youtube_id: i.youtubeId,
        thumbnail: i.thumbnail,
        published: i.published,
        created_at: i.createdAt,
      }))
    ),
    syncTableById(
      'c5_programs',
      (db.programs ?? []).map((p) => ({
        id: p.id,
        title: p.title,
        host: p.host ?? null,
        schedule: p.schedule,
        description: p.description,
        image: p.image,
        active: p.active,
        created_at: p.createdAt,
      }))
    ),
    syncTableById(
      'c5_ads',
      (db.ads ?? []).map((ad) => ({
        id: ad.id,
        client_name: ad.clientName,
        title: ad.title,
        slot: ad.slot,
        image: ad.image,
        target_url: ad.targetUrl,
        start_date: ad.startDate ?? null,
        end_date: ad.endDate ?? null,
        active: ad.active,
        clicks: ad.clicks,
        impressions: ad.impressions,
        created_at: ad.createdAt,
      }))
    ),
    syncTableById(
      'c5_contact_messages',
      (db.contactMessages ?? []).map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        phone: m.phone ?? null,
        subject: m.subject,
        message: m.message,
        read: m.read,
        created_at: m.createdAt,
      }))
    ),
    syncTableById(
      'c5_config',
      [
        { key: 'live_broadcast', value: db.liveBroadcast, updated_at: new Date().toISOString() },
        { key: 'settings', value: db.settings, updated_at: new Date().toISOString() },
        { key: 'about', value: db.about ?? {}, updated_at: new Date().toISOString() },
      ],
      'key'
    ),
  ]);
}
