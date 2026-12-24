import React, { useId } from 'react';
import { CoatOfArmsData } from '../../types/game';

interface CoatOfArmsProps {
  coa: CoatOfArmsData;
  size?: number;
  className?: string;
}

export const CoatOfArms: React.FC<CoatOfArmsProps> = ({ coa, size = 36, className = '' }) => {
  const clipId = useId();
  const c1 = coa.primaryColor;
  const c2 = coa.secondaryColor;
  const cc = coa.chargeColor;

  const renderPattern = () => {
    switch (coa.pattern) {
      case 'quartered':
        return (
          <>
            <rect x="0" y="0" width="32" height="36" fill={c1} />
            <rect x="32" y="0" width="32" height="36" fill={c2} />
            <rect x="0" y="36" width="32" height="40" fill={c2} />
            <rect x="32" y="36" width="32" height="40" fill={c1} />
          </>
        );
      case 'per-pale':
        return (
          <>
            <rect x="0" y="0" width="32" height="76" fill={c1} />
            <rect x="32" y="0" width="32" height="76" fill={c2} />
          </>
        );
      case 'per-fess':
        return (
          <>
            <rect x="0" y="0" width="64" height="36" fill={c1} />
            <rect x="0" y="36" width="64" height="40" fill={c2} />
          </>
        );
      case 'chevron':
        return (
          <>
            <rect x="0" y="0" width="64" height="76" fill={c1} />
            <polygon points="0,48 32,20 64,48 64,62 32,34 0,62" fill={c2} />
          </>
        );
      case 'saltire':
        return (
          <>
            <rect x="0" y="0" width="64" height="76" fill={c1} />
            <polygon points="0,0 10,0 64,64 64,76 54,76 0,12" fill={c2} />
            <polygon points="64,0 54,0 0,64 0,76 10,76 64,12" fill={c2} />
          </>
        );
      default:
        return <rect x="0" y="0" width="64" height="76" fill={c1} />;
    }
  };

  const renderCharge = () => {
    switch (coa.charge) {
      case 'lions':
        return (
          <g fill={cc} stroke="#26190F" strokeWidth="1.2">
            <rect x="17" y="16" width="30" height="7" rx="3" />
            <rect x="17" y="30" width="30" height="7" rx="3" />
            <rect x="17" y="44" width="30" height="7" rx="3" />
            <circle cx="20" cy="18" r="3" />
            <circle cx="20" cy="32" r="3" />
            <circle cx="20" cy="46" r="3" />
          </g>
        );
      case 'crown':
        return (
          <path
            d="M14 48 L14 26 L23 35 L32 20 L41 35 L50 26 L50 48 Z"
            fill={cc}
            stroke="#26190F"
            strokeWidth="1.5"
          />
        );
      case 'tower':
        return (
          <g fill={cc} stroke="#26190F" strokeWidth="1.4">
            <rect x="21" y="24" width="22" height="30" />
            <rect x="18" y="17" width="7" height="7" />
            <rect x="28.5" y="17" width="7" height="7" />
            <rect x="39" y="17" width="7" height="7" />
            <path d="M27 54 L27 42 A5 5 0 0 1 37 42 L37 54 Z" fill="#26190F" />
          </g>
        );
      case 'swords':
        return (
          <g stroke="#26190F" strokeWidth="1.4">
            <line x1="16" y1="52" x2="48" y2="18" stroke={cc} strokeWidth="4" />
            <line x1="48" y1="52" x2="16" y2="18" stroke={cc} strokeWidth="4" />
            <line x1="14" y1="44" x2="24" y2="54" stroke="#26190F" strokeWidth="2.5" />
            <line x1="50" y1="44" x2="40" y2="54" stroke="#26190F" strokeWidth="2.5" />
          </g>
        );
      case 'eagle':
        return (
          <path
            d="M32 15 L37 23 L52 20 L44 33 L49 48 L36 42 L32 54 L28 42 L15 48 L20 33 L12 20 L27 23 Z"
            fill={cc}
            stroke="#26190F"
            strokeWidth="1.4"
          />
        );
      case 'sun':
        return (
          <g fill={cc} stroke="#26190F" strokeWidth="1.3">
            <circle cx="32" cy="34" r="10" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="32"
                y1="34"
                x2={32 + Math.cos((deg * Math.PI) / 180) * 18}
                y2={34 + Math.sin((deg * Math.PI) / 180) * 18}
                stroke={cc}
                strokeWidth="2.6"
              />
            ))}
            <circle cx="32" cy="34" r="9" fill={cc} />
          </g>
        );
      case 'crescent':
        return (
          <path
            d="M38 18 A16 16 0 1 0 38 50 A12 12 0 1 1 38 18 Z"
            fill={cc}
            stroke="#26190F"
            strokeWidth="1.4"
          />
        );
      case 'stag':
        return (
          <path
            d="M32 52 L24 38 L20 26 L14 18 M20 26 L26 17 M32 52 L40 38 L44 26 L50 18 M44 26 L38 17 M25 36 L39 36 L32 49 Z"
            fill={cc}
            stroke={cc}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        );
      default:
        return (
          <path
            d="M32 14 C36 22, 38 28, 32 36 C26 28, 28 22, 32 14 M22 30 C16 32, 16 40, 26 38 M42 30 C48 32, 48 40, 38 38 M26 42 L38 42 L32 54 Z"
            fill={cc}
            stroke="#26190F"
            strokeWidth="1.3"
          />
        );
    }
  };

  return (
    <svg
      width={size}
      height={Math.round(size * 1.18)}
      viewBox="0 0 64 76"
      className={`shrink-0 drop-shadow-sm ${className}`}
      aria-label="Dynasty Coat of Arms"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M4,4 L60,4 L60,40 C60,57 32,71 32,71 C32,71 4,57 4,40 Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {renderPattern()}
        {renderCharge()}
      </g>
      <path
        d="M4,4 L60,4 L60,40 C60,57 32,71 32,71 C32,71 4,57 4,40 Z"
        fill="none"
        stroke="#26190F"
        strokeWidth="3"
      />
      <path
        d="M6.5,6.5 L57.5,6.5 L57.5,40 C57.5,55 32,68 32,68 C32,68 6.5,55 6.5,40 Z"
        fill="none"
        stroke="#DFBE6F"
        strokeWidth="1.2"
      />
    </svg>
  );
};
