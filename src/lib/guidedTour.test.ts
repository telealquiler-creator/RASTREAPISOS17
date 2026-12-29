import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FULL_TOUR_ORDER,
  computeStepDurationMs,
  extractTourFilterId,
  formatTourPrice,
  getFullTourOrderForRole,
  getFullTourSteps,
  getGuidedTourStepsForId,
  getTourCatalogForRole,
  getTourStateStorageKey,
  getTourStorageKey,
  parseSavedTourState,
  resolveContextualTourId,
  resolveTourRole,
} from './guidedTour';

test('getTourStorageKey scopes keys cleanly per user', () => {
  assert.equal(getTourStorageKey('abc123'), 'rastreapisos_tour_seen_v2:abc123');
  assert.equal(getTourStorageKey('  '), 'rastreapisos_tour_seen_v2:guest');
});

test('saved tour state key and parser handle valid, tourId, negative, and corrupt values', () => {
  assert.equal(
    getTourStateStorageKey('user42'),
    'rastreapisos_tour_state_v1:user42'
  );
  assert.deepEqual(
    parseSavedTourState(JSON.stringify({ tourId: 'pago', stepIndex: 2, minimized: true })),
    { tourId: 'pago', stepIndex: 2, minimized: true }
  );
  assert.deepEqual(
    parseSavedTourState(JSON.stringify({ tourId: 'crm', stepIndex: 0, minimized: false })),
    { tourId: 'crm', stepIndex: 0, minimized: false }
  );
  assert.deepEqual(
    parseSavedTourState(JSON.stringify({ stepIndex: -4.7, minimized: false })),
    { tourId: undefined, stepIndex: 0, minimized: false }
  );
  assert.equal(parseSavedTourState('not-json'), null);
  assert.equal(parseSavedTourState('{"stepIndex":1}'), null);
  assert.equal(parseSavedTourState(null), null);
});

test('resolveContextualTourId picks the exact minirecorrido for views and overlays', () => {
  assert.equal(resolveContextualTourId('buscar'), 'filtros');
  assert.equal(resolveContextualTourId('buscar', { cartDrawerOpen: true }), 'carrito');
  assert.equal(
    resolveContextualTourId('tienda', { cartDrawerOpen: true, checkoutModalOpen: true }),
    'pago'
  );
  assert.equal(resolveContextualTourId('tienda'), 'tienda');
  assert.equal(resolveContextualTourId('visitas'), 'agenda');
  assert.equal(resolveContextualTourId('perfil'), 'cuenta');
  assert.equal(resolveContextualTourId('facturas'), 'cuenta');
  assert.equal(resolveContextualTourId('favoritos'), 'cuenta');
  assert.equal(resolveContextualTourId('contactar'), 'cuenta');
  assert.equal(resolveContextualTourId('verificador'), 'verificador');
  assert.equal(resolveContextualTourId('crm'), 'crm');
});

