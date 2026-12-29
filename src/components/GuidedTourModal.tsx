import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Minus,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { AppView } from '../types';
import {
  GuidedTourStep,
  TOUR_ROLE_LABELS,
  TOUR_SPEED_OPTIONS,
  TourFilterSignals,
  TourId,
  TourPlanContext,
  TourPlaybackSpeed,
  TourPrices,
  TourRoleContext,
  TourStripeMode,
  clearSavedTourState,
  computeStepDurationMs,
  extractTourFilterId,
  getFullTourOrderForRole,
  getFullTourSteps,
  getGuidedTourStepsForId,
  getTourCatalogForRole,
  resolveTourRole,
  saveTourState,
} from '../lib/guidedTour';

interface GuidedTourModalProps {
  open: boolean;
  plan: TourPlanContext;
  role?: TourRoleContext;
  tourUserId?: string;
  initialTourId?: TourId;
  initialFullMode?: boolean;
  initialStepIndex?: number;
  startMinimized?: boolean;
  canAccessVerifier?: boolean;
  canAccessCrm?: boolean;
  isAuthenticated?: boolean;
  freeWelcomeAvailable?: boolean;
  unlockCredits?: number;
  creditsEnabled?: boolean;
  prices?: Partial<TourPrices>;
  filterSignals?: TourFilterSignals;
  onClose: () => void;
  onNavigate?: (view: AppView) => void;
  onSetMobileFiltersOpen?: (open: boolean) => void;
  onEnsureDesktopFiltersOpen?: () => void;
  onSetCartOpen?: (open: boolean) => void;
  onActiveTourFilterChange?: (filterId: string | null) => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleTarget(selector?: string): HTMLElement | null {
  if (!selector || typeof document === 'undefined') return null;
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector));
  for (const el of nodes) {
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    if (
      rect.width > 0 &&
      rect.height > 0 &&
      style.display !== 'none' &&
      style.visibility !== 'hidden'
    ) {
      return el;
    }
  }
  return null;
}

function getHeaderBottom(): number {
  if (typeof document === 'undefined') return 88;
  const header = document.querySelector('header');
  if (!header) return 88;
  const stickyWrap = header.closest('.sticky') as HTMLElement | null;
  const r = (stickyWrap || header).getBoundingClientRect();
  return Math.max(56, Math.min(140, r.bottom));
}

