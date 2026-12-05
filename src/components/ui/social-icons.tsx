import type { CSSProperties, ComponentProps } from "react";
import { TelegramFilled } from "@mingcute/react/core-filled/telegram";
import { cn } from "@/lib/utils";

/** Social brands use MingCute; the rest of the product UI uses Solar Icons. */
export type SocialIconName = "telegram";

const socialIconRegistry = {
  telegram: TelegramFilled,
} satisfies Record<SocialIconName, typeof TelegramFilled>;

type DuotoneStyle = CSSProperties & {
  "--social-primary-color": string;
  "--social-secondary-color": string;
};

export interface SocialIconProps {
  name: SocialIconName;
  className?: string;
  "aria-hidden"?: ComponentProps<typeof TelegramFilled>["aria-hidden"];
}

/**
 * MingCute social marks use a primary-color glyph over a transparent secondary
 * layer. The SVG's negative space stays transparent too; no opaque badge is
 * painted behind it. Keep this component for social destinations only.
 */
export function SocialIcon({
  name,
  className,
  "aria-hidden": ariaHidden = true,
}: SocialIconProps) {
  const Icon = socialIconRegistry[name];
  const style: DuotoneStyle = {
    "--social-primary-color": "currentColor",
    "--social-secondary-color": "transparent",
    backgroundColor: "var(--social-secondary-color)",
  };
  return (
    <span
      aria-hidden={ariaHidden}
      className="inline-flex shrink-0"
      data-primary-color="currentColor"
      data-secondary-color="transparent"
      data-social-icon={name}
      style={style}
    >
      <Icon
        aria-hidden="true"
        className={cn("shrink-0", className)}
        color="var(--social-primary-color)"
      />
    </span>
  );
}