test('resolveTourRole and role-based orders differentiate guest, freemium, premium, verifier, partner, and admin', () => {
  assert.equal(resolveTourRole({ isAuthenticated: false }), 'guest');
  assert.equal(resolveTourRole({ isAuthenticated: true, isEffectiveAdmin: true, role: 'central' }), 'admin');
  assert.equal(resolveTourRole({ isAuthenticated: true, role: 'verificador' }), 'verificador');
  assert.equal(resolveTourRole({ isAuthenticated: true, role: 'distribuidor' }), 'distribuidor');
  assert.equal(resolveTourRole({ isAuthenticated: true, role: 'afiliado' }), 'afiliado');
  assert.equal(resolveTourRole({ isAuthenticated: true, role: 'cliente', isFreemiumRestricted: true }), 'freemium');
  assert.equal(resolveTourRole({ isAuthenticated: true, role: 'cliente', plan: 'premium' }), 'premium');

  assert.deepEqual(getFullTourOrderForRole('freemium'), [
    'filtros',
    'anuncio',
    'agenda',
    'tienda',
    'carrito',
    'pago',
    'cuenta',
  ]);
  assert.deepEqual(getFullTourOrderForRole('verificador'), [
    'filtros',
    'anuncio',
    'verificador',
    'agenda',
    'cuenta',
  ]);
  assert.deepEqual(getFullTourOrderForRole('distribuidor'), [
    'filtros',
    'anuncio',
    'agenda',
    'crm',
    'cuenta',
  ]);
  assert.deepEqual(getFullTourOrderForRole('admin'), [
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

  const partnerCatalog = getTourCatalogForRole('verificador');
  assert.match(
    partnerCatalog.find((t) => t.id === 'cuenta')?.description || '',
    /cobros/i
  );
});

test('full client tour includes Referencia, Informe, Pago, Mi cuenta sections, and dynamic prices without credits leak', () => {
  assert.deepEqual(FULL_TOUR_ORDER, [
    'filtros',
    'anuncio',
    'agenda',
    'tienda',
    'carrito',
    'pago',
    'cuenta',
  ]);

  assert.equal(formatTourPrice(0.99), '0,99 €');
  assert.equal(formatTourPrice(7), '7 €');

  const freemiumAnuncio = getGuidedTourStepsForId('anuncio', {
    plan: 'freemium',
    role: 'freemium',
    creditsEnabled: false,
    prices: { singleListing: 1.49, access1d: 4, access7d: 8 },
  });
  assert.ok(freemiumAnuncio.some((s) => s.id === 'anuncio-referencia'));
  assert.ok(freemiumAnuncio.some((s) => s.id === 'anuncio-informe'));
  const buyStep = freemiumAnuncio.find((s) => s.id === 'anuncio-desbloqueo');
  assert.ok(buyStep, 'Freemium tour should include the sales unlock step');
  assert.match(buyStep.title, /1,49 €/);
  assert.match(buyStep.howTo, /4 €/);
  assert.match(buyStep.howTo, /8 €/);

  const premiumAnuncio = getGuidedTourStepsForId('anuncio', {
    plan: 'premium',
    role: 'premium',
    creditsEnabled: false,
  });
  assert.ok(!premiumAnuncio.some((s) => s.id === 'anuncio-desbloqueo'));

  const cuentaClient = getGuidedTourStepsForId('cuenta', {
    plan: 'premium',
    role: 'premium',
    isAuthenticated: true,
    creditsEnabled: false,
  });
  assert.deepEqual(
    cuentaClient.map((s) => s.ensureView),
    ['buscar', 'perfil', 'facturas', 'favoritos', 'contactar']
  );

  const cuentaPartner = getGuidedTourStepsForId('cuenta', {
    plan: 'premium',
    role: 'verificador',
    isAuthenticated: true,
    creditsEnabled: false,
  });
  assert.match(
    cuentaPartner.find((s) => s.id === 'cuenta-facturas')?.title || '',
    /Cobros/
  );

  const fullClient = getFullTourSteps({
    plan: 'freemium',
    role: 'freemium',
    creditsEnabled: false,
    isAuthenticated: true,
  });
  for (const step of fullClient) {
    const allText = [step.badge, step.title, step.summary, step.howTo, ...step.bullets].join(' ');
    assert.doesNotMatch(allText, /cr[eé]dito|bono/i);
  }

  // Admin CRM step mentions the credits toggle only for admin
  const adminCrm = getGuidedTourStepsForId('crm', {
    plan: 'premium',
    role: 'admin',
    canAccessCrm: true,
    creditsEnabled: false,
  });
  assert.ok(adminCrm.some((s) => s.id === 'crm-ajustes-creditos'));
});

test('credits copy appears in tienda only when creditsEnabled is explicitly true', () => {
  const withCredits = getGuidedTourStepsForId('tienda', {
    plan: 'freemium',
    creditsEnabled: true,
    unlockCredits: 5,
  });
  assert.match(withCredits.map((s) => s.summary).join(' '), /bono|cr[eé]dito/i);
});

test('computeStepDurationMs scales durations across slow, normal, and fast safely', () => {
  const slow = computeStepDurationMs(4000, 'slow');
  const normal = computeStepDurationMs(4000, 'normal');
  const fast = computeStepDurationMs(4000, 'fast');
  assert.ok(slow > normal && normal > fast);
  assert.equal(normal, 4000);
  assert.equal(slow, 6600);
  assert.equal(fast, 2500);
  assert.equal(computeStepDurationMs(NaN, 'normal'), 3800);
  assert.equal(computeStepDurationMs(-500, 'normal'), 3800);
  assert.equal(computeStepDurationMs(100, 'normal'), 1200);
  assert.equal(computeStepDurationMs(99999, 'normal'), 12000);
});

test('extractTourFilterId returns filter dropdown/accordion IDs only', () => {
  assert.equal(extractTourFilterId('[data-tour="filter-operation"]'), 'filter-operation');
  assert.equal(extractTourFilterId('[data-tour="filter-property-type"]'), 'filter-property-type');
  assert.equal(extractTourFilterId('[data-tour="filter-province"]'), 'filter-province');
  assert.equal(extractTourFilterId('[data-tour="filter-price"]'), 'filter-price');
  assert.equal(extractTourFilterId('[data-tour="filter-date"]'), 'filter-date');
  assert.equal(extractTourFilterId('[data-tour="filters-hide-status"]'), null);
  assert.equal(extractTourFilterId('[data-tour="filters-action-bar"]'), null);
  assert.equal(extractTourFilterId('[data-tour="listing-card"]'), null);
  assert.equal(extractTourFilterId(undefined), null);
});

test('pago guide hides 4242 test card when stripeMode is live or test, and anuncio highlights free welcome contact', () => {
  const pagoLive = getGuidedTourStepsForId('pago', {
    plan: 'freemium',
    role: 'freemium',
    stripeMode: 'live',
  });
  const liveText = pagoLive
    .map((s) => [s.title, s.summary, s.howTo, ...s.bullets].join(' '))
    .join(' ');
  assert.doesNotMatch(liveText, /4242|modo prueba/i);
  assert.match(liveText, /checkout\.stripe\.com|Abrir pasarela segura de Stripe/i);

  const pagoUnconfigured = getGuidedTourStepsForId('pago', {
    plan: 'freemium',
    role: 'freemium',
    stripeMode: 'unconfigured',
  });
  assert.match(
    pagoUnconfigured.map((s) => s.summary).join(' '),
    /4242/
  );

  const freemiumWelcome = getGuidedTourStepsForId('anuncio', {
    plan: 'freemium',
    role: 'freemium',
    freeWelcomeAvailable: true,
    creditsEnabled: false,
  });
  const welcomeStep = freemiumWelcome.find((s) => s.id === 'anuncio-desbloqueo');
  assert.ok(welcomeStep);
  assert.match(welcomeStep.title, /GRATIS/i);
  assert.match(welcomeStep.summary, /primer contacto GRATIS/i);
});
