import React from 'react';

interface DaikinLogoProps {
  className?: string;
  variant?: 'full' | 'stacked' | 'horizontal' | 'mark' | 'white';
  layout?: 'auto' | 'stacked' | 'horizontal';
  height?: number;
}

export const DaikinLogo: React.FC<DaikinLogoProps> = ({
  className = 'h-8',
  variant = 'full',
  layout = 'auto',
}) => {
  const isWhite = variant === 'white';
  const blueColor = '#009FE3'; // Official Daikin Corporate Blue
  const textColor = isWhite ? '#FFFFFF' : blueColor;
  const blackColor = '#000000';

  // Daikin Iconic Right-Triangle Emblem Mark
  const EmblemMark = (
    <g>
      {/* Top-Left Black Wedge */}
      <path d="M 0 0 L 48.2 0 L 0 54.2 Z" fill={blackColor} />
      {/* Cyan/Blue Hypotenuse Band */}
      <path d="M 48.2 0 L 107 0 L 0 120 L 0 54.2 Z" fill={blueColor} />
    </g>
  );

  // Daikin Custom Vector Typography (Italic Slanted Wordmark)
  const Wordmark = (
    <g transform="skewX(-11)" fill={textColor}>
      {/* D */}
      <path d="M0,0 H10.5 C16.8,0 19.8,3.6 19.8,11 C19.8,18.4 16.8,22 10.5,22 H0 Z M5.5,5 V17 H9.5 C12.2,17 14.1,15.1 14.1,11 C14.1,6.9 12.2,5 9.5,5 Z" />
      {/* A */}
      <path d="M22.5,22 L30.5,0 H36 L44,22 H38 L36.5,17 H29.5 L28,22 Z M30.8,12.5 H35.2 L33,5.2 Z" />
      {/* I */}
      <path d="M46.5,0 H52.2 V22 H46.5 Z" />
      {/* K */}
      <path d="M55,0 H60.8 V9.2 L68,0 H74.8 L66,11 L75.2,22 H68.2 L60.8,12.5 V22 H55 Z" />
      {/* I */}
      <path d="M78,0 H83.7 V22 H78 Z" />
      {/* N */}
      <path d="M86.5,0 H92.2 L101.5,14.8 V0 H107 V22 H101.3 L92,7.2 V22 H86.5 Z" />
    </g>
  );

  // Mark only variant
  if (variant === 'mark') {
    return (
      <svg
        viewBox="0 0 107 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`inline-block ${className}`}
      >
        {EmblemMark}
      </svg>
    );
  }

  // Horizontal layout (Emblem left, DAIKIN text right)
  if (variant === 'horizontal' || layout === 'horizontal') {
    return (
      <div className={`inline-flex items-center select-none ${className}`}>
        <svg
          viewBox="0 0 168 45"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-auto"
        >
          {/* Scaled Emblem on left */}
          <g transform="translate(0, 2) scale(0.35)">
            {EmblemMark}
          </g>
          {/* Wordmark on right */}
          <g transform="translate(48, 12) scale(1.1)">
            {Wordmark}
          </g>
        </svg>
      </div>
    );
  }

  // Official Primary Stacked Logo (as in official corporate identity guidelines: DAIKIN on top, emblem below)
  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      <svg
        viewBox="0 0 114 150"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-auto"
      >
        {/* DAIKIN Wordmark on Top */}
        <g transform="translate(4, 2)">
          {Wordmark}
        </g>
        {/* Emblem Triangle Directly Below */}
        <g transform="translate(0, 28)">
          {EmblemMark}
        </g>
      </svg>
    </div>
  );
};

