import { AppView, UserPlan, UserRole } from '../types';

export type TourPlanContext = 'guest' | 'freemium' | 'premium';

export type TourRoleContext =
  | 'guest'
  | 'freemium'
  | 'premium'
  | 'verificador'
  | 'distribuidor'
  | 'afiliado'
  | 'admin';

export type TourId =
  | 'filtros'
  | 'anuncio'
  | 'agenda'
  | 'tienda'
  | 'carrito'
  | 'pago'
  | 'cuenta'
  | 'verificador'
  | 'crm';

export interface TourPrices {
  singleListing: number;
  access1d: number;
  access7d: number;
  access15d: number;
  access30d: number;
  access60d: number;
  visitConcierge: number;
  visitPerAppointment: number;
}

export const DEFAULT_TOUR_PRICES: TourPrices = {
  singleListing: 0.99,
  access1d: 3,
  access7d: 5,
  access15d: 7,
  access30d: 9,
  access60d: 10,
  visitConcierge: 95,
  visitPerAppointment: 10,
};

export function formatTourPrice(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (Math.abs(safe - Math.round(safe)) < 0.001) {
    return `${Math.round(safe)} €`;
  }
  return `${safe.toFixed(2).replace('.', ',')} €`;
}

export type TourActionSignalKey =
  | 'operation'
  | 'propertyType'
  | 'province'
  | 'city'
  | 'neighborhood'
  | 'price'
  | 'date'
  | 'hideStatus'
  | 'verification'
  | 'directSearch'
  | 'apply';

export interface TourFilterSignals {
  operation: string;
  propertyType: string;
  province: string;
  city: string;
  neighborhood: string;
  price: string;
  date: string;
  hideStatus: string;
  verification: string;
  directSearch: string;
  apply: string;
  counts?: {
    operation: number;
    propertyType: number;
    province: number;
    city: number;
    neighborhood: number;
  };
}

export interface TourDefinition {
  id: TourId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface GuidedTourStep {
  id: string;
  tourId: TourId;
  badge: string;
  title: string;
  summary: string;
  howTo: string;
  bullets: string[];
  targetSelector?: string;
  ensureView?: AppView;
  openMobileFilters?: boolean;
  ensureDesktopFiltersOpen?: boolean;
  ensureCartOpen?: boolean;
  scrollAlign?: 'start' | 'center' | 'end';
  preferPlacement?: 'right' | 'left' | 'bottom-bar' | 'left-gutter';
  actionLabel?: string;
  actionView?: AppView;
  signalKey?: TourActionSignalKey;
  autoAdvanceMode?: 'on-change' | 'multi-prompt' | 'on-click';
  advanceHint?: string;
  autoPlayMs?: number;
}

export interface SavedTourState {
  tourId?: TourId;
  stepIndex: number;
  minimized: boolean;
}

/** Standard ordered walkthrough for client accounts (Freemium / Guest / Premium). */
export const FULL_TOUR_ORDER: readonly TourId[] = [
  'filtros',
  'anuncio',
  'agenda',
  'tienda',
  'carrito',
  'pago',
  'cuenta',
];

export const TOUR_ROLE_LABELS: Record<TourRoleContext, string> = {
  guest: 'Vista previa',
  freemium: 'Freemium',
  premium: 'Premium',
  verificador: 'Verificador',
  distribuidor: 'Distribuidor',
  afiliado: 'Afiliado',
  admin: 'Admin',
};

export function resolveTourRole(input: {
  isAuthenticated?: boolean;
  isEffectiveAdmin?: boolean;
  role?: UserRole | null;
  plan?: UserPlan | TourPlanContext;
  isFreemiumRestricted?: boolean;
}): TourRoleContext {
  if (!input.isAuthenticated) return 'guest';
  if (input.isEffectiveAdmin) return 'admin';
  if (input.role === 'verificador') return 'verificador';
  if (input.role === 'distribuidor') return 'distribuidor';
  if (input.role === 'afiliado') return 'afiliado';
  if (input.isFreemiumRestricted || input.plan === 'freemium') return 'freemium';
  return 'premium';
}

export function getFullTourOrderForRole(role: TourRoleContext): readonly TourId[] {
  switch (role) {
    case 'admin':
      return [
        'filtros',
        'anuncio',
        'agenda',
        'tienda',
        'carrito',
        'pago',
        'cuenta',
        'verificador',
        'crm',
      ];
    case 'verificador':
      return ['filtros', 'anuncio', 'verificador', 'agenda', 'cuenta'];
    case 'distribuidor':
    case 'afiliado':
      return ['filtros', 'anuncio', 'agenda', 'crm', 'cuenta'];
    case 'guest':
    case 'freemium':
    case 'premium':
    default:
      return FULL_TOUR_ORDER;
  }
}

const BASE_TOUR_DEFINITIONS: Record<TourId, TourDefinition> = {
  filtros: {
    id: 'filtros',
    label: 'Filtros',
    shortLabel: 'Filtros',
    description: 'Paso a paso desde Tipo de operación hasta Aplicar, Ocultar y Limpiar.',
  },
  anuncio: {
    id: 'anuncio',
    label: 'Panel Anuncios',
    shortLabel: 'Anuncios',
    description: 'Referencia, descripción, fotos reales, informe, contacto, estados y agendar.',
  },
  agenda: {
    id: 'agenda',
    label: 'Agenda de visitas',
    shortLabel: 'Agenda',
    description: 'Calendario mensual, nuevas visitas y avisos de horario.',
  },
  tienda: {
    id: 'tienda',
    label: 'Tienda',
    shortLabel: 'Tienda',
    description: 'Contacto suelto y pases de pago único sin renovaciones.',
  },
  carrito: {
    id: 'carrito',
    label: 'Carrito',
    shortLabel: 'Carrito',
    description: 'Artículos, cantidades, desglose de IVA y paso a pago.',
  },
  pago: {
    id: 'pago',
    label: 'Pago y tarjeta',
    shortLabel: 'Pago',
    description: 'Cómo pagar con tarjeta, PayPal o Bizum y completar la factura.',
  },
  cuenta: {
    id: 'cuenta',
    label: 'Mi cuenta',
    shortLabel: 'Mi cuenta',
    description: 'Perfil, facturas, listas privadas de seguimiento y contacto.',
  },
  verificador: {
    id: 'verificador',
    label: 'Panel Verificador',
    shortLabel: 'Verificador',
    description: 'Auditoría de anuncios, capturas de prueba y observaciones.',
  },
  crm: {
    id: 'crm',
    label: 'CRM',
    shortLabel: 'CRM',
    description: 'Gestión de red comercial, usuarios, verificadores y ajustes.',
  },
};

export const TOUR_CATALOG: readonly TourDefinition[] = FULL_TOUR_ORDER.map(
  (id) => BASE_TOUR_DEFINITIONS[id]
);

export function getTourCatalogForRole(role: TourRoleContext): TourDefinition[] {
  const isPartner =
    role === 'verificador' || role === 'distribuidor' || role === 'afiliado';
  return getFullTourOrderForRole(role).map((id) => {
    const def = BASE_TOUR_DEFINITIONS[id];
    if (id === 'cuenta' && isPartner) {
      return {
        ...def,
        description: 'Perfil, cobros y comisiones, listas privadas y contacto.',
      };
    }
    if (id === 'crm' && role === 'admin') {
      return {
        ...def,
        shortLabel: 'CRM Admin',
        description: 'Jerarquía, verificadores, usuarios y control de Créditos.',
      };
    }
    return def;
  });
}

export function resolveContextualTourId(
  view: AppView,
  opts?: { cartDrawerOpen?: boolean; checkoutModalOpen?: boolean }
): TourId {
  if (opts?.checkoutModalOpen) return 'pago';
  if (opts?.cartDrawerOpen) return 'carrito';
  switch (view) {
    case 'tienda':
      return 'tienda';
    case 'visitas':
      return 'agenda';
    case 'verificador':
      return 'verificador';
    case 'crm':
      return 'crm';
    case 'perfil':
    case 'facturas':
    case 'favoritos':
    case 'contactados':
    case 'no-contesta':
    case 'descartados':
    case 'no-disponibles':
    case 'me-rechaza':
    case 'alquilados':
    case 'contactar':
      return 'cuenta';
    case 'buscar':
    default:
      return 'filtros';
  }
}

export function getTourStorageKey(userId?: string | null): string {
  const clean = (userId || '').trim() || 'guest';
  return `rastreapisos_tour_seen_v2:${clean}`;
}

export function getTourStateStorageKey(userId?: string | null): string {
  const clean = (userId || '').trim() || 'guest';
  return `rastreapisos_tour_state_v1:${clean}`;
}

export function hasSeenTour(userId?: string | null): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    return window.localStorage.getItem(getTourStorageKey(userId)) === '1';
  } catch {
    return true;
  }
}

