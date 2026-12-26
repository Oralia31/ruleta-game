export interface SpinTargetResult {
  /** Índice del segmento seleccionado (0 .. segmentCount - 1) */
  selectedIndex: number;
  /** Rotación CSS acumulada final en grados (siempre creciente en sentido horario) */
  targetRotation: number;
  /** Vueltas completas adicionales aplicadas (entre 5 y 8) */
  extraTurns: number;
  /** Ángulo de cada segmento en grados (360 / segmentCount) */
  segmentAngle: number;
}

/**
 * Normaliza cualquier ángulo en grados al rango [0, 360).
 */
export function normalizeAngle(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

/**
 * Genera un número flotante uniforme en [0, 1) usando crypto.getRandomValues cuando está disponible.
 */
export function secureRandomUnit(): number {
  if (
    typeof globalThis !== "undefined" &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === "function"
  ) {
    const buffer = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buffer);
    return buffer[0] / 4294967296; // 2^32
  }
  return Math.random();
}

/**
 * Selecciona un índice uniforme entre 0 y segmentCount - 1 (probabilidad exacta 1/N).
 */
export function pickUniformSegmentIndex(
  segmentCount: number,
  randomFn: () => number = secureRandomUnit
): number {
  if (!Number.isInteger(segmentCount) || segmentCount <= 0) {
    throw new Error("segmentCount must be a positive integer");
  }
  const index = Math.floor(randomFn() * segmentCount);
  return Math.min(index, segmentCount - 1);
}

/**
 * Calcula la rotación CSS final para que el segmento `selectedIndex` quede
 * exactamente debajo del puntero fijo superior (0° en pantalla).
 *
 * Convención geométrica:
 * - El segmento i abarca [i * Δ, (i + 1) * Δ) en coordenadas locales de la ruleta,
 *   medido en sentido horario desde las 12 en punto (0°).
 * - Al aplicar CSS `rotate(R deg)` (positivo = horario), el ángulo local que
 *   queda debajo del puntero superior (0° pantalla) es:
 *     localAtPointer = normalizeAngle(-R)
 * - Para que el segmento `selectedIndex` quede bajo el puntero con un margen
 *   seguro respecto a sus bordes, apuntamos al centro del segmento más una
 *   pequeña variación aleatoria dentro de ±28% de la mitad del segmento.
 */
export function computeSpinTarget(
  currentRotation: number,
  segmentCount: number,
  options?: {
    selectedIndex?: number;
    randomFn?: () => number;
    minExtraTurns?: number;
    maxExtraTurns?: number;
  }
): SpinTargetResult {
  const randomFn = options?.randomFn ?? secureRandomUnit;
  const minTurns = options?.minExtraTurns ?? 5;
  const maxTurns = options?.maxExtraTurns ?? 8;

  const selectedIndex =
    options?.selectedIndex ?? pickUniformSegmentIndex(segmentCount, randomFn);
  const segmentAngle = 360 / segmentCount;

  // Variación segura dentro del segmento (±28% del ancho total -> siempre lejos de bordes)
  const safeJitter = (randomFn() - 0.5) * 2 * (segmentAngle * 0.25);
  const targetLocalAngle = (selectedIndex + 0.5) * segmentAngle + safeJitter;

  // Queremos normalizeAngle(-targetRotation) === normalizeAngle(targetLocalAngle)
  const desiredMod = normalizeAngle(-targetLocalAngle);
  const currentMod = normalizeAngle(currentRotation);
  const alignmentDelta = normalizeAngle(desiredMod - currentMod);

  // Entero entre minTurns y maxTurns inclusive (por defecto 5, 6, 7 u 8 vueltas completas)
  const turnSpan = maxTurns - minTurns + 1;
  const extraTurns = minTurns + Math.floor(randomFn() * turnSpan);

  const targetRotation = currentRotation + extraTurns * 360 + alignmentDelta;

  return {
    selectedIndex,
    targetRotation,
    extraTurns,
    segmentAngle,
  };
}

/**
 * Dado el ángulo de rotación CSS actual de la ruleta, determina qué índice
 * de segmento está exactamente debajo del puntero superior (0°).
 */
export function getSegmentIndexAtRotation(
  rotationDegrees: number,
  segmentCount: number
): number {
  const segmentAngle = 360 / segmentCount;
  const localAngleAtPointer = normalizeAngle(-rotationDegrees);
  const rawIndex = Math.floor(localAngleAtPointer / segmentAngle);
  return ((rawIndex % segmentCount) + segmentCount) % segmentCount;
}
