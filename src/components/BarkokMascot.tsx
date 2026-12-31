export type BarkokMood = 'thinking' | 'happy' | 'coaching' | 'oops' | 'hint';

interface BarkokMascotProps {
  mood?: BarkokMood;
  size?: number;
  className?: string;
}

/**
 * Barkok — Friendly Android-bot-inspired emerald chess coach creature
 * with twin crown-tipped antennae, expressive visor eyes, and warm brass accents.
 */
export function BarkokMascot({
  mood = 'coaching',
  size = 44,
  className = '',
}: BarkokMascotProps) {
  const domeColor =
    mood === 'oops'
      ? '#C24158'
      : mood === 'happy'
        ? '#1F7A55'
        : mood === 'hint'
          ? '#8A6327'
          : '#236349';

  const eyeGlow = mood === 'oops' ? '#FDE2E4' : mood === 'hint' ? '#FEF3C7' : '#FAFAF7';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      {/* Subtle aura badge */}
      <circle cx="32" cy="34" r="28" fill={domeColor} fillOpacity="0.14" />

      {/* Android-style tilted antennae with mini chess-king crown tips */}
      <line
        x1="21"
        y1="17"
        x2="15"
        y2="8"
        stroke={domeColor}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="14.5" cy="7.5" r="2.8" fill="#DBBC7B" />

      <line
        x1="43"
        y1="17"
        x2="49"
        y2="8"
        stroke={domeColor}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="49.5" cy="7.5" r="2.8" fill="#DBBC7B" />

      {/* Tiny chess crown jewel at top center */}
      <path d="M29 14L32 9.5L35 14H29Z" fill="#DBBC7B" />

      {/* Semi-circular Android-inspired dome head */}
      <path
        d="M12 34C12 22.4 20.95 14 32 14C43.05 14 52 22.4 52 34V37C52 38.66 50.66 40 49 40H15C13.34 40 12 38.66 12 37V34Z"
        fill={domeColor}
      />

      {/* Visor plate */}
      <rect x="17" y="23" width="30" height="11.5" rx="5.75" fill="#132019" />

      {/* Expressive eyes by mood */}
      {mood === 'happy' ? (
        <>
          <path
            d="M21.5 30C22.6 27.3 25.4 27.3 26.5 30"
            stroke="#AAD4AD"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M37.5 30C38.6 27.3 41.4 27.3 42.5 30"
            stroke="#AAD4AD"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      ) : mood === 'oops' ? (
        <>
          <circle cx="24" cy="28.8" r="2.7" fill={eyeGlow} />
          <circle cx="40" cy="28.8" r="2.7" fill={eyeGlow} />
          <line x1="21" y1="25.5" x2="26.5" y2="27" stroke="#FCA5A5" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="43" y1="25.5" x2="37.5" y2="27" stroke="#FCA5A5" strokeWidth="1.6" strokeLinecap="round" />
        </>
      ) : mood === 'hint' ? (
        <>
          <circle cx="24" cy="28.8" r="2.8" fill="#FDE68A" />
          <path
            d="M37.5 29.3C38.8 27.2 41.2 27.2 42.5 29.3"
            stroke="#FDE68A"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="24" cy="28.8" r="2.8" fill={eyeGlow} />
          <circle cx="40" cy="28.8" r="2.8" fill={eyeGlow} />
          <circle cx="24.8" cy="28.1" r="0.9" fill="#AAD4AD" />
          <circle cx="40.8" cy="28.1" r="0.9" fill="#AAD4AD" />
        </>
      )}

      {/* Friendly compact robot torso + little side arms */}
      <rect x="15" y="42.5" width="34" height="14" rx="6" fill={domeColor} />
      <rect x="8.5" y="43" width="4.5" height="11" rx="2.25" fill="#4B8062" />
      <rect x="51" y="43" width="4.5" height="11" rx="2.25" fill="#4B8062" />

      {/* Mini chessboard emblem on Barkok's chest */}
      <rect x="28" y="45.5" width="4" height="4" rx="0.8" fill="#EDF3E8" />
      <rect x="32" y="45.5" width="4" height="4" rx="0.8" fill="#DBBC7B" />
      <rect x="28" y="49.5" width="4" height="4" rx="0.8" fill="#DBBC7B" />
      <rect x="32" y="49.5" width="4" height="4" rx="0.8" fill="#EDF3E8" />
    </svg>
  );
}
