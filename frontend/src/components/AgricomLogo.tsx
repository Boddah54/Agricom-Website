import React from 'react';

interface AgricomLogoProps {
  size?: 'md' | 'lg';
  className?: string;
}

export const AgricomLogo: React.FC<AgricomLogoProps> = ({ size = 'md', className = '' }) => {
  const heightClass = size === 'lg' ? 'h-14 sm:h-16' : 'h-10 sm:h-12';

  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      <img
        src="/logo-agricom.png"
        alt="Agricom — Agricultura com Sustentabilidade"
        className={`${heightClass} w-auto object-contain`}
      />
    </div>
  );
};
