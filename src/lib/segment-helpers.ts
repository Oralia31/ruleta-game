import type { RouletteSegment } from "@/data/segments";

const CUSTOM_PALETTE: ReadonlyArray<{
  color: string;
  textColor: string;
  accentColor: string;
}> = [
  { color: "#0D9488", textColor: "#FFFFFF", accentColor: "#99F6E4" }, // Turquesa
  { color: "#E11D48", textColor: "#FFFFFF", accentColor: "#FDA4AF" }, // Carmesí
  { color: "#F59E0B", textColor: "#1F1209", accentColor: "#FEF3C7" }, // Ámbar
  { color: "#4F46E5", textColor: "#FFFFFF", accentColor: "#C7D2FE" }, // Índigo
  { color: "#059669", textColor: "#FFFFFF", accentColor: "#A7F3D0" }, // Esmeralda
  { color: "#DB2777", textColor: "#FFFFFF", accentColor: "#FBCFE8" }, // Magenta
  { color: "#2563EB", textColor: "#FFFFFF", accentColor: "#BFDBFE" }, // Zafiro
  { color: "#EA580C", textColor: "#FFFFFF", accentColor: "#FED7AA" }, // Mandarina
  { color: "#7C3AED", textColor: "#FFFFFF", accentColor: "#DDD6FE" }, // Violeta
];

/**
 * Divide una etiqueta en hasta 3 líneas balanceadas para que quepa dentro del segmento SVG.
 */
export function wrapSegmentLabel(
  label: string,
  maxCharsPerLine = 13
): string[] {
  const clean = label.trim().replace(/\s+/g, " ");
  if (!clean) return [""];
  if (clean.length <= maxCharsPerLine) return [clean];

  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (!current) {
      current =
        word.length > maxCharsPerLine + 2
          ? `${word.slice(0, maxCharsPerLine + 1)}…`
          : word;
      continue;
    }

    if (`${current} ${word}`.length <= maxCharsPerLine) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      if (lines.length === 2) {
        // Tercera y última línea disponible
        const remaining = words.slice(i).join(" ");
        current =
          remaining.length > maxCharsPerLine + 1
            ? `${remaining.slice(0, maxCharsPerLine)}…`
            : remaining;
        break;
      }
      current =
        word.length > maxCharsPerLine + 2
          ? `${word.slice(0, maxCharsPerLine + 1)}…`
          : word;
    }
  }

  if (current && lines.length < 3) {
    lines.push(current);
  }

  return lines;
}

/**
 * Crea un nuevo segmento personalizado con un ID único y un color festivo.
 */
export function createCustomSegment(
  label: string,
  existingCount: number
): RouletteSegment {
  const trimmed = label.trim().replace(/\s+/g, " ");
  const palette = CUSTOM_PALETTE[existingCount % CUSTOM_PALETTE.length];
  const uniqueSuffix =
    typeof globalThis !== "undefined" &&
    globalThis.crypto &&
    typeof globalThis.crypto.randomUUID === "function"
      ? globalThis.crypto.randomUUID().slice(0, 8)
      : `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  return {
    id: `custom-${uniqueSuffix}`,
    label: trimmed,
    lines: wrapSegmentLabel(trimmed),
    description: "Opción personalizada agregada para este intercambio.",
    color: palette.color,
    textColor: palette.textColor,
    accentColor: palette.accentColor,
    iconName: "sparkles",
  };
}
