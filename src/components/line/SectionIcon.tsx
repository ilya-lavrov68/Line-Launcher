import type { LineIcon } from "@/components/ui/icons";

/** A section marker, not a button: no tile, border, background or click affordance. */
export default function SectionIcon({ icon: Icon }: { icon: LineIcon }) {
  return (
    <Icon
      data-line-icon="section"
      className="text-muted-foreground mt-0.5 h-6 w-6 shrink-0"
      aria-hidden="true"
    />
  );
}
