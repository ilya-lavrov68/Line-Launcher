import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Server } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { resolveHomeAnnouncement, serverById } from "@/lib/line/home-dashboard";
import { currentLanguage, useT } from "@/lib/line/i18n";
import { cn } from "@/lib/utils";
import type { ConfigSnapshot, LineServer } from "@/types/line";
import type { Language } from "@/lib/line/languages";

interface HomeScreenProps {
  snapshot: ConfigSnapshot;
  recentServerId: string | null;
  recentServerUnavailable: boolean;
  onOpenServer: (server: LineServer) => void;
  onBrowseServers: () => void;
}

function HomeServerLink({
  server,
  reasons,
  onClick,
}: {
  server: LineServer;
  reasons: string[];
  onClick: () => void;
}) {
  const t = useT();
  const [logoFailed, setLogoFailed] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);
  const iconUrl = server.icon_url ?? server.logo_url;

  useEffect(() => {
    setLogoFailed(false);
    setBannerFailed(false);
  }, [server.id, iconUrl, server.banner_url]);

  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onClick}
      aria-label={t("home.openServer", { name: server.name })}
      data-testid={`home-server-${server.id}`}
      className="group bg-fill-subtle hover:bg-fill flex min-h-28 w-full items-center gap-4 rounded-[var(--radius-item)] p-3 text-left whitespace-normal transition-colors duration-150 sm:p-4"
    >
      <div className="bg-background relative size-16 shrink-0 overflow-hidden rounded-[var(--radius-control)] sm:size-[4.5rem]">
        {server.banner_url && !bannerFailed ? (
          <img
            src={server.banner_url}
            alt=""
            className="absolute inset-0 size-full object-cover opacity-45"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
          />
        ) : null}
        <div className="from-white/5 absolute inset-0 grid place-items-center bg-gradient-to-br to-transparent">
          {iconUrl && !logoFailed ? (
            <img
              src={iconUrl}
              alt=""
              className="relative size-11 object-contain p-1"
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <Server
              className="text-muted-foreground relative size-6"
              aria-hidden="true"
            />
          )}
        </div>
      </div>
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="flex flex-wrap items-center gap-1.5">
          {reasons.map((reason) => (
            <span
              key={reason}
              className="text-muted-foreground bg-fill rounded-full px-2 py-0.5 text-[10px] leading-4 font-semibold"
            >
              {reason}
            </span>
          ))}
        </span>
        <span className="text-foreground truncate text-sm font-semibold sm:text-base">
          {server.name}
        </span>
        <span className="text-muted-foreground line-clamp-2 text-xs leading-relaxed">
          {server.description}
        </span>
        <span className="text-muted-foreground flex flex-wrap gap-x-2 text-[10px] font-medium tabular-nums">
          {server.minecraft_version && (
            <span>Minecraft {server.minecraft_version}</span>
          )}
          {server.version && <span>v{server.version}</span>}
        </span>
      </span>
      <ArrowUpRight
        className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        aria-hidden="true"
      />
    </Button>
  );
}

