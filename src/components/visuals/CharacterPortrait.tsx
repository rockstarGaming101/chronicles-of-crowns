import React, { useId } from 'react';
import { Character } from '../../types/game';

interface CharacterPortraitProps {
  character: Character;
  size?: number;
  className?: string;
  showFrame?: boolean;
}

export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  character,
  size = 64,
  className = '',
  showFrame = true,
}) => {
  const gradId = useId();
  const { appearance, gender, age, rank, traits, isAlive, imprisonedById } = character;

  const isChild = age < 14;
  const isElder = age >= 52;
  const hairCol = isElder ? '#B5AC9C' : appearance.hairColor;

  return (
    <svg
      width={size}
      height={Math.round(size * 1.12)}
      viewBox="0 0 100 112"
      className={`shrink-0 ${!isAlive ? 'grayscale opacity-75' : ''} ${className}`}
      aria-label={`${character.titlePrefix} ${character.firstName}`}
    >
      <defs>
        <radialGradient id={gradId} cx="50%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#F6DC88" />
          <stop offset="55%" stopColor="#B89036" />
          <stop offset="100%" stopColor="#6D511C" />
        </radialGradient>
        <clipPath id={`${gradId}-clip`}>
          <path d="M8,104 L8,42 C8,18 28,6 50,6 C72,6 92,18 92,42 L92,104 Z" />
        </clipPath>
      </defs>

      {/* Gold-leaf illuminated arch backdrop */}
      <g clipPath={`url(#${gradId}-clip)`}>
        <rect x="6" y="4" width="88" height="102" fill={`url(#${gradId})`} />

        {/* Subtle ink crosshatch corner shadows */}
        <path d="M8,8 L32,8 C20,16 14,26 8,40 Z" fill="rgba(45,27,12,0.22)" />
        <path d="M92,8 L68,8 C80,16 86,26 92,40 Z" fill="rgba(45,27,12,0.22)" />

        {/* Tunic / Mantle */}
        <path
          d="M14,108 C16,80 30,72 50,72 C70,72 84,80 86,108 Z"
          fill={appearance.outfitColor}
          stroke="#24160C"
          strokeWidth="2.2"
        />
        {/* Mantle folds & trim */}
        <path
          d="M32,74 Q50,86 68,74"
          fill="none"
          stroke={appearance.accentTrim}
          strokeWidth="3.2"
        />
        <line x1="50" y1="78" x2="50" y2="106" stroke="#24160C" strokeWidth="1.6" />

        {/* Neck */}
        <rect
          x="43"
          y="58"
          width="14"
          height="18"
          rx="4"
          fill={appearance.skinTone}
          stroke="#24160C"
          strokeWidth="1.8"
        />

        {/* Back Hair */}
        {gender === 'female' ? (
          <path
            d="M27,44 C24,62 28,75 34,77 L66,77 C72,75 76,62 73,44 C72,26 62,21 50,21 C38,21 28,26 27,44 Z"
            fill={hairCol}
            stroke="#24160C"
            strokeWidth="2"
          />
        ) : appearance.hairStyle === 'long' ? (
          <path
            d="M28,42 C26,60 29,72 34,74 L66,74 C71,72 74,60 72,42 C70,25 60,21 50,21 C40,21 30,25 28,42 Z"
            fill={hairCol}
            stroke="#24160C"
            strokeWidth="2"
          />
        ) : null}

        {/* Head / Face */}
        <ellipse
          cx="50"
          cy="45"
          rx={isChild ? 15 : 16.5}
          ry={isChild ? 18 : 20}
          fill={appearance.skinTone}
          stroke="#24160C"
          strokeWidth="2.2"
        />

        {/* Illuminated Medieval Facial Features (Sepia Ink) */}
        <circle cx="43.5" cy="43" r="1.8" fill="#24160C" />
        <circle cx="56.5" cy="43" r="1.8" fill="#24160C" />
        <path d="M40,39 Q43.5,37 47,39" fill="none" stroke="#24160C" strokeWidth="1.3" />
        <path d="M53,39 Q56.5,37 60,39" fill="none" stroke="#24160C" strokeWidth="1.3" />
        <path d="M50,42 L48.5,49 L51.5,50" fill="none" stroke="#24160C" strokeWidth="1.3" strokeLinecap="round" />
        <path
          d={traits.includes('wrathful') || traits.includes('ambitious') ? 'M45,55 Q50,53 55,55' : 'M45,54 Q50,57 55,54'}
          fill="none"
          stroke="#24160C"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Scar if scarred */}
        {traits.includes('scarred') && (
          <line x1="54" y1="36" x2="60" y2="51" stroke="#8E2920" strokeWidth="1.6" strokeLinecap="round" />
        )}

        {/* Beard (Male Adults) */}
        {gender === 'male' && !isChild && appearance.beardStyle === 'full' && (
          <path
            d="M34,47 C34,63 42,69 50,69 C58,69 66,63 66,47 C62,55 56,57 50,57 C44,57 38,55 34,47 Z"
            fill={hairCol}
            stroke="#24160C"
            strokeWidth="1.6"
          />
        )}
        {gender === 'male' && !isChild && appearance.beardStyle === 'trimmed' && (
          <path
            d="M36,50 C37,61 43,66 50,66 C57,66 63,61 64,50 C60,57 55,59 50,59 C45,59 40,57 36,50 Z"
            fill={hairCol}
            stroke="#24160C"
            strokeWidth="1.4"
          />
        )}
        {gender === 'male' && !isChild && appearance.beardStyle === 'mustache' && (
          <path
            d="M42,53 Q50,50 58,53"
            fill="none"
            stroke={hairCol}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        )}

        {/* Top Hair / Coiffure */}
        {appearance.hairStyle === 'tonsure' ? (
          <path
            d="M33,37 C33,29 67,29 67,37"
            fill="none"
            stroke={hairCol}
            strokeWidth="4.5"
          />
        ) : gender === 'female' ? (
          <>
            <path
              d="M33,39 C33,24 67,24 67,39 C61,32 39,32 33,39 Z"
              fill={hairCol}
              stroke="#24160C"
              strokeWidth="1.7"
            />
            {/* Medieval braided ear-coils like reference image */}
            <circle cx="32" cy="43" r="5" fill={hairCol} stroke="#24160C" strokeWidth="1.6" />
            <circle cx="68" cy="43" r="5" fill={hairCol} stroke="#24160C" strokeWidth="1.6" />
          </>
        ) : (
          <path
            d="M33,40 C33,23 67,23 67,40 C60,31 40,31 33,40 Z"
            fill={hairCol}
            stroke="#24160C"
            strokeWidth="1.8"
          />
        )}

        {/* Rank Headgear */}
        {(rank === 'King' || rank === 'Emperor') && (
          <path
            d="M34,29 L34,17 L41,23 L50,14 L59,23 L66,17 L66,29 Z"
            fill="#DFBE6F"
            stroke="#24160F"
            strokeWidth="1.8"
          />
        )}
        {rank === 'Duke' && (
          <path
            d="M35,28 L37,20 L44,24 L50,18 L56,24 L63,20 L65,28 Z"
            fill="#C89B3C"
            stroke="#24160F"
            strokeWidth="1.6"
          />
        )}
        {gender === 'female' && rank !== 'Duke' && (
          <path
            d="M33,31 Q50,23 67,31"
            fill="none"
            stroke="#FBF4E2"
            strokeWidth="3"
            strokeDasharray="3 2"
          />
        )}

        {/* Spymaster Hooded Cloak */}
        {traits.includes('elusive_shadow') && rank !== 'King' && rank !== 'Emperor' && (
          <path
            d="M27,45 C27,20 73,20 73,45 C73,31 62,22 50,22 C38,22 27,31 27,45 Z"
            fill="#4A2E1B"
            stroke="#24160C"
            strokeWidth="1.8"
          />
        )}

        {/* Prison Bars Overlay */}
        {imprisonedById && (
          <g stroke="#1C1917" strokeWidth="3.5" opacity="0.82">
            <line x1="26" y1="6" x2="26" y2="106" />
            <line x1="42" y1="6" x2="42" y2="106" />
            <line x1="58" y1="6" x2="58" y2="106" />
            <line x1="74" y1="6" x2="74" y2="106" />
          </g>
        )}
      </g>

      {/* Gothic Illuminated Arch Border */}
      {showFrame && (
        <>
          <path
            d="M8,104 L8,42 C8,18 28,6 50,6 C72,6 92,18 92,42 L92,104 Z"
            fill="none"
            stroke="#4A2E17"
            strokeWidth="4.5"
          />
          <path
            d="M10.5,101.5 L10.5,42 C10.5,20 29,8.5 50,8.5 C71,8.5 89.5,20 89.5,42 L89.5,101.5 Z"
            fill="none"
            stroke="#DFBE6F"
            strokeWidth="1.4"
          />
        </>
      )}
    </svg>
  );
};
