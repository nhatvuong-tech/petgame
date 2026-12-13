import React from 'react';
import { GROWTH_STAGE_META, type GrowthStage, type PetSpecies, type PetStatus } from '../types/game.ts';

export type PetAnimMode = 'idle' | 'walk' | 'sleep' | 'eat' | 'play' | 'clean' | 'sad' | 'sick' | 'dead';

interface PetSpriteProps {
  species: PetSpecies;
  status: PetStatus;
  animMode: PetAnimMode;
  growthStage?: GrowthStage;
  facing?: 'left' | 'right';
  equippedHat?: string | null;
  equippedAccessory?: string | null;
  size?: number;
  onClick?: () => void;
}

const SPECIES_PALETTES: Record<
  PetSpecies,
  { body: string; belly: string; earInner: string; outline: string; cheek: string; accent: string }
> = {
  mochi_cat: {
    body: '#FFF3E0',
    belly: '#FFFFFF',
    earInner: '#FDA4AF',
    outline: '#3F2E26',
    cheek: '#FDA4AF',
    accent: '#F59E0B',
  },
  corgi_pup: {
    body: '#F59E0B',
    belly: '#FFFBEB',
    earInner: '#FDE68A',
    outline: '#451A03',
    cheek: '#FB7185',
    accent: '#D97706',
  },
  cloud_bunny: {
    body: '#F8FAFC',
    belly: '#FFFFFF',
    earInner: '#FBCFE8',
    outline: '#334155',
    cheek: '#F9A8D4',
    accent: '#EC4899',
  },
  pebble_fox: {
    body: '#EA580C',
    belly: '#FFF7ED',
    earInner: '#FED7AA',
    outline: '#431407',
    cheek: '#FDBA74',
    accent: '#C2410C',
  },
};

