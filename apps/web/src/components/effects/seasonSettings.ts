import type { SeasonMode } from '@/components/effects/SeasonEffect';

export const SEASON_MODE_STORAGE_KEY = 'season_mode';
export const SEASON_MODE_EVENT = 'season-changed';

export function isSeasonMode(value: unknown): value is SeasonMode {
  return value === 'winter'
    || value === 'spring'
    || value === 'summer'
    || value === 'autumn'
    || value === 'off';
}
