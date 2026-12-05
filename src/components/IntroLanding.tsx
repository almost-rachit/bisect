"use client";

import {
  CodeLabCubeMascot,
  MascotTile,
  ToolsGhostMascot,
  TutorHexMascot,
} from "@/components/PixelMascots";
import type { WorkspaceView } from "@/components/SideNavBar";
import { SpotlightCard } from "@/components/SpotlightCard";

interface IntroLandingProps {
  onGetStarted: (options?: {
    view?: WorkspaceView;
    openVisualizer?: boolean;
  }) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const FEATURE_BADGES = [
  "3 Turns Max",
  "2 Progressive Hints",
  "Audio Walkthrough",
  "Zero Server Storage",
] as const;

/**
 * First-time visitor hero landing screen featuring a staggered blur-to-sharp
 * typographic reveal over the 40px maths-grid canvas and ambient glow orbs.
 */
export function IntroLanding({
  onGetStarted,
  isDark,
  onToggleTheme,
}: IntroLandingProps) {
  return (
    <div className="bisect-graph-grid relative flex min-h-dvh flex-col overflow-x-clip text-[#181816] dark:text-[#F3F2EE]">
      {/* Non-interactive Ambient Radial Glow Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-24 right-[10%] h-96 w-96 rounded-full bg-[#F2613F]/16 blur-[120px] dark:bg-[#F2613F]/20" />
        <div className="absolute bottom-6 left-[8%] h-80 w-80 rounded-full bg-[#A78BFA]/14 blur-[120px] dark:bg-[#2DD4BF]/12" />
      </div>

      {/* Minimal Top Strip */}
      <header className="relative z-10 flex h-16 w-full items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <MascotTile size="sm">
            <TutorHexMascot className="h-5 w-5" />
          </MascotTile>
          <span className="text-base font-bold tracking-tight text-[#181816] dark:text-white">
            Bisect
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="bisect-glass inline-flex items-center gap-1.5 rounded-full border border-stone-900/10 px-3 py-1.5 text-xs font-medium text-[#3E3B35] transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94E2A] dark:border-white/10 dark:text-[#D1CFC7] dark:hover:bg-white/10"
        >
          {isDark ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5 text-amber-400"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5 text-[#5C584F]"
            >
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </svg>
          )}
          <span>{isDark ? "Light" : "Dark"}</span>
        </button>
      </header>

      {/* Centered Hero Content + 3-Card Spotlight Showcase Grid */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
        <div className="mx-auto flex max-w-3xl flex-col items-center">
          {/* Top Eyebrow Pill */}
          <div className="bisect-glass animate-bisect-blur-1 inline-flex items-center gap-2 rounded-full border border-stone-900/10 px-4 py-1.5 font-mono text-[11px] font-medium text-[#3E3B35] shadow-2xs dark:border-white/10 dark:text-[#D1CFC7]">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#D94E2A] dark:bg-[#F2613F]"
            />
            <span>AI-powered Binary Search tutor — Teach, Don&apos;t Tell</span>
          </div>

          {/* Blur-Reveal Hero Headline */}
          <h1 className="mt-7 text-4xl font-bold tracking-tight text-[#181816] sm:text-6xl sm:leading-[1.08] dark:text-white">
            <span className="animate-bisect-blur-1 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
              <span>Master</span>
              <MascotTile size="md" className="align-middle">
                <TutorHexMascot className="h-7 w-7 sm:h-9 sm:w-9" />
              </MascotTile>
              <span>Binary Search.</span>
            </span>
            <span className="animate-bisect-blur-2 mt-2 block text-[#D94E2A] dark:text-[#F2613F]">
              Think, don&apos;t memorize.
            </span>
          </h1>

          {/* Basic Info Subtext */}
          <p className="animate-bisect-blur-3 mt-6 max-w-2xl text-base leading-relaxed text-[#5C584F] sm:text-lg dark:text-[#C5C2B8]">
            Trace the sorted array in up to 3 turns with progressive Socratic
            hints, synchronized audio-visual walkthroughs, and an optional
            sandboxed Code Lab.
          </p>

          {/* Primary High-Contrast CTA */}
          <div className="animate-bisect-blur-3 mt-8">
            <button
              type="button"
              onClick={() => onGetStarted({ view: "tutor" })}
              className="inline-flex items-center gap-2 rounded-full bg-[#181816] px-7 py-3.5 text-sm font-semibold text-[#FAF8F4] shadow-lg transition hover:scale-[1.03] hover:bg-[#2F2E2A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D94E2A] dark:bg-[#F3F2EE] dark:text-[#0C0C0C] dark:hover:bg-white"
            >
              <span>Get Started</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        {/* 3-Column Bento Showcase Grid */}
        <section
          aria-label="Bisect core experiences"
          className="animate-bisect-blur-3 mt-12 grid w-full max-w-4xl grid-cols-1 gap-4 md:grid-cols-3"
        >
          <SpotlightCard
            title="Socratic Tutor"
            subtitle="Guided Learning"
            meta="3 Turns · 2 Hints · Gemini"
            accent="orange"
            mascot={<TutorHexMascot className="h-11 w-11" />}
            onClick={() => onGetStarted({ view: "tutor" })}
          />
          <SpotlightCard
            title="Audio Walkthrough"
            subtitle="Visual Trace"
            meta="Voice · Synced Arrows"
            accent="lavender"
            mascot={<ToolsGhostMascot className="h-11 w-11" />}
            onClick={() =>
              onGetStarted({ view: "tutor", openVisualizer: true })
            }
          />
          <SpotlightCard
            title="Code Lab"
            subtitle="Optional Stretch"
            meta="6 Tests · Web Worker"
            accent="cyan"
            mascot={<CodeLabCubeMascot className="h-11 w-11" />}
            onClick={() => onGetStarted({ view: "codelab" })}
          />
        </section>

        {/* Bottom Minimal Feature Strip */}
        <ul
          aria-label="Core tutor capabilities"
          className="animate-bisect-blur-3 mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-mono text-[11px] tracking-wide text-[#5C584F] dark:text-[#9E9B93]"
        >
          {FEATURE_BADGES.map((badge, idx) => (
            <li key={badge} className="inline-flex items-center gap-4">
              <span className="bisect-glass rounded-full border border-stone-900/10 px-3 py-1 dark:border-white/10">
                {badge}
              </span>
              {idx < FEATURE_BADGES.length - 1 && (
                <span
                  aria-hidden="true"
                  className="hidden text-[#9E9B93]/50 sm:inline"
                >
                  ·
                </span>
              )}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
