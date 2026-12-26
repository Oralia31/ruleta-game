import {
  ArrowLeft,
  ArrowRight,
  Gift,
  Shuffle,
  Sparkles,
  Undo2,
  Users,
} from "lucide-react";
import type { RouletteSegment } from "@/data/segments";

interface SegmentIconProps {
  name: RouletteSegment["iconName"];
  className?: string;
}

export function SegmentIcon({ name, className = "w-6 h-6" }: SegmentIconProps) {
  switch (name) {
    case "undo":
      return <Undo2 className={className} aria-hidden="true" />;
    case "users":
      return <Users className={className} aria-hidden="true" />;
    case "arrow-left":
      return <ArrowLeft className={className} aria-hidden="true" />;
    case "arrow-right":
      return <ArrowRight className={className} aria-hidden="true" />;
    case "gift":
      return <Gift className={className} aria-hidden="true" />;
    case "shuffle":
      return <Shuffle className={className} aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className={className} aria-hidden="true" />;
  }
}
