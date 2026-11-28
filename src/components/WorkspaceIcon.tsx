import {
  BookOpen,
  Briefcase,
  Calendar,
  Compass,
  FolderKanban,
  GraduationCap,
  Home,
  Layers,
  Music,
  Plane,
  Sparkles,
  Sun,
  Target,
  Truck,
} from 'lucide-react';
import type { AccentColorId, WorkspaceIconId } from '../types/readyroom';

export const WORKSPACE_COLOR_MAP: Record<
  AccentColorId,
  { text: string; bg: string; bar: string; label: string }
> = {
  violet: {
    text: 'text-violet-600 dark:text-violet-300',
    bg: 'bg-violet-500/12 dark:bg-violet-400/15',
    bar: 'bg-violet-600 dark:bg-violet-400',
    label: 'Lavender',
  },
  indigo: {
    text: 'text-indigo-600 dark:text-indigo-300',
    bg: 'bg-indigo-500/12 dark:bg-indigo-400/15',
    bar: 'bg-indigo-600 dark:bg-indigo-400',
    label: 'Indigo',
  },
  sky: {
    text: 'text-sky-600 dark:text-sky-300',
    bg: 'bg-sky-500/12 dark:bg-sky-400/15',
    bar: 'bg-sky-600 dark:bg-sky-400',
    label: 'Sky',
  },
  emerald: {
    text: 'text-emerald-600 dark:text-emerald-300',
    bg: 'bg-emerald-500/12 dark:bg-emerald-400/15',
    bar: 'bg-emerald-600 dark:bg-emerald-400',
    label: 'Emerald',
  },
  amber: {
    text: 'text-amber-600 dark:text-amber-300',
    bg: 'bg-amber-500/12 dark:bg-amber-400/15',
    bar: 'bg-amber-600 dark:bg-amber-400',
    label: 'Amber',
  },
  rose: {
    text: 'text-rose-600 dark:text-rose-300',
    bg: 'bg-rose-500/12 dark:bg-rose-400/15',
    bar: 'bg-rose-600 dark:bg-rose-400',
    label: 'Rose',
  },
};

export const WORKSPACE_ICON_OPTIONS: Array<{ id: WorkspaceIconId; label: string }> = [
  { id: 'plane', label: 'Travel' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'folder', label: 'Project' },
  { id: 'graduation', label: 'Study' },
  { id: 'truck', label: 'Moving' },
  { id: 'sun', label: 'Daily' },
  { id: 'layers', label: 'Custom' },
  { id: 'compass', label: 'Explore' },
  { id: 'home', label: 'Home' },
  { id: 'briefcase', label: 'Work' },
  { id: 'book', label: 'Reading' },
  { id: 'target', label: 'Goals' },
  { id: 'music', label: 'Audio' },
  { id: 'sparkles', label: 'Creative' },
];

export function WorkspaceIcon({
  icon,
  color = 'violet',
  size = 'md',
}: {
  icon: WorkspaceIconId;
  color?: AccentColorId;
  size?: 'sm' | 'md' | 'lg';
}) {
  const palette = WORKSPACE_COLOR_MAP[color] ?? WORKSPACE_COLOR_MAP.violet;
  const boxSize =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-11 w-11 rounded-xl' : 'h-9 w-9 rounded-lg';
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 20 : 18;

  const IconComp = (() => {
    switch (icon) {
      case 'plane':
        return Plane;
      case 'calendar':
        return Calendar;
      case 'folder':
        return FolderKanban;
      case 'graduation':
        return GraduationCap;
      case 'truck':
        return Truck;
      case 'sun':
        return Sun;
      case 'layers':
        return Layers;
      case 'compass':
        return Compass;
      case 'home':
        return Home;
      case 'briefcase':
        return Briefcase;
      case 'book':
        return BookOpen;
      case 'target':
        return Target;
      case 'music':
        return Music;
      case 'sparkles':
        return Sparkles;
      default:
        return FolderKanban;
    }
  })();

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${boxSize} ${palette.bg} ${palette.text}`}
      aria-hidden="true"
    >
      <IconComp size={iconSize} strokeWidth={1.85} />
    </span>
  );
}
