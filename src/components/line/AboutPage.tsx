import type { MouseEvent } from "react";
import { ArrowUpRight } from "@/components/ui/icons";
import { brand } from "@/brand/generated";
import Attribution from "@/components/line/Attribution";
import BrandMark from "@/components/line/BrandMark";
import { lineApi } from "@/lib/line/api";
import { useT } from "@/lib/line/i18n";
import { displayVersion, isPrerelease } from "@/lib/line/version";

const LICENSE_URL =
  "https://github.com/ilya-lavrov68/Line-Launcher/blob/main/LICENSE";
const NOTICES_URL =
  "https://github.com/ilya-lavrov68/Line-Launcher/blob/main/NOTICE.md";
const ICON_LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
const ICON_CREDIT_URL =
  "https://www.figma.com/community/file/1166831539721848736";

export default function AboutPage({ version }: { version: string }) {
  const openExternal =
    (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      void lineApi.openAboutLink(id).catch((error: unknown) => {
        console.error("Could not open About link", error);
      });
    };
  const t = useT();
  const preview = isPrerelease(version);

  return (
    <div
      data-settings-panel="about"
      data-testid="about-page"
      className="flex flex-col gap-7"
    >
      <header className="flex items-start gap-4">
        <BrandMark className="h-12 w-12" />
        <div className="min-w-0">
          <h3 className="text-foreground font-heading text-2xl leading-tight font-semibold tracking-tight">
            {brand.name}
          </h3>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
            {t("about.body")}
          </p>
        </div>
      </header>

      <dl
        data-testid="about-metadata"
        className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3"
      >
        <div className="flex items-baseline gap-2">
          <dt data-about-label className="text-muted-foreground text-xs">
            {t("about.versionLabel")}
          </dt>
          <dd
            data-about-value
            className="text-foreground font-mono text-sm tabular-nums"
          >
            v{displayVersion(version)}
          </dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt data-about-label className="text-muted-foreground text-xs">
            {t("about.channelLabel")}
          </dt>
          <dd data-about-value className="text-foreground text-sm">
            {preview ? t("about.channelPreview") : t("about.channelStable")}
          </dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt data-about-label className="text-muted-foreground text-xs">
            {t("about.publisher")}
          </dt>
          <dd
            data-about-value
            data-testid="about-publisher"
            className="text-foreground text-sm"
          >
            {brand.publisher}
          </dd>
        </div>
      </dl>

      <section
        aria-labelledby="about-licenses-heading"
        className="border-border/50 flex flex-col border-t pt-5"
      >
        <h3
          id="about-licenses-heading"
          className="text-foreground text-sm font-semibold"
        >
          {t("about.license")}
        </h3>
        <ul className="divide-border/40 mt-2 divide-y">
          <li>
            <a
              href={LICENSE_URL}
              onClick={openExternal("line-license")}
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground hover:text-foreground group flex min-h-10 items-center justify-between gap-4 py-2 text-sm transition-colors"
            >
              <span>{t("about.lineLicense")}</span>
              <ArrowUpRight
                className="size-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100"
                aria-hidden="true"
              />
            </a>
          </li>
          <li>
            <a
              href={NOTICES_URL}
              onClick={openExternal("third-party-notices")}
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground hover:text-foreground group flex min-h-10 items-center justify-between gap-4 py-2 text-sm transition-colors"
            >
              <span>{t("about.thirdPartyLicenses")}</span>
              <ArrowUpRight
                className="size-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100"
                aria-hidden="true"
              />
            </a>
          </li>
          <li className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
            <div className="text-muted-foreground flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
              <a
                href={ICON_CREDIT_URL}
                onClick={openExternal("icon-credit")}
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground transition-colors"
              >
                {t("about.iconCredits")}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={ICON_LICENSE_URL}
                onClick={openExternal("icon-license")}
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground transition-colors"
              >
                {t("about.iconLicense")}
              </a>
            </div>
            <ArrowUpRight
              className="text-muted-foreground size-3.5 shrink-0 opacity-60"
              aria-hidden="true"
            />
          </li>
        </ul>
        <Attribution
          placement="about"
          className="text-muted-foreground mt-4 text-xs"
        />
      </section>
    </div>
  );
}
