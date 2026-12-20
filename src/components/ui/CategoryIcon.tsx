import {
  Activity,
  BookOpen,
  Briefcase,
  Clock,
  Code2,
  Coffee,
  Compass,
  Droplet,
  Flame,
  Heart,
  Layers,
  Moon,
  Music,
  Palette,
  Target,
  Zap,
} from 'lucide-react';

export const CATEGORY_ICON_OPTIONS = [
  { key: 'pulse', label: 'Fitness' },
  { key: 'moon', label: 'Sleep' },
  { key: 'droplet', label: 'Nutrition' },
  { key: 'layers', label: 'Studies' },
  { key: 'target', label: 'Focus' },
  { key: 'bolt', label: 'Energy' },
  { key: 'clock', label: 'Routine' },
  { key: 'compass', label: 'Explore' },
  { key: 'code', label: 'Code' },
  { key: 'heart', label: 'Mind' },
  { key: 'music', label: 'Music' },
  { key: 'palette', label: 'Design' },
];

export function CategoryIcon({
  iconKey,
  size = 16,
  className = '',
}: {
  iconKey: string;
  size?: number;
  className?: string;
}) {
  const props = { size, strokeWidth: 1.5, className, 'aria-hidden': true as const };

  switch (iconKey) {
    case 'pulse':
    case 'activity':
      return <Activity {...props} />;
    case 'moon':
      return <Moon {...props} />;
    case 'droplet':
      return <Droplet {...props} />;
    case 'layers':
    case 'book':
      return <BookOpen {...props} />;
    case 'clock':
      return <Clock {...props} />;
    case 'bolt':
      return <Zap {...props} />;
    case 'compass':
      return <Compass {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'target':
      return <Target {...props} />;
    case 'code':
      return <Code2 {...props} />;
    case 'heart':
      return <Heart {...props} />;
    case 'music':
      return <Music {...props} />;
    case 'palette':
      return <Palette {...props} />;
    case 'coffee':
      return <Coffee {...props} />;
    case 'briefcase':
      return <Briefcase {...props} />;
    default:
      return <Layers {...props} />;
  }
}
