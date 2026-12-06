/**
 * Pure branding validation + rendering. No filesystem, no child processes, so
 * it can be unit-tested directly (tests/brand.test.ts).
 *
 * Hard rules enforced here:
 *  - The palette is fixed. `preset`/`palette` are rejected by name: re-branding
 *    changes product, logo and icon, and a swapped accent would break the
 *    contrast the interface is built on.
 *  - The exact Line Launcher | Plus In Plus credit is a license condition.
 *    Only footer/header placement and ru/en/both language are configurable.
 *  - The publisher's support address is not part of this schema at all.
 *  - Asset paths must stay inside branding/ and be .svg or .png.
 */
import {
  ATTRIBUTION_LANGUAGES,
  ATTRIBUTION_PLACEMENTS,
  ATTRIBUTION_TEXT,
  REMOVED_PALETTE_KEYS,
  type BrandConfig,
} from "../branding/brand.types.ts";

export class BrandError extends Error {
  constructor(message: string) {
    super(`[brand] ${message}`);
    this.name = "BrandError";
  }
}

function fail(message: string): never {
  throw new BrandError(message);
}

function validateText(field: string, value: unknown, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    fail(`${field} must be a non-empty string of at most ${max} characters`);
  }
  if (/[\u0000-\u001f<>{}"`\\]/.test(value)) {
    fail(`${field} contains control or markup characters`);
  }
  return value;
}

export function validateAppId(value: unknown): string {
  if (
    typeof value !== "string" ||
    !/^[a-zA-Z0-9][a-zA-Z0-9-]*(\.[a-zA-Z0-9][a-zA-Z0-9-]*)+$/.test(value)
  ) {
    fail(
      "product.app_id must be reverse-DNS, e.g. com.example.launcher (letters, digits, hyphens, dots)",
    );
  }
  return value;
}

/** Validate a branding-relative asset path. Returns the normalised relative path. */
export function validateAssetPath(
  field: string,
  value: unknown,
): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string" || !value) {
    fail(`${field} must be a relative path string or null`);
  }
  if (value.startsWith("/") || value.includes("..") || value.includes("\\")) {
    fail(`${field} must be a relative path inside branding/ without ".."`);
  }
  const lower = value.toLowerCase();
  if (!lower.endsWith(".svg") && !lower.endsWith(".png")) {
    fail(`${field} must point to an .svg or .png file`);
  }
  return value;
}

export interface ValidatedBrand {
  config: BrandConfig;
  logoPath: string | null;
  appIconPath: string | null;
  accentColor: string;
}

const DEFAULT_ACCENT = "#E5E5E5";
const PRIMARY_INK = "#141A10";

