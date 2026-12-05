"use client";

import type { ReactNode } from "react";

interface MascotProps {
  className?: string;
}

interface MascotTileProps {
  children: ReactNode;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Tactile dark-glass icon tile with a subtle hover micro-bounce framing
 * each 16x16 pixel-art geometric mascot.
 */
export function MascotTile({
  children,
  size = "sm",
  className = "",
}: MascotTileProps) {
  const padding = size === "md" ? "p-1.5" : "p-1";
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-stone-900/15 bg-zinc-900/90 shadow-inner transition-transform duration-150 group-hover:-translate-y-0.5 hover:-translate-y-0.5 motion-reduce:transition-none dark:border-white/10 dark:bg-zinc-900/80 ${padding} ${className}`}
    >
      {children}
    </span>
  );
}

/**
 * 16x16 Orange Winking Hexagon mascot for the Tutor mode and brand badge.
 */
export function TutorHexMascot({ className = "h-5 w-5" }: MascotProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* Subtle drop shadow */}
      <rect x="4" y="14" width="8" height="1" fill="#000000" fillOpacity="0.45" />
      {/* Hexagon body */}
      <rect x="5" y="1" width="6" height="1" fill="#FDBA74" />
      <rect x="4" y="2" width="8" height="1" fill="#FDBA74" />
      <rect x="3" y="3" width="10" height="1" fill="#F2613F" />
      <rect x="2" y="4" width="12" height="7" fill="#F2613F" />
      <rect x="3" y="11" width="10" height="2" fill="#F2613F" />
      <rect x="4" y="13" width="8" height="1" fill="#9B3922" />
      {/* Right-edge pixel shading */}
      <rect x="13" y="5" width="1" height="6" fill="#9B3922" />
      <rect x="12" y="11" width="1" height="2" fill="#9B3922" />
      {/* Top highlight pixels */}
      <rect x="4" y="3" width="3" height="1" fill="#FDBA74" />
      {/* Left eye (open) */}
      <rect x="5" y="6" width="1" height="2" fill="#181816" />
      <rect x="5" y="6" width="1" height="1" fill="#FFF7ED" fillOpacity="0.4" />
      {/* Right eye (cute wink) */}
      <rect x="9" y="7" width="2" height="1" fill="#181816" />
      {/* Pixel smile */}
      <rect x="6" y="10" width="4" height="1" fill="#181816" />
      <rect x="5" y="9" width="1" height="1" fill="#181816" />
      <rect x="10" y="9" width="1" height="1" fill="#181816" />
    </svg>
  );
}

/**
 * 16x16 Lavender Smiling Ghost/Jelly mascot for Tools / Workbench.
 */
export function ToolsGhostMascot({ className = "h-5 w-5" }: MascotProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="4" y="14" width="8" height="1" fill="#000000" fillOpacity="0.45" />
      {/* Dome */}
      <rect x="5" y="2" width="6" height="1" fill="#DDD6FE" />
      <rect x="4" y="3" width="8" height="1" fill="#DDD6FE" />
      <rect x="3" y="4" width="10" height="8" fill="#A78BFA" />
      {/* Scalloped jelly base */}
      <rect x="3" y="12" width="2" height="1" fill="#7C3AED" />
      <rect x="7" y="12" width="2" height="1" fill="#7C3AED" />
      <rect x="11" y="12" width="2" height="1" fill="#7C3AED" />
      {/* Shading */}
      <rect x="12" y="5" width="1" height="7" fill="#7C3AED" />
      <rect x="4" y="4" width="2" height="1" fill="#DDD6FE" />
      {/* Eyes */}
      <rect x="5" y="6" width="1" height="2" fill="#181816" />
      <rect x="10" y="6" width="1" height="2" fill="#181816" />
      {/* Smile */}
      <rect x="6" y="9" width="4" height="1" fill="#181816" />
    </svg>
  );
}

/**
 * 16x16 Cyan Smiling Cube mascot for Code Lab.
 */
export function CodeLabCubeMascot({ className = "h-5 w-5" }: MascotProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="14" width="10" height="1" fill="#000000" fillOpacity="0.45" />
      {/* Top bevel */}
      <rect x="3" y="2" width="10" height="2" fill="#99F6E4" />
      {/* Main cube face */}
      <rect x="3" y="4" width="9" height="9" fill="#2DD4BF" />
      {/* Right shaded side */}
      <rect x="12" y="4" width="1" height="9" fill="#0D9488" />
      <rect x="3" y="12" width="9" height="1" fill="#0D9488" />
      {/* Cute eyes & smile */}
      <rect x="5" y="6" width="1" height="2" fill="#0F172A" />
      <rect x="9" y="6" width="1" height="2" fill="#0F172A" />
      <rect x="5" y="9" width="1" height="1" fill="#0F172A" />
      <rect x="9" y="9" width="1" height="1" fill="#0F172A" />
      <rect x="6" y="10" width="3" height="1" fill="#0F172A" />
    </svg>
  );
}

/**
 * 16x16 Pink Smiling Orb mascot for History / About.
 */
export function HistoryOrbMascot({ className = "h-5 w-5" }: MascotProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="5" y="14" width="6" height="1" fill="#000000" fillOpacity="0.45" />
      {/* Orb shape */}
      <rect x="5" y="2" width="6" height="1" fill="#FBCFE8" />
      <rect x="3" y="3" width="10" height="2" fill="#F472B6" />
      <rect x="2" y="5" width="12" height="5" fill="#F472B6" />
      <rect x="3" y="10" width="10" height="2" fill="#F472B6" />
      <rect x="5" y="12" width="6" height="1" fill="#DB2777" />
      {/* Highlight & bottom arc shading */}
      <rect x="4" y="4" width="2" height="1" fill="#FBCFE8" />
      <rect x="12" y="10" width="1" height="2" fill="#DB2777" />
      <rect x="13" y="7" width="1" height="3" fill="#DB2777" />
      {/* Eyes + rosy cheeks + smile */}
      <rect x="5" y="6" width="1" height="2" fill="#181816" />
      <rect x="10" y="6" width="1" height="2" fill="#181816" />
      <rect x="4" y="8" width="1" height="1" fill="#FBCFE8" />
      <rect x="11" y="8" width="1" height="1" fill="#FBCFE8" />
      <rect x="6" y="9" width="4" height="1" fill="#181816" />
    </svg>
  );
}
