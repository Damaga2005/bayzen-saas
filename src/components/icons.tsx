import type { CSSProperties } from 'react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import {
  Add01Icon,
  Alert02Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowLeftRightIcon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  ArrowUpRight01Icon,
  BatteryCharging01Icon,
  BulbIcon,
  Calendar01Icon,
  Camera01Icon,
  Cancel01Icon,
  CancelCircleIcon,
  Car02Icon,
  CheckmarkCircle01Icon,
  Clock01Icon,
  CloudUploadIcon,
  CoinsEuroIcon,
  Copy01Icon,
  CrosshairIcon,
  CubeIcon,
  DashboardSpeed01Icon,
  Delete02Icon,
  Download01Icon,
  EuroCircleIcon,
  EyeIcon,
  File01Icon,
  FolderSyncIcon,
  FuelIcon,
  GarageIcon,
  GridViewIcon,
  Invoice03Icon,
  Layers01Icon,
  Link01Icon,
  Mail01Icon,
  MinusSignIcon,
  Moon02Icon,
  PaintBrush01Icon,
  PauseIcon,
  PlayIcon,
  PlusSignIcon,
  PrinterIcon,
  Refresh01Icon,
  RotateClockwiseIcon,
  Search01Icon,
  SecurityCheckIcon,
  Settings01Icon,
  SlidersHorizontalIcon,
  SparklesIcon,
  StarIcon,
  SteeringIcon,
  Sun01Icon,
  Tag01Icon,
  Tick01Icon,
  TireIcon,
  Upload01Icon,
  UserIcon,
  ViewOffIcon,
  WhatsappIcon,
  Wrench01Icon,
} from '@hugeicons/core-free-icons';

/**
 * HugeIcons adapter (free set, stroke 1.5). Exports keep the previous
 * Lucide names so call sites stay unchanged; a few names point to more
 * specific HugeIcons glyphs (MessageCircle -> WhatsApp, Box -> Cube).
 * Extra automotive glyphs are exported under their own names.
 */
export interface IconProps {
  className?: string;
  size?: string | number;
  strokeWidth?: number;
  style?: CSSProperties;
  'aria-hidden'?: boolean | 'true' | 'false';
}

function make(icon: IconSvgElement) {
  return function Icon({ className, size, strokeWidth = 1.5, ...rest }: IconProps) {
    return (
      <HugeiconsIcon
        icon={icon}
        size={size ?? 24}
        strokeWidth={strokeWidth}
        className={className}
        {...rest}
      />
    );
  };
}

export const Check = make(Tick01Icon);
export const ChevronLeft = make(ArrowLeft01Icon);
export const ChevronRight = make(ArrowRight01Icon);
export const ChevronDown = make(ArrowDown01Icon);
export const ChevronUp = make(ArrowUp01Icon);
export const Copy = make(Copy01Icon);
export const Download = make(Download01Icon);
export const ExternalLink = make(ArrowUpRight01Icon);
export const Minus = make(MinusSignIcon);
export const Pause = make(PauseIcon);
export const Play = make(PlayIcon);
export const Plus = make(Add01Icon);
export const Printer = make(PrinterIcon);
export const Mail = make(Mail01Icon);
export const Search = make(Search01Icon);
export const Settings = make(Settings01Icon);
export const Tags = make(Tag01Icon);
export const Trash2 = make(Delete02Icon);
export const Wrench = make(Wrench01Icon);
export const X = make(Cancel01Icon);
export const FileText = make(File01Icon);
export const Fuel = make(FuelIcon);
export const ShieldCheck = make(SecurityCheckIcon);
export const Upload = make(Upload01Icon);
export const User = make(UserIcon);
export const ArrowLeft = make(ArrowLeft01Icon);
export const Box = make(CubeIcon);
export const CheckCircle2 = make(CheckmarkCircle01Icon);
export const Clock = make(Clock01Icon);
export const MessageCircle = make(WhatsappIcon);
export const Sparkles = make(SparklesIcon);
export const Star = make(StarIcon);
export const XCircle = make(CancelCircleIcon);
export const AlertTriangle = make(Alert02Icon);
export const RotateCcw = make(Refresh01Icon);
export const Package = make(CubeIcon);
export const ArrowLeftRight = make(ArrowLeftRightIcon);
export const Camera = make(Camera01Icon);
export const Crosshair = make(CrosshairIcon);
export const Eye = make(EyeIcon);
export const EyeOff = make(ViewOffIcon);
export const Layers = make(Layers01Icon);
export const LayoutGrid = make(GridViewIcon);
export const Lightbulb = make(BulbIcon);
export const RotateCw = make(RotateClockwiseIcon);
export const Sliders = make(SlidersHorizontalIcon);
export const Moon = make(Moon02Icon);
export const Sun = make(Sun01Icon);
export const Calendar = make(Calendar01Icon);
export const Link = make(Link01Icon);

// Distinctive automotive glyphs (no Lucide equivalent).
export const Car = make(Car02Icon);
export const SteeringWheel = make(SteeringIcon);
export const Garage = make(GarageIcon);
export const Tire = make(TireIcon);
export const PaintBrush = make(PaintBrush01Icon);
export const DashboardSpeed = make(DashboardSpeed01Icon);
export const BatteryCharging = make(BatteryCharging01Icon);
export const FolderSync = make(FolderSyncIcon);
export const CloudUpload = make(CloudUploadIcon);
export const Invoice = make(Invoice03Icon);
export const EuroCircle = make(EuroCircleIcon);
export const CoinsEuro = make(CoinsEuroIcon);
export const PlusSign = make(PlusSignIcon);
