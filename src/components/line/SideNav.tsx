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
  icon: SidebarIconName;
  disabled?: boolean;
}

/** An icon-only, fixed rail with concise action-name tooltips. */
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
      icon: "home",
    },
    {
      id: "servers",
      label: t("nav.servers"),
      icon: "servers",
    },
    {
      id: "wardrobe",
      label: t("nav.wardrobe"),
      icon: "wardrobe",
    },
    {
      id: "account",
      label: t("nav.account"),
      icon: "account",
    },
  ];

  const tooltip = (label: string) => <span data-sidebar-tooltip>{label}</span>;

  const iconSize = "size-[18px]";
  const compactButton =
    "mx-auto h-9 w-11 justify-center rounded-[var(--radius-control)] p-0 text-xs";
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
              <TooltipContent side="top" sideOffset={8}>
                {tooltip(item.label)}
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
          <TooltipContent side="top" sideOffset={8}>
            {tooltip(t("nav.settings"))}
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
          <TooltipContent side="top" sideOffset={8}>
            {tooltip(t("nav.about"))}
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
