import React from 'react';

interface DietaryIconProps {
  isVeg: boolean;
  className?: string;
  size?: number;
}

export const VEG_ICON_URL = '/assets/seo/veg-icon.webp';
export const NON_VEG_ICON_URL = '/assets/seo/non-veg-icon.webp';

export const DietaryIcon: React.FC<DietaryIconProps> = ({ isVeg, className = 'w-4 h-4', size = 16 }) => {
  return (
    <img
      src={isVeg ? VEG_ICON_URL : NON_VEG_ICON_URL}
      alt={isVeg ? 'Vegetarian dish' : 'Non-Vegetarian dish'}
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      width={size}
      height={size}
      className={`shrink-0 object-contain rounded-xs ${className}`}
      loading="lazy"
      decoding="async"
    />
  );
};
