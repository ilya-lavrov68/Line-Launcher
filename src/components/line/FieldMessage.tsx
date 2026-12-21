import { AlertCircle, CheckCircle2, Info } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/**
 * What the app says about a field: an error, a pre-submit hint, or confirmation.
 * Forms turn off native validation bubbles (`noValidate`) and use these
 * localized, theme-colored messages instead.
 */
export type FieldTone = "error" | "hint" | "success";

const TONE_ICON = {
  error: AlertCircle,
  hint: Info,
  success: CheckCircle2,
} as const;

export interface FieldMessageProps {
  tone?: FieldTone;
  /** Identifies this message for `aria-describedby` on the field. */
  id?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * One line of field feedback. The owning form animates this element's parent so
 * the message and any resulting layout shift share one short transition.
 */
export default function FieldMessage({
  tone = "error",
  id,
  children,
  className,
}: FieldMessageProps) {
  const Icon = TONE_ICON[tone];
  return (
    <div
      className={cn(
        "flex items-start gap-1.5 text-[12px] leading-relaxed",
        tone === "error" && "text-destructive",
        tone === "hint" && "text-muted-foreground",
        tone === "success" && "text-foreground",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "mt-0.5 size-3.5 shrink-0",
          tone === "hint" && "text-muted-foreground/70",
          tone === "success" && "text-line-online",
        )}
      />
      <span id={id} role={tone === "error" ? "alert" : undefined}>
        {children}
      </span>
    </div>
  );
}
