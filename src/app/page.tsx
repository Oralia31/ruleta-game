import { Gift, Sparkles, Star } from "lucide-react";
import { GiftRoulette } from "@/components/GiftRoulette";

export default function Home() {
  return (
    <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-between overflow-x-clip bg-[radial-gradient(circle_at_top,_#341862_0%,_#1a0d38_48%,_#0d071d_100%)] px-3 py-4 sm:px-6 sm:py-8">
      {/* Decoración sutil de fondo: luces, estrellas y regalos */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-rose-500/15 blur-3xl" />
        <div className="absolute -right-24 top-1/4 h-80 w-80 rounded-full bg-amber-400/12 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

        <Star className="festive-float absolute left-[8%] top-[14%] hidden h-6 w-6 text-amber-300/25 sm:block" />
        <Gift className="festive-float-delayed absolute right-[9%] top-[18%] hidden h-8 w-8 rotate-12 text-rose-300/20 sm:block" />
        <Sparkles className="festive-float-delayed absolute bottom-[16%] left-[10%] hidden h-7 w-7 text-amber-200/20 md:block" />
        <Gift className="festive-float absolute bottom-[14%] right-[11%] hidden h-7 w-7 -rotate-12 text-emerald-300/20 md:block" />
      </div>

      {/* Encabezado compacto */}
      <header className="relative z-10 flex flex-col items-center text-center">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-amber-200 shadow-sm backdrop-blur-sm">
          <Gift className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          Juego de Intercambio de Regalos
        </div>
        <h1 className="font-display bg-gradient-to-b from-white via-amber-50 to-amber-200 bg-clip-text text-3xl font-bold tracking-tight text-transparent drop-shadow-sm sm:text-4xl md:text-5xl">
          Ruleta de Regalos
        </h1>
      </header>

      {/* Ruleta principal centrada */}
      <main className="relative z-10 my-4 flex w-full flex-1 items-center justify-center">
        <GiftRoulette />
      </main>

      {/* Pie discreto */}
      <footer className="relative z-10 text-center text-xs text-indigo-200/50">
        7 segmentos con la misma probabilidad (1/7 cada uno)
      </footer>
    </div>
  );
}
