import type { CSSProperties } from "react";
import {
  ChevronLeft,
  Home,
  Info,
  Server,
  Settings,
  Shirt,
  UserRound,
  type LineIcon,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/** The replaceable icon slots used by the primary navigation rail. */
export type SidebarIconName =
  | "home"
  | "servers"
  | "wardrobe"
  | "account"
  | "settings"
  | "about"
  | "collapse";

interface SidebarIconEntry {
  /** Set this only after the matching SVG is checked into public/icons/navigation/. */
  customAsset?: string;
  solarIcon: LineIcon;
}

/**
 * Keep the shell's icon contract in one place. Until custom artwork is supplied,
 * every slot uses a semantically matched Solar Bold glyph. Custom SVGs remain alpha masks painted
 * using currentColor, so active/inactive states follow the shared theme.
 */
const sidebarIconRegistry: Record<SidebarIconName, SidebarIconEntry> = {
  home: { solarIcon: Home },
  servers: { solarIcon: Server },
  wardrobe: { solarIcon: Shirt },
  account: { solarIcon: UserRound },
  settings: { solarIcon: Settings },
  about: { solarIcon: Info },
  collapse: { solarIcon: ChevronLeft },
};

export interface SidebarIconProps {
  name: SidebarIconName;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}

export function SidebarIcon({
  name,
  className,
  "aria-hidden": ariaHidden = true,
}: SidebarIconProps) {
  const entry = sidebarIconRegistry[name];
  if (!entry.customAsset) {
    const Icon = entry.solarIcon;
    return <Icon className={className} aria-hidden={ariaHidden} />;
  }

  const mask = `url("${entry.customAsset}")`;
  const style: CSSProperties = {
    maskImage: mask,
    maskPosition: "center",
    maskRepeat: "no-repeat",
    maskSize: "contain",
    WebkitMaskImage: mask,
    WebkitMaskPosition: "center",
    WebkitMaskRepeat: "no-repeat",
    WebkitMaskSize: "contain",
  };
  return (
    <span
      aria-hidden={ariaHidden}
      className={cn("inline-block shrink-0 bg-current", className)}
      data-sidebar-icon={name}
      style={style}
    />
  );
}
