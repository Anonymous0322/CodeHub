import type { SeasonMode } from '@/components/effects/SeasonEffect';

export const SEASON_MODE_STORAGE_KEY = 'codehub-season-mode';
export const SEASON_MODE_EVENT = 'codehub:season-mode-change';

export function isSeasonMode(value: unknown): value is SeasonMode {
  return value === 'winter'
    || value === 'spring'
    || value === 'summer'
    || value === 'autumn'
    || value === 'off';
}
