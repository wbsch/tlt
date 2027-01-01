import type { LocationInfo } from '@/types/tracker';
import type { CollectionFilter, ReachabilityFilter } from '../stores/ootmmUi';
import { DEFAULT_OOTMM_SETTINGS } from '../types/settings';
import { matchesSearchTerms } from './search';

export type LocationVisibilityFilters = {
  searchQuery: string;
  selectedCategory: string;
  reachabilityFilter: ReachabilityFilter;
  collectionFilter: CollectionFilter;
  showUnshuffledOotSkulltulas: boolean;
  showUnshuffledMmSkulltulas: boolean;
  showUnshuffledMmStrayFairies: boolean;
  showGossipStones: boolean;
};

export type TokenToggleVisibility = {
  showUnshuffledOotSkulltulas: boolean;
  showUnshuffledMmSkulltulas: boolean;
  showUnshuffledMmStrayFairies: boolean;
};

/**
 * Whether the per-category unshuffled token/fairy toggles are meaningful for
 * the active settings. If a category is fully shuffled (or has no vanilla
 * stray fairies at all), there are no unshuffled locations to toggle.
 */
export function getTokenToggleVisibility(
  settings: Record<string, unknown> | null | undefined,
): TokenToggleVisibility {
  const goldSkulltulaTokens = String(
    settings?.goldSkulltulaTokens ??
      DEFAULT_OOTMM_SETTINGS.goldSkulltulaTokens ??
      'none',
  );
  const housesSkulltulaTokens = String(
    settings?.housesSkulltulaTokens ??
      DEFAULT_OOTMM_SETTINGS.housesSkulltulaTokens ??
      'none',
  );
  const strayFairyChestShuffle = String(
    settings?.strayFairyChestShuffle ??
      DEFAULT_OOTMM_SETTINGS.strayFairyChestShuffle ??
      'ownDungeon',
  );
  const strayFairyOtherShuffle = String(
    settings?.strayFairyOtherShuffle ??
      DEFAULT_OOTMM_SETTINGS.strayFairyOtherShuffle ??
      'vanilla',
  );

  return {
    showUnshuffledOotSkulltulas: goldSkulltulaTokens !== 'all',
    showUnshuffledMmSkulltulas: housesSkulltulaTokens !== 'all',
    showUnshuffledMmStrayFairies:
      strayFairyChestShuffle === 'vanilla' ||
      strayFairyOtherShuffle === 'vanilla',
  };
}

type SetMembershipFilter = 'all' | 'included' | 'excluded';

function isShownWhenUnshuffled(
  location: LocationInfo,
  filters: LocationVisibilityFilters,
): boolean {
  if (location.isOotGoldSkulltula) {
    return filters.showUnshuffledOotSkulltulas;
  }
  if (location.isMmSkulltula) {
    return filters.showUnshuffledMmSkulltulas;
  }
  if (location.isMmStrayFairy) {
    return filters.showUnshuffledMmStrayFairies;
  }
  return false;
}

function matchesSetMembership(
  locationId: string,
  idSet: ReadonlySet<string>,
  filter: SetMembershipFilter,
): boolean {
  if (filter === 'included') return idSet.has(locationId);
  if (filter === 'excluded') return !idSet.has(locationId);
  return true;
}

export function matchesLocationBaseVisibility(
  location: LocationInfo,
  filters: LocationVisibilityFilters,
): boolean {
  const matchesShuffle =
    location.isShuffled !== false ||
    location.showWhenUnshuffled ||
    isShownWhenUnshuffled(location, filters);
  const matchesSearch = matchesSearchTerms(
    [location.name],
    filters.searchQuery,
  );
  const matchesCategory =
    filters.selectedCategory === 'all' ||
    location.category === filters.selectedCategory;
  const matchesGossip = !location.isGossipStone || filters.showGossipStones;

  return matchesShuffle && matchesSearch && matchesCategory && matchesGossip;
}

export function matchesLocationReachabilityVisibility(
  locationId: string,
  reachableIds: ReadonlySet<string>,
  reachabilityFilter: ReachabilityFilter,
): boolean {
  const membershipFilter: SetMembershipFilter =
    reachabilityFilter === 'reachable'
      ? 'included'
      : reachabilityFilter === 'unreachable'
        ? 'excluded'
        : 'all';
  return matchesSetMembership(locationId, reachableIds, membershipFilter);
}

export function matchesLocationCollectionVisibility(
  locationId: string,
  collectedIds: ReadonlySet<string>,
  collectionFilter: CollectionFilter,
): boolean {
  const membershipFilter: SetMembershipFilter =
    collectionFilter === 'collected'
      ? 'included'
      : collectionFilter === 'uncollected'
        ? 'excluded'
        : 'all';
  return matchesSetMembership(locationId, collectedIds, membershipFilter);
}

export function isLocationVisibleInSidebar(
  location: LocationInfo,
  filters: LocationVisibilityFilters,
  reachableIds: ReadonlySet<string>,
  collectedIds: ReadonlySet<string>,
): boolean {
  return (
    matchesLocationBaseVisibility(location, filters) &&
    matchesLocationReachabilityVisibility(
      location.id,
      reachableIds,
      filters.reachabilityFilter,
    ) &&
    matchesLocationCollectionVisibility(
      location.id,
      collectedIds,
      filters.collectionFilter,
    )
  );
}