export function GuidedTourModal({
  open,
  plan,
  role,
  tourUserId = 'guest',
  initialTourId = 'filtros',
  initialFullMode = false,
  initialStepIndex = 0,
  startMinimized = false,
  canAccessVerifier = false,
  canAccessCrm = false,
  isAuthenticated = false,
  freeWelcomeAvailable = false,
  unlockCredits = 0,
  creditsEnabled = false,
  prices,
  filterSignals,
  onClose,
  onNavigate,
  onSetMobileFiltersOpen,
  onEnsureDesktopFiltersOpen,
  onSetCartOpen,
  onActiveTourFilterChange,
}: GuidedTourModalProps) {
  const [activeTourId, setActiveTourId] = useState<TourId>(initialTourId);
  const [isFullMode, setIsFullMode] = useState(initialFullMode);
  const [stepIndex, setStepIndex] = useState(initialStepIndex);
  const [minimized, setMinimized] = useState(startMinimized);
  const [autoPlay, setAutoPlay] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<TourPlaybackSpeed>('normal');
  const [stripeMode, setStripeMode] = useState<TourStripeMode>('unconfigured');
  const [autoPlayProgress, setAutoPlayProgress] = useState(0);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch('/api/payments/status', { cache: 'no-store' })
      .then((res) =>
        res.ok
          ? res.json()
          : { stripeConfigured: false, stripeMode: 'unconfigured' }
      )
      .then((data: { stripeConfigured?: boolean; stripeMode?: TourStripeMode }) => {
        if (!cancelled) {
          setStripeMode(
            data.stripeMode || (data.stripeConfigured ? 'live' : 'unconfigured')
          );
        }
      })
      .catch(() => {
        if (!cancelled) setStripeMode('unconfigured');
      });
    return () => {
      cancelled = true;
    };
  }, [open]);
  const [advanceNotice, setAdvanceNotice] = useState<string | null>(null);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState({ width: 1440, height: 900 });
  const cardRef = useRef<HTMLDivElement | null>(null);
  const prevSignalRef = useRef<string | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const lastOpenRef = useRef(false);

  const effectiveRole: TourRoleContext = useMemo(
    () =>
      role ??
      resolveTourRole({
        isAuthenticated,
        plan,
      }),
    [role, isAuthenticated, plan]
  );

  const roleOrder = useMemo(
    () => getFullTourOrderForRole(effectiveRole),
    [effectiveRole]
  );

  const roleCatalog = useMemo(
    () => getTourCatalogForRole(effectiveRole),
    [effectiveRole]
  );

  const tourOpts = useMemo(
    () => ({
      plan,
      role: effectiveRole,
      canAccessVerifier,
      canAccessCrm,
      isAuthenticated,
      freeWelcomeAvailable,
      unlockCredits,
      creditsEnabled,
      stripeMode,
      prices,
    }),
    [
      plan,
      effectiveRole,
      canAccessVerifier,
      canAccessCrm,
      isAuthenticated,
      freeWelcomeAvailable,
      unlockCredits,
      creditsEnabled,
      stripeMode,
      prices,
    ]
  );

  const steps: GuidedTourStep[] = useMemo(
    () =>
      isFullMode
        ? getFullTourSteps(tourOpts)
        : getGuidedTourStepsForId(activeTourId, tourOpts),
    [isFullMode, activeTourId, tourOpts]
  );

  const safeIndex = Math.min(Math.max(0, stepIndex), Math.max(0, steps.length - 1));
  const current = steps[safeIndex];
  const currentTourId: TourId = current?.tourId || activeTourId;

  // Reset state cleanly each time the modal opens
  useEffect(() => {
    if (open && !lastOpenRef.current) {
      setActiveTourId(initialTourId);
      setIsFullMode(initialFullMode);
      setStepIndex(initialStepIndex);
      setMinimized(startMinimized);
      setAutoPlay(false);
      setAutoPlayProgress(0);
      setAdvanceNotice(null);
      prevSignalRef.current = null;
    }
    lastOpenRef.current = open;
  }, [open, initialTourId, initialFullMode, initialStepIndex, startMinimized]);

  const handleClose = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setAutoPlay(false);
    setMinimized(false);
    setAdvanceNotice(null);
    clearSavedTourState(tourUserId);
    onActiveTourFilterChange?.(null);
    onSetMobileFiltersOpen?.(false);
    onClose();
  }, [onActiveTourFilterChange, onClose, onSetMobileFiltersOpen, tourUserId]);

  const goToIndex = useCallback(
    (next: number) => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      setAdvanceNotice(null);
      setAutoPlayProgress(0);
      prevSignalRef.current = null;
      if (next >= steps.length) {
        // In single-tour mode, transition seamlessly along the active role's order
        if (!isFullMode) {
          const orderIdx = roleOrder.indexOf(currentTourId);
          if (orderIdx >= 0 && orderIdx < roleOrder.length - 1) {
            setActiveTourId(roleOrder[orderIdx + 1]);
            setStepIndex(0);
            return;
          }
        }
        handleClose();
        return;
      }
      setStepIndex(Math.max(0, next));
    },
    [currentTourId, handleClose, isFullMode, roleOrder, steps.length]
  );

  const selectTour = useCallback(
    (tourId: TourId, fullMode = false) => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      setAdvanceNotice(null);
      setAutoPlayProgress(0);
      prevSignalRef.current = null;
      setIsFullMode(fullMode);
      setActiveTourId(tourId);
      setStepIndex(0);
      setMinimized(false);
    },
    []
  );

  // Sync view, filters, and cart drawer state with the active step
  useEffect(() => {
    if (!open || !current) return;
    if (current.ensureView) {
      onNavigate?.(current.ensureView);
    }
    if (current.ensureDesktopFiltersOpen) {
      onEnsureDesktopFiltersOpen?.();
    }
    if (typeof current.openMobileFilters === 'boolean') {
      if (window.innerWidth < 1024) {
        onSetMobileFiltersOpen?.(current.openMobileFilters);
      } else if (!current.openMobileFilters) {
        onSetMobileFiltersOpen?.(false);
      }
    }
    if (typeof current.ensureCartOpen === 'boolean') {
      onSetCartOpen?.(current.ensureCartOpen);
    }
  }, [
    open,
    current?.id,
    onEnsureDesktopFiltersOpen,
    onNavigate,
    onSetCartOpen,
    onSetMobileFiltersOpen,
  ]);

  // Persist minimized tour state
  useEffect(() => {
    if (!open || !current) return;
    saveTourState(tourUserId, {
      tourId: currentTourId,
      stepIndex: safeIndex,
      minimized,
    });
  }, [open, current, currentTourId, safeIndex, minimized, tourUserId]);

  // Live auto-advance on real filter interaction
  useEffect(() => {
    if (!open || minimized || !current || !current.signalKey || !filterSignals) {
      prevSignalRef.current = null;
      return;
    }
    const val = filterSignals[current.signalKey];
    if (prevSignalRef.current === null) {
      prevSignalRef.current = val;
      return;
    }
    if (prevSignalRef.current !== val) {
      prevSignalRef.current = val;
      if (current.autoAdvanceMode === 'on-change') {
        const msg =
          current.signalKey === 'apply'
            ? '¡Filtros aplicados! Pasando al Panel Anuncios...'
            : '¡Hecho! Pasando al siguiente paso...';
        setAdvanceNotice(msg);
        if (advanceTimerRef.current !== null) {
          window.clearTimeout(advanceTimerRef.current);
        }
        advanceTimerRef.current = window.setTimeout(() => {
          goToIndex(safeIndex + 1);
        }, 700);
      }
    }
  }, [open, minimized, current, filterSignals, safeIndex, goToIndex]);

  // Auto-open and auto-close filter dropdowns/accordions during video auto-play
  const autoOpenFilterId =
    open && !minimized && autoPlay && current?.tourId === 'filtros'
      ? extractTourFilterId(current.targetSelector)
      : null;

  useEffect(() => {
    onActiveTourFilterChange?.(autoOpenFilterId);
  }, [autoOpenFilterId, onActiveTourFilterChange]);

  useEffect(() => {
    return () => {
      onActiveTourFilterChange?.(null);
    };
  }, [onActiveTourFilterChange]);

  // Auto-play video mode timer
  useEffect(() => {
    if (!open || minimized || !autoPlay || !current) {
      setAutoPlayProgress(0);
      return;
    }
    const duration = computeStepDurationMs(
      current.autoPlayMs ?? 3800,
      playbackSpeed
    );
    const startAt = Date.now();
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - startAt;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setAutoPlayProgress(pct);
      if (elapsed >= duration) {
        window.clearInterval(tick);
        if (safeIndex + 1 >= steps.length) {
          setAutoPlay(false);
          setAutoPlayProgress(0);
          handleClose();
        } else {
          goToIndex(safeIndex + 1);
        }
      }
    }, 80);
    return () => window.clearInterval(tick);
  }, [
    open,
    minimized,
    autoPlay,
    playbackSpeed,
    current,
    safeIndex,
    steps.length,
    goToIndex,
    handleClose,
  ]);

  // Measure target rect continuously when step/view/scroll changes
  const measureTarget = useCallback(() => {
    setViewport({ width: window.innerWidth, height: window.innerHeight });
    if (!open || minimized || !current?.targetSelector) {
      setTargetRect(null);
      return;
    }
    const el = findVisibleTarget(current.targetSelector);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = 6;
    const isInHeader = Boolean(el.closest('header'));
    const minTop = isInHeader ? 0 : getHeaderBottom() + 2;
    const top = Math.max(minTop, r.top - pad);
    const left = Math.max(0, r.left - pad);
    const right = Math.min(window.innerWidth, r.right + pad);
    const bottom = Math.min(window.innerHeight, r.bottom + pad);
    setTargetRect({
      top,
      left,
      width: Math.max(0, right - left),
      height: Math.max(0, bottom - top),
    });
  }, [open, minimized, current]);

  // Scroll target into view smoothly on step change and observe size changes (e.g. auto-opening dropdowns)
  useLayoutEffect(() => {
    if (!open || minimized || !current) return;
    let observer: ResizeObserver | null = null;
    const scrollAndMeasure = () => {
      const el = findVisibleTarget(current.targetSelector);
      if (el && current.targetSelector !== 'main') {
        const headerBottom = getHeaderBottom();
        const r = el.getBoundingClientRect();
        const fullyVisible =
          r.top >= headerBottom + 12 && r.bottom <= window.innerHeight - 24;
        if (!fullyVisible) {
          el.scrollIntoView({
            behavior: 'auto',
            block: current.scrollAlign || 'center',
            inline: 'nearest',
          });
          if (!el.closest('header')) {
            const after = el.getBoundingClientRect();
            if (after.top < headerBottom + 10) {
              window.scrollBy({
                top: after.top - (headerBottom + 14),
                behavior: 'auto',
              });
            } else if (
              after.bottom > window.innerHeight - 16 &&
              after.height < window.innerHeight - headerBottom - 32
            ) {
              window.scrollBy({
                top: after.bottom - (window.innerHeight - 20),
                behavior: 'auto',
              });
            }
          }
        }
        if (typeof ResizeObserver !== 'undefined') {
          observer?.disconnect();
          observer = new ResizeObserver(() => measureTarget());
          observer.observe(el);
        }
      }
      measureTarget();
    };
    const raf = window.requestAnimationFrame(scrollAndMeasure);
    const t1 = window.setTimeout(scrollAndMeasure, 90);
    const t2 = window.setTimeout(measureTarget, 240);
    const t3 = window.setTimeout(measureTarget, 480);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      observer?.disconnect();
    };
  }, [open, minimized, current?.id, autoOpenFilterId, measureTarget]);

  useEffect(() => {
    if (!open) return;
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [open, measureTarget]);

  if (!open || !current) return null;

  // Minimized floating pill
  if (minimized) {
    return (
      <div className="fixed bottom-4 left-4 z-[90] flex items-center gap-2 rounded-2xl border border-[#0f2342]/15 bg-[#06143d] px-3.5 py-2.5 text-white shadow-2xl">
        <Compass className="h-4 w-4 text-[#ff7b66]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="text-left text-xs font-bold hover:underline"
        >
          Ver ayuda · {current.badge}
        </button>
        <button
          type="button"
          onClick={() => goToIndex(safeIndex + 1)}
          className="rounded-lg bg-[#ff4d36] px-2 py-1 text-[11px] font-extrabold text-white hover:bg-[#e63e28]"
        >
          Siguiente
        </button>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Cerrar ayuda"
          className="rounded-md p-1 text-white/75 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  const isDesktop = viewport.width >= 960;
  const isLastStep = safeIndex === steps.length - 1;
  const currentMultiCount =
    current.signalKey &&
    filterSignals?.counts &&
    current.signalKey in filterSignals.counts
      ? filterSignals.counts[
          current.signalKey as keyof NonNullable<TourFilterSignals['counts']>
        ]
      : 0;

  // Compute smart zero-overlap guide card position clamped safely inside the viewport
  const headerBottomSafe = getHeaderBottom();
  const estCardHeight = Math.max(cardRef.current?.offsetHeight || 450, 440);
  const maxCardTop = Math.max(headerBottomSafe + 8, viewport.height - estCardHeight - 14);
  let cardStyle: React.CSSProperties;
  if (isDesktop && targetRect && current.preferPlacement === 'right') {
    const leftPos = Math.min(
      viewport.width - 420,
      Math.max(16, targetRect.left + targetRect.width + 18)
    );
    const idealTop = Math.max(
      headerBottomSafe + 12,
      Math.min(maxCardTop, targetRect.top - 12)
    );
    cardStyle = {
      position: 'fixed',
      top: idealTop,
      left: leftPos,
      width: 'min(396px, calc(100vw - 32px))',
      maxHeight: `calc(100vh - ${headerBottomSafe + 24}px)`,
      overflowY: 'auto',
    };
  } else if (isDesktop && targetRect && current.preferPlacement === 'left') {
    const rightSpace = viewport.width - targetRect.left;
    cardStyle = {
      position: 'fixed',
      top: Math.max(headerBottomSafe + 12, Math.min(maxCardTop, targetRect.top)),
      right: Math.min(viewport.width - 400, Math.max(16, rightSpace + 18)),
      width: 'min(380px, calc(100vw - 32px))',
      maxHeight: `calc(100vh - ${headerBottomSafe + 24}px)`,
      overflowY: 'auto',
    };
  } else if (
    isDesktop &&
    targetRect &&
    current.preferPlacement === 'left-gutter'
  ) {
    cardStyle = {
      position: 'fixed',
      top: Math.max(headerBottomSafe + 12, Math.min(maxCardTop, targetRect.top)),
      left: Math.max(16, targetRect.left - 408),
      width: 'min(388px, calc(100vw - 32px))',
      maxHeight: `calc(100vh - ${headerBottomSafe + 24}px)`,
      overflowY: 'auto',
    };
  } else {
    // Dock cleanly at the bottom (or top if target sits in the lower half)
    const placeTop =
      targetRect !== null &&
      targetRect.top > viewport.height * 0.55 &&
      targetRect.height < viewport.height * 0.45;
    cardStyle = placeTop
      ? {
          position: 'fixed',
          top: Math.max(getHeaderBottom() + 8, 16),
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'min(680px, calc(100vw - 24px))',
        }
      : {
          position: 'fixed',
          bottom: 14,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'min(680px, calc(100vw - 24px))',
        };
  }

  const nextTourIdx = roleOrder.indexOf(currentTourId);
  const hasNextTour =
    !isFullMode && nextTourIdx >= 0 && nextTourIdx < roleOrder.length - 1;
  const nextTourLabel = hasNextTour
    ? roleCatalog.find((t) => t.id === roleOrder[nextTourIdx + 1])?.shortLabel
    : null;

  return (
    <div
      className="fixed inset-0 z-[80] pointer-events-none"
      role="region"
      aria-label="Ayuda interactiva paso a paso"
    >
      {/* Click-through spotlight backdrop: 4 dim panels around the target cutout */}
      {targetRect && current.targetSelector !== 'main' ? (
        <>
          <div
            className="pointer-events-auto fixed left-0 right-0 top-0 bg-[#06143d]/45 transition-all duration-200"
            style={{ height: targetRect.top }}
          />
          <div
            className="pointer-events-auto fixed left-0 right-0 bottom-0 bg-[#06143d]/45 transition-all duration-200"
            style={{ top: targetRect.top + targetRect.height }}
          />
          <div
            className="pointer-events-auto fixed left-0 bg-[#06143d]/45 transition-all duration-200"
            style={{
              top: targetRect.top,
              height: targetRect.height,
              width: targetRect.left,
            }}
          />
          <div
            className="pointer-events-auto fixed right-0 bg-[#06143d]/45 transition-all duration-200"
            style={{
              top: targetRect.top,
              height: targetRect.height,
              left: targetRect.left + targetRect.width,
            }}
          />
          <div
            className="pointer-events-none fixed rounded-xl border-[3px] border-[#ff4d36] shadow-[0_0_0_4px_rgba(255,77,54,0.28)] transition-all duration-200"
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
            }}
          />
        </>
      ) : null}

      {/* Floating interactive guide card */}
      <div
        ref={cardRef}
        style={cardStyle}
        className="pointer-events-auto z-[90] overflow-hidden rounded-2xl border border-[#0f2342]/15 bg-white shadow-2xl transition-all duration-200"
      >
        {/* Top dark header bar with tour switcher + Full/Play toggle */}
        <div className="bg-[#06143d] px-4 py-2.5 text-white">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <Compass className="h-4 w-4 shrink-0 text-[#ff7b66]" aria-hidden="true" />
              <span className="truncate text-[11px] font-extrabold tracking-wide text-[#ffb1a4] uppercase">
                {isFullMode ? `Completo · ${current.badge}` : current.badge}
              </span>
              <span className="shrink-0 rounded bg-white/15 px-1.5 py-0.5 text-[9.5px] font-bold text-white/90">
                {TOUR_ROLE_LABELS[effectiveRole]}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (!isFullMode && !autoPlay) {
                    setIsFullMode(true);
                    setStepIndex(0);
                    setAutoPlay(true);
                    return;
                  }
                  setAutoPlay((prev) => !prev);
                }}
                aria-label={autoPlay ? 'Pausar reproducción seguida' : 'Reproducir recorrido completo seguido'}
                className={`inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-extrabold transition-colors ${
                  autoPlay
                    ? 'bg-[#f59e0b] text-[#06143d] hover:bg-[#fbbf24]'
                    : 'bg-[#0b7a4b] text-white hover:bg-[#09623d]'
                }`}
              >
                {autoPlay ? (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>Ver todo seguido</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  setMinimized(true);
                }}
                aria-label="Minimizar ayuda"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Cerrar ayuda"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Role-ordered minirecorridos quick switcher */}
          <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-0.5">
            {roleCatalog.map((item) => {
              const active = currentTourId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    selectTour(item.id, false);
                  }}
                  className={`shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-bold transition-colors ${
                    active
                      ? item.id === 'verificador' || item.id === 'crm'
                        ? 'bg-[#0b7a4b] text-white'
                        : 'bg-[#ff4d36] text-white'
                      : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Playback speed selector for video recording */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
            <span className="text-[10.5px] font-bold text-white/75">
              {autoPlay ? 'Reproduciendo · Filtros auto' : 'Velocidad vídeo:'}
            </span>
            <div
              role="group"
              aria-label="Velocidad de reproducción"
              className="flex items-center gap-1"
            >
              {TOUR_SPEED_OPTIONS.map((opt) => {
                const selected = playbackSpeed === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.title}
                    aria-pressed={selected}
                    onClick={() => setPlaybackSpeed(opt.id)}
                    className={`rounded-md px-2 py-0.5 text-[10.5px] font-extrabold tabular-nums transition-colors ${
                      selected
                        ? 'bg-[#fbbf24] text-[#06143d]'
                        : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Auto-play progress bar */}
          {autoPlay && (
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full bg-[#fbbf24] transition-all duration-75"
                style={{ width: `${autoPlayProgress}%` }}
              />
            </div>
          )}
        </div>

        {/* Body */}
        <div className="space-y-2.5 p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-base font-extrabold leading-snug text-[#06143d]">
              {current.title}
            </h3>
            {currentMultiCount > 0 && (
              <span className="shrink-0 rounded-md bg-[#ecfdf5] px-2 py-0.5 text-[11px] font-extrabold text-[#065f46] tabular-nums">
                {currentMultiCount} {currentMultiCount === 1 ? 'elegido' : 'elegidos'}
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-[#334155]">
            {current.summary}
          </p>

          <div className="rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2 text-xs font-semibold text-[#1e3a8a]">
            {current.howTo}
          </div>

          {current.bullets.length > 0 && (
            <ul className="space-y-1">
              {current.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-1.5 text-[11.5px] font-medium text-[#475569]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0b7a4b]"
                    aria-hidden="true"
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}

          {advanceNotice && (
            <div className="rounded-lg border border-[#a7f3d0] bg-[#ecfdf5] px-3 py-1.5 text-xs font-extrabold text-[#065f46]">
              {advanceNotice}
            </div>
          )}

          {!advanceNotice && current.advanceHint && (
            <p className="text-[11px] font-semibold text-[#0073b7]">
              {current.advanceHint}
            </p>
          )}

          {/* Footer navigation */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] pt-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="text-xs font-semibold text-[#64748b] hover:text-[#0f2342]"
              >
                Salir
              </button>
              <span className="text-[11px] font-bold text-[#94a3b8] tabular-nums">
                {safeIndex + 1} / {steps.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {safeIndex > 0 && (
                <button
                  type="button"
                  onClick={() => goToIndex(safeIndex - 1)}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-bold text-[#0f2342] hover:bg-[#f8fafc]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Anterior</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => goToIndex(safeIndex + 1)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#ff4d36] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#e63e28]"
              >
                <span>
                  {isLastStep
                    ? nextTourLabel
                      ? `Ir a ${nextTourLabel}`
                      : 'Terminar'
                    : 'Siguiente'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
