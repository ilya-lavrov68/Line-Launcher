import {
  SidebarIcon,
  type SidebarIconName,
} from "@/components/ui/sidebar-icons";
import { brand } from "@/brand/generated";
import Attribution from "@/components/line/Attribution";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/line/i18n";

export type LineSection =
  "home" | "servers" | "wardrobe" | "account" | "settings";

export interface SideNavProps {
  section: LineSection;
  onNavigate: (section: LineSection) => void;
  onAbout: () => void;
  navigationDisabled?: boolean;
  settingsOpen?: boolean;
}

interface NavItem {
  id: LineSection;
  label: string;
  hint: string;
  icon: SidebarIconName;
  disabled?: boolean;
}

/** An icon-only, fixed rail with compact explanatory hover cards. */
export default function SideNav({
  section,
  onNavigate,
  onAbout,
  navigationDisabled = false,
  settingsOpen = false,
}: SideNavProps) {
  const t = useT();
  const items: NavItem[] = [
    {
      id: "home",
      label: t("nav.home"),
      hint: t("nav.home.hint"),
      icon: "home",
    },
    {
      id: "servers",
      label: t("nav.servers"),
      hint: t("nav.servers.hint"),
      icon: "servers",
    },
    {
      id: "wardrobe",
      label: t("nav.wardrobe"),
      hint: t("nav.wardrobe.hint"),
      icon: "wardrobe",
    },
    {
      id: "account",
      label: t("nav.account"),
      hint: t("nav.account.hint"),
      icon: "account",
    },
  ];

  const tooltip = (icon: SidebarIconName, label: string, hint: string) => (
    <div
      data-sidebar-tooltip
      className="bg-card flex min-w-52 items-center gap-3 rounded-[var(--radius-item)] p-3 shadow-xl"
    >
      <span className="text-foreground flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-white/[0.08]">
        <SidebarIcon name={icon} className="size-[18px]" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="text-foreground block text-sm leading-tight font-semibold">
          {label}
        </span>
        <span className="text-muted-foreground mt-1 block text-[11px] leading-snug">
          {hint}
        </span>
      </span>
    </div>
  );

  const iconSize = "size-[18px]";
  const compactButton =
    "mx-auto h-9 w-11 justify-center rounded-[var(--radius-control)] p-0 text-xs";
  const tooltipContentClass = "!border-0 !bg-transparent !p-0 !shadow-none";

  return (
    <nav
      aria-label={t("nav.primary")}
      data-line-surface="sidebar"
      data-sidebar-mode="icon-only"
      className="relative z-20 flex min-h-0 w-14 shrink-0 flex-col"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto p-1">
        {items.map((item) => {
          const active = section === item.id;
          const button = (
            <Button
              key={item.id}
              variant="ghost"
              disabled={item.disabled || navigationDisabled}
              focusableWhenDisabled={
                item.disabled && !navigationDisabled ? true : undefined
              }
              aria-current={active ? "page" : undefined}
              aria-label={item.label}
              onClick={() => onNavigate(item.id)}
              className={cn(
                compactButton,
                item.disabled || navigationDisabled
                  ? "cursor-not-allowed opacity-50 hover:bg-transparent"
                  : "cursor-pointer",
                active
                  ? "bg-fill text-foreground hover:bg-fill-hover"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <SidebarIcon
                name={item.icon}
                className={cn(iconSize, "shrink-0")}
                aria-hidden="true"
              />
            </Button>
          );

          return (
            <Tooltip key={item.id}>
              <TooltipTrigger render={button} />
              <TooltipContent
                side="right"
                sideOffset={12}
                className={tooltipContentClass}
              >
                {tooltip(item.icon, item.label, item.hint)}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>

      <div className="flex shrink-0 flex-col gap-1 p-1">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                disabled={navigationDisabled}
                aria-current={settingsOpen ? "page" : undefined}
                aria-label={t("nav.settings")}
                onClick={() => onNavigate("settings")}
                className={cn(
                  compactButton,
                  settingsOpen
                    ? "bg-fill text-foreground hover:bg-fill-hover"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <SidebarIcon
                  name="settings"
                  className={cn(iconSize, "shrink-0")}
                  aria-hidden="true"
                />
              </Button>
            }
          />
          <TooltipContent
            side="right"
            sideOffset={12}
            className={tooltipContentClass}
          >
            {tooltip("settings", t("nav.settings"), t("nav.settings.hint"))}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                aria-label={t("nav.about")}
                onClick={onAbout}
                className={cn(
                  compactButton,
                  "text-muted-foreground hover:text-foreground cursor-pointer",
                )}
              >
                <SidebarIcon
                  name="about"
                  className={cn(iconSize, "shrink-0")}
                  aria-hidden="true"
                />
              </Button>
            }
          />
          <TooltipContent
            side="right"
            sideOffset={12}
            className={tooltipContentClass}
          >
            {tooltip("about", t("nav.about"), t("nav.about.hint"))}
          </TooltipContent>
        </Tooltip>

        {brand.attribution.placement === "header" && (
          <div className="text-muted-foreground/70 px-1 pt-1 pb-0.5 text-[12px]">
            <Attribution />
          </div>
        )}
      </div>
    </nav>
  );
}
