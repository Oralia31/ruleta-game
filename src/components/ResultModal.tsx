"use client";

import { useEffect, useId, useRef } from "react";
import { PartyPopper, RotateCw, X } from "lucide-react";
import type { RouletteSegment } from "@/data/segments";
import { SegmentIcon } from "./SegmentIcon";

interface ResultModalProps {
  segment: RouletteSegment | null;
  onClose: () => void;
  onSpinAgain: () => void;
}

export function ResultModal({
  segment,
  onClose,
  onSpinAgain,
}: ResultModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (segment) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [segment]);

  // Fallback de light-dismiss para navegadores sin soporte nativo de `closedby="any"` (ej. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  const handleDialogClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      className="result-dialog m-auto max-h-[90dvh] w-[min(92vw,28rem)] overflow-y-auto rounded-3xl border border-amber-300/35 bg-gradient-to-b from-[#231444] via-[#1a0f33] to-[#120a24] p-0 text-white shadow-[0_25px_70px_rgba(0,0,0,0.75)]"
    >
      {segment && (
        <div className="relative overflow-hidden p-6 sm:p-8">
          {/* Brillo superior decorativo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
            style={{ backgroundColor: segment.color }}
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar resultado"
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative flex flex-col items-center text-center">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/15 px-3 py-1 text-xs font-semibold tracking-wider text-amber-200 uppercase">
              <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" />
              Resultado del giro
            </div>

            <div
              className="mb-5 flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-white/30 shadow-lg"
              style={{
                backgroundColor: segment.color,
                color: segment.textColor,
              }}
            >
              <SegmentIcon name={segment.iconName} className="h-10 w-10" />
            </div>

            <h1
              id={titleId}
              className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl"
            >
              {segment.label}
            </h1>

            <p className="mt-3 max-w-xs text-sm leading-relaxed text-indigo-100/80 sm:text-base">
              {segment.description}
            </p>

            <div className="mt-7 flex w-full flex-col gap-3 sm:flex-row">
              <button
                type="button"
                autoFocus
                onClick={onClose}
                className="inline-flex flex-1 items-center justify-center rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              >
                ¡Listo!
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSpinAgain();
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/25 transition-transform hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              >
                <RotateCw className="h-4 w-4" aria-hidden="true" />
                Girar otra vez
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
