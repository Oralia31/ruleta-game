"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import confetti from "canvas-confetti";
import {
  Gift,
  History,
  Plus,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ROULETTE_SEGMENTS, type RouletteSegment } from "@/data/segments";
import {
  computeSpinTarget,
  getSegmentIndexAtRotation,
} from "@/lib/roulette-math";
import { createCustomSegment } from "@/lib/segment-helpers";
import { ResultModal } from "./ResultModal";
import { SegmentIcon } from "./SegmentIcon";

const WHEEL_CENTER = 250;
const WHEEL_RADIUS = 218;
const OUTER_BEZEL_RADIUS = 244;
const BULB_RADIUS = 231;
const BULB_COUNT = 28;
const SPIN_DURATION_MS = 5200;

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleInDegrees: number
) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180;
  return {
    x: Number((cx + radius * Math.cos(angleInRadians)).toFixed(3)),
    y: Number((cy + radius * Math.sin(angleInRadians)).toFixed(3)),
  };
}

function createWedgePath(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, radius, startAngle);
  const end = polarToCartesian(cx, cy, radius, endAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(3)} ${start.y.toFixed(3)}`,
    `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`,
    "Z",
  ].join(" ");
}

function getLineYPositions(lineCount: number): number[] {
  if (lineCount === 1) return [114];
  if (lineCount === 2) return [102, 124];
  return [90, 111, 132];
}

function triggerCelebrationConfetti(accentColor: string) {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const colors = [
    accentColor,
    "#F59E0B",
    "#E11D48",
    "#10B981",
    "#3B82F6",
    "#FFFFFF",
  ];

  confetti({
    particleCount: 75,
    spread: 70,
    origin: { y: 0.55 },
    colors,
    disableForReducedMotion: true,
  });

  setTimeout(() => {
    confetti({
      particleCount: 40,
      angle: 60,
      spread: 55,
      origin: { x: 0.15, y: 0.65 },
      colors,
      disableForReducedMotion: true,
    });
    confetti({
      particleCount: 40,
      angle: 120,
      spread: 55,
      origin: { x: 0.85, y: 0.65 },
      colors,
      disableForReducedMotion: true,
    });
  }, 180);
}

const STORAGE_KEY = "ruleta-intercambio-segments-v1";
const STORAGE_EVENT = "ruleta-segments-change";
const MIN_SEGMENTS = 2;

function getSegmentFontSize(count: number): string {
  if (count <= 8) return "14.5";
  if (count <= 11) return "12.5";
  return "10.5";
}

function subscribeToSegments(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getSegmentsSnapshot(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getSegmentsServerSnapshot(): string | null {
  return null;
}

function writeSegmentsStorage(next: RouletteSegment[] | null) {
  try {
    if (next === null) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // Ignorar errores de cuota o modo privado
  }
}

export function GiftRoulette() {
  const storedRaw = useSyncExternalStore(
    subscribeToSegments,
    getSegmentsSnapshot,
    getSegmentsServerSnapshot
  );

  const segments = useMemo<RouletteSegment[]>(() => {
    if (!storedRaw) return [...ROULETTE_SEGMENTS];
    try {
      const parsed = JSON.parse(storedRaw) as RouletteSegment[];
      if (Array.isArray(parsed) && parsed.length >= MIN_SEGMENTS) {
        return parsed;
      }
    } catch {
      // Ignorar JSON inválido
    }
    return [...ROULETTE_SEGMENTS];
  }, [storedRaw]);

  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [newOptionText, setNewOptionText] = useState<string>("");

  const segmentAngle = 360 / segments.length;

  // Inicia centrando ligeramente el primer segmento para que la ruleta luzca equilibrada al cargar
  const [rotation, setRotation] = useState<number>(
    -360 / ROULETTE_SEGMENTS.length / 2
  );
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [spinDurationMs, setSpinDurationMs] = useState<number>(SPIN_DURATION_MS);
  const [resultSegment, setResultSegment] = useState<RouletteSegment | null>(
    null
  );
  const [history, setHistory] = useState<RouletteSegment[]>([]);

  const wheelRef = useRef<HTMLDivElement>(null);
  const activeRotationRef = useRef<number>(-360 / ROULETTE_SEGMENTS.length / 2);
  const spinLockRef = useRef<boolean>(false);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finalizeSpin = useCallback(() => {
    if (!spinLockRef.current) return;
    spinLockRef.current = false;

    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    // Cálculo inverso desde la rotación final real: garantiza 100% de coincidencia con el puntero superior
    const landedIndex = getSegmentIndexAtRotation(
      activeRotationRef.current,
      segments.length
    );
    const winningSegment = segments[landedIndex];

    setIsSpinning(false);
    setResultSegment(winningSegment);
    setHistory((prev) => [winningSegment, ...prev].slice(0, 5));
    triggerCelebrationConfetti(winningSegment.color);
  }, [segments]);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const handleSpin = useCallback(() => {
    if (spinLockRef.current || isSpinning) return;

    spinLockRef.current = true;
    setResultSegment(null);
    setIsSpinning(true);

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const duration = prefersReducedMotion ? 250 : SPIN_DURATION_MS;
    setSpinDurationMs(duration);

    const { targetRotation } = computeSpinTarget(
      activeRotationRef.current,
      segments.length,
      {
        minExtraTurns: 5,
        maxExtraTurns: 8,
      }
    );

    activeRotationRef.current = targetRotation;
    setRotation(targetRotation);

    // Respaldo por si transitionend no se dispara (ej. cambio de pestaña o motion reducido)
    fallbackTimerRef.current = setTimeout(() => {
      finalizeSpin();
    }, duration + 120);
  }, [finalizeSpin, isSpinning, segments.length]);

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== wheelRef.current || e.propertyName !== "transform") return;
    finalizeSpin();
  };

  const handleAddOption = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSpinning) return;
    const trimmed = newOptionText.trim();
    if (!trimmed) return;

    const custom = createCustomSegment(trimmed, segments.length);
    writeSegmentsStorage([...segments, custom]);
    setNewOptionText("");
  };

  const handleRemoveOption = (id: string) => {
    if (isSpinning || segments.length <= MIN_SEGMENTS) return;
    writeSegmentsStorage(segments.filter((item) => item.id !== id));
  };

  const handleResetOptions = () => {
    if (isSpinning) return;
    writeSegmentsStorage(null);
  };

  const isDefaultList =
    segments.length === ROULETTE_SEGMENTS.length &&
    segments.every((seg, idx) => seg.id === ROULETTE_SEGMENTS[idx].id);

  return (
    <section
      aria-label="Ruleta de intercambio de regalos"
      className="flex w-full flex-col items-center justify-center gap-4 sm:gap-7"
    >
      {/* Contenedor principal de la ruleta */}
      <div className="relative mt-2 flex w-full max-w-[min(92vw,64dvh,540px)] items-center justify-center">
        {/* Halo luminoso festivo detrás de la ruleta */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-amber-500/25 via-rose-500/20 to-violet-500/25 blur-3xl"
        />

        {/* Puntero fijo en la parte superior (12 en punto) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-4 left-1/2 z-30 -translate-x-1/2 drop-shadow-[0_8px_14px_rgba(0,0,0,0.65)] sm:-top-5"
        >
          <svg
            width="52"
            height="62"
            viewBox="0 0 52 62"
            fill="none"
            className="h-12 w-10 sm:h-14 sm:w-12"
          >
            <defs>
              <linearGradient
                id="pointerGold"
                x1="26"
                y1="0"
                x2="26"
                y2="62"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="45%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
              <linearGradient
                id="pointerRuby"
                x1="26"
                y1="8"
                x2="26"
                y2="54"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="100%" stopColor="#BE123C" />
              </linearGradient>
            </defs>
            {/* Base y punta del puntero */}
            <path
              d="M26 60L7 22C3.5 14.5 8.8 4 17.5 4H34.5C43.2 4 48.5 14.5 45 22L26 60Z"
              fill="url(#pointerGold)"
              stroke="#FFFBEB"
              strokeWidth="2.5"
            />
            <path
              d="M26 51L12.5 21.5C10.5 17 13.8 10 19 10H33C38.2 10 41.5 17 39.5 21.5L26 51Z"
              fill="url(#pointerRuby)"
            />
            <circle
              cx="26"
              cy="19"
              r="5.5"
              fill="#FEF3C7"
              stroke="#92400E"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        {/* Disco giratorio */}
        <div
          ref={wheelRef}
          onTransitionEnd={handleTransitionEnd}
          className="relative aspect-square w-full rounded-full shadow-[0_24px_70px_rgba(0,0,0,0.65),0_0_0_6px_rgba(251,191,36,0.22)] will-change-transform"
          style={{
            transform: `rotate(${rotation.toFixed(4)}deg)`,
            transition: isSpinning
              ? `transform ${spinDurationMs}ms cubic-bezier(0.12, 0.85, 0.18, 1)`
              : "none",
          }}
        >
          <svg
            viewBox="0 0 500 500"
            className="h-full w-full select-none overflow-visible"
            role="img"
            aria-label="Ruleta de feria con 7 opciones para intercambio de regalos"
          >
            <defs>
              {/* Bisel metálico dorado de feria */}
              <linearGradient
                id="carnivalBezel"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="30%" stopColor="#D97706" />
                <stop offset="65%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>

              {/* Sombra radial sutil para dar profundidad 3D a los segmentos */}
              <radialGradient id="wheelDepth" cx="50%" cy="50%" r="50%">
                <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.1" />
                <stop offset="82%" stopColor="#000000" stopOpacity="0.02" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.24" />
              </radialGradient>
            </defs>

            {/* Aro exterior */}
            <circle
              cx={WHEEL_CENTER}
              cy={WHEEL_CENTER}
              r={OUTER_BEZEL_RADIUS}
              fill="url(#carnivalBezel)"
              stroke="#78350F"
              strokeWidth="3"
            />

            {/* Aro interior oscuro detrás de los focos */}
            <circle
              cx={WHEEL_CENTER}
              cy={WHEEL_CENTER}
              r={222}
              fill="#1E1033"
            />

            {/* Focos de feria alrededor del bisel */}
            {Array.from({ length: BULB_COUNT }).map((_, idx) => {
              const bulbAngle = (360 / BULB_COUNT) * idx;
              const pos = polarToCartesian(
                WHEEL_CENTER,
                WHEEL_CENTER,
                BULB_RADIUS,
                bulbAngle
              );
              const isEven = idx % 2 === 0;
              return (
                <circle
                  key={`bulb-${idx}`}
                  cx={pos.x}
                  cy={pos.y}
                  r={isEven ? 4.3 : 3.6}
                  fill={isEven ? "#FEF08A" : "#FDE047"}
                  stroke="#92400E"
                  strokeWidth="1"
                  className={
                    isEven ? "carnival-bulb-a" : "carnival-bulb-b"
                  }
                />
              );
            })}

            {/* Los 7 segmentos dinámicos */}
            {segments.map((segment, index) => {
              const startAngle = index * segmentAngle;
              const endAngle = (index + 1) * segmentAngle;
              const centerAngle = (index + 0.5) * segmentAngle;
              const lineYs = getLineYPositions(segment.lines.length);

              return (
                <g key={segment.id}>
                  <path
                    d={createWedgePath(
                      WHEEL_CENTER,
                      WHEEL_CENTER,
                      WHEEL_RADIUS,
                      startAngle,
                      endAngle
                    )}
                    fill={segment.color}
                    stroke="#FFFBEB"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />

                  {/* Etiqueta del segmento orientada tangencialmente para leerse horizontal bajo el puntero */}
                  <g
                    transform={`rotate(${centerAngle.toFixed(4)} ${WHEEL_CENTER} ${WHEEL_CENTER})`}
                  >
                    <text
                      x={WHEEL_CENTER}
                      textAnchor="middle"
                      fill={segment.textColor}
                      fontWeight="800"
                      fontSize={getSegmentFontSize(segments.length)}
                      letterSpacing="-0.01em"
                      style={{
                        paintOrder: "stroke",
                        stroke:
                          segment.textColor === "#FFFFFF"
                            ? "rgba(0,0,0,0.28)"
                            : "rgba(255,255,255,0.22)",
                        strokeWidth: "2px",
                        strokeLinejoin: "round",
                      }}
                    >
                      {segment.lines.map((line, lineIdx) => (
                        <tspan
                          key={`${segment.id}-line-${lineIdx}`}
                          x={WHEEL_CENTER}
                          y={lineYs[lineIdx]}
                        >
                          {line}
                        </tspan>
                      ))}
                    </text>

                    {/* Detalle decorativo hacia el centro del segmento */}
                    <circle
                      cx={WHEEL_CENTER}
                      cy={160}
                      r="3.2"
                      fill={segment.accentColor}
                      opacity="0.9"
                    />
                  </g>
                </g>
              );
            })}

            {/* Capa de profundidad 3D sobre los segmentos */}
            <circle
              cx={WHEEL_CENTER}
              cy={WHEEL_CENTER}
              r={WHEEL_RADIUS}
              fill="url(#wheelDepth)"
              pointerEvents="none"
            />

            {/* Aro dorado central que enmarca el botón */}
            <circle
              cx={WHEEL_CENTER}
              cy={WHEEL_CENTER}
              r={68}
              fill="url(#carnivalBezel)"
              stroke="#FFFBEB"
              strokeWidth="2.5"
            />
          </svg>
        </div>

        {/* Botón circular central integrado visualmente en la ruleta */}
        <button
          type="button"
          onClick={handleSpin}
          disabled={isSpinning}
          aria-label={
            isSpinning
              ? "La ruleta está girando"
              : "Girar la ruleta de intercambio de regalos"
          }
          className={`group absolute z-20 flex h-[26.5%] w-[26.5%] min-h-[72px] min-w-[72px] touch-manipulation select-none flex-col items-center justify-center rounded-full border-[3px] border-amber-100/90 text-center shadow-[0_10px_28px_rgba(0,0,0,0.55),inset_0_2px_6px_rgba(255,255,255,0.5)] [-webkit-tap-highlight-color:transparent] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300 ${
            isSpinning
              ? "cursor-not-allowed scale-95 bg-gradient-to-b from-amber-600 via-amber-700 to-amber-900 text-amber-100 shadow-[0_0_24px_rgba(245,158,11,0.45)]"
              : "cursor-pointer bg-gradient-to-b from-rose-500 via-rose-600 to-rose-800 text-white hover:scale-105 hover:from-rose-400 hover:via-rose-500 hover:to-rose-700 hover:shadow-[0_0_34px_rgba(251,113,133,0.65)] active:scale-95"
          }`}
        >
          <Gift
            className={`mb-0.5 h-5 w-5 min-[380px]:mb-1 min-[380px]:h-6 min-[380px]:w-6 sm:h-8 sm:w-8 ${
              isSpinning
                ? "animate-bounce text-amber-200"
                : "text-amber-200 transition-transform duration-200 group-hover:rotate-6 group-hover:scale-110"
            }`}
            aria-hidden="true"
          />
          <span className="font-display text-[10px] font-extrabold tracking-wide uppercase min-[380px]:text-xs sm:text-sm sm:tracking-wider">
            {isSpinning ? "GIRANDO..." : "GIRAR"}
          </span>
        </button>
      </div>

      {/* Historial reciente discreto debajo de la ruleta */}
      <div className="flex min-h-[44px] w-full max-w-xl flex-wrap items-center justify-center gap-2 px-2">
        {history.length === 0 ? (
          <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs text-indigo-100/75 sm:text-sm">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            Presiona <strong className="text-amber-200">GIRAR</strong> en el
            centro para comenzar el intercambio
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-200/70">
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              Últimos giros:
            </span>
            {history.slice(0, 3).map((item, idx) => (
              <span
                key={`${item.id}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm"
              >
                <span
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full"
                  style={{ backgroundColor: item.color, color: item.textColor }}
                >
                  <SegmentIcon name={item.iconName} className="h-2.5 w-2.5" />
                </span>
                {item.label}
              </span>
            ))}
            {!isSpinning && (
              <button
                type="button"
                onClick={handleSpin}
                className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/25"
              >
                <RotateCw className="h-3 w-3" aria-hidden="true" />
                Girar
              </button>
            )}
          </div>
        )}
      </div>

      {/* Controles para personalizar opciones */}
      <div className="flex w-full max-w-xl flex-col items-center gap-3 px-2">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setIsEditorOpen((prev) => !prev)}
            aria-expanded={isEditorOpen}
            className="inline-flex touch-manipulation items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white shadow-sm backdrop-blur-sm transition-colors hover:bg-white/20 sm:text-sm"
          >
            <SlidersHorizontal
              className="h-3.5 w-3.5 text-amber-300"
              aria-hidden="true"
            />
            {isEditorOpen
              ? "Ocultar opciones"
              : `Agregar o editar opciones (${segments.length})`}
          </button>
        </div>

        {isEditorOpen && (
          <div className="w-full rounded-2xl border border-amber-300/25 bg-[#1b1036]/90 p-4 shadow-xl backdrop-blur-md sm:p-5">
            <form
              onSubmit={handleAddOption}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <label htmlFor="new-option-input" className="sr-only">
                Nueva opción para la ruleta
              </label>
              <input
                id="new-option-input"
                type="text"
                value={newOptionText}
                onChange={(e) => setNewOptionText(e.target.value)}
                disabled={isSpinning}
                maxLength={60}
                placeholder="Ej. Roba un regalo o abre uno..."
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-indigo-200/50 focus:border-amber-300 focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isSpinning || !newOptionText.trim()}
                className="inline-flex touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Agregar
              </button>
            </form>

            <ul className="mt-4 flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
              {segments.map((seg, index) => (
                <li
                  key={seg.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs sm:text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/40"
                      style={{ backgroundColor: seg.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium text-white">
                      {index + 1}. {seg.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(seg.id)}
                    disabled={isSpinning || segments.length <= MIN_SEGMENTS}
                    aria-label={`Eliminar opción ${seg.label}`}
                    title={
                      segments.length <= MIN_SEGMENTS
                        ? "Debe haber al menos 2 opciones"
                        : "Eliminar opción"
                    }
                    className="inline-flex h-8 w-8 shrink-0 touch-manipulation items-center justify-center rounded-lg text-rose-200/80 transition-colors hover:bg-rose-500/20 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-indigo-200/70">
              <span>
                {segments.length} opciones ·{" "}
                {(100 / segments.length).toFixed(1)}% cada una
              </span>
              {!isDefaultList && (
                <button
                  type="button"
                  onClick={handleResetOptions}
                  disabled={isSpinning}
                  className="inline-flex touch-manipulation items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 font-semibold text-amber-200 transition-colors hover:bg-white/20 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Restaurar 7 originales
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-indigo-200/55">
        {segments.length} segmentos con la misma probabilidad (1/{segments.length}{" "}
        cada uno)
      </p>

      <ResultModal
        segment={resultSegment}
        onClose={() => setResultSegment(null)}
        onSpinAgain={handleSpin}
      />
    </section>
  );
}
