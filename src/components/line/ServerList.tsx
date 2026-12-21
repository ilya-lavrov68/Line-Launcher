import { useEffect, useMemo, useState } from "react";
import {
  Check,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
} from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { LineServer } from "@/types/line";
import {
  filterServerCatalog,
  type ServerCatalogFilter,
} from "@/lib/line/server-catalog";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/line/i18n";
import ServerCard from "./ServerCard";
import StableActionLabel from "./StableActionLabel";

export interface ServerListProps {
  providerName: string;
  servers: LineServer[];
  installedIds?: ReadonlySet<string>;
  stale?: boolean;
  refreshing?: boolean;
  actionsDisabled?: boolean;
  onSelect: (server: LineServer) => void;
  onRefresh: () => void;
  statusFor?: (server: LineServer) => string | undefined;
  layout?: "catalog" | "list-detail";
  selectedServerId?: string;
}

function ServerListRow({
  server,
  installed,
  statusLabel,
  disabled,
  onClick,
}: {
  server: LineServer;
  installed: boolean;
  statusLabel?: string;
  disabled: boolean;
  onClick: () => void;
}) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const iconUrl = server.icon_url ?? server.logo_url;
  useEffect(() => setFailed(false), [iconUrl]);
  return (
    <Button
      type="button"
      variant="ghost"
      disabled={disabled}
      onClick={onClick}
      aria-label={t("servers.open", { name: server.name })}
      data-line-server-row
      className="bg-fill-subtle hover:bg-fill flex min-h-[4.5rem] w-full items-center gap-3 rounded-[var(--radius-control)] p-2.5 text-left whitespace-normal"
    >
      <span className="bg-background grid size-10 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-control)]">
        {iconUrl && !failed ? (
          <img
            src={iconUrl}
            alt=""
            className="size-full object-contain p-1"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
          />
        ) : (
          <Server className="text-muted-foreground size-4" aria-hidden="true" />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-foreground truncate text-xs font-semibold">
          {server.name}
        </span>
        <span className="text-muted-foreground line-clamp-2 text-[10px] leading-snug">
          {server.description}
        </span>
        <span className="text-muted-foreground flex flex-wrap gap-x-2 text-[9px] tabular-nums">
          {server.minecraft_version && (
            <span>Minecraft {server.minecraft_version}</span>
          )}
          {server.version && <span>v{server.version}</span>}
        </span>
      </span>
      {statusLabel || installed ? (
        <span className="text-line-online flex shrink-0 items-center gap-1 text-[9px] font-medium">
          <Check className="size-3" aria-hidden="true" />
          {statusLabel ?? t("servers.installed")}
        </span>
      ) : null}
    </Button>
  );
}

/** A flat, responsive catalogue; instance storage is managed independently. */
export default function ServerList({
  providerName,
  servers,
  installedIds = new Set(),
  stale = false,
  refreshing = false,
  actionsDisabled = false,
  onSelect,
  onRefresh,
  statusFor,
  layout = "catalog",
  selectedServerId,
}: ServerListProps) {
  const t = useT();
  const [searchTerm, setSearchTerm] = useState("");
  const [catalogFilter, setCatalogFilter] =
    useState<ServerCatalogFilter>("all");
  const visibleServers = useMemo(
    () =>
      filterServerCatalog(servers, {
        query: searchTerm,
        filter: catalogFilter,
        installedIds,
      }).filter(
        (server) => layout !== "list-detail" || server.id !== selectedServerId,
      ),
    [
      servers,
      searchTerm,
      catalogFilter,
      installedIds,
      layout,
      selectedServerId,
    ],
  );

  return (
    <section
      aria-labelledby="server-list-title"
      data-server-list-layout={layout}
      className={cn(
        "flex min-h-0 flex-col gap-5",
        layout === "list-detail" && "h-full gap-3",
      )}
    >
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <h2
            id="server-list-title"
            className={cn(
              "text-foreground font-bold tracking-tight",
              layout === "list-detail" ? "text-xl" : "text-3xl",
            )}
          >
            {providerName}
          </h2>
          {layout !== "list-detail" && (
            <p className="text-muted-foreground mt-1 max-w-xl text-sm leading-relaxed">
              {t("catalog.subtitle")}
            </p>
          )}
        </div>
        {layout !== "list-detail" && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={refreshing || actionsDisabled}
            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] px-3 text-xs"
          >
            <RefreshCw
              className={refreshing ? "size-4 animate-spin" : "size-4"}
              aria-hidden="true"
            />
            <StableActionLabel
              busy={refreshing}
              idle={t("servers.refresh")}
              active={t("servers.refreshing")}
            />
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div role="search" className="relative min-w-48 flex-1 sm:max-w-sm">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label={t("catalog.search")}
            placeholder={t("catalog.search")}
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="h-9 rounded-[var(--radius-control)] pl-9"
          />
        </div>
        <div
          role="group"
          aria-label={t("catalog.filter")}
          className="bg-fill-subtle flex items-center gap-0.5 rounded-[var(--radius-control)] p-0.5"
        >
          {(
            [
              ["all", t("catalog.all")],
              ["installed", t("catalog.installed")],
              ["not-installed", t("catalog.notInstalled")],
            ] as const
          ).map(([filter, label]) => (
            <button
              key={filter}
              type="button"
              aria-pressed={catalogFilter === filter}
              onClick={() => setCatalogFilter(filter)}
              className={cn(
                "h-8 cursor-pointer rounded-[var(--radius-control)] px-2.5 text-[11px] font-medium transition-colors",
                catalogFilter === filter
                  ? "bg-fill-strong text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-muted-foreground ml-auto text-[11px] tabular-nums">
          {t("catalog.resultCount", {
            shown: visibleServers.length,
            total: servers.length,
          })}
        </span>
      </div>

      {stale && (
        <p
          role="status"
          className="bg-line-update/10 text-line-update flex items-start gap-2 rounded-[var(--radius-control)] p-3 text-xs leading-relaxed"
        >
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{t("servers.staleBody")}</span>
        </p>
      )}

      {visibleServers.length === 0 ? (
        <p
          role="status"
          className="text-muted-foreground bg-fill-subtle rounded-[var(--radius-item)] p-6 text-center text-sm"
        >
          {servers.length === 0 ? t("servers.empty") : t("catalog.noResults")}
        </p>
      ) : (
        <div
          role="list"
          aria-label={t("catalog.servers")}
          className={cn(
            "grid min-h-0 grid-cols-1 gap-2 overflow-y-auto overscroll-contain pr-1",
            layout === "list-detail"
              ? "server-detail-server-rows"
              : "max-h-[min(68vh,780px)] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
          )}
        >
          {visibleServers.map((server) => (
            <div key={server.id} role="listitem" className="min-w-0">
              {layout === "list-detail" ? (
                <ServerListRow
                  server={server}
                  installed={installedIds.has(server.id)}
                  statusLabel={statusFor?.(server)}
                  disabled={refreshing || actionsDisabled}
                  onClick={() => onSelect(server)}
                />
              ) : (
                <ServerCard
                  name={server.name}
                  description={server.description}
                  iconUrl={server.icon_url ?? server.logo_url}
                  bannerUrl={server.banner_url}
                  version={server.version}
                  minecraftVersion={server.minecraft_version}
                  installed={installedIds.has(server.id)}
                  statusLabel={statusFor?.(server)}
                  hasPack={Boolean(server.pack_manifest_url)}
                  disabled={refreshing || actionsDisabled}
                  onClick={() => onSelect(server)}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
