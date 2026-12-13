import React from 'react';

interface ItemArtworkProps {
  iconKey: string;
  className?: string;
}

export const ItemArtwork: React.FC<ItemArtworkProps> = ({ iconKey, className = 'w-11 h-11' }) => {
  switch (iconKey) {
    case 'biscuit':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#FEF3C7" />
          <path
            d="M12 24c0-5 4.5-9 11-9 5.5 0 9.5 3 11 7 2-1.8 4.2-3 5-2.6.8.4-.4 3.6-.4 4.6s1.2 4.2.4 4.6c-.8.4-3-.8-5-2.6-1.5 4-5.5 7-11 7-6.5 0-11-4-11-9Z"
            fill="#D97706"
            stroke="#92400E"
            strokeWidth="2"
          />
          <circle cx="19" cy="22" r="1.8" fill="#FEF3C7" />
          <circle cx="25" cy="25" r="1.5" fill="#78350F" />
        </svg>
      );
    case 'bowl':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#FFEDD5" />
          <ellipse cx="24" cy="22" rx="12" ry="5" fill="#92400E" />
          <circle cx="20" cy="21" r="2.2" fill="#F59E0B" />
          <circle cx="25" cy="20" r="2.5" fill="#D97706" />
          <circle cx="28" cy="22" r="2" fill="#FBBF24" />
          <path d="M11 23h26l-3 12H14l-3-12Z" fill="#EA580C" stroke="#9A3412" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'salmon':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#FFE4E6" />
          <path
            d="M11 28c2-8 10-12 20-11 4 .4 7 3 7 6.5 0 4.5-4.5 9.5-14 9.5-6.5 0-11-2-13-5Z"
            fill="#FB7185"
            stroke="#BE123C"
            strokeWidth="2"
          />
          <path d="M17 22l5 8M23 20l4 9M29 20l3 8" stroke="#FFE4E6" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'bento':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#FCE7F3" />
          <rect x="9" y="14" width="30" height="20" rx="5" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <rect x="12" y="17" width="11" height="14" rx="2.5" fill="#FFFBEB" />
          <circle cx="17.5" cy="24" r="3" fill="#EF4444" />
          <rect x="25" y="17" width="11" height="6.5" rx="2" fill="#F59E0B" />
          <rect x="25" y="25" width="11" height="6" rx="2" fill="#34D399" />
        </svg>
      );
    case 'yarn':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#E0E7FF" />
          <circle cx="24" cy="23" r="11" fill="#6366F1" stroke="#3730A3" strokeWidth="2" />
          <path d="M15 20c5-4 13-3 18 2M14 26c6-3 14-1 19 4M18 14c-1 6 1 14 6 19" stroke="#C7D2FE" strokeWidth="2" strokeLinecap="round" />
          <path d="M32 31c4 2 6 5 4 7" stroke="#3730A3" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'frisbee':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#DBEAFE" />
          <ellipse cx="24" cy="25" rx="14" ry="7" fill="#2563EB" stroke="#1E40AF" strokeWidth="2" />
          <ellipse cx="24" cy="23.5" rx="9" ry="3.8" fill="#60A5FA" />
        </svg>
      );
    case 'vitamin':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#DCFCE7" />
          <rect x="16" y="16" width="16" height="20" rx="4" fill="#10B981" stroke="#047857" strokeWidth="2" />
          <rect x="18" y="11" width="12" height="5" rx="1.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
          <path d="M24 22v8M20 26h8" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'potion':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#D1FAE5" />
          <path d="M20 12h8v5l6 9c1.5 2.5 0 9-4 9H18c-4 0-5.5-6.5-4-9l6-9v-5Z" fill="#34D399" stroke="#065F46" strokeWidth="2" />
          <rect x="19" y="9" width="10" height="3.5" rx="1" fill="#A16207" />
          <path d="M24 23v6M21 26h6" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'plant':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#ECFDF5" />
          <path d="M17 28h14l-2 10H19l-2-10Z" fill="#D97706" stroke="#92400E" strokeWidth="2" />
          <path d="M24 28V16" stroke="#059669" strokeWidth="2" />
          <ellipse cx="18" cy="19" rx="5.5" ry="3.5" transform="rotate(-25 18 19)" fill="#10B981" />
          <ellipse cx="30" cy="18" rx="5.5" ry="3.5" transform="rotate(25 30 18)" fill="#059669" />
          <ellipse cx="24" cy="13" rx="4" ry="5" fill="#34D399" />
        </svg>
      );
    case 'lamp':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#FEF9C3" />
          <path d="M10 18c8 6 20 6 28 0" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
          <circle cx="15" cy="23" r="3" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
          <circle cx="24" cy="25" r="3.4" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.5" />
          <circle cx="33" cy="23" r="3" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
        </svg>
      );
    case 'frame':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#F1F5F9" />
          <rect x="12" y="11" width="24" height="26" rx="3" fill="#FFFFFF" stroke="#92400E" strokeWidth="2.5" />
          <circle cx="20" cy="19" r="3" fill="#F59E0B" />
          <path d="M15 32l6-7 4 4 4-5 4 8H15Z" fill="#6EE7B7" />
        </svg>
      );
    case 'beret':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#EDE9FE" />
          <path d="M11 26c1-7 7-11 15-10 7 .8 11 4.5 11 9-4 3-20 4-26 1Z" fill="#6366F1" stroke="#312E81" strokeWidth="2" />
          <path d="M25 13l1 3" stroke="#312E81" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#FEF3C7" />
          <path d="M11 32l2-14 7 6 4-9 4 9 7-6 2 14H11Z" fill="#FBBF24" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="24" cy="26" r="2" fill="#E11D48" />
        </svg>
      );
    case 'glasses':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#E0F2FE" />
          <rect x="9" y="19" width="12" height="9" rx="3" fill="#0F172A" stroke="#0284C7" strokeWidth="2" />
          <rect x="27" y="19" width="12" height="9" rx="3" fill="#0F172A" stroke="#0284C7" strokeWidth="2" />
          <path d="M21 22h6" stroke="#0F172A" strokeWidth="2" />
        </svg>
      );
    case 'scarf':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#FFE4E6" />
          <rect x="11" y="17" width="26" height="8" rx="4" fill="#E11D48" stroke="#881337" strokeWidth="2" />
          <path d="M27 25h7v12l-3.5-2-3.5 2V25Z" fill="#FB7185" stroke="#881337" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'bed_cloud':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#E0E7FF" />
          <path d="M11 29c-2 0-3-4 0-6 1-4 6-6 10-4 3-3 9-2 11 2 4 0 6 4 4 8H11Z" fill="#FFFFFF" stroke="#6366F1" strokeWidth="2" />
          <ellipse cx="24" cy="31" rx="13" ry="3.5" fill="#C7D2FE" />
        </svg>
      );
    case 'bed_wood':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#FEF3C7" />
          <rect x="10" y="23" width="28" height="10" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="2" />
          <rect x="13" y="20" width="22" height="6" rx="2" fill="#FDE68A" />
          <path d="M13 33v4M35 33v4" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'phoenix':
    default:
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#FEF2F2" />
          <path
            d="M34 11c-9 2-17 10-19 23 5-2 11-6 15-12 2-3 4-7 4-11Z"
            fill="#F97316"
            stroke="#9A3412"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M13 36l8-9" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="29" cy="18" r="2" fill="#FEF08A" />
        </svg>
      );
  }
};
