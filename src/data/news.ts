export interface NavItem {
  label: string;
  href: string;
  active?: boolean;
}

export interface TrendingItem {
  id: string;
  rank: string;
  category: string;
  timeAgo: string;
  title: string;
  href: string;
  highlight?: boolean;
}

export type ArticleCategory = string;

export interface Article {
  id: string;
  slug: string;
  category: ArticleCategory;
  categoryLabel: string;
  title: string;
  summary: string;
  author: string;
  readTime: string;
  image: string;
  imageAlt: string;
  youtubeUrl?: string;
  gallery?: string[];
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'En Vivo', href: '/#en-vivo', active: true },
  { label: 'Programas', href: '/programas' },
  { label: 'Entrevistas', href: '/entrevistas' },
  { label: 'Mundo', href: '/#noticias' },
  { label: 'Economía', href: '/#noticias' },
  { label: 'Política', href: '/#noticias' },
  { label: 'Tecnología', href: '/#noticias' },
  { label: 'Cultura', href: '/#noticias' },
];

export const LIVE_BROADCAST = {
  channelTag: 'Canal 05',
  statusLabel: 'En Vivo',
  viewers: '14.8k viendo',
  quality: 'HD · En Directo',
  hlsUrl: 'https://5ff3d9babae13.streamlock.net:443/aufymdjpjf/aufymdjpjf/playlist.m3u8',
  eyebrow: 'Señal en Vivo',
  updatedAt: 'Transmisión continua 24/7',
  headline: 'Canal 5 En Vivo: Información, Actualidad y Análisis en Directo',
  deck: 'Sigue nuestra programación en tiempo real con cobertura nacional e internacional, entrevistas y boletines informativos al instante.',
};

export const TRENDING_TOPICS: TrendingItem[] = [
  {
    id: 'trend-1',
    rank: '01',
    category: 'Economía',
    timeAgo: 'Hace 12m',
    title: 'Los bonos europeos se estabilizan antes de la decisión de tasas en Fráncfort',
    href: '#noticias',
    highlight: true,
  },
  {
    id: 'trend-2',
    rank: '02',
    category: 'Política',
    timeAgo: 'Hace 28m',
    title: 'Corredores comerciales marítimos adoptan nuevo protocolo aduanero digital',
    href: '#noticias',
  },
  {
    id: 'trend-3',
    rank: '03',
    category: 'Energía',
    timeAgo: 'Hace 45m',
    title: 'Interconectores nórdicos registran transferencia eléctrica transfronteriza récord',
    href: '#noticias',
  },
  {
    id: 'trend-4',
    rank: '04',
    category: 'Tecnología',
    timeAgo: 'Hace 1h',
    title: 'Consorcio de semiconductores establece estándar abierto de empaquetado',
    href: '#noticias',
  },
  {
    id: 'trend-5',
    rank: '05',
    category: 'Cultura',
    timeAgo: 'Hace 2h',
    title: 'La Bienal de Arquitectura de Venecia anuncia su eje curatorial',
    href: '#noticias',
  },
];

export const FILTER_CATEGORIES: { id: 'all' | ArticleCategory; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'mundo', label: 'Mundo' },
  { id: 'economia', label: 'Economía' },
  { id: 'tecnologia', label: 'Tecnología' },
  { id: 'cultura', label: 'Cultura' },
];

export const ARTICLES: Article[] = [
  {
    id: 'article-climate',
    slug: 'interconectores-mar-del-norte',
    category: 'mundo',
    categoryLabel: 'Clima y Energía',
    title: 'Interconectores del Mar del Norte alcanzan capacidad histórica',
    summary:
      'Nuevos cables submarinos transfronterizos enlazan parques eólicos marinos directamente con corredores industriales continentales.',
    author: 'Elena Rostova',
    readTime: '4 min lectura',
    image:
      'https://images.unsplash.com/photo-1532601224476-15c79f2f7a51?auto=format&fit=crop&w=1200&q=80',
    imageAlt: 'Aerogeneradores marinos en aguas calmas del Mar del Norte al amanecer',
  },
  {
    id: 'article-culture',
    slug: 'museos-civicos-restauracion',
    category: 'cultura',
    categoryLabel: 'Cultura',
    title: 'Museos cívicos reabren con restauraciones arquitectónicas minimalistas',
    summary:
      'Galerías diseñadas para priorizar la luz natural reemplazan la iluminación artificial focalizada en tres capitales europeas.',
    author: 'Marcus Vance',
    readTime: '6 min lectura',
    image:
      'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=1200&q=80',
    imageAlt: 'Patio minimalista de travertino y vidrio en un museo cívico con luz de mañana',
  },
  {
    id: 'article-tech',
    slug: 'litografia-optica-energia',
    category: 'tecnologia',
    categoryLabel: 'Tecnología',
    title: 'Avance en litografía óptica reduce el consumo energético en obleas',
    summary:
      'Investigadores demuestran una alineación de espejos de nueva generación que recorta en un veinte por ciento la demanda eléctrica.',
    author: 'Kenji Takahashi',
    readTime: '5 min lectura',
    image:
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    imageAlt: 'Equipo de inspección óptica de precisión dentro de una sala limpia de semiconductores',
  },
  {
    id: 'article-rail',
    slug: 'tren-alta-velocidad-norte',
    category: 'mundo',
    categoryLabel: 'Infraestructura',
    title: 'El tren regional de alta velocidad amplía rutas en corredores del norte',
    summary:
      'Líneas expresas electrificadas reducen los tiempos de traslado interurbano en cuarenta minutos antes del horario de invierno.',
    author: 'Soren Lindqvist',
    readTime: '3 min lectura',
    image:
      'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&q=80',
    imageAlt: 'Tren de cercanías de alta velocidad llegando a una terminal de acero y vidrio',
  },
  {
    id: 'article-economy',
    slug: 'bancos-centrales-liquidez',
    category: 'economia',
    categoryLabel: 'Economía',
    title: 'Bancos centrales señalan enfoque gradual para reservas de liquidez',
    summary:
      'Las minutas de política monetaria apuntan a coeficientes de reserva estables mientras las expectativas de inflación se anclan.',
    author: 'Claire Moreau',
    readTime: '5 min lectura',
    image:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
    imageAlt: 'Fachada histórica de piedra caliza del distrito financiero bajo luz matinal',
  },
  {
    id: 'article-science',
    slug: 'buques-autonomos-atlantico',
    category: 'tecnologia',
    categoryLabel: 'Ciencia',
    title: 'Embarcaciones autónomas mapean corrientes térmicas del Atlántico',
    summary:
      'Drones marinos asistidos por energía solar completan un transecto de seis meses entregando telemetría de salinidad en alta resolución.',
    author: 'David Okafor',
    readTime: '7 min lectura',
    image:
      'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1200&q=80',
    imageAlt: 'Buque de investigación oceanográfica navegando en aguas tranquilas del Atlántico Norte',
  },
];
