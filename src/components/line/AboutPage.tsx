import { brand } from "@/brand/generated";
import Attribution from "@/components/line/Attribution";
import BrandMark from "@/components/line/BrandMark";
import { useT } from "@/lib/line/i18n";
import { displayVersion, isPrerelease } from "@/lib/line/version";

const LICENSE_URL =
  "https://github.com/ilya-lavrov68/Line-Launcher/blob/main/LICENSE";
const NOTICES_URL =
  "https://github.com/ilya-lavrov68/Line-Launcher/blob/main/NOTICE.md";
const ICON_LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";

export default function AboutPage({ version }: { version: string }) {
  const t = useT();
  const preview = isPrerelease(version);

  return (
    <div
      data-settings-panel="about"
      data-testid="about-page"
      className="flex flex-col gap-6"
    >
      <section className="flex items-start gap-4">
        <BrandMark className="h-10 w-10" />
        <div className="min-w-0 pt-0.5">
          <h3 className="text-foreground text-lg font-semibold tracking-tight">
            {brand.name}
          </h3>
          <p className="text-muted-foreground mt-1 max-w-2xl text-sm leading-relaxed">
            {t("about.body")}
          </p>
        </div>
      </section>

      <dl
        data-testid="about-metadata"
        className="divide-border/60 border-border/60 divide-y border-y"
      >
        <div className="flex items-center justify-between gap-6 py-3">
          <dt data-about-label className="text-muted-foreground text-sm">
            {t("about.versionLabel")}
          </dt>
          <dd
            data-about-value
            className="text-foreground text-right font-mono text-sm tabular-nums"
          >
            v{displayVersion(version)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-6 py-3">
          <dt data-about-label className="text-muted-foreground text-sm">
            {t("about.channelLabel")}
          </dt>
          <dd data-about-value className="text-foreground text-right text-sm">
            {preview ? t("about.channelPreview") : t("about.channelStable")}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-6 py-3">
          <dt data-about-label className="text-muted-foreground text-sm">
            {t("about.publisher")}
          </dt>
          <dd
            data-about-value
            data-testid="about-publisher"
            className="text-foreground text-right text-sm"
          >
            {brand.publisher}
          </dd>
        </div>
      </dl>

      <section
        aria-labelledby="about-licenses-heading"
        className="flex flex-col gap-3"
      >
        <h3
          id="about-licenses-heading"
          className="text-foreground text-sm font-semibold"
        >
          {t("about.license")}
        </h3>
        <ul className="text-muted-foreground flex flex-col gap-2 text-sm">
          <li>
            <a
              href={LICENSE_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground underline underline-offset-2"
            >
              {t("about.lineLicense")}
            </a>
          </li>
          <li>
            <a
              href={NOTICES_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground underline underline-offset-2"
            >
              {t("about.thirdPartyLicenses")}
            </a>
          </li>
          <li className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <a
              href="https://www.figma.com/community/file/1166831539721848736"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground underline underline-offset-2"
            >
              {t("about.iconCredits")}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={ICON_LICENSE_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground underline underline-offset-2"
            >
              {t("about.iconLicense")}
            </a>
          </li>
        </ul>
        <Attribution placement="about" className="pt-1 text-xs" />
      </section>
    </div>
  );
}