export const PetSprite: React.FC<PetSpriteProps> = ({
  species,
  status,
  animMode,
  growthStage = 'baby',
  facing = 'right',
  equippedHat,
  equippedAccessory,
  size = 176,
  onClick,
}) => {
  const palette = SPECIES_PALETTES[species];
  const stageScale = GROWTH_STAGE_META[growthStage]?.visualScale ?? 0.9;
  const isDead = status === 'dead' || animMode === 'dead';
  const isSleeping = animMode === 'sleep';
  const isSick = !isDead && (animMode === 'sick' || status === 'sick' || status === 'critical');
  const isSad = !isDead && !isSick && (animMode === 'sad' || status === 'hungry');
  const isHappy = !isDead && (animMode === 'play' || animMode === 'clean');
  const isEating = !isDead && animMode === 'eat';

  const bodyAnimClass = isDead
    ? 'opacity-70'
    : isSleeping
      ? 'animate-pet-sleep'
      : animMode === 'walk'
        ? 'animate-pet-walk'
        : isHappy
          ? 'animate-pet-happy'
          : isEating
            ? 'animate-pet-eat'
            : 'animate-pet-breathe';

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      aria-label="Thú cưng của bạn"
      className={`relative inline-flex items-center justify-center select-none ${
        onClick ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-full' : ''
      }`}
      style={{ width: size, height: size }}
    >
      {/* Floating Zzz when sleeping */}
      {isSleeping && (
        <div className="pointer-events-none absolute -top-2 right-4 z-20 font-display font-bold text-indigo-500">
          <span className="inline-block text-sm animate-zzz-1">Z</span>
          <span className="inline-block text-base animate-zzz-2 ml-1">z</span>
          <span className="inline-block text-xs animate-zzz-3 ml-1">z</span>
        </div>
      )}

      {/* Bathing bubbles */}
      {animMode === 'clean' && (
        <div className="pointer-events-none absolute inset-0 z-20">
          <span className="absolute left-4 bottom-10 w-3.5 h-3.5 rounded-full bg-sky-200/90 border border-sky-400 animate-bubble" />
          <span className="absolute right-5 bottom-14 w-4 h-4 rounded-full bg-cyan-100/90 border border-cyan-400 animate-bubble" />
          <span className="absolute left-12 top-8 w-2.5 h-2.5 rounded-full bg-white/90 border border-sky-300 animate-bubble" />
        </div>
      )}

      <svg
        viewBox="0 0 180 180"
        className={`w-full h-full overflow-visible transition-transform duration-300 ${bodyAnimClass}`}
        style={{
          transform: `${facing === 'left' ? 'scaleX(-1) ' : ''}scale(${stageScale})`,
          transformOrigin: 'center 156px',
          filter: isSick ? 'saturate(0.72)' : isDead ? 'grayscale(0.6)' : undefined,
        }}
      >
        {/* Master stage golden aura */}
        {growthStage === 'master' && !isDead && (
          <circle
            cx="90"
            cy="94"
            r="68"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="2.5"
            strokeDasharray="6 6"
            opacity="0.7"
          />
        )}

        {/* Ground shadow */}
        <ellipse cx="90" cy="156" rx="46" ry="10" fill="rgba(15, 23, 42, 0.14)" />

        {/* Spirit Halo if dead */}
        {isDead && (
          <ellipse
            cx="90"
            cy="24"
            rx="24"
            ry="6.5"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="3.5"
          />
        )}

        {/* Tail */}
        {species === 'pebble_fox' ? (
          <path
            d="M126 128c22-4 32-24 22-36-7-8-18 2-22 18"
            fill={palette.body}
            stroke={palette.outline}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        ) : species === 'cloud_bunny' ? (
          <circle cx="132" cy="128" r="11" fill="#FFFFFF" stroke={palette.outline} strokeWidth="3" />
        ) : (
          <path
            d="M128 132c16-4 22-18 14-26-4-4-11 2-12 12"
            fill={palette.body}
            stroke={palette.outline}
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}

        {/* Ears behind head */}
        {species === 'cloud_bunny' ? (
          <g className={isSad || isSick ? 'origin-[90px_60px] rotate-6' : ''}>
            <ellipse cx="67" cy="34" rx="11" ry="26" transform="rotate(-10 67 34)" fill={palette.body} stroke={palette.outline} strokeWidth="3" />
            <ellipse cx="67" cy="35" rx="5.5" ry="17" transform="rotate(-10 67 35)" fill={palette.earInner} />
            <ellipse cx="113" cy="34" rx="11" ry="26" transform="rotate(10 113 34)" fill={palette.body} stroke={palette.outline} strokeWidth="3" />
            <ellipse cx="113" cy="35" rx="5.5" ry="17" transform="rotate(10 113 35)" fill={palette.earInner} />
          </g>
        ) : (
          <g>
            <path d="M48 64 L40 28 L74 48 Z" fill={palette.body} stroke={palette.outline} strokeWidth="3" strokeLinejoin="round" />
            <path d="M51 58 L46 36 L67 49 Z" fill={palette.earInner} />
            <path d="M132 64 L140 28 L106 48 Z" fill={palette.body} stroke={palette.outline} strokeWidth="3" strokeLinejoin="round" />
            <path d="M129 58 L134 36 L113 49 Z" fill={palette.earInner} />
          </g>
        )}

        {/* Main plump body */}
        <ellipse cx="90" cy="118" rx="44" ry="36" fill={palette.body} stroke={palette.outline} strokeWidth="3" />
        <ellipse cx="90" cy="123" rx="27" ry="24" fill={palette.belly} />

        {/* Little paws */}
        <ellipse cx="66" cy="149" rx="11" ry="7" fill={palette.belly} stroke={palette.outline} strokeWidth="2.8" />
        <ellipse cx="114" cy="149" rx="11" ry="7" fill={palette.belly} stroke={palette.outline} strokeWidth="2.8" />

        {/* Head */}
        <ellipse cx="90" cy="76" rx="46" ry="38" fill={palette.body} stroke={palette.outline} strokeWidth="3" />

        {/* Fox / Corgi face patch */}
        {(species === 'corgi_pup' || species === 'pebble_fox') && (
          <path
            d="M46 82c10-12 28-10 44-4 16-6 34-8 44 4-4 19-20 31-44 31s-40-12-44-31Z"
            fill={palette.belly}
          />
        )}

        {/* Growth stage chest charm (if no scarf) */}
        {equippedAccessory !== 'acc_scarf' && growthStage === 'baby' && (
          <g>
            <path d="M74 106c6 8 26 8 32 0" fill="none" stroke="#60A5FA" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="90" cy="114" r="5" fill="#FBBF24" stroke="#92400E" strokeWidth="1.8" />
          </g>
        )}
        {equippedAccessory !== 'acc_scarf' && (growthStage === 'adult' || growthStage === 'master') && (
          <g>
            <path d="M72 106c7 8 29 8 36 0" fill="none" stroke={growthStage === 'master' ? '#F59E0B' : '#4F46E5'} strokeWidth="4" strokeLinecap="round" />
            <path
              d="M90 109l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7L90 109Z"
              fill={growthStage === 'master' ? '#FACC15' : '#A5B4FC'}
              stroke="#1E293B"
              strokeWidth="1.2"
            />
          </g>
        )}

        {/* Equipped Scarf / Collar */}
        {equippedAccessory === 'acc_scarf' && (
          <g>
            <rect x="55" y="102" width="70" height="14" rx="7" fill="#E11D48" stroke="#881337" strokeWidth="2.5" />
            <path d="M104 113h14v22l-7-4-7 4v-22Z" fill="#FB7185" stroke="#881337" strokeWidth="2.5" strokeLinejoin="round" />
          </g>
        )}

        {/* Cheeks */}
        <ellipse cx="59" cy="84" rx="7" ry="4" fill={palette.cheek} opacity={isSick ? 0.25 : 0.75} />
        <ellipse cx="121" cy="84" rx="7" ry="4" fill={palette.cheek} opacity={isSick ? 0.25 : 0.75} />

        {/* Eyes */}
        {isDead ? (
          <g stroke={palette.outline} strokeWidth="3" strokeLinecap="round">
            <path d="M64 70l10 10M74 70l-10 10" />
            <path d="M106 70l10 10M116 70l-10 10" />
          </g>
        ) : isSleeping ? (
          <g stroke={palette.outline} strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M62 76c4 4 10 4 14 0" />
            <path d="M104 76c4 4 10 4 14 0" />
          </g>
        ) : isHappy ? (
          <g stroke={palette.outline} strokeWidth="3.2" strokeLinecap="round" fill="none">
            <path d="M62 76c4-6 10-6 14 0" />
            <path d="M104 76c4-6 10-6 14 0" />
          </g>
        ) : isSick ? (
          <g>
            <circle cx="69" cy="75" r="7" fill="#FFFFFF" stroke={palette.outline} strokeWidth="2.5" />
            <path d="M66 75c1.5-2 4.5-2 6 0" stroke={palette.outline} strokeWidth="2" fill="none" />
            <circle cx="111" cy="75" r="7" fill="#FFFFFF" stroke={palette.outline} strokeWidth="2.5" />
            <path d="M108 75c1.5-2 4.5-2 6 0" stroke={palette.outline} strokeWidth="2" fill="none" />
            {/* Sweat drop */}
            <path d="M130 62c0 4-3 6-3 8.5a3 3 0 0 0 6 0c0-2.5-3-4.5-3-8.5Z" fill="#60A5FA" />
          </g>
        ) : (
          <g className="animate-pet-blink" style={{ transformOrigin: '90px 75px' }}>
            <circle cx="69" cy="75" r="7.5" fill="#1E293B" />
            <circle cx="66.5" cy="72" r="2.6" fill="#FFFFFF" />
            <circle cx="71.5" cy="77.5" r="1.3" fill="#FFFFFF" />

            <circle cx="111" cy="75" r="7.5" fill="#1E293B" />
            <circle cx="108.5" cy="72" r="2.6" fill="#FFFFFF" />
            <circle cx="113.5" cy="77.5" r="1.3" fill="#FFFFFF" />
          </g>
        )}

        {/* Equipped Glasses */}
        {equippedAccessory === 'acc_glasses' && !isSleeping && (
          <g>
            <rect x="56" y="67" width="25" height="16" rx="5" fill="rgba(15,23,42,0.75)" stroke="#38BDF8" strokeWidth="2.5" />
            <rect x="99" y="67" width="25" height="16" rx="5" fill="rgba(15,23,42,0.75)" stroke="#38BDF8" strokeWidth="2.5" />
            <path d="M81 74h18" stroke="#0F172A" strokeWidth="2.5" />
          </g>
        )}

        {/* Nose */}
        <ellipse cx="90" cy="83" rx="4.5" ry="3" fill="#1E293B" />

        {/* Mouth */}
        {isEating ? (
          <ellipse cx="90" cy="92" rx="6" ry="5" fill="#E11D48" stroke={palette.outline} strokeWidth="2.2" />
        ) : isSad || isSick || isDead ? (
          <path d="M81 94c4-5 14-5 18 0" fill="none" stroke={palette.outline} strokeWidth="2.8" strokeLinecap="round" />
        ) : (
          <path
            d="M80 90c3 5 7 5 10 0 3 5 7 5 10 0"
            fill="none"
            stroke={palette.outline}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Whiskers for cat/bunny */}
        {(species === 'mochi_cat' || species === 'cloud_bunny') && (
          <g stroke={palette.outline} strokeWidth="1.8" strokeLinecap="round" opacity="0.55">
            <path d="M40 78l12 2M40 86l12-1" />
            <path d="M140 78l-12 2M140 86l-12-1" />
          </g>
        )}

        {/* Equipped Hat */}
        {equippedHat === 'hat_beret' && (
          <g transform="translate(0, -4)">
            <path
              d="M54 44c4-14 22-20 42-16 16 3 26 11 26 19-10 5-50 6-68-3Z"
              fill="#4F46E5"
              stroke="#1E1B4B"
              strokeWidth="2.8"
            />
            <path d="M90 25l2 5" stroke="#1E1B4B" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
        {equippedHat === 'hat_crown' && (
          <g transform="translate(0, -6)">
            <path
              d="M64 46l4-20 12 10 10-16 10 16 12-10 4 20H64Z"
              fill="#FBBF24"
              stroke="#92400E"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <circle cx="90" cy="36" r="3" fill="#E11D48" />
          </g>
        )}
      </svg>
    </div>
  );
};
