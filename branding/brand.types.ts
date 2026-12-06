/**
 * Build-time branding contract for Line Launcher.
 *
 * This file is the single source of truth for `npm run brand`. It intentionally
 * has no runtime dependency: the generator (scripts/apply-brand.ts) imports the
 * types only, and the app consumes the generated `src/brand/generated.ts`.
 *
 * The structure and dark surface system stay shared across provider builds.
 * A single build-time accent is configurable; validation guarantees that the
 * dark label on primary actions remains readable. Old preset/palette selectors
 * are still rejected rather than silently mapped to the new single-color role.
 */

export interface BrandProduct {
  /** Full product name shown in the header and About dialog. */
  name: string;
  /** Compact name for tight spaces. */
  short_name: string;
  /** Reverse-DNS bundle identifier. Changing it changes the app-data directory. */
  app_id: string;
  publisher: string;
  window_title: string;
  description: string;
}

export interface BrandTheme {
  /** One primary accent in #RRGGBB form; dark text must retain 4.5:1 contrast. */
  accent?: string;
}

export interface BrandAssets {
  /**
   * Header/logo mark rendered inside the UI. Relative to `branding/`.
   * SVG or PNG. `null` keeps the built-in Lucide `Layers2` mark.
   */
  logo?: string | null;
  /**
   * Source for the OS application icon (.ico/.icns/PNG set). Relative to
   * `branding/`. Square SVG or PNG with transparency, ideally 1024x1024.
   */
  app_icon?: string | null;
}

export type AttributionPlacement = "footer" | "header";
export type AttributionLanguage = "ru" | "en" | "both";

/**
 * The Line Launcher / Plus In Plus credit is MANDATORY.
 *
 * LICENSE makes the exact credit a condition of permission to use Line
 * Materials. A config may choose footer/header and language, but cannot
 * switch it off or make it About-only. About always repeats the credit.
 */
export interface BrandAttribution {
  placement: AttributionPlacement;
  language: AttributionLanguage;
}

export interface BrandConfig {
  product: BrandProduct;
  assets: BrandAssets;
  attribution: BrandAttribution;
  theme?: BrandTheme;
}

/**
 * Old multi-palette selector keys remain rejected by name; a provider now sets
 * only the semantic primary accent under `theme.accent`.
 */
export const REMOVED_PALETTE_KEYS = ["preset", "palette"] as const;

export const ATTRIBUTION_PLACEMENTS = [
  "footer",
  "header",
] as const satisfies readonly AttributionPlacement[];

export const ATTRIBUTION_LANGUAGES = [
  "ru",
  "en",
  "both",
] as const satisfies readonly AttributionLanguage[];

/** Exact credit strings. Not configurable, not translatable by downstream. */
export const ATTRIBUTION_TEXT = {
  en: "Powered by Line Launcher | Plus In Plus",
  ru: "Работает на Line Launcher | Plus In Plus",
} as const;
