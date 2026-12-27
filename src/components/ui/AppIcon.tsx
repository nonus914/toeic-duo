import React from 'react';

export type AppIconName =
  | 'flame'
  | 'bolt'
  | 'target'
  | 'book'
  | 'check'
  | 'cross'
  | 'turtle'
  | 'speaker'
  | 'trophy'
  | 'lock'
  | 'headphones'
  | 'clock'
  | 'flag'
  | 'shield'
  | 'sparkles'
  | 'download'
  | 'upload'
  | 'mute'
  | 'unmute'
  | 'heart'
  | 'heart-broken'
  | 'mic';

export interface AppIconProps {
  name: AppIconName;
  size?: number;
  className?: string;
  alt?: string;
}

export const AppIcon: React.FC<AppIconProps> = ({
  name,
  size = 20,
  className = '',
  alt = '',
}) => (
  <img
    src={`/assets/icons/${name}.svg`}
    alt={alt}
    width={size}
    height={size}
    className={`inline-block shrink-0 object-contain select-none ${className}`}
    draggable={false}
  />
);
