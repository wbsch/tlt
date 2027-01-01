import type { PersistedStorePayload, StateMigration } from './index';

const SPLIT_KEYS = [
  'locationsShowUnshuffledOotSkulltulas',
  'locationsShowUnshuffledMmSkulltulas',
  'locationsShowUnshuffledMmStrayFairies',
] as const;

/**
 * v4 → v5: split the single unshuffled tokens/fairies UI toggle into one
 * toggle per location category (OoT Gold Skulltulas, MM Ocean/Swamp
 * Skulltulas, MM Stray Fairies).
 *
 * The old value applies to all three new toggles; already-split keys take
 * precedence. Field-guarded so non-UI store payloads pass through unchanged.
 */
export const v4ToV5UiVisibilitySplit: StateMigration = {
  version: 4,
  up(state) {
    const legacyValue = state.locationsShowUnshuffled;
    if (typeof legacyValue !== 'boolean') return state;

    const next: PersistedStorePayload = { ...state };
    for (const key of SPLIT_KEYS) {
      if (typeof next[key] !== 'boolean') {
        next[key] = legacyValue;
      }
    }
    delete next.locationsShowUnshuffled;
    return next;
  },
};
