import type { BadgeRarity } from '../../types/models';
import { RARITY_STYLE } from '../../utils/badges';

interface BadgeEmblemProps {
  emblemKey: string;
  rarity: BadgeRarity;
  unlocked: boolean;
  size?: number;
}

function EmblemPaths({ emblemKey }: { emblemKey: string }) {
  switch (emblemKey) {
    case 'flame-1':
      return <path d="M16 5C16 5 22 11 22 17.5C22 21.5 19.3 25 16 25C12.7 25 10 21.5 10 17.5C10 14 12.2 11.2 13.8 9.6C13.8 9.6 13.5 12.4 15.2 13.2C14.5 9.8 16 5 16 5Z" />;
    case 'flame-2':
      return (
        <>
          <path d="M16 4C16 4 23 10.5 23 17.5C23 22 19.8 26 16 26C12.2 26 9 22 9 17.5C9 13.5 11.5 10.3 13.5 8.5" />
          <path d="M16 12C16 12 19 15 19 18C19 20 17.6 21.5 16 21.5C14.4 21.5 13 20 13 18" />
        </>
      );
    case 'sun':
      return (
        <>
          <circle cx="16" cy="16" r="5" />
          <path d="M16 5V8M16 24V27M5 16H8M24 16H27M8.2 8.2L10.3 10.3M21.7 21.7L23.8 23.8M23.8 8.2L21.7 10.3M10.3 21.7L8.2 23.8" />
        </>
      );
    case 'crown':
      return <path d="M6 22L8 10L13 15L16 8L19 15L24 10L26 22H6Z" />;
    case 'chevron-1':
      return <path d="M9 19L16 12L23 19" />;
    case 'chevron-2':
      return (
        <>
          <path d="M9 21L16 14L23 21" />
          <path d="M9 15L16 8L23 15" />
        </>
      );
    case 'prism':
      return (
        <>
          <polygon points="16,5 26,23 6,23" />
          <line x1="16" y1="5" x2="16" y2="23" />
        </>
      );
    case 'star':
      return <polygon points="16,4 19,12 27,12 21,17 23,26 16,21 9,26 11,17 5,12 13,12" />;
    case 'dot-single':
      return (
        <>
          <circle cx="16" cy="16" r="8" />
          <circle cx="16" cy="16" r="2.2" fill="currentColor" stroke="none" />
        </>
      );
    case 'waves':
      return (
        <>
          <path d="M5 13C8 9 12 9 16 13C20 17 24 17 27 13" />
          <path d="M5 19C8 15 12 15 16 19C20 23 24 23 27 19" />
        </>
      );
    case 'hexagon':
      return <polygon points="16,5 25,10.5 25,21.5 16,27 7,21.5 7,10.5" />;
    case 'infinity':
      return <path d="M11 12C8.2 12 6 13.8 6 16C6 18.2 8.2 20 11 20C14.5 20 17.5 12 21 12C23.8 12 26 13.8 26 16C26 18.2 23.8 20 21 20C17.5 20 14.5 12 11 12Z" />;
    case 'target':
      return (
        <>
          <circle cx="16" cy="16" r="10" />
          <circle cx="16" cy="16" r="5" />
          <circle cx="16" cy="16" r="1.5" fill="currentColor" stroke="none" />
        </>
      );
    case 'triad':
      return (
        <>
          <circle cx="16" cy="10" r="3.5" />
          <circle cx="10.5" cy="20" r="3.5" />
          <circle cx="21.5" cy="20" r="3.5" />
        </>
      );
    case 'crescent':
      return <path d="M21 19.5A8.5 8.5 0 0 1 12.5 7A8.5 8.5 0 1 0 24 18.5A7.5 7.5 0 0 1 21 19.5Z" />;
    case 'scale':
      return (
        <>
          <line x1="16" y1="6" x2="16" y2="25" />
          <line x1="8" y1="11" x2="24" y2="11" />
          <path d="M8 11L5.5 17H10.5L8 11ZM24 11L21.5 17H26.5L24 11Z" />
        </>
      );
    case 'compass':
      return (
        <>
          <circle cx="16" cy="16" r="10" />
          <polygon points="19,13 17,17 13,19 15,15" />
        </>
      );
    case 'diamond':
      return (
        <>
          <polygon points="16,5 26,16 16,27 6,16" />
          <polygon points="16,10 21,16 16,22 11,16" />
        </>
      );
    case 'chest':
      return (
        <>
          <rect x="7" y="13" width="18" height="11" rx="2.5" />
          <path d="M7 13C7 10 10 8 16 8C22 8 25 10 25 13" />
          <circle cx="16" cy="18" r="1.5" />
        </>
      );
    case 'orbit':
      return (
        <>
          <circle cx="16" cy="16" r="4" />
          <ellipse cx="16" cy="16" rx="11" ry="5" transform="rotate(-25 16 16)" />
        </>
      );
    case 'snowflake':
      return <path d="M16 5V27M6.5 10.5L25.5 21.5M25.5 10.5L6.5 21.5" />;
    case 'book':
      return (
        <>
          <path d="M6 8C10 8 14 9 16 11C18 9 22 8 26 8V23C22 23 18 24 16 25C14 24 10 23 6 23V8Z" />
          <line x1="16" y1="11" x2="16" y2="25" />
        </>
      );
    case 'vault':
      return (
        <>
          <rect x="6" y="7" width="20" height="18" rx="4" />
          <circle cx="16" cy="16" r="4" />
          <line x1="16" y1="12" x2="16" y2="20" />
        </>
      );
    default:
      return (
        <>
          <rect x="7" y="7" width="7" height="7" rx="1.5" />
          <rect x="18" y="7" width="7" height="7" rx="1.5" />
          <rect x="7" y="18" width="7" height="7" rx="1.5" />
          <rect x="18" y="18" width="7" height="7" rx="1.5" />
        </>
      );
  }
}

export function BadgeEmblem({
  emblemKey,
  rarity,
  unlocked,
  size = 32,
}: BadgeEmblemProps) {
  const style = RARITY_STYLE[rarity];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke={unlocked ? style.color : 'currentColor'}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{
        filter: unlocked ? `drop-shadow(0 0 8px ${style.glow})` : 'none',
      }}
      aria-hidden="true"
    >
      <EmblemPaths emblemKey={emblemKey} />
    </svg>
  );
}
