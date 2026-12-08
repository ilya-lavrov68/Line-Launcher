import { forwardRef, type ComponentProps } from "react";

// Shared icon facade. Import only the filled Bold Solar glyphs used by the launcher
// and keep navigation chevrons as plain strokes; the full catalogue stays out of the bundle.
import type {
  Icon as LineIcon,
  IconProps as LineIconProps,
} from "@solar-icons/react/lib/types";

export type { LineIcon, LineIconProps };

const ChevronLeft = forwardRef<SVGSVGElement, ComponentProps<"svg">>(
  function ChevronLeft(props, ref) {
    return (
      <svg
        ref={ref}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
      >
        <path d="m15 18-6-6 6-6" />
      </svg>
    );
  },
);

const ChevronRight = forwardRef<SVGSVGElement, ComponentProps<"svg">>(
  function ChevronRight(props, ref) {
    return (
      <svg
        ref={ref}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
      >
        <path d="m9 18 6-6-6-6" />
      </svg>
    );
  },
);

export { ChevronLeft, ChevronRight };

export { DangerCircleIcon as AlertCircle } from "@solar-icons/react/bold/danger-circle";
export { DangerTriangleIcon as AlertTriangle } from "@solar-icons/react/bold/danger-triangle";
export { ArrowLeftIcon as ArrowLeft } from "@solar-icons/react/bold/arrow-left";
export { ArrowRightUpIcon as ArrowUpRight } from "@solar-icons/react/bold/arrow-right-up";
export { BookBookmarkIcon as BookOpen } from "@solar-icons/react/bold/book-bookmark";
export {
  CheckIcon as Check,
  CheckIcon as CheckIcon,
} from "@solar-icons/react/bold/check";
export { CheckCircleIcon as CheckCircle2 } from "@solar-icons/react/bold/check-circle";
export {
  AltArrowDownIcon as ChevronDown,
  AltArrowDownIcon as ChevronDownIcon,
} from "@solar-icons/react/bold/alt-arrow-down";
export {
  AltArrowUpIcon as ChevronUp,
  AltArrowUpIcon as ChevronUpIcon,
} from "@solar-icons/react/bold/alt-arrow-up";
export { ClipboardIcon as ClipboardCopy } from "@solar-icons/react/bold/clipboard";
export { CloudDownloadIcon as CloudDownload } from "@solar-icons/react/bold/cloud-download";
export { CloudOffIcon as CloudOff } from "@solar-icons/react/bold/cloud-off";
export { CupHotIcon as Coffee } from "@solar-icons/react/bold/cup-hot";
export { CopyIcon as Copy } from "@solar-icons/react/bold/copy";
export {
  StopIcon as CropSquare,
  StopIcon as Square,
} from "@solar-icons/react/bold/stop";
export { DownloadIcon as Download } from "@solar-icons/react/bold/download";
export { EyeIcon as Eye } from "@solar-icons/react/bold/eye";
export { EyeClosedIcon as EyeOff } from "@solar-icons/react/bold/eye-closed";
export { FileTextIcon as FileText } from "@solar-icons/react/bold/file-text";
export { FolderOutputIcon as FolderInput } from "@solar-icons/react/bold/folder-output";
export { FolderOpenIcon as FolderOpen } from "@solar-icons/react/bold/folder-open";
export { GamepadIcon as Gamepad2 } from "@solar-icons/react/bold/gamepad";
export { SpeedometerMaxIcon as Gauge } from "@solar-icons/react/bold/speedometer-max";
export { DisketteIcon as HardDrive } from "@solar-icons/react/bold/diskette";
export { HistoryIcon as History } from "@solar-icons/react/bold/history";
export { InfoCircleIcon as Info } from "@solar-icons/react/bold/info-circle";
export { WidgetIcon as LayoutGrid } from "@solar-icons/react/bold/widget";
export { HomeIcon as Home } from "@solar-icons/react/bold/home";
export { LayersIcon as Layers } from "@solar-icons/react/bold/layers";
export { LayersMinimalisticIcon as Layers2 } from "@solar-icons/react/bold/layers-minimalistic";
export { TranslationIcon as Languages } from "@solar-icons/react/bold/translation";
export { LinkIcon as Link2 } from "@solar-icons/react/bold/link";
export { RefreshCircleIcon as Loader2 } from "@solar-icons/react/bold/refresh-circle";
export { LetterIcon as Mail } from "@solar-icons/react/bold/letter";
export { CpuIcon as MemoryStick } from "@solar-icons/react/bold/cpu";
export { ChatRoundIcon as MessageSquare } from "@solar-icons/react/bold/chat-round";
export { MinusIcon as Minus } from "@solar-icons/react/bold/minus";
export { MonitorCogIcon as MonitorCog } from "@solar-icons/react/bold/monitor-cog";
export { MenuDotsIcon as MoreHorizontal } from "@solar-icons/react/bold/menu-dots";
export { ArchiveXIcon as PackageX } from "@solar-icons/react/bold/archive-x";
export { PaletteIcon as Palette } from "@solar-icons/react/bold/palette";
export { PauseIcon as Pause } from "@solar-icons/react/bold/pause";
export { PlayIcon as Play } from "@solar-icons/react/bold/play";
export { AddIcon as Plus } from "@solar-icons/react/bold/add";
export { RefreshIcon as RefreshCw } from "@solar-icons/react/bold/refresh";
export { RestartIcon as RotateCcw } from "@solar-icons/react/bold/restart";
export { MagnifierIcon as Search } from "@solar-icons/react/bold/magnifier";
export {
  ServerIcon as Server,
  ServerIcon as ServerIcon,
} from "@solar-icons/react/bold/server";
export { SettingsIcon as Settings } from "@solar-icons/react/bold/settings";
export { ShieldWarningIcon as ShieldAlert } from "@solar-icons/react/bold/shield-warning";
export { ShieldCheckIcon as ShieldCheck } from "@solar-icons/react/bold/shield-check";
export { ShieldCrossIcon as ShieldX } from "@solar-icons/react/bold/shield-cross";
export { TShirtIcon as Shirt } from "@solar-icons/react/bold/t-shirt";
export { ListCollapseIcon as ListCollapse } from "@solar-icons/react/bold/list-collapse";
export { TrashBinTrashIcon as Trash2 } from "@solar-icons/react/bold/trash-bin-trash";
export { UserPlusIcon as UserPlus } from "@solar-icons/react/bold/user-plus";
export { UserIcon as UserRound } from "@solar-icons/react/bold/user";
export { SignalIcon as Wifi } from "@solar-icons/react/bold/signal";
export { SignalZeroIcon as WifiOff } from "@solar-icons/react/bold/signal-zero";
export {
  CloseIcon as X,
  CloseIcon as XIcon,
} from "@solar-icons/react/bold/close";
