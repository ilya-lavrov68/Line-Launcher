import { BookOpen } from "@/components/ui/icons";
import BrandMark from "@/components/line/BrandMark";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  closeWindow,
  hasCustomFrame,
  isWindowMaximized,
  minimizeWindow,
  onMaximizeChanged,
  toggleMaximizeWindow,
} from "@/lib/line/window";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/line/i18n";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

function WindowMinimizeGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden="true">
      <path
        d="M3 8h10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function WindowMaximizeGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden="true">
      <rect
        x="3"
        y="3"
        width="10"
        height="10"
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </svg>
  );
}

function WindowRestoreGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden="true">
      <path
        d="M5 3h8v8M11 5H3v8h8V5Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WindowCloseGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden="true">
      <path
        d="m4 4 8 8m0-8-8 8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export interface TitleBarProps {
  /** Breadcrumb shown after the fixed brand mark. */
  context?: string;
  /** App-level controls such as reopening the interactive guidebook. */
  actions?: React.ReactNode;
  /** Reopen the in-app GIF guidebook while the player is signed in. */
  onReplayGuidebook?: () => void;
}

/**
 * Custom window frame. Transparent by design: it floats in the window's 6px
 * inset over the page's colour field, and the only thing separating it from the
 * content is space. A bar with a background and a hairline under it read as the
 * third strip in a row and cut the window into bands.
 *
 * `data-tauri-drag-region` marks the draggable area; interactive children opt out
 * automatically because Tauri ignores the drag region on interactive elements.
 */
export default function TitleBar({
  context,
  actions,
  onReplayGuidebook,
}: TitleBarProps) {
  const t = useT();
  const [maximized, setMaximized] = useState(false);
  const [largeCanvas, setLargeCanvas] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(
      "(min-width: 1536px) and (min-height: 864px)",
    );
    const update = () => setLargeCanvas(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!hasCustomFrame) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;
    void isWindowMaximized().then((value) => {
      if (!disposed) setMaximized(value);
    });
    void onMaximizeChanged((value) => {
      if (!disposed) setMaximized(value);
    }).then((fn) => {
      if (disposed) fn();
      else unlisten = fn;
    });
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  return (
    <header
      data-tauri-drag-region
      // No background and no hairline under it: the header floats in the same
      // 6px inset as the panels, over the page's colour. A full-width bar with a
      // border was the third strip in a row and cut the window in two.
      className={cn(
        "flex h-11 w-full shrink-0 items-center bg-black",
        "justify-between gap-3 pr-1 select-none",
      )}
    >
      <div
        data-tauri-drag-region
        className="pointer-events-none flex min-w-0 items-center gap-3"
      >
        {/* A fixed-width mark pins the logo to the rail's corner regardless of
            its expanded width. Keep the product name off this compact chrome. */}
        <div
          data-tauri-drag-region
          className={cn(
            "flex shrink-0 items-center justify-center",
            largeCanvas ? "w-[76px]" : "w-16",
          )}
        >
          <BrandMark className="h-5 w-5 shrink-0" />
        </div>
        {context && (
          <>
            <span
              aria-hidden="true"
              className="text-muted-foreground/60 shrink-0 text-xs"
            >
              /
            </span>
            <span
              data-tauri-drag-region
              className="text-muted-foreground min-w-0 truncate text-xs"
            >
              {context}
            </span>
          </>
        )}
      </div>
      {(actions || onReplayGuidebook || hasCustomFrame) && (
        <div className="flex shrink-0 items-center gap-2">
          {(actions || onReplayGuidebook) && (
            <div
              data-window-actions
              role="group"
              aria-label={t("window.actions")}
              className="flex items-center gap-1"
            >
              {actions}
              {onReplayGuidebook && (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("guidebook.replay")}
                        data-testid="guidebook-replay"
                        onClick={onReplayGuidebook}
                        className="text-muted-foreground hover:text-foreground h-9 w-9 cursor-pointer rounded-lg"
                      >
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    }
                  />
                  <TooltipContent side="bottom">
                    {t("guidebook.replay")}
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          )}
          {hasCustomFrame && (
            <div className="flex shrink-0 items-center">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => void minimizeWindow()}
                aria-label={t("window.minimize")}
                className="text-muted-foreground hover:text-foreground h-9 w-11 cursor-pointer rounded-none"
              >
                <WindowMinimizeGlyph />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => void toggleMaximizeWindow()}
                aria-label={
                  maximized ? t("window.restore") : t("window.maximize")
                }
                className="text-muted-foreground hover:text-foreground h-9 w-11 cursor-pointer rounded-none"
              >
                {maximized ? <WindowRestoreGlyph /> : <WindowMaximizeGlyph />}
              </Button>
              {/* Keep the close control quiet at rest like its neighbors; reveal
                  the destructive red surface on hover and keyboard focus. */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => void closeWindow()}
                aria-label={t("window.close")}
                className="text-muted-foreground hover:!bg-destructive-strong hover:text-destructive-foreground focus-visible:!bg-destructive-strong focus-visible:text-destructive-foreground h-9 w-11 cursor-pointer rounded-none"
              >
                <WindowCloseGlyph />
              </Button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