export function markTourSeen(userId?: string | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(getTourStorageKey(userId), '1');
  } catch {
    // ignore storage errors
  }
}

const VALID_TOUR_IDS = new Set<string>([
  'filtros',
  'anuncio',
  'agenda',
  'tienda',
  'carrito',
  'pago',
  'cuenta',
  'verificador',
  'crm',
]);

export function parseSavedTourState(raw: string | null): SavedTourState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SavedTourState>;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof parsed.stepIndex !== 'number' ||
      !Number.isFinite(parsed.stepIndex) ||
      typeof parsed.minimized !== 'boolean'
    ) {
      return null;
    }
    return {
      tourId:
        typeof parsed.tourId === 'string' && VALID_TOUR_IDS.has(parsed.tourId)
          ? (parsed.tourId as TourId)
          : undefined,
      stepIndex: Math.max(0, Math.floor(parsed.stepIndex)),
      minimized: parsed.minimized,
    };
  } catch {
    return null;
  }
}

export function loadSavedTourState(
  userId?: string | null
): SavedTourState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return parseSavedTourState(
      window.localStorage.getItem(getTourStateStorageKey(userId))
    );
  } catch {
    return null;
  }
}

export function saveTourState(
  userId: string | null | undefined,
  state: SavedTourState
): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      getTourStateStorageKey(userId),
      JSON.stringify({
        tourId: state.tourId,
        stepIndex: Math.max(0, Math.floor(state.stepIndex)),
        minimized: Boolean(state.minimized),
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function clearSavedTourState(userId?: string | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(getTourStateStorageKey(userId));
  } catch {
    // ignore storage errors
  }
}

export type TourStripeMode = 'live' | 'test' | 'unconfigured';

export interface TourOptions {
  plan: TourPlanContext;
  role?: TourRoleContext;
  canAccessVerifier?: boolean;
  canAccessCrm?: boolean;
  unlockCredits?: number;
  creditsEnabled?: boolean;
  isAuthenticated?: boolean;
  freeWelcomeAvailable?: boolean;
  stripeMode?: TourStripeMode;
  prices?: Partial<TourPrices>;
}

export type TourPlaybackSpeed = 'slow' | 'normal' | 'fast';

export interface TourSpeedOption {
  id: TourPlaybackSpeed;
  label: string;
  title: string;
  factor: number;
}

export const TOUR_SPEED_OPTIONS: readonly TourSpeedOption[] = [
  { id: 'slow', label: '0.6×', title: 'Lento (ideal para explicar)', factor: 1.65 },
  { id: 'normal', label: '1×', title: 'Velocidad normal', factor: 1 },
  { id: 'fast', label: '1.6×', title: 'Rápido', factor: 0.625 },
];

export function computeStepDurationMs(
  baseMs: number,
  speed: TourPlaybackSpeed
): number {
  const safeBase = Number.isFinite(baseMs) && baseMs > 0 ? baseMs : 3800;
  const clamped = Math.min(12000, Math.max(1200, safeBase));
  const opt =
    TOUR_SPEED_OPTIONS.find((item) => item.id === speed) ??
    TOUR_SPEED_OPTIONS[1];
  return Math.round(clamped * opt.factor);
}

export function extractTourFilterId(selector?: string): string | null {
  if (!selector) return null;
  const match = selector.match(/\[data-tour="(filter-[a-z-]+)"\]/);
  return match ? match[1] : null;
}

function effectiveRoleFromOpts(opts: TourOptions): TourRoleContext {
  if (opts.role) return opts.role;
  if (opts.plan === 'guest') return 'guest';
  if (opts.plan === 'freemium') return 'freemium';
  return 'premium';
}

function renumberBadges(steps: GuidedTourStep[], sectionLabel: string): GuidedTourStep[] {
  const total = steps.length;
  return steps.map((step, idx) => ({
    ...step,
    badge: `${sectionLabel} · ${idx + 1}/${total}`,
  }));
}

export function getGuidedTourStepsForId(
  tourId: TourId,
  opts: TourOptions
): GuidedTourStep[] {
  const role = effectiveRoleFromOpts(opts);
  const showCredits = opts.creditsEnabled === true;
  const credits = Math.max(0, Math.floor(opts.unlockCredits || 0));
  const prices: TourPrices = { ...DEFAULT_TOUR_PRICES, ...(opts.prices || {}) };
  const pSingle = formatTourPrice(prices.singleListing);
  const p1d = formatTourPrice(prices.access1d);
  const p7d = formatTourPrice(prices.access7d);
  const p15d = formatTourPrice(prices.access15d);
  const p30d = formatTourPrice(prices.access30d);
  const p60d = formatTourPrice(prices.access60d);
  const pConcierge = formatTourPrice(prices.visitConcierge);
  const pPerAppointment = formatTourPrice(prices.visitPerAppointment);

  const isLockedBuyer = role === 'guest' || role === 'freemium';
  const isPartner =
    role === 'verificador' || role === 'distribuidor' || role === 'afiliado';
  const hasFullReportAccess =
    role === 'premium' || role === 'admin' || role === 'verificador';

  switch (tourId) {
    case 'filtros':
      return renumberBadges(
        [
          {
            id: 'filtros-operacion',
            tourId: 'filtros',
            badge: '',
            title: 'Tipo de operación',
            summary:
              'Empieza aquí eligiendo si buscas alquiler de vivienda, habitación u otra operación.',
            howTo: 'Abre el desplegable, marca una o varias opciones y sigue.',
            bullets: [
              'Puedes combinar varias operaciones a la vez.',
              'El contador entre paréntesis indica cuántos anuncios hay.',
            ],
            targetSelector: '[data-tour="filter-operation"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'operation',
            autoAdvanceMode: 'multi-prompt',
            advanceHint: 'Elige una o varias operaciones y pulsa «Siguiente».',
            autoPlayMs: 3600,
          },
          {
            id: 'filtros-tipo-inmueble',
            tourId: 'filtros',
            badge: '',
            title: 'Tipo de inmueble',
            summary:
              'Elige uno o varios tipos: Habitación, Piso, Estudio, Apartamento, Ático...',
            howTo: 'Abre el desplegable y marca todos los que te encajen.',
            bullets: [
              'Puedes marcar varios tipos a la vez.',
              'Cada opción muestra el número exacto de anuncios.',
            ],
            targetSelector: '[data-tour="filter-property-type"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'propertyType',
            autoAdvanceMode: 'multi-prompt',
            advanceHint: 'Marca uno o varios inmuebles y continúa.',
            autoPlayMs: 3600,
          },
          {
            id: 'filtros-provincia',
            tourId: 'filtros',
            badge: '',
            title: 'Elige tu Provincia',
            summary:
              'Selecciona la provincia donde buscas. Al elegirla pasamos automáticamente a Localidad.',
            howTo: 'Abre «Provincia» y marca la tuya.',
            bullets: [
              'Puedes escribir en el buscador interno para encontrarla rápido.',
              'Al seleccionarla, el recorrido avanza solo al siguiente paso.',
            ],
            targetSelector: '[data-tour="filter-province"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'province',
            autoAdvanceMode: 'on-change',
            advanceHint: 'Al elegir una provincia avanzamos solos a Localidad.',
            autoPlayMs: 3600,
          },
          {
            id: 'filtros-localidad',
            tourId: 'filtros',
            badge: '',
            title: 'Elige una o varias Localidades',
            summary:
              'Marca una ciudad o combina varias localidades cercanas para no perder oportunidades.',
            howTo: 'Abre «Localidad», marca una o varias y pulsa «Siguiente».',
            bullets: [
              'El listado se actualiza según la provincia elegida.',
              'Marca tantas localidades como quieras antes de avanzar.',
            ],
            targetSelector: '[data-tour="filter-city"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'city',
            autoAdvanceMode: 'multi-prompt',
            advanceHint: 'Marca una o varias localidades y pulsa «Siguiente».',
            autoPlayMs: 3800,
          },
          {
            id: 'filtros-barrio',
            tourId: 'filtros',
            badge: '',
            title: 'Afina por Barrio / zona',
            summary:
              'Si ya sabes dónde quieres vivir, elige uno o varios barrios concretos.',
            howTo: 'Déjalo vacío para ver toda la ciudad o marca tus zonas favoritas.',
            bullets: [
              'Ideal para buscar cerca del trabajo o la universidad.',
              'También puedes combinar varios barrios.',
            ],
            targetSelector: '[data-tour="filter-neighborhood"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'neighborhood',
            autoAdvanceMode: 'multi-prompt',
            advanceHint: 'Opcional: elige barrios o pulsa «Siguiente».',
            autoPlayMs: 3500,
          },
          {
            id: 'filtros-precio',
            tourId: 'filtros',
            badge: '',
            title: 'Rango de Precio',
            summary:
              'Define tu mínimo y máximo mensual. Luego verás cada precio en verde (barato), azul (media) o naranja (alto).',
            howTo: 'Despliega «Precio» y elige Mín y/o Máx.',
            bullets: [
              'No pierdes tiempo mirando pisos fuera de presupuesto.',
              'La media del listado se calcula según tus filtros.',
            ],
            targetSelector: '[data-tour="filter-price"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'price',
            autoAdvanceMode: 'on-change',
            advanceHint: 'Al cambiar el precio avanzamos al siguiente filtro.',
            autoPlayMs: 3500,
          },
          {
            id: 'filtros-fecha',
            tourId: 'filtros',
            badge: '',
            title: 'Fecha de publicación',
            summary:
              'Prioriza los anuncios más recientes eligiendo una fecha desde o hasta.',
            howTo: 'Despliega «Fecha de publicación» y selecciona el rango.',
            bullets: [
              'Llamar primero a los anuncios nuevos multiplica tus posibilidades.',
              'Puedes limpiar cada fecha con la X.',
            ],
            targetSelector: '[data-tour="filter-date"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'date',
            autoAdvanceMode: 'on-change',
            advanceHint: 'Elige una fecha o pulsa «Siguiente».',
            autoPlayMs: 3400,
          },
          {
            id: 'filtros-estado',
            tourId: 'filtros',
            badge: '',
            title: 'Ocultar por estado y Solo favoritos',
            summary:
              'Oculta los que ya contactaste, descartaste o no contestan para ver solo anuncios nuevos.',
            howTo: 'Marca las casillas que quieras limpiar del listado.',
            bullets: [
              '«SOLO FAVORITOS» muestra únicamente los guardados con corazón.',
              'Los alquilados siempre se ocultan automáticamente.',
            ],
            targetSelector: '[data-tour="filters-hide-status"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'hideStatus',
            autoAdvanceMode: 'multi-prompt',
            advanceHint: 'Marca tus opciones o pulsa «Siguiente».',
            autoPlayMs: 3600,
          },
          {
            id: 'filtros-verificacion',
            tourId: 'filtros',
            badge: '',
            title: 'Verificación y contacto',
            summary:
              'Filtra anuncios ya verificados, los contactables por WhatsApp y donde el propietario sí responde.',
            howTo: 'Combina estas casillas para ir directo a los anuncios más fiables.',
            bullets: [
              'ANUNCIO VERIFICADO: revisado por el equipo.',
              'CONTACTABLE POR WHATSAPP: listos para chatear.',
              'EL PROPIETARIO RESPONDE: dueños activos.',
            ],
            targetSelector: '[data-tour="filters-verification"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'verification',
            autoAdvanceMode: 'multi-prompt',
            advanceHint: 'Marca cualquiera o continúa al siguiente paso.',
            autoPlayMs: 3800,
          },
          {
            id: 'filtros-busqueda-directa',
            tourId: 'filtros',
            badge: '',
            title: 'Búsqueda directa por teléfono o referencia',
            summary:
              'Si buscas un piso concreto, introduce el teléfono del dueño o la referencia RP y omite el resto de filtros.',
            howTo: 'Escribe el número o la referencia y pulsa Enter o «Aplicar».',
            bullets: [
              'Funciona con el teléfono completo o parte de él.',
              'También acepta referencias como RP-0012.',
            ],
            targetSelector: '[data-tour="filters-direct-search"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'right',
            signalKey: 'directSearch',
            autoAdvanceMode: 'multi-prompt',
            advanceHint: 'Puedes probarlo o ir a los botones finales.',
            autoPlayMs: 3500,
          },
          {
            id: 'filtros-botones-finales',
            tourId: 'filtros',
            badge: '',
            title: 'Aplicar, Ocultar y Limpiar',
            summary:
              'Aquí terminan los filtros: pulsa «Aplicar» para actualizar los anuncios, «Ocultar» para ganar pantalla o «Limpiar» para empezar de cero.',
            howTo: 'Pulsa «Aplicar» (o «Siguiente») y entramos al Panel Anuncios.',
            bullets: [
              'Aplicar (rojo): ejecuta tu búsqueda y muestra el total.',
              'Ocultar (azul): pliega el panel de filtros.',
              'Limpiar (blanco): borra todos los filtros activos.',
            ],
            targetSelector: '[data-tour="filters-action-bar"]',
            ensureView: 'buscar',
            ensureDesktopFiltersOpen: true,
            openMobileFilters: true,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'right',
            signalKey: 'apply',
            autoAdvanceMode: 'on-change',
            advanceHint: 'Pulsa «Aplicar» para pasar al Panel Anuncios.',
            autoPlayMs: 4200,
          },
        ],
        'Filtros'
      );

    case 'anuncio': {
      const steps: GuidedTourStep[] = [
        {
          id: 'anuncio-tarjeta',
          tourId: 'anuncio',
          badge: '',
          title: 'Así ves cada anuncio',
          summary:
            'Arriba ves el tipo, título, precio coloreado según la media, barrio, metros y detalles clave.',
          howTo: 'Verde es barato, azul en la media y naranja por encima de la media.',
          bullets: [
            'El icono de corazón guarda el anuncio en tus Favoritos.',
            'Solo ves anuncios de particulares.',
          ],
          targetSelector: '[data-tour="listing-card"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'start',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3800,
        },
        {
          id: 'anuncio-referencia',
          tourId: 'anuncio',
          badge: '',
          title: 'Referencia RastreaPisos',
          summary:
            'Cada anuncio tiene un código único (ej.: RP-0610) para localizarlo en segundos desde Filtros o al hablar con soporte.',
          howTo: 'Anótalo o pégalo en «Referencia RastreaPisos» para ir directo.',
          bullets: [
            'Te permite identificar un piso aunque cambie de posición.',
            'Se guarda también en tu agenda de visitas y pedidos.',
          ],
          targetSelector: '[data-tour="listing-reference"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3400,
        },
        {
          id: 'anuncio-descripcion',
          tourId: 'anuncio',
          badge: '',
          title: 'Botón Ver Descripción',
          summary:
            'Abre el texto completo del anuncio con condiciones, estancia y observaciones del propietario o verificador.',
          howTo: 'Pulsa «Ver Descripción» antes de llamar para ir preparado.',
          bullets: [
            'Comprueba fianza, gastos incluidos y requisitos.',
            'Si está verificado, verás las notas de nuestro equipo.',
          ],
          targetSelector: '[data-tour="listing-description-btn"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3500,
        },
        {
          id: 'anuncio-fotos',
          tourId: 'anuncio',
          badge: '',
          title: 'Ilustración y fotos reales',
          summary:
            'La imagen es una ilustración orientativa. Pulsa el botón inferior para abrir las fotos reales publicadas por el propietario.',
          howTo: 'Toca «VER FOTOS REALES DEL ANUNCIO ORIGINAL».',
          bullets: [
            'Te lleva directo al anuncio original.',
            'Así compruebas al instante si sigue disponible.',
          ],
          targetSelector: '[data-tour="listing-photo-btn"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'left-gutter',
          autoPlayMs: 3500,
        },
        {
          id: 'anuncio-informe',
          tourId: 'anuncio',
          badge: '',
          title: hasFullReportAccess
            ? 'Ver informe de verificación'
            : 'Informe de verificación (Premium)',
          summary: hasFullReportAccess
            ? 'En anuncios verificados puedes abrir el informe completo con capturas del anuncio, WhatsApp y fecha de comprobación.'
            : `En anuncios verificados verás el sello verde. Para abrir las capturas e informe completo, desbloquea ese contacto (${pSingle}) o activa un pase desde ${p1d}.`,
          howTo: hasFullReportAccess
            ? 'Pulsa «Ver informe» cuando aparezca en la tarjeta.'
            : 'Solo en anuncios ya revisados por nuestro equipo de verificadores.',
          bullets: [
            'Confirma fecha, hora y si el propietario responde.',
            hasFullReportAccess
              ? 'Puedes revisar las pruebas antes de llamar o agendar.'
              : 'Con un pase activo ves todos los informes sin límite.',
          ],
          targetSelector: '[data-tour="listing-report-btn"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3700,
        },
        {
          id: 'anuncio-propietario',
          tourId: 'anuncio',
          badge: '',
          title: 'Propietario/a y teléfono',
          summary:
            'Aquí ves el nombre del propietario, si repite anuncios con el mismo número y el teléfono para llamar.',
          howTo: hasFullReportAccess
            ? 'Tu rol/plan permite ver el teléfono completo al instante.'
            : role === 'freemium'
            ? `En Freemium el teléfono aparece protegido hasta desbloquearlo (${pSingle}) o activar un pase (${p1d}, ${p7d}...).`
            : 'En la vista previa compruebas que son particulares reales antes de activar tu cuenta.',
          bullets: [
            'Toca el teléfono para iniciar la llamada directa.',
            'Detectamos automáticamente si un dueño repite anuncios.',
          ],
          targetSelector: '[data-tour="listing-owner"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3700,
        },
        {
          id: 'anuncio-acciones',
          tourId: 'anuncio',
          badge: '',
          title: 'Botones CONTACTAR y CHATEAR',
          summary: showCredits
            ? `Abre el anuncio o WhatsApp directo con un mensaje listo. Saldo actual: ${credits} ${credits === 1 ? 'crédito' : 'créditos'}.`
            : 'Abre el anuncio original para contactar o lanza WhatsApp directo con un mensaje ya preparado.',
          howTo: 'Usa «CHATEAR» para enviar tu presentación al dueño en segundos.',
          bullets: [
            'Los mensajes enviados quedan registrados a la derecha de la tarjeta.',
            showCredits
              ? 'Si tienes créditos, puedes desbloquear anuncios sueltos aquí.'
              : `Cada contacto suelto cuesta ${pSingle} o puedes elegir un pase de días.`,
          ],
          targetSelector: '[data-tour="listing-actions"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3800,
        },
        {
          id: 'anuncio-estados',
          tourId: 'anuncio',
          badge: '',
          title: 'Casillas de seguimiento',
          summary:
            'Marca en qué punto está cada anuncio: contactado, no contesta, descartar, no disponible, me rechaza o alquilado.',
          howTo: 'Al marcarlo se guarda en tu lista privada de Mi cuenta.',
          bullets: [
            'Así nunca vuelves a llamar dos veces al mismo piso.',
            'Luego puedes ocultar esos estados desde Filtros.',
          ],
          targetSelector: '[data-tour="listing-status-checks"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3700,
        },
        {
          id: 'anuncio-agendar',
          tourId: 'anuncio',
          badge: '',
          title: 'Botón Agendar visita → Agenda',
          summary:
            'Cuando cierres una cita con el propietario, pulsa «Agendar visita» para guardarla en tu calendario y no olvidarla.',
          howTo: 'Añade fecha, hora y notas; todo se sincroniza con Mi agenda.',
          bullets: [
            'Evitas solapar dos visitas a la misma hora.',
            'Puedes cambiar el estado a confirmada o realizada.',
          ],
          targetSelector: '[data-tour="listing-schedule-btn"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 3900,
        },
      ];

      if (isLockedBuyer || role === 'admin') {
        const showFreeGift = role === 'freemium' && opts.freeWelcomeAvailable === true;
        steps.push({
          id: 'anuncio-desbloqueo',
          tourId: 'anuncio',
          badge: '',
          title:
            role === 'admin'
              ? 'Barra de compra (vista cliente)'
              : showFreeGift
              ? `1er contacto GRATIS · luego ${pSingle} o pase`
              : `Desbloquea por ${pSingle} o activa un pase`,
          summary: showFreeGift
            ? `¡Te regalamos tu primer contacto GRATIS! Pulsa «Desbloquear mi 1er contacto GRATIS» para comprobar un teléfono real. Después podrás abrir otros por ${pSingle} o activar un pase.`
            : `Si un piso te encaja, pulsa «Este contacto · ${pSingle}» para abrir solo ese propietario, o despliega «Ver ofertas» para acceso total sin renovaciones.`,
          howTo: `Pases disponibles: 1 día (${p1d}), 7 días (${p7d}), 15 días (${p15d}), 30 días (${p30d}) y 60 días (${p60d}).`,
          bullets: [
            showFreeGift
              ? 'Tu contacto de bienvenida se guarda para siempre en tu cuenta.'
              : 'Pago único con factura automática e IVA incluido.',
            'Sin suscripciones ni cobros sorpresa al terminar.',
          ],
          targetSelector: '[data-tour="listing-buy-bar"]',
          ensureView: 'buscar',
          openMobileFilters: false,
          ensureCartOpen: false,
          scrollAlign: 'center',
          preferPlacement: 'bottom-bar',
          autoPlayMs: 4400,
        });
      }

      return renumberBadges(steps, 'Anuncios');
    }

    case 'agenda':
      return renumberBadges(
        [
          {
            id: 'agenda-nueva',
            tourId: 'agenda',
            badge: '',
            title: 'Tu botón Nueva visita',
            summary:
              'Desde aquí creas una visita manualmente aunque no venga de una tarjeta del listado.',
            howTo: 'Pulsa «Nueva visita» para elegir día, hora, dirección y notas.',
            bullets: [
              'También puedes agendar directo desde cada anuncio.',
              'Las citas quedan ordenadas por fecha y hora.',
            ],
            targetSelector: '[data-tour="visits-new-btn"]',
            ensureView: 'visitas',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3600,
          },
          {
            id: 'agenda-calendario',
            tourId: 'agenda',
            badge: '',
            title: 'Calendario mensual de visitas',
            summary:
              'Ve de un vistazo todas tus visitas del mes, cambia de estado (pendiente, confirmada, realizada) y añádelas a Google Calendar o descarga .ics.',
            howTo: 'Pulsa cualquier día marcado para revisar sus citas.',
            bullets: [
              'Te avisamos si dos visitas coinciden en horario.',
              isPartner
                ? 'Ideal para organizar tu jornada y citas.'
                : 'Ahora pasamos a ver la Tienda virtual.',
            ],
            targetSelector: '[data-tour="visits-calendar-grid"]',
            ensureView: 'visitas',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4000,
          },
        ],
        'Agenda'
      );

    case 'tienda':
      return renumberBadges(
        [
          {
            id: 'tienda-portada',
            tourId: 'tienda',
            badge: '',
            title: 'Tienda virtual · Pago único',
            summary: showCredits
              ? `Compra un contacto suelto (${pSingle}), bonos de créditos sin suscripción mensual o un pase de acceso ilimitado.`
              : `Compra un contacto suelto (${pSingle}) o activa un pase de acceso ilimitado sin suscripción ni renovaciones automáticas.`,
            howTo: 'Todos los precios incluyen IVA y emiten factura al instante.',
            bullets: [
              'Sin permanencia ni cobros sorpresa.',
              'Acceso inmediato al confirmar el pago.',
            ],
            targetSelector: '[data-tour="store-credits-banner"]',
            ensureView: 'tienda',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3600,
          },
          {
            id: 'tienda-planes',
            tourId: 'tienda',
            badge: '',
            title: showCredits
              ? 'Bonos y pases disponibles'
              : 'Planes y pases disponibles',
            summary: showCredits
              ? `Elige Bono 5, Bono 15, pases de 1 día (${p1d}), 7 días (${p7d}), 15 días (${p15d}), 30 días (${p30d}), 60 días (${p60d}) o, al final, gestión de visitas (${pConcierge}) y por cita concertada (${pPerAppointment}/cita).`
              : `Elige tu pase ideal: 1 día (${p1d}), 7 días (${p7d}), 15 días (${p15d}), 30 días (${p30d}), 60 días (${p60d}) o, al final, «te ponemos visitas» (${pConcierge}) y «por cita concertada» (${pPerAppointment}/cita).`,
            howTo: 'Pulsa «Añadir al carrito» en el plan que prefieras.',
            bullets: [
              'Si hay packs de anuncios verificados hoy, aparecen justo arriba.',
              'El acceso se activa en cuanto finalices el pedido.',
            ],
            targetSelector: '[data-tour="store-plans-grid"]',
            ensureView: 'tienda',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4100,
          },
          {
            id: 'tienda-ver-carrito',
            tourId: 'tienda',
            badge: '',
            title: 'Ir al Carrito',
            summary:
              'Cuando tengas lo que necesitas, abre tu carrito para revisar el total con IVA y pasar a la guía de pago.',
            howTo: 'Pulsa «Ver carrito» o «Siguiente» para abrir el minirecorrido de Carrito.',
            bullets: ['Puedes añadir o quitar artículos antes de pagar.'],
            targetSelector: '[data-tour="store-open-cart"]',
            ensureView: 'tienda',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3500,
          },
        ],
        'Tienda'
      );

    case 'carrito':
      return renumberBadges(
        [
          {
            id: 'carrito-items',
            tourId: 'carrito',
            badge: '',
            title: 'Tus artículos en el carrito',
            summary:
              'Aquí ves todo lo que has añadido: contactos sueltos, pases o servicios. Puedes cambiar cantidades o quitar lo que no necesites.',
            howTo: 'Usa + / − o el icono de papelera para ajustar tu pedido.',
            bullets: [
              'El carrito se guarda automáticamente en tu cuenta.',
              'Si está vacío, un botón te lleva directo a la Tienda.',
            ],
            targetSelector: '[data-tour="cart-items-area"]',
            ensureView: 'tienda',
            openMobileFilters: false,
            ensureCartOpen: true,
            scrollAlign: 'start',
            preferPlacement: 'left',
            autoPlayMs: 3800,
          },
          {
            id: 'carrito-resumen',
            tourId: 'carrito',
            badge: '',
            title: 'Resumen con IVA y paso a pago',
            summary:
              'Aquí se muestra la base imponible, el IVA y el total final. Al pulsar «Finalizar compra» se abre la pasarela de pago.',
            howTo: 'En el siguiente paso te enseñamos cómo pagar con Tarjeta, PayPal o Bizum.',
            bullets: ['Tras pagar, tu factura aparece al momento en Mi cuenta → Facturas.'],
            targetSelector: '[data-tour="cart-summary-area"]',
            ensureView: 'tienda',
            openMobileFilters: false,
            ensureCartOpen: true,
            scrollAlign: 'end',
            preferPlacement: 'left',
            autoPlayMs: 3900,
          },
        ],
        'Carrito'
      );

    case 'pago':
      return renumberBadges(
        [
          {
            id: 'pago-metodos',
            tourId: 'pago',
            badge: '',
            title: 'Elige tu método de pago',
            summary:
              'En la pasarela puedes elegir entre Tarjeta (Stripe Checkout cuando está activo), PayPal o Bizum.',
            howTo: 'Toca el botón de tu método preferido.',
            bullets: [
              'Pago único: no hay renovaciones automáticas.',
              'Tus datos de tarjeta nunca se guardan en nuestros servidores.',
            ],
            targetSelector: '[data-tour="checkout-methods"]',
            ensureCartOpen: false,
            scrollAlign: 'center',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3800,
          },
          {
            id: 'pago-tarjeta',
            tourId: 'pago',
            badge: '',
            title: 'Cómo pagar con Tarjeta',
            summary:
              opts.stripeMode === 'live'
                ? 'Tu pago con tarjeta se realiza en la pasarela oficial y segura de Stripe (Visa, Mastercard, Apple Pay y Google Pay). Pulsa «Abrir pasarela segura de Stripe» para pagar en una pestaña oficial.'
                : opts.stripeMode === 'test'
                ? 'Stripe está conectado en modo pruebas (sk_test_). Pulsa «Abrir pasarela segura de Stripe» para probar el flujo completo sin cobros reales.'
                : 'Si Stripe está conectado, te abre su pantalla segura (Visa, Mastercard, Apple Pay, Google Pay). En modo prueba local puedes usar 4242 4242 4242 4242 con cualquier fecha futura y CVC.',
            howTo:
              opts.stripeMode === 'live' || opts.stripeMode === 'test'
                ? 'Tus datos bancarios se introducen únicamente en checkout.stripe.com y nunca pasan por nuestro servidor.'
                : 'Rellena titular, número, caducidad (MM/AA) y CVC si ves el formulario.',
            bullets: [
              opts.stripeMode === 'live'
                ? 'Pago real de cobro único, sin renovaciones automáticas.'
                : 'En modo prueba no se realiza ningún cobro real.',
              'Al confirmar, se activa tu contacto o pase al instante.',
            ],
            targetSelector: '[data-tour="checkout-card-section"]',
            scrollAlign: 'center',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4400,
          },
          {
            id: 'pago-factura',
            tourId: 'pago',
            badge: '',
            title: 'Datos para tu factura',
            summary:
              'Indica tu nombre completo y, si la necesitas fiscalmente, tu DNI/NIF/CIF, teléfono y dirección.',
            howTo: 'Si ya los guardaste en Mi cuenta → Perfil, se rellenan solos.',
            bullets: ['Cada compra incluye desglose de base imponible e IVA.'],
            targetSelector: '[data-tour="checkout-billing"]',
            scrollAlign: 'center',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3800,
          },
          {
            id: 'pago-confirmar',
            tourId: 'pago',
            badge: '',
            title: 'Confirmar y recibir tu factura',
            summary:
              'Pulsa «Pagar ahora» (o «Continuar con Stripe») para completar el pedido. Recibirás acceso inmediato y tu factura lista en Mi cuenta → Facturas.',
            howTo: 'En el siguiente paso recorremos cada sección de Mi cuenta.',
            bullets: [
              'Puedes descargar tu factura en HTML o exportar CSV.',
              'Si compraste un pase, verás el contador de tiempo en la barra superior.',
            ],
            targetSelector: '[data-tour="checkout-submit"]',
            scrollAlign: 'end',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4000,
          },
        ],
        'Pago'
      );

    case 'cuenta': {
      const billingLabel = isPartner ? 'Cobros' : 'Facturas';
      return renumberBadges(
        [
          {
            id: 'cuenta-menu',
            tourId: 'cuenta',
            badge: '',
            title: 'Menú de Mi cuenta',
            summary: `Desde aquí entras a Perfil, ${billingLabel}, Visitas/Agenda, tus listas privadas de seguimiento y Contactar.`,
            howTo: 'Todo lo que marcas en los anuncios se guarda en privado para ti.',
            bullets: [
              'Solo tú ves tus listas y notas personales.',
              'Tus datos se guardan en la nube al iniciar sesión con Google.',
            ],
            targetSelector: '[data-tour="header-account-menu"]',
            ensureView: 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3800,
          },
          {
            id: 'cuenta-perfil',
            tourId: 'cuenta',
            badge: '',
            title: 'Sección Perfil y copias',
            summary:
              'En «Perfil» actualizas tus datos de facturación y puedes guardar o restaurar copias de seguridad de tus listas.',
            howTo: opts.isAuthenticated
              ? 'Revisa que tu nombre, teléfono y correo estén al día.'
              : 'Inicia sesión con Google para activar tu perfil y guardado en la nube.',
            bullets: [
              'Tus datos de facturación se rellenan solos al comprar.',
              'Incluye enlace de copias en Google Drive.',
            ],
            targetSelector: 'main',
            ensureView: opts.isAuthenticated ? 'perfil' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3800,
          },
          {
            id: 'cuenta-facturas',
            tourId: 'cuenta',
            badge: '',
            title: isPartner ? 'Sección Cobros y comisiones' : 'Sección Facturas y descargas',
            summary: isPartner
              ? 'En «Cobros» revisas el estado de tus comisiones y pagos generados por tu actividad.'
              : 'En «Facturas» tienes el historial completo de tus compras, puedes ver cada factura detallada, imprimirla o descargarla en HTML/CSV.',
            howTo: opts.isAuthenticated
              ? isPartner
                ? 'Cada liquidación queda reflejada aquí con su importe y fecha.'
                : 'Cada pago queda reflejado aquí con base imponible, IVA y total.'
              : `Cuando entres con tu cuenta, tus ${billingLabel.toLowerCase()} aparecerán aquí automáticamente.`,
            bullets: [
              isPartner
                ? 'Seguimiento transparente de tu trabajo.'
                : 'Descarga individual o exportación CSV.',
              'Todo sincronizado con tu cuenta.',
            ],
            targetSelector: 'main',
            ensureView: opts.isAuthenticated ? 'facturas' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4000,
          },
          {
            id: 'cuenta-listas',
            tourId: 'cuenta',
            badge: '',
            title: 'Listas privadas de seguimiento',
            summary:
              'Todas tus marcas quedan ordenadas en secciones: Favoritos, Contactados, No contesta, Descartados, No disponibles, Me rechaza y Alquilados.',
            howTo: 'Pulsa cualquier lista desde el menú de Mi cuenta para retomar tus pisos.',
            bullets: [
              'Desde «Alquilados» recuperas anuncios ocultos del listado principal.',
              'Ahorra tiempo sabiendo a quién llamaste ya.',
            ],
            targetSelector: 'main',
            ensureView: opts.isAuthenticated ? 'favoritos' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3900,
          },
          {
            id: 'cuenta-contactar',
            tourId: 'cuenta',
            badge: '',
            title: 'Sección Contactar y soporte',
            summary:
              '¿Tienes una duda con un anuncio, un pago o una factura? Escríbenos desde «Contactar» indicando la referencia RP si aplica.',
            howTo: 'El mensaje queda registrado en tu historial de soporte.',
            bullets: [
              'Respuesta directa del equipo de RastreaPisos.',
              role === 'admin' || isPartner
                ? 'Siguiente: herramientas de tu rol.'
                : '¡Has completado todo el recorrido de RastreaPisos!',
            ],
            targetSelector: 'main',
            ensureView: opts.isAuthenticated ? 'contactar' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 3800,
          },
        ],
        'Mi cuenta'
      );
    }

    case 'verificador':
      return renumberBadges(
        [
          {
            id: 'verificador-acceso',
            tourId: 'verificador',
            badge: '',
            title: 'Panel de Verificador',
            summary:
              'Desde aquí gestionas tu jornada, verificas anuncios pendientes y auditas el contacto real con los propietarios.',
            howTo: 'Pulsa «Verificador» en la barra superior para entrar al panel.',
            bullets: [
              'Registra fecha, hora y estado de respuesta del propietario.',
              'Ideal para trabajar también junto con Mi agenda y Cobros.',
            ],
            targetSelector: '[data-tour="verifier-nav"]',
            ensureView: opts.canAccessVerifier ? 'verificador' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            actionLabel: 'Abrir Verificador',
            actionView: 'verificador',
            autoPlayMs: 3900,
          },
          {
            id: 'verificador-pruebas',
            tourId: 'verificador',
            badge: '',
            title: 'Capturas de prueba y observaciones',
            summary:
              'Sube las capturas del anuncio y del WhatsApp, marca si responde y añade observaciones con los botones rápidos.',
            howTo: 'Usa las plantillas rápidas para fecha de visita, estudiante/trabajador y autónomos.',
            bullets: [
              'Todo se guarda en la nube y en copia local automática.',
              'Las observaciones se publican en el anuncio y en el informe.',
            ],
            targetSelector: 'main',
            ensureView: opts.canAccessVerifier ? 'verificador' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4100,
          },
        ],
        'Verificador'
      );

    case 'crm':
      return renumberBadges(
        [
          {
            id: 'crm-principal',
            tourId: 'crm',
            badge: '',
            title: role === 'admin' ? 'CRM Admin · Control total' : 'CRM Red Comercial',
            summary:
              role === 'admin'
                ? 'Gestiona la jerarquía Central → Distribuidores → Afiliados → Clientes, los Verificadores, sus altas y la actividad de cada cuenta.'
                : 'Desde tu CRM gestionas tus altas, el seguimiento de tus clientes y las comisiones que te corresponden.',
            howTo:
              role === 'admin'
                ? 'Abre «CRM Admin» desde el menú de Mi cuenta para ver Listado, Árbol y Verificadores.'
                : 'Abre tu CRM desde el menú de Mi cuenta.',
            bullets:
              role === 'admin'
                ? [
                    'Puedes probar la vista de cualquier rol o cliente en tiempo real.',
                    'Los cambios se sincronizan al instante en Firestore.',
                  ]
                : [
                    'Sigue el estado de cada cliente que das de alta.',
                    'Consulta tus liquidaciones en Mi cuenta → Cobros.',
                  ],
            targetSelector: 'main',
            ensureView: opts.canAccessCrm ? 'crm' : 'buscar',
            openMobileFilters: false,
            ensureCartOpen: false,
            scrollAlign: 'start',
            preferPlacement: 'bottom-bar',
            autoPlayMs: 4100,
          },
          ...(role === 'admin'
            ? [
                {
                  id: 'crm-ajustes-creditos',
                  tourId: 'crm' as TourId,
                  badge: '',
                  title: 'Interruptor de Créditos (ocultos / activos)',
                  summary:
                    'Solo tú como Admin puedes mostrar u ocultar todo lo relacionado con créditos (botón, planes con créditos y textos de la ayuda) desde la cabecera del CRM.',
                  howTo: showCredits
                    ? 'Ahora están ACTIVOS. Pulsa el botón en el CRM para ocultarlos de nuevo.'
                    : 'Ahora están OCULTOS para los usuarios. Cuando quieras reactivarlos, pulsa «Créditos: Ocultos» en el CRM.',
                  bullets: [
                    'Al cambiarlo, la Tienda, los anuncios y esta guía se actualizan solos.',
                    '¡Has completado todo el recorrido de Administrador!',
                  ],
                  targetSelector: 'main',
                  ensureView: opts.canAccessCrm ? 'crm' : ('buscar' as AppView),
                  openMobileFilters: false,
                  ensureCartOpen: false,
                  scrollAlign: 'start' as const,
                  preferPlacement: 'bottom-bar' as const,
                  autoPlayMs: 4300,
                },
              ]
            : []),
        ],
        role === 'admin' ? 'CRM Admin' : 'CRM'
      );
  }
}

export function getFullTourSteps(opts: TourOptions): GuidedTourStep[] {
  const role = effectiveRoleFromOpts(opts);
  const ordered = getFullTourOrderForRole(role);
  return ordered.flatMap((id) => getGuidedTourStepsForId(id, opts));
}

/** Backward-compatible helper used by existing tests and callers. */
export function getGuidedTourSteps(opts: TourOptions): GuidedTourStep[] {
  return getFullTourSteps(opts);
}
