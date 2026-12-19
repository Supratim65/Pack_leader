import React from 'react';

interface BrandLogoProps {
  variant?: 'full' | 'sidebar' | 'icon';
  theme?: 'dark' | 'light' | 'auto';
  size?: number;
  subtitle?: string;
}

/**
 * Pack Leader Brand Mark:
 * Combines a location pin silhouette, twin mountain peaks, a sweeping journey road,
 * and a summit compass beacon. Works on both dark and light surfaces.
 */
export function BrandLogo({
  variant = 'full',
  theme = 'auto',
  size = 40,
  subtitle,
}: BrandLogoProps) {
  const titleColor =
    theme === 'dark' ? '#F5F7FA' : theme === 'light' ? '#0B1018' : 'var(--text-primary)';
  const mutedColor =
    theme === 'dark' ? '#A0AAB8' : theme === 'light' ? '#475569' : 'var(--text-secondary)';
  const emblemLight = theme === 'light';
  const pinFill = emblemLight ? '#FFF7ED' : '#151F2C';
  const peakStroke = emblemLight ? '#0B1018' : '#F5F7FA';

  const emblem = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ flexShrink: 0 }}
      aria-label="Pack Leader Logo"
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill={emblemLight ? '#FFFFFF' : '#0B1018'}
        stroke={emblemLight ? '#E2E8F0' : '#283647'}
        strokeWidth="2"
      />
      {/* Pin Contour */}
      <path
        d="M32 10.5C21.8 10.5 13.5 18.7 13.5 28.9C13.5 41 26.8 51.6 30.8 54.6C31.5 55.1 32.5 55.1 33.2 54.6C37.2 51.6 50.5 41 50.5 28.9C50.5 18.7 42.2 10.5 32 10.5Z"
        fill={pinFill}
        stroke="#FF8A00"
        strokeWidth="2.4"
      />
      {/* Mountain Peaks */}
      <path
        d="M19 36L28 22.5L34.5 31L39 25.5L45 36H19Z"
        fill="#FF8A00"
        fillOpacity="0.22"
        stroke={peakStroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Winding Expedition Road */}
      <path
        d="M25.5 40.5C29.5 38.5 30.5 35.2 32 32C33.4 35 35 37.8 39 40.5"
        stroke="#FF9D24"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Summit Compass Marker */}
      <circle cx="32" cy="17.5" r="2.3" fill="#FF8A00" />
    </svg>
  );

  if (variant === 'icon') {
    return emblem;
  }

  if (variant === 'sidebar') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 11, userSelect: 'none' }}>
        {emblem}
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 16,
              fontWeight: 800,
              letterSpacing: '0.04em',
              color: titleColor,
              lineHeight: 1.15,
            }}
          >
            PACK <span style={{ color: '#FF8A00' }}>LEADER</span>
          </div>
          <div
            style={{
              fontSize: 10,
              fontWeight: 600,
              color: mutedColor,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              marginTop: 2,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {subtitle || 'Plan. Navigate. Travel.'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, userSelect: 'none' }}>
      {emblem}
      <div>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: '0.03em',
            color: titleColor,
            lineHeight: 1.1,
          }}
        >
          PACK <span style={{ color: '#FF8A00' }}>LEADER</span>
        </div>
        <div
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: mutedColor,
            letterSpacing: '0.02em',
            marginTop: 3,
          }}
        >
          {subtitle || 'Plan. Navigate. Travel Together.'}
        </div>
      </div>
    </div>
  );
}
