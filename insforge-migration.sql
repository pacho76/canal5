-- ============================================================================
-- CANAL 5 PUERTO MONTT — Migración completa para InsForge (PostgreSQL)
-- Ejecuta este script en el SQL Editor de tu panel InsForge.
-- ============================================================================

-- 1. Usuarios y Roles del Panel
CREATE TABLE IF NOT EXISTS c5_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'editor')),
  active BOOLEAN NOT NULL DEFAULT true,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Categorías dinámicas
CREATE TABLE IF NOT EXISTS c5_categories (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 3. Noticias / Artículos
CREATE TABLE IF NOT EXISTS c5_articles (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  category_label TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  content TEXT NOT NULL,
  author TEXT NOT NULL,
  read_time TEXT NOT NULL DEFAULT '4 min lectura',
  image TEXT NOT NULL,
  image_alt TEXT NOT NULL DEFAULT '',
  youtube_url TEXT,
  gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tendencias (Mesa en Vivo)
CREATE TABLE IF NOT EXISTS c5_trending (
  id TEXT PRIMARY KEY,
  rank TEXT NOT NULL,
  category TEXT NOT NULL,
  time_ago TEXT NOT NULL,
  title TEXT NOT NULL,
  href TEXT NOT NULL DEFAULT '#noticias',
  highlight BOOLEAN NOT NULL DEFAULT false
);

-- 5. Entrevistas (YouTube)
CREATE TABLE IF NOT EXISTS c5_interviews (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  guest TEXT,
  description TEXT NOT NULL,
  youtube_url TEXT NOT NULL,
  youtube_id TEXT NOT NULL,
  thumbnail TEXT NOT NULL,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Programas de Canal 5
CREATE TABLE IF NOT EXISTS c5_programs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  host TEXT,
  schedule TEXT NOT NULL,
  description TEXT NOT NULL,
  image TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Publicidad y Banners
CREATE TABLE IF NOT EXISTS c5_ads (
  id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  title TEXT NOT NULL,
  slot TEXT NOT NULL,
  image TEXT NOT NULL,
  target_url TEXT NOT NULL,
  start_date TEXT,
  end_date TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  clicks INTEGER NOT NULL DEFAULT 0,
  impressions INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Mensajes del formulario /contacto
CREATE TABLE IF NOT EXISTS c5_contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Configuración general (Señal en Vivo, Ajustes del Portal, Quiénes Somos)
CREATE TABLE IF NOT EXISTS c5_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Permisos para acceso desde el servidor Astro SSR (con anon_key)
ALTER TABLE c5_users DISABLE ROW LEVEL SECURITY;
ALTER TABLE c5_categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE c5_articles DISABLE ROW LEVEL SECURITY;
ALTER TABLE c5_trending DISABLE ROW LEVEL SECURITY;
ALTER TABLE c5_interviews DISABLE ROW LEVEL SECURITY;
ALTER TABLE c5_programs DISABLE ROW LEVEL SECURITY;
ALTER TABLE c5_ads DISABLE ROW LEVEL SECURITY;
ALTER TABLE c5_contact_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE c5_config DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- DATOS INICIALES (Seed)
-- ============================================================================

INSERT INTO c5_users (id, name, email, role, active, password_hash) VALUES
  ('usr-super', 'Director General', 'superadmin@canal5.tv', 'super_admin', true, 'fc09aae4fdc7f118920b1462e494f81a:afa98e3864058720eb134d4dd8549ac65db69e82e94a6dc4b8b799666dd51f8e262fa669f642a77a0567cfc3740c930cba4623a80f937b8b6749a22ee99945a9'),
  ('usr-admin', 'Jefe de Redacción', 'admin@canal5.tv', 'admin', true, '726a31df15a8143c05e1ebb0a664d586:a58c72192df6e0da4443df8bc7b94cfff04cf12013a40ef41d832bf12cb2e1a1c781d1269d47ffb5fde4205fa0ea727121f8ba29945510503c5ddc0f0531f2f4'),
  ('usr-editor', 'Editor de Turno', 'editor@canal5.tv', 'editor', true, '2a41fb28e0c9b45559150cc7984e4539:d0f97b0f7df397ae7b0c0a091b813ae1f424ddbbf79ff46e8d5f0d99c48b4263557aac95afc68db55b8cf1e7fd450fcfb3bf3dd2878923a29e168b0ec7d92249'),
  ('usr-4d069bc4', 'Luis Rojas Cardenas', 'luisrojascardenas@gmail.com', 'admin', true, 'd1d03318d46555706bb9ce61c97eb237:f391f3b6ff1bb1a300cbd24e07d47e6766dd3afbcd986ad2f9d03a8ca586d4293ab832374c63531959dac4139f922369668acd1e31f0f2dae9ec56169ee964c2')
ON CONFLICT (id) DO NOTHING;

INSERT INTO c5_categories (id, slug, name, sort_order) VALUES
  ('cat-mundo', 'mundo', 'Mundo', 1),
  ('cat-economia', 'economia', 'Economía', 2),
  ('cat-tecnologia', 'tecnologia', 'Tecnología', 3),
  ('cat-cultura', 'cultura', 'Cultura', 4)
ON CONFLICT (id) DO NOTHING;

INSERT INTO c5_articles (id, slug, category, category_label, title, summary, content, author, read_time, image, image_alt, status) VALUES
  ('article-climate', 'interconectores-mar-del-norte', 'mundo', 'Clima y Energía', 'Interconectores del Mar del Norte alcanzan capacidad histórica', 'Nuevos cables submarinos transfronterizos enlazan parques eólicos marinos directamente con corredores industriales continentales.', 'Nuevos cables submarinos transfronterizos enlazan parques eólicos marinos directamente con corredores industriales continentales.\n\nCobertura completa de la redacción de Canal 5.', 'Elena Rostova', '4 min lectura', 'https://images.unsplash.com/photo-1532601224476-15c79f2f7a51?auto=format&fit=crop&w=1200&q=80', 'Aerogeneradores marinos en aguas calmas del Mar del Norte al amanecer', 'published'),
  ('article-culture', 'museos-civicos-restauracion', 'cultura', 'Cultura', 'Museos cívicos reabren con restauraciones arquitectónicas minimalistas', 'Galerías diseñadas para priorizar la luz natural reemplazan la iluminación artificial focalizada en tres capitales europeas.', 'Galerías diseñadas para priorizar la luz natural reemplazan la iluminación artificial focalizada en tres capitales europeas.\n\nCobertura completa de la redacción de Canal 5.', 'Marcus Vance', '6 min lectura', 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=1200&q=80', 'Patio minimalista de travertino y vidrio en un museo cívico con luz de mañana', 'published'),
  ('article-tech', 'litografia-optica-energia', 'tecnologia', 'Tecnología', 'Avance en litografía óptica reduce el consumo energético en obleas', 'Investigadores demuestran una alineación de espejos de nueva generación que recorta en un veinte por ciento la demanda eléctrica.', 'Investigadores demuestran una alineación de espejos de nueva generación que recorta en un veinte por ciento la demanda eléctrica.\n\nCobertura completa de la redacción de Canal 5.', 'Kenji Takahashi', '5 min lectura', 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80', 'Equipo de inspección óptica de precisión dentro de una sala limpia de semiconductores', 'published'),
  ('article-rail', 'tren-alta-velocidad-norte', 'mundo', 'Infraestructura', 'El tren regional de alta velocidad amplía rutas en corredores del norte', 'Líneas expresas electrificadas reducen los tiempos de traslado interurbano en cuarenta minutos antes del horario de invierno.', 'Líneas expresas electrificadas reducen los tiempos de traslado interurbano en cuarenta minutos antes del horario de invierno.\n\nCobertura completa de la redacción de Canal 5.', 'Soren Lindqvist', '3 min lectura', 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&q=80', 'Tren de cercanías de alta velocidad llegando a una terminal de acero y vidrio', 'published'),
  ('article-economy', 'bancos-centrales-liquidez', 'economia', 'Economía', 'Bancos centrales señalan enfoque gradual para reservas de liquidez', 'Las minutas de política monetaria apuntan a coeficientes de reserva estables mientras las expectativas de inflación se anclan.', 'Las minutas de política monetaria apuntan a coeficientes de reserva estables mientras las expectativas de inflación se anclan.\n\nCobertura completa de la redacción de Canal 5.', 'Claire Moreau', '5 min lectura', 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80', 'Fachada histórica de piedra caliza del distrito financiero bajo luz matinal', 'published'),
  ('article-science', 'buques-autonomos-atlantico', 'tecnologia', 'Ciencia', 'Embarcaciones autónomas mapean corrientes térmicas del Atlántico', 'Drones marinos asistidos por energía solar completan un transecto de seis meses entregando telemetría de salinidad en alta resolución.', 'Drones marinos asistidos por energía solar completan un transecto de seis meses entregando telemetría de salinidad en alta resolución.\n\nCobertura completa de la redacción de Canal 5.', 'David Okafor', '7 min lectura', 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1200&q=80', 'Buque de investigación oceanográfica navegando en aguas tranquilas del Atlántico Norte', 'published')
ON CONFLICT (id) DO NOTHING;

INSERT INTO c5_trending (id, rank, category, time_ago, title, href, highlight) VALUES
  ('trend-1', '01', 'Economía', 'Hace 12m', 'Los bonos europeos se estabilizan antes de la decisión de tasas en Fráncfort', '#noticias', true),
  ('trend-2', '02', 'Política', 'Hace 28m', 'Corredores comerciales marítimos adoptan nuevo protocolo aduanero digital', '#noticias', false),
  ('trend-3', '03', 'Energía', 'Hace 45m', 'Interconectores nórdicos registran transferencia eléctrica transfronteriza récord', '#noticias', false),
  ('trend-4', '04', 'Tecnología', 'Hace 1h', 'Consorcio de semiconductores establece estándar abierto de empaquetado', '#noticias', false),
  ('trend-5', '05', 'Cultura', 'Hace 2h', 'La Bienal de Arquitectura de Venecia anuncia su eje curatorial', '#noticias', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO c5_programs (id, title, host, schedule, description, image, active) VALUES
  ('prog-1', 'Canal 5 Noticias · Edición Central', 'Equipo de Prensa Canal 5', 'Lunes a Viernes · 20:00 hrs', 'El resumen informativo más completo de Puerto Montt y la Región de Los Lagos, con despachos en vivo y entrevistas.', 'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1200&q=80', true),
  ('prog-2', 'Buenos Días Puerto Montt', 'Conducción Matinal', 'Lunes a Viernes · 08:30 hrs', 'Actualidad local, estado de rutas, conversación ciudadana y música para comenzar la jornada en el sur.', 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=1200&q=80', true),
  ('prog-3', 'Mesa Regional en Vivo', 'Panel de Análisis', 'Miércoles · 21:30 hrs', 'Debate profundo sobre desarrollo regional, economía marítima, infraestructura y cultura del sur de Chile.', 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO c5_config (key, value) VALUES
  ('live_broadcast', '{"channelTag":"Canal 05","statusLabel":"En Vivo","viewers":"14.8k viendo","quality":"HD · En Directo","hlsUrl":"https://5ff3d9babae13.streamlock.net:443/aufymdjpjf/aufymdjpjf/playlist.m3u8","eyebrow":"Señal en Vivo","updatedAt":"Transmisión continua 24/7","headline":"Canal 5 En Vivo: Información, Actualidad y Análisis en Directo","deck":"Sigue nuestra programación en tiempo real con cobertura nacional e internacional, entrevistas y boletines informativos al instante.","isLive":true}'::jsonb),
  ('settings', '{"siteName":"CANAL 5","tagline":"Noticias en Vivo y Análisis","footerDescription":"Periodismo independiente, transmisiones en vivo y análisis verificado desde nuestras corresponsalías.","copyright":"© 2026 Canal 5 Noticias. Todos los derechos reservados.","phone":"+56 65 200 0000","address":"Puerto Montt, Región de Los Lagos, Chile","schedule":"Lunes a Viernes · 08:30 a 20:00 hrs","mapEmbedUrl":"https://www.openstreetmap.org/export/embed.html?bbox=-72.975%2C-41.488%2C-72.905%2C-41.448&layer=mapnik&marker=-41.4689%2C-72.9411"}'::jsonb),
  ('about', '{"headline":"Nuestra Historia en Puerto Montt","subtitle":"Más de una década informando, acompañando y conectando a la Región de Los Lagos.","foundedYear":"Canal 5 · Puerto Montt","history":"Canal 5 nace en Puerto Montt con la vocación de dar voz a las comunidades del sur de Chile, cubriendo el acontecer local, regional y nacional con cercanía y rigor periodístico.\n\nA lo largo de nuestra trayectoria hemos evolucionado desde la televisión abierta regional hacia una señal multiplataforma en vivo, integrando transmisión digital, entrevistas en estudio y cobertura informativa en terreno.","mission":"Informar con veracidad, independencia y cercanía a los vecinos de Puerto Montt y la Región de Los Lagos, fortaleciendo la identidad cultural y el debate ciudadano.","vision":"Consolidarnos como el medio audiovisual y digital de referencia en el sur de Chile, combinando periodismo de calidad con tecnología de transmisión abierta.","image":"https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=1400&q=80"}'::jsonb)
ON CONFLICT (key) DO NOTHING;
