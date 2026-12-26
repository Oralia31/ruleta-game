export interface RouletteSegment {
  /** Identificador único para distinguir incluso opciones con texto idéntico */
  id: string;
  /** Texto exacto de la instrucción */
  label: string;
  /** Líneas pre-ajustadas para renderizado legible dentro del segmento SVG */
  lines: string[];
  /** Descripción breve mostrada en el modal de resultado */
  description: string;
  /** Color de fondo del segmento */
  color: string;
  /** Color de texto con contraste accesible sobre `color` */
  textColor: string;
  /** Color de acento para badges y detalles */
  accentColor: string;
  /** Nombre del icono representativo */
  iconName:
    | "undo"
    | "users"
    | "arrow-left"
    | "arrow-right"
    | "gift"
    | "shuffle"
    | "sparkles";
}

/**
 * Arreglo exacto de las 7 opciones de la ruleta.
 * IMPORTANTE: "Pásalo a 3 personas." aparece dos veces como segmentos independientes
 * con distinto `id` para garantizar probabilidad uniforme de 1/7 (~14.29%) por segmento.
 */
export const ROULETTE_SEGMENTS: readonly RouletteSegment[] = [
  {
    id: "regresa-1",
    label: "Regresa 1.",
    lines: ["Regresa 1."],
    description:
      "Devuelve el regalo a la persona anterior o retrocede un turno en la ronda.",
    color: "#E11D48", // Rojo Carmesí Festivo
    textColor: "#FFFFFF",
    accentColor: "#FDA4AF",
    iconName: "undo",
  },
  {
    id: "pasalo-3-a",
    label: "Pásalo a 3 personas.",
    lines: ["Pásalo a 3", "personas."],
    description:
      "¡A mover regalos! Pasa este regalo saltando 3 lugares en la ronda.",
    color: "#F59E0B", // Dorado Ámbar Feria
    textColor: "#1F1209",
    accentColor: "#FEF3C7",
    iconName: "users",
  },
  {
    id: "rola-izquierda",
    label: "Rola 1 a la persona de la izquierda.",
    lines: ["Rola 1 a la", "persona de", "la izquierda."],
    description:
      "Entrega tu regalo a quien está sentado inmediatamente a tu izquierda.",
    color: "#059669", // Verde Esmeralda
    textColor: "#FFFFFF",
    accentColor: "#A7F3D0",
    iconName: "arrow-left",
  },
  {
    id: "rola-derecha",
    label: "Rola 1 a la persona de la derecha.",
    lines: ["Rola 1 a la", "persona de", "la derecha."],
    description:
      "Entrega tu regalo a quien está sentado inmediatamente a tu derecha.",
    color: "#2563EB", // Azul Zafiro
    textColor: "#FFFFFF",
    accentColor: "#BFDBFE",
    iconName: "arrow-right",
  },
  {
    id: "te-quedas",
    label: "Te quedas con el regalo.",
    lines: ["Te quedas", "con el", "regalo."],
    description:
      "¡Felicidades! Este regalo se queda contigo por ahora.",
    color: "#7C3AED", // Violeta Real
    textColor: "#FFFFFF",
    accentColor: "#DDD6FE",
    iconName: "gift",
  },
  {
    id: "intercambialo",
    label: "Intercámbialo con quien quieras.",
    lines: ["Intercámbialo", "con quien", "quieras."],
    description:
      "Elige libremente a cualquier participante del grupo y cambia tu regalo por el suyo.",
    color: "#DB2777", // Magenta Celebración
    textColor: "#FFFFFF",
    accentColor: "#FBCFE8",
    iconName: "shuffle",
  },
  {
    id: "pasalo-3-b",
    label: "Pásalo a 3 personas.",
    lines: ["Pásalo a 3", "personas."],
    description:
      "¡A mover regalos! Pasa este regalo saltando 3 lugares en la ronda.",
    color: "#EA580C", // Naranja Mandarina
    textColor: "#FFFFFF",
    accentColor: "#FED7AA",
    iconName: "sparkles",
  },
] as const;
