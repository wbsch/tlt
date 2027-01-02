// ── Path / Way of the Hero hint exclusions ──
// Locations that cannot be a Path/WotH target because another hint already
// points at them:
//  - static (fixed) hint locations: always excluded, independent of found hints;
//  - recorded Always/Sometimes hints: excluded once the player found that hint;
//  - recorded regional (non-Moon) hints: the hinted item in that region is
//    excluded once the player found the hint.
// This mirrors OoTMM's hint placement, where fixed hints and placed item hints
// mark their locations as hinted and path hints only pick non-hinted ones.

import {
  FIXED_HINT_LOCATIONS,
  findHintCheckById,
} from '../data/hintCheckLocations';
import type {
  RecordedItemExactHint,
  RecordedItemRegionHint,
} from '../data/hintTypes';
import { isValidHintRegion } from '../data/regionNames';
import { getWotHCanonicalItemId } from './wothItems';

export type HintExclusionLocation = {
  id: string;
  name: string;
};

export type HintExclusionPlacement = {
  locationId: string;
  itemId: string;
};

export function normalizeHintLocationName(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function buildLocationIdsByName(
  locations: ReadonlyArray<HintExclusionLocation>,
): Map<string, string[]> {
  const byName = new Map<string, string[]>();
  for (const loc of locations) {
    const key = normalizeHintLocationName(loc.name);
    const ids = byName.get(key);
    if (ids) {
      ids.push(loc.id);
    } else {
      byName.set(key, [loc.id]);
    }
  }
  return byName;
}

/** IDs of the locations that carry a static hint in OoTMM. */
export function resolveFixedHintLocationIds(
  locations: ReadonlyArray<HintExclusionLocation>,
): Set<string> {
  const byName = buildLocationIdsByName(locations);
  const ids = new Set<string>();
  for (const name of FIXED_HINT_LOCATIONS) {
    const matches = byName.get(normalizeHintLocationName(name));
    if (matches) {
      for (const id of matches) ids.add(id);
    }
  }
  return ids;
}

/** IDs of every location covered by a recorded Always/Sometimes hint. */
export function resolveAlwaysSometimesHintLocationIds(
  hints: ReadonlyArray<RecordedItemExactHint>,
  locations: ReadonlyArray<HintExclusionLocation>,
): Set<string> {
  const byName = buildLocationIdsByName(locations);
  const ids = new Set<string>();
  for (const hint of hints) {
    const check = findHintCheckById(hint.location);
    if (!check) continue;
    for (const code of check.locationCodes) {
      const matches = byName.get(normalizeHintLocationName(code));
      if (matches) {
        for (const id of matches) ids.add(id);
      }
    }
  }
  return ids;
}

/**
 * IDs of locations ruled out by recorded regional (non-Moon) hints: the hinted
 * item sits somewhere in the hinted region, so a placement of the same item in
 * that region cannot also be a Path target.
 */
export function resolveRegionHintLocationIds(
  regionHints: ReadonlyArray<RecordedItemRegionHint>,
  placements: ReadonlyArray<HintExclusionPlacement>,
  regionLocationMap: ReadonlyMap<string, string>,
): Set<string> {
  const ids = new Set<string>();
  if (regionHints.length === 0) return ids;

  const hintedItemsByRegion = new Map<string, Set<string>>();
  for (const hint of regionHints) {
    if (!isValidHintRegion(hint.region) || hint.itemId === 'JUNK') continue;
    let itemIds = hintedItemsByRegion.get(hint.region);
    if (!itemIds) {
      itemIds = new Set();
      hintedItemsByRegion.set(hint.region, itemIds);
    }
    itemIds.add(getWotHCanonicalItemId(hint.itemId));
  }
  if (hintedItemsByRegion.size === 0) return ids;

  for (const placement of placements) {
    if (placement.itemId === 'JUNK') continue;
    const region = regionLocationMap.get(placement.locationId);
    if (!region) continue;
    const hintedItems = hintedItemsByRegion.get(region);
    if (!hintedItems) continue;
    if (hintedItems.has(getWotHCanonicalItemId(placement.itemId))) {
      ids.add(placement.locationId);
    }
  }
  return ids;
}

export type PathHintExclusionInput = {
  locations: ReadonlyArray<HintExclusionLocation>;
  alwaysSometimesHints: ReadonlyArray<RecordedItemExactHint>;
  regionHints: ReadonlyArray<RecordedItemRegionHint>;
  placements: ReadonlyArray<HintExclusionPlacement>;
  regionLocationMap: ReadonlyMap<string, string>;
};

export function buildPathHintExcludedLocationIds(
  input: PathHintExclusionInput,
): Set<string> {
  const ids = resolveFixedHintLocationIds(input.locations);
  for (const id of resolveAlwaysSometimesHintLocationIds(
    input.alwaysSometimesHints,
    input.locations,
  )) {
    ids.add(id);
  }
  for (const id of resolveRegionHintLocationIds(
    input.regionHints,
    input.placements,
    input.regionLocationMap,
  )) {
    ids.add(id);
  }
  return ids;
}