export default function HomeScreen({
  snapshot,
  recentServerId,
  recentServerUnavailable,
  onOpenServer,
  onBrowseServers,
}: HomeScreenProps) {
  const t = useT();
  const language: Language = currentLanguage();
  const announcement = snapshot.config.home?.announcement;
  const [now, setNow] = useState(Date.now());
  const [providerLogoFailed, setProviderLogoFailed] = useState(false);

  useEffect(
    () => setProviderLogoFailed(false),
    [snapshot.config.provider.logo_url],
  );

  useEffect(() => {
    if (!announcement?.expires_at) return;
    const expiry = Date.parse(announcement.expires_at);
    if (!Number.isFinite(expiry) || expiry <= now) return;
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(expiry - now, 2_147_000_000),
    );
    return () => window.clearTimeout(timer);
  }, [announcement?.expires_at, now]);

  const localizedAnnouncement = useMemo(
    () => resolveHomeAnnouncement(announcement, language, now),
    [announcement, language, now],
  );
  const servers = snapshot.config.servers;
  const recentServer = serverById(servers, recentServerId);
  const configuredFeaturedId = snapshot.config.home?.featured_server_id;
  const featuredServer = serverById(servers, configuredFeaturedId);
  const shortcuts = new Map<
    string,
    { server: LineServer; reasons: string[] }
  >();
  if (recentServer) {
    shortcuts.set(recentServer.id, {
      server: recentServer,
      reasons: [t("home.continue")],
    });
  }
  if (featuredServer) {
    const existing = shortcuts.get(featuredServer.id);
    if (existing) existing.reasons.push(t("home.featured"));
    else
      shortcuts.set(featuredServer.id, {
        server: featuredServer,
        reasons: [t("home.featured")],
      });
  }

  return (
    <div
      data-testid="home-dashboard"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-7 pb-6 sm:gap-8"
    >
      <header className="flex items-center gap-4">
        <div className="bg-fill flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-item)] sm:size-14">
          {snapshot.config.provider.logo_url && !providerLogoFailed ? (
            <img
              src={snapshot.config.provider.logo_url}
              alt=""
              className="size-full object-contain p-1.5"
              referrerPolicy="no-referrer"
              onError={() => setProviderLogoFailed(true)}
            />
          ) : (
            <Server className="text-muted-foreground size-6" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0">
          <h1 className="text-foreground text-2xl font-semibold tracking-[-0.02em] text-balance sm:text-3xl">
            {t("home.title", { provider: snapshot.config.provider.name })}
          </h1>
          <p className="text-muted-foreground mt-1 max-w-2xl text-sm leading-relaxed">
            {t("home.subtitle")}
          </p>
        </div>
      </header>

      {localizedAnnouncement && (
        <section
          aria-labelledby="home-announcement-title"
          className="border-border/50 bg-fill-subtle flex flex-col gap-3 rounded-[var(--radius-item)] border p-4 sm:p-5"
        >
          <div>
            <p className="text-muted-foreground mb-1 text-[11px] font-semibold tracking-[0.06em] uppercase">
              {t("home.announcement")}
            </p>
            {localizedAnnouncement.title && (
              <h2
                id="home-announcement-title"
                className="text-foreground text-lg font-semibold tracking-[-0.01em]"
              >
                {localizedAnnouncement.title}
              </h2>
            )}
            {!localizedAnnouncement.title && (
              <h2 id="home-announcement-title" className="sr-only">
                {t("home.announcement")}
              </h2>
            )}
            <p className="text-muted-foreground mt-1 max-w-3xl text-sm leading-relaxed whitespace-pre-line">
              {localizedAnnouncement.body}
            </p>
          </div>
          {localizedAnnouncement.action_label &&
            localizedAnnouncement.action_url && (
              <a
                href={localizedAnnouncement.action_url}
                target="_blank"
                rel="noreferrer"
                className="text-foreground focus-visible:outline-ring inline-flex min-h-10 w-fit items-center gap-2 rounded-full px-3 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {localizedAnnouncement.action_label}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
            )}
        </section>
      )}

      {recentServerUnavailable && (
        <p
          role="status"
          className="border-border/50 bg-fill-subtle text-muted-foreground rounded-[var(--radius-control)] border p-3 text-sm leading-relaxed"
        >
          {t("home.staleSelection")}
        </p>
      )}
      {configuredFeaturedId && !featuredServer && (
        <p
          role="status"
          className="border-border/50 bg-fill-subtle text-muted-foreground rounded-[var(--radius-control)] border p-3 text-sm leading-relaxed"
        >
          {t("home.featuredUnavailable")}
        </p>
      )}

      {servers.length === 0 ? (
        <section className="border-border/50 bg-fill-subtle flex flex-col items-start gap-2 rounded-[var(--radius-item)] border p-5 sm:p-6">
          <h2 className="text-foreground text-lg font-semibold">
            {t("home.noServersTitle")}
          </h2>
          <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed">
            {t("home.noServersBody")}
          </p>
        </section>
      ) : (
        <section
          aria-label={t("home.title", {
            provider: snapshot.config.provider.name,
          })}
        >
          {shortcuts.size > 0 ? (
            <div
              className={cn(
                "grid grid-cols-1 gap-3",
                shortcuts.size > 1 && "lg:grid-cols-2",
              )}
            >
              {[...shortcuts.values()].map(({ server, reasons }) => (
                <HomeServerLink
                  key={server.id}
                  server={server}
                  reasons={reasons}
                  onClick={() => onOpenServer(server)}
                />
              ))}
            </div>
          ) : (
            <div className="border-border/50 bg-fill-subtle flex flex-col items-start gap-3 rounded-[var(--radius-item)] border p-5 sm:p-6">
              <p className="text-muted-foreground text-sm leading-relaxed">
                {t("home.noRecent")}
              </p>
              <Button
                onClick={onBrowseServers}
                className="min-h-10 rounded-full px-4"
              >
                {t("home.browse")}
              </Button>
            </div>
          )}
        </section>
      )}

      {servers.length > 0 && (
        <div className="mt-auto flex justify-start">
          <Button
            variant="outline"
            onClick={onBrowseServers}
            className="min-h-10 rounded-full px-4"
          >
            {t("home.browse")}
          </Button>
        </div>
      )}
    </div>
  );
}