function relativeLuminance(hex: string): number {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)!
    .map((part) => {
      const value = Number.parseInt(part, 16) / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function validateAccent(value: unknown): string {
  if (typeof value !== "string" || !/^#[0-9a-fA-F]{6}$/.test(value)) {
    fail("theme.accent must be a six-digit #RRGGBB colour");
  }
  const accent = value.toUpperCase();
  const lighter = Math.max(
    relativeLuminance(accent),
    relativeLuminance(PRIMARY_INK),
  );
  const darker = Math.min(
    relativeLuminance(accent),
    relativeLuminance(PRIMARY_INK),
  );
  const contrast = (lighter + 0.05) / (darker + 0.05);
  if (contrast < 4.5) {
    fail(
      `theme.accent must provide at least 4.5:1 contrast with ${PRIMARY_INK} on primary actions (got ${contrast.toFixed(2)}:1)`,
    );
  }
  return accent;
}

export function validateBrand(config: BrandConfig): ValidatedBrand {
  // Colour configuration was removed in 0.12.0. An older config still carrying
  // `preset`/`palette` must fail with a reason, not with "unknown key palette":
  // the key did not move, the feature is gone.
  for (const key of REMOVED_PALETTE_KEYS) {
    if (key in config) {
      fail(
        `"${key}" is no longer supported: use theme.accent for one branded color. ` +
          "Remove the old palette selector from branding/line.brand.json. " +
          "See docs/BRANDING.md.",
      );
    }
  }
  const theme = config.theme;
  let accentColor = DEFAULT_ACCENT;
  if (theme !== undefined) {
    if (!theme || typeof theme !== "object" || Array.isArray(theme)) {
      fail("theme must be an object with an accent colour");
    }
    for (const key of Object.keys(theme)) {
      if (key !== "accent")
        fail(
          `theme.${key} is not supported; only theme.accent is configurable`,
        );
    }
    if (theme.accent !== undefined) accentColor = validateAccent(theme.accent);
  }

  const product = config.product;
  if (!product) fail("product section is required");
  validateText("product.name", product.name, 60);
  validateText("product.short_name", product.short_name, 24);
  validateText("product.publisher", product.publisher, 60);
  validateText("product.window_title", product.window_title, 80);
  validateText("product.description", product.description, 200);
  validateAppId(product.app_id);

  // The publisher's support address lives in `branding/owner.ts`, outside this
  // schema. Accepting it here would let whoever re-brands the build redirect
  // every player's diagnostic mail to themselves.
  if ("owner" in config || "support" in config) {
    fail(
      "support/owner is not part of the brand config. The publisher's address " +
        "lives in branding/owner.ts and is not editable through branding.",
    );
  }

  const attribution = config.attribution;
  if (!attribution || typeof attribution !== "object") {
    fail(
      "attribution is required. The Line Launcher | Plus In Plus credit cannot be removed.",
    );
  }
  if ("enabled" in attribution) {
    fail(
      "attribution.enabled is not supported: the Line Launcher | Plus In Plus credit is mandatory.",
    );
  }
  for (const key of Object.keys(attribution)) {
    if (key !== "placement" && key !== "language") {
      fail(
        `attribution.${key} is not supported: the Line Launcher | Plus In Plus credit is mandatory and its text cannot be customized.`,
      );
    }
  }
  if (
    !ATTRIBUTION_PLACEMENTS.includes(
      attribution.placement as (typeof ATTRIBUTION_PLACEMENTS)[number],
    )
  ) {
    fail(
      `attribution.placement must be one of: ${ATTRIBUTION_PLACEMENTS.join(", ")}. The credit must stay visible in the main interface; About is an additional copy, not an About-only placement.`,
    );
  }
  if (
    !ATTRIBUTION_LANGUAGES.includes(
      attribution.language as (typeof ATTRIBUTION_LANGUAGES)[number],
    )
  ) {
    fail(
      `attribution.language must be one of: ${ATTRIBUTION_LANGUAGES.join(", ")}`,
    );
  }

  return {
    config,
    accentColor,
    logoPath: validateAssetPath("assets.logo", config.assets?.logo ?? null),
    appIconPath: validateAssetPath(
      "assets.app_icon",
      config.assets?.app_icon ?? null,
    ),
  };
}

/**
 * The generated stylesheet only overrides the primary accent; surfaces and
 * the rest of the semantic tokens remain owned by `src/index.css`.
 */
export function renderCss(accent = DEFAULT_ACCENT): string {
  const validatedAccent = validateAccent(accent);
  return `/* GENERATED by npm run brand — do not edit by hand.
 * Source: branding/line.brand.json → theme.accent
 *
 * Only the primary accent is branded. Dark surfaces, type and semantic status
 * colours remain the shared Line Launcher system.
 */
:root {
  --primary: ${validatedAccent};
  --md-sys-color-primary: ${validatedAccent};
  --line-accent: ${validatedAccent};
}
`;
}

export function renderTs(
  config: BrandConfig,
  logoExt: string | null,
  logoTinted = false,
): string {
  const p = config.product;
  const accent = config.theme?.accent ?? DEFAULT_ACCENT;
  const attribution = {
    placement: config.attribution.placement,
    language: config.attribution.language,
    en: ATTRIBUTION_TEXT.en,
    ru: ATTRIBUTION_TEXT.ru,
  };
  // A real import lets Vite fingerprint/hash the asset; a bare string would not.
  const logoImport = logoExt
    ? `import logoUrl from "./logo${logoExt}";\n\n`
    : "";
  const attributionBody = Object.entries(attribution)
    .map(([key, value]) => `    ${key}: ${JSON.stringify(value)},`)
    .join("\n");
  return `/* GENERATED by npm run brand — do not edit by hand.
 * Source: branding/line.brand.json
 */
import type { Brand } from "./types";
${logoImport ? `\n${logoImport}` : ""}
export const brand: Brand = {
  name: ${JSON.stringify(p.name)},
  shortName: ${JSON.stringify(p.short_name)},
  appId: ${JSON.stringify(p.app_id)},
  publisher: ${JSON.stringify(p.publisher)},
  windowTitle: ${JSON.stringify(p.window_title)},
  description: ${JSON.stringify(p.description)},
  accent: ${JSON.stringify(accent.toUpperCase())},
  logo: ${logoExt ? "logoUrl" : "null"},
  logoTinted: ${logoExt === ".svg" && logoTinted ? "true" : "false"},
  attribution: {
${attributionBody}
  },
};
`;
}

/**
 * The publisher's support address, validated.
 *
 * This is NOT part of `BrandConfig`: it comes from `branding/owner.ts`, which is
 * deliberately outside the branding schema so a provider re-branding the build
 * cannot redirect a player's diagnostics. Kept here so the rules live with the
 * other brand validation and are unit-tested in the same place.
 */
export function validateSupportEmail(
  field: string,
  value: unknown,
): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") fail(`${field} must be a string or null`);
  // Surrounding whitespace is a typo, not something to silently fix: the value
  // is compiled in, and the Rust side rejects the same string. Trimming here
  // would make the two disagree about which addresses are valid.
  if (value.trim() && value !== value.trim()) {
    fail(
      `${field} has leading or trailing whitespace: ${JSON.stringify(value)}`,
    );
  }
  const raw = value.trim();
  if (!raw) return null;
  if (raw.length > 254) fail(`${field} is longer than 254 characters`);
  // The value ends up inside a `mailto:` this app opens, so it must not be able
  // to smuggle a scheme, a query or a path.
  if (/[\u0000-\u001f\s?#&=%<>()[\];:,\\"'`]/.test(raw.replace(/[+]/g, ""))) {
    fail(`${field} is not a plain mail address: ${raw}`);
  }
  const parts = raw.split("@");
  if (parts.length !== 2) fail(`${field} must contain exactly one @: ${raw}`);
  const [local, domain] = parts;
  if (!local || local.length > 64)
    fail(`${field} has an invalid local part: ${raw}`);
  if (!domain.includes(".") || domain.startsWith(".") || domain.endsWith(".")) {
    fail(`${field} has an invalid domain: ${raw}`);
  }
  if (domain.split(".").some((label) => !label)) {
    fail(`${field} has an empty domain label: ${raw}`);
  }
  return raw;
}

export function renderOwnerTs(email: string | null, name: string): string {
  return `/* GENERATED by npm run brand — do not edit by hand.
 * Source: branding/owner.ts — the publisher's file, outside the brand schema.
 *
 * A provider re-brands a build through branding/line.brand.json and
 * branding/provider.json. Neither can reach this address: \`owner\` is rejected
 * by the brand validator by name. Changing where diagnostics go is a change to
 * branding/owner.ts, which is the publisher's, and \`npm run brand:check\`
 * fails in CI if this generated file drifts from it.
 */
import type { BrandOwner } from "./owner-types";

export const OWNER: BrandOwner = {
  support_email: ${email === null ? "null" : JSON.stringify(email)},
  support_name: ${JSON.stringify(name)},
};
`;
}

/**
 * Mirrors the window block in src-tauri/tauri.conf.json. Kept next to the
 * renderer and asserted against the real file by tests/brand.test.ts, so the two
 * cannot drift apart silently.
 */
export const BASE_WINDOW = {
  label: "main",
  width: 1100,
  height: 720,
  minWidth: 800,
  minHeight: 560,
  resizable: true,
  center: true,
  fullscreen: false,
  decorations: false,
  // The window is created hidden and revealed by the interface after its first
  // painted frame (`line::window`); a visible window shows the WebView's white
  // default for the whole boot. This block is copied verbatim into the branding
  // overlay, so the flag has to live here or `brand` silently brings the white
  // flash back.
  visible: false,
} as const;

export function renderTauriOverlay(
  config: BrandConfig,
  hasIcons: boolean,
): string {
  const p = config.product;
  const bundle: Record<string, unknown> = {
    shortDescription: p.description,
    publisher: p.publisher,
  };
  if (hasIcons) {
    bundle.icon = [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/128x128@2x.png",
      "icons/icon.icns",
      "icons/icon.ico",
    ];
  }
  return `${JSON.stringify(
    {
      productName: p.name,
      identifier: p.app_id,
      // Tauri merges configs with RFC 7386, which REPLACES arrays. Emitting a
      // bare [{ title }] here would drop width/height/min*/decorations from
      // tauri.conf.json and bring the native title bar back over the custom one.
      // Carry the full window object so branding only changes the title.
      app: { windows: [{ ...BASE_WINDOW, title: p.window_title }] },
      bundle,
    },
    null,
    2,
  )}\n`;
}
