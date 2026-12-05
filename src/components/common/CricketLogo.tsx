import React, { useState } from 'react';
import { Trophy } from 'lucide-react';
import cricketCrestImg from '../../assets/images/cricket_app_crest_1796456315103.jpg';
import stadiumHeroImg from '../../assets/images/stadium_hero_banner_1796456316023.jpg';
import cricketTrophyImg from '../../assets/images/cricket_trophy_emblem_1796456316244.jpg';

export { stadiumHeroImg };

const getTeamInitials = (name: string): string => {
  const cleaned = (name || 'TM').trim().replace(/[^a-zA-Z0-9\s]/g, '');
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase() || 'TM';
};

interface CricketAppLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const CricketAppLogo: React.FC<CricketAppLogoProps> = ({
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const dims = {
    xs: 'w-7 h-7 rounded-lg',
    sm: 'w-9 h-9 rounded-xl',
    md: 'w-11 h-11 rounded-xl',
    lg: 'w-14 h-14 rounded-2xl',
    xl: 'w-18 h-18 rounded-2xl',
  }[size];

  return (
    <div
      className={`${dims} relative shrink-0 overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-950 ring-2 ring-amber-400/70 shadow-md shadow-emerald-950/25 flex items-center justify-center ${className}`}
    >
      {!imgFailed ? (
        <img
          src={cricketCrestImg}
          alt="Cricket Scorer Crest"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover scale-105"
        />
      ) : (
        <svg viewBox="0 0 40 40" className="w-3/4 h-3/4" aria-hidden="true">
          <path
            d="M20 3L34 8.5V19C34 28 28 34.5 20 37.5C12 34.5 6 28 6 19V8.5L20 3Z"
            fill="#065F46"
            stroke="#FBBF24"
            strokeWidth="2"
          />
          <line x1="12" y1="29" x2="28" y2="11" stroke="#FDE68A" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="28" y1="29" x2="12" y2="11" stroke="#FDE68A" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="20" cy="24" r="4.5" fill="#E11D48" stroke="#FFFFFF" strokeWidth="1.2" />
        </svg>
      )}
    </div>
  );
};

interface TeamCrestProps {
  name: string;
  side?: 'teamA' | 'teamB' | 'neutral';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export const TeamCrest: React.FC<TeamCrestProps> = ({
  name,
  side = 'teamA',
  size = 'md',
  className = '',
}) => {
  const initials = getTeamInitials(name);

  const dims = {
    xs: 'w-7 h-7 text-[10px]',
    sm: 'w-9 h-9 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-14 h-14 text-base',
  }[size];

  const palette = {
    teamA: {
      top: '#10B981',
      bottom: '#065F46',
      stroke: '#FBBF24',
      accent: 'rgba(255,255,255,0.2)',
    },
    teamB: {
      top: '#0EA5E9',
      bottom: '#1D4ED8',
      stroke: '#BAE6FD',
      accent: 'rgba(255,255,255,0.2)',
    },
    neutral: {
      top: '#F59E0B',
      bottom: '#B45309',
      stroke: '#FDE68A',
      accent: 'rgba(255,255,255,0.2)',
    },
  }[side];

  const gradId = `crestGrad-${side}`;

  return (
    <div
      className={`${dims} relative shrink-0 inline-flex items-center justify-center select-none ${className}`}
      title={name}
    >
      <svg viewBox="0 0 44 48" className="w-full h-full drop-shadow-sm" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.top} />
            <stop offset="100%" stopColor={palette.bottom} />
          </linearGradient>
        </defs>
        <path
          d="M22 2.5L40 8.5V22.5C40 33.8 32.3 42.2 22 45.5C11.7 42.2 4 33.8 4 22.5V8.5L22 2.5Z"
          fill={`url(#${gradId})`}
          stroke={palette.stroke}
          strokeWidth="2.4"
        />
        <path
          d="M10 13C15 10.5 29 10.5 34 13"
          fill="none"
          stroke={palette.accent}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-scoreboard font-extrabold tracking-wide text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)] pb-0.5">
        {initials}
      </span>
    </div>
  );
};

interface CricketTrophyGraphicProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const CricketTrophyGraphic: React.FC<CricketTrophyGraphicProps> = ({
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const dims = {
    sm: 'w-10 h-10 rounded-xl',
    md: 'w-14 h-14 rounded-2xl',
    lg: 'w-20 h-20 rounded-2xl',
  }[size];

  return (
    <div
      className={`${dims} relative shrink-0 overflow-hidden bg-gradient-to-br from-amber-500 to-amber-700 ring-2 ring-amber-300/80 shadow-lg shadow-amber-900/30 flex items-center justify-center ${className}`}
    >
      {!imgFailed ? (
        <img
          src={cricketTrophyImg}
          alt="Championship Cricket Trophy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Trophy className="w-1/2 h-1/2 text-amber-100" />
      )}
    </div>
  );
};
