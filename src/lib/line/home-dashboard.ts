import type {
  LineHomeAnnouncement,
  LineHomeAnnouncementTranslation,
  LineServer,
} from "@/types/line";
import type { Language } from "./languages";

const LOCALE_ORDER: readonly Language[] = ["ru", "en", "de", "fr"];

/** Pick a provider translation without hiding an otherwise valid message. */
export function resolveHomeAnnouncement(
  announcement: LineHomeAnnouncement | undefined,
  language: Language,
  now = Date.now(),
): LineHomeAnnouncementTranslation | null {
  if (!announcement) return null;
  if (announcement.expires_at) {
    const expiresAt = Date.parse(announcement.expires_at);
    if (!Number.isFinite(expiresAt) || expiresAt <= now) return null;
  }
  const translations = announcement.translations;
  if (translations[language]) return translations[language] ?? null;
  if (translations.en) return translations.en;
  for (const locale of LOCALE_ORDER) {
    if (translations[locale]) return translations[locale] ?? null;
  }
  return null;
}

export function serverById(
  servers: readonly LineServer[],
  id: string | null | undefined,
): LineServer | null {
  return id ? (servers.find((server) => server.id === id) ?? null) : null;
}
