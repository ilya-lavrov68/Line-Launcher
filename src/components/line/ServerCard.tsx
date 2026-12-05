import {
  ArrowUpRight,
  Check,
  CloudDownload,
  Server,
} from "@/components/ui/icons";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/line/i18n";

export interface ServerCardProps {
  name: string;
  description: string;
  iconUrl?: string;
  bannerUrl?: string;
  version?: string;
  minecraftVersion?: string;
  installed?: boolean;
  statusLabel?: string;
  hasPack?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/** Large artwork-led tile in the server catalogue. */
export default function ServerCard({
  name,
  description,
  iconUrl,
  bannerUrl,
  version,
  minecraftVersion,
  installed = false,
  statusLabel,
  hasPack = false,
  disabled = false,
  onClick,
}: ServerCardProps) {
  const t = useT();
  const [imageFailed, setImageFailed] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);

  useEffect(() => setImageFailed(false), [iconUrl]);
  useEffect(() => setBannerFailed(false), [bannerUrl]);

  const showBanner = Boolean(bannerUrl) && !bannerFailed;
  const state = statusLabel
    ? {
        label: statusLabel,
        tone: installed ? ("ready" as const) : ("busy" as const),
      }
    : installed
      ? { label: t("servers.installed"), tone: "ready" as const }
      : null;

  return (
    <Button
      type="button"
      variant="ghost"
      disabled={disabled}
      onClick={onClick}
      aria-label={t("servers.open", { name })}
      data-line-card
      className={cn(
        "group bg-fill-subtle hover:bg-fill flex h-full min-h-[17rem] w-full flex-col items-stretch overflow-hidden rounded-[var(--radius-item)] p-0 text-left whitespace-normal transition-colors duration-150",
        "focus-visible:ring-primary focus-visible:ring-offset-background focus-visible:ring-2 focus-visible:ring-offset-2",
      )}
    >
      <div className="bg-background relative h-36 w-full shrink-0 overflow-hidden sm:h-40">
        {showBanner ? (
          <img
            src={bannerUrl}
            alt=""
            width={1600}
            height={400}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.035]"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
          />
        ) : (
          <div className="bg-fill relative flex size-full items-center justify-center overflow-hidden">
            <div
              aria-hidden="true"
              className="border-primary/30 absolute size-36 rotate-45 rounded-3xl border"
            />
            <div
              aria-hidden="true"
              className="bg-primary/10 absolute inset-y-0 right-0 w-1/3"
            />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 to-transparent" />
        <div
          data-line-icon
          className="border-background/60 bg-fill-strong absolute bottom-3 left-3 flex size-12 items-center justify-center overflow-hidden rounded-[var(--radius-control)] border shadow-lg"
        >
          {iconUrl && !imageFailed ? (
            <img
              src={iconUrl}
              alt=""
              width={48}
              height={48}
              className="size-full object-contain p-1"
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <Server
              className="text-muted-foreground size-5"
              aria-hidden="true"
            />
          )}
        </div>
        {state && (
          <span className="absolute right-3 bottom-3 inline-flex max-w-[65%] items-center gap-1.5 truncate rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
            {state.tone === "busy" ? (
              <CloudDownload className="size-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Check className="size-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{state.label}</span>
          </span>
        )}
      </div>

      <div className="flex min-h-0 w-full flex-1 flex-col gap-2 p-4">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <span className="text-foreground line-clamp-1 text-base font-semibold tracking-[-0.02em]">
            {name}
          </span>
          <ArrowUpRight
            className="text-muted-foreground mt-0.5 size-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </div>
        <p className="text-muted-foreground line-clamp-3 min-h-[3.75rem] w-full text-xs leading-relaxed">
          {description}
        </p>
        <div className="text-muted-foreground border-border/50 mt-auto flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 border-t pt-2.5 text-[10px] font-medium tabular-nums">
          {minecraftVersion && (
            <span className="truncate">Minecraft {minecraftVersion}</span>
          )}
          {minecraftVersion && version && <span aria-hidden="true">·</span>}
          {version && <span className="truncate">v{version}</span>}
          {(minecraftVersion || version) && hasPack && (
            <span aria-hidden="true">·</span>
          )}
          {hasPack && <span className="truncate">pack.json</span>}
          {!minecraftVersion && !version && !hasPack && (
            <span>{t("catalog.details")}</span>
          )}
        </div>
      </div>
    </Button>
  );
}
