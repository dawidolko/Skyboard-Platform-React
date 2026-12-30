/*
 * One consistent set of inline SVG icons (24 px grid, 2 px stroke) used across Skyboard.
 */
import type { SVGProps } from 'react';

export type IconName =
  | 'sun'
  | 'moon'
  | 'menu'
  | 'close'
  | 'plus'
  | 'minus'
  | 'reset'
  | 'expand'
  | 'shrink'
  | 'arrow-up'
  | 'arrow-right'
  | 'plane'
  | 'wind'
  | 'gauge'
  | 'thermometer'
  | 'external'
  | 'search'
  | 'heart'
  | 'chevron-down'
  | 'check'
  | 'info';

const PATHS: Record<IconName, string> = {
  sun: 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  reset: 'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
  shrink: 'M9 4v5H4m11-5v5h5m0 6h-5v5M4 15h5v5',
  'arrow-up': 'M12 19V5m-6 6 6-6 6 6',
  'arrow-right': 'M5 12h14m-6-6 6 6-6 6',
  plane:
    'M10.5 13.5 3 11l1-2 8.5 1L17 5.5a2 2 0 0 1 3 3L15.5 13l1 8.5-2 1-2.5-7.5-3.5 3.5-1.5-.5.5-1.5Z',
  wind: 'M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7a2.5 2.5 0 1 1-2.5 2.5',
  gauge: 'M12 14l4-4M3.5 17a9.5 9.5 0 1 1 17 0',
  thermometer: 'M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z',
  external: 'M14 4h6v6m0-6-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4',
  heart: 'M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9Z',
  'chevron-down': 'm6 9 6 6 6-6',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 8.5v5m0-9v.01',
};

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 20, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
