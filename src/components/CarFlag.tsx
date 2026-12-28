import React from 'react';

interface CarFlagProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Official Flag of the Central African Republic (République Centrafricaine):
 * 4 horizontal bands (Blue #003082, White #FFFFFF, Green #289728, Yellow #FFCE00),
 * vertical central Red stripe (#D21034), and golden five-pointed star at upper hoist.
 */
export const CarFlag: React.FC<CarFlagProps> = ({ className = '', size = 'md' }) => {
  const dims =
    size === 'sm'
      ? 'w-6 h-4'
      : size === 'lg'
      ? 'w-12 h-8'
      : 'w-8 h-[22px]';

  return (
    <svg
      viewBox="0 0 900 600"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Flag of the Central African Republic"
      className={`${dims} rounded-[3px] shadow-sm ring-1 ring-black/15 shrink-0 ${className}`}
    >
      {/* 4 horizontal stripes */}
      <rect width="900" height="150" y="0" fill="#003082" />
      <rect width="900" height="150" y="150" fill="#FFFFFF" />
      <rect width="900" height="150" y="300" fill="#289728" />
      <rect width="900" height="150" y="450" fill="#FFCE00" />
      {/* Central vertical red stripe */}
      <rect width="150" height="600" x="375" y="0" fill="#D21034" />
      {/* Golden 5-pointed star in upper-left blue canton */}
      <polygon
        fill="#FFCE00"
        points="150,24 166,73 218,73 176,104 192,153 150,122 108,153 124,104 82,73 134,73"
      />
    </svg>
  );
};
