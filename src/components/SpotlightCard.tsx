"use client";

import type { ReactNode } from "react";

export type SpotlightAccent = "orange" | "lavender" | "cyan" | "pink";

interface SpotlightCardProps {
  title: string;
  subtitle: string;
  meta: string;
  accent: SpotlightAccent;
  mascot: ReactNode;
  onClick?: () => void;
}

const ACCENT_STYLES: Record<
  SpotlightAccent,
  { dotClass: string; radialGlow: string }
> = {
  orange: {
    dotClass: "bg-[#F2613F]",
    radialGlow:
      "radial-gradient(circle at center, rgba(242, 97, 63, 0.34) 0%, rgba(242, 97, 63, 0.1) 46%, transparent 74%)",
  },
  lavender: {
    dotClass: "bg-[#A78BFA]",
    radialGlow:
      "radial-gradient(circle at center, rgba(167, 139, 250, 0.34) 0%, rgba(167, 139, 250, 0.1) 46%, transparent 74%)",
  },
  cyan: {
    dotClass: "bg-[#2DD4BF]",
    radialGlow:
      "radial-gradient(circle at center, rgba(45, 212, 191, 0.34) 0%, rgba(45, 212, 191, 0.1) 46%, transparent 74%)",
  },
  pink: {
    dotClass: "bg-[#F472B6]",
    radialGlow:
      "radial-gradient(circle at center, rgba(244, 114, 182, 0.34) 0%, rgba(244, 114, 182, 0.1) 46%, transparent 74%)",
  },
};

/**
 * Showcase card featuring concentric bottom-right corner rings and a hover-activated
 * radial glow framing a crisp pixel-art geometric mascot.
 */
export function SpotlightCard({
  title,
  subtitle,
  meta,
  accent,
  mascot,
  onClick,
}: SpotlightCardProps) {
  const accentStyle = ACCENT_STYLES[accent];

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex min-h-[180px] w-full flex-col justify-between overflow-hidden rounded-2xl border border-stone-900/10 bg-[#FFFDF9] p-6 text-left shadow-2xs transition-colors duration-300 hover:border-stone-900/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94E2A] dark:border-white/10 dark:bg-[#0F0F11] dark:hover:border-white/20"
    >
      {/* Left Content */}
      <div className="relative z-10 pr-20">
        <h2 className="text-lg font-semibold tracking-tight text-[#181816] dark:text-[#F3F2EE]">
          {title}
        </h2>
        <p className="mt-1 text-sm text-[#5C584F] dark:text-[#9E9B93]">
          {subtitle}
        </p>
      </div>

      {/* Bottom Metadata Row */}
      <div className="relative z-10 mt-6 flex items-center gap-2 pr-20">
        <span
          aria-hidden="true"
          className={`h-2 w-2 shrink-0 rounded-full ${accentStyle.dotClass}`}
        />
        <span className="font-mono text-[11px] font-medium text-[#5C584F] dark:text-[#9E9B93]">
          {meta}
        </span>
      </div>

      {/* Bottom-Right Concentric Rings + Mascot Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-5 -bottom-5 flex items-center justify-center transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none"
      >
        <div className="rounded-[44px] border border-stone-900/[0.07] p-3 transition-colors duration-500 group-hover:border-stone-900/20 dark:border-white/[0.06] dark:group-hover:border-white/20">
          <div className="rounded-[34px] border border-stone-900/[0.07] p-3 transition-colors duration-500 group-hover:border-stone-900/20 dark:border-white/[0.06] dark:group-hover:border-white/20">
            <div className="rounded-[24px] border border-stone-900/[0.08] p-1 transition-colors duration-500 group-hover:border-stone-900/20 dark:border-white/[0.08] dark:group-hover:border-white/20">
              <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-[22px] bg-stone-100/90 dark:bg-[#161619]">
                {/* Radial Glow (hidden until hover) */}
                <div
                  style={{ background: accentStyle.radialGlow }}
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 motion-reduce:transition-none"
                />
                {/* Crisp Pixel Mascot with micro-lift */}
                <div className="relative z-10 transition-transform duration-300 ease-out group-hover:-translate-y-1 motion-reduce:transition-none">
                  {mascot}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}
