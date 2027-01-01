import { describe, expect, it } from 'vitest';
import type { LocationInfo } from '@/types/tracker';
import { getTokenItemFlags } from '../../packs/ootmm/src/data/locationCatalog';
import {
  getTokenToggleVisibility,
  matchesLocationBaseVisibility,
  type LocationVisibilityFilters,
} from '../../packs/ootmm/src/utils/locationVisibility';

function makeLocation(
  overrides: Partial<LocationInfo> & { id: string },
): LocationInfo {
  return {
    name: overrides.id,
    category: 'None',
    area: 'Area',
    isShuffled: false,
    ...overrides,
  };
}

function makeFilters(
  overrides: Partial<LocationVisibilityFilters> = {},
): LocationVisibilityFilters {
  return {
    searchQuery: '',
    selectedCategory: 'all',
    reachabilityFilter: 'all',
    collectionFilter: 'all',
    showUnshuffledOotSkulltulas: true,
    showUnshuffledMmSkulltulas: true,
    showUnshuffledMmStrayFairies: true,
    showGossipStones: true,
    ...overrides,
  };
}

describe('getTokenItemFlags', () => {
  it('classifies the three token/fairy categories', () => {
    expect(getTokenItemFlags('OOT_GS_TOKEN')).toEqual({
      isOotGoldSkulltula: true,
      isMmSkulltula: false,
      isMmStrayFairy: false,
    });
    expect(getTokenItemFlags('MM_GS_TOKEN_SWAMP')).toEqual({
      isOotGoldSkulltula: false,
      isMmSkulltula: true,
      isMmStrayFairy: false,
    });
    expect(getTokenItemFlags('MM_GS_TOKEN_OCEAN')).toEqual({
      isOotGoldSkulltula: false,
      isMmSkulltula: true,
      isMmStrayFairy: false,
    });
    expect(getTokenItemFlags('MM_STRAY_FAIRY_GB')).toEqual({
      isOotGoldSkulltula: false,
      isMmSkulltula: false,
      isMmStrayFairy: true,
    });
  });

  it('does not classify the town stray fairy or non-token items', () => {
    expect(getTokenItemFlags('MM_STRAY_FAIRY_TOWN')).toEqual({
      isOotGoldSkulltula: false,
      isMmSkulltula: false,
      isMmStrayFairy: false,
    });
    expect(getTokenItemFlags('OOT_HOOKSHOT')).toEqual({
      isOotGoldSkulltula: false,
      isMmSkulltula: false,
      isMmStrayFairy: false,
    });
    expect(getTokenItemFlags(undefined)).toEqual({
      isOotGoldSkulltula: false,
      isMmSkulltula: false,
      isMmStrayFairy: false,
    });
  });
});

describe('getTokenToggleVisibility', () => {
  it('shows all toggles with default settings', () => {
    expect(getTokenToggleVisibility({})).toEqual({
      showUnshuffledOotSkulltulas: true,
      showUnshuffledMmSkulltulas: true,
      showUnshuffledMmStrayFairies: true,
    });
    expect(getTokenToggleVisibility(null)).toEqual({
      showUnshuffledOotSkulltulas: true,
      showUnshuffledMmSkulltulas: true,
      showUnshuffledMmStrayFairies: true,
    });
  });

  it('hides the Gold Skulltulas toggle only when all tokens are shuffled', () => {
    expect(
      getTokenToggleVisibility({ goldSkulltulaTokens: 'none' })
        .showUnshuffledOotSkulltulas,
    ).toBe(true);
    expect(
      getTokenToggleVisibility({ goldSkulltulaTokens: 'dungeons' })
        .showUnshuffledOotSkulltulas,
    ).toBe(true);
    expect(
      getTokenToggleVisibility({ goldSkulltulaTokens: 'overworld' })
        .showUnshuffledOotSkulltulas,
    ).toBe(true);
    expect(
      getTokenToggleVisibility({ goldSkulltulaTokens: 'all' })
        .showUnshuffledOotSkulltulas,
    ).toBe(false);
  });

  it('hides the Ocean/Swamp Skulltulas toggle when all house tokens are shuffled', () => {
    expect(
      getTokenToggleVisibility({ housesSkulltulaTokens: 'none' })
        .showUnshuffledMmSkulltulas,
    ).toBe(true);
    expect(
      getTokenToggleVisibility({ housesSkulltulaTokens: 'all' })
        .showUnshuffledMmSkulltulas,
    ).toBe(false);
  });

  it('shows the Stray Fairies toggle only when at least one fairy shuffle is vanilla', () => {
    expect(
      getTokenToggleVisibility({
        strayFairyChestShuffle: 'vanilla',
        strayFairyOtherShuffle: 'ownDungeon',
      }).showUnshuffledMmStrayFairies,
    ).toBe(true);
    expect(
      getTokenToggleVisibility({
        strayFairyChestShuffle: 'ownDungeon',
        strayFairyOtherShuffle: 'vanilla',
      }).showUnshuffledMmStrayFairies,
    ).toBe(true);
    expect(
      getTokenToggleVisibility({
        strayFairyChestShuffle: 'anywhere',
        strayFairyOtherShuffle: 'starting',
      }).showUnshuffledMmStrayFairies,
    ).toBe(false);
    expect(
      getTokenToggleVisibility({
        strayFairyChestShuffle: 'starting',
        strayFairyOtherShuffle: 'removed',
      }).showUnshuffledMmStrayFairies,
    ).toBe(false);
  });
});

describe('matchesLocationBaseVisibility unshuffled token/fairy toggles', () => {
  const ootSkulltula = makeLocation({
    id: 'OOT GS Location',
    isOotGoldSkulltula: true,
  });
  const mmSkulltula = makeLocation({
    id: 'MM Swamp Skulltula Location',
    isMmSkulltula: true,
  });
  const mmStrayFairy = makeLocation({
    id: 'MM Stray Fairy Location',
    isMmStrayFairy: true,
  });

  it('shows each unshuffled category when its own toggle is on', () => {
    expect(matchesLocationBaseVisibility(ootSkulltula, makeFilters())).toBe(
      true,
    );
    expect(matchesLocationBaseVisibility(mmSkulltula, makeFilters())).toBe(
      true,
    );
    expect(matchesLocationBaseVisibility(mmStrayFairy, makeFilters())).toBe(
      true,
    );
  });

  it('hides an unshuffled category when only its toggle is off', () => {
    expect(
      matchesLocationBaseVisibility(
        ootSkulltula,
        makeFilters({ showUnshuffledOotSkulltulas: false }),
      ),
    ).toBe(false);
    expect(
      matchesLocationBaseVisibility(
        mmSkulltula,
        makeFilters({ showUnshuffledMmSkulltulas: false }),
      ),
    ).toBe(false);
    expect(
      matchesLocationBaseVisibility(
        mmStrayFairy,
        makeFilters({ showUnshuffledMmStrayFairies: false }),
      ),
    ).toBe(false);
  });

  it('does not hide other categories when one toggle is off', () => {
    const filters = makeFilters({ showUnshuffledOotSkulltulas: false });
    expect(matchesLocationBaseVisibility(mmSkulltula, filters)).toBe(true);
    expect(matchesLocationBaseVisibility(mmStrayFairy, filters)).toBe(true);
  });

  it('keeps shuffled token/fairy checks visible regardless of toggles', () => {
    const filters = makeFilters({
      showUnshuffledOotSkulltulas: false,
      showUnshuffledMmSkulltulas: false,
      showUnshuffledMmStrayFairies: false,
    });
    expect(
      matchesLocationBaseVisibility(
        makeLocation({
          id: 'OOT Shuffled GS',
          isOotGoldSkulltula: true,
          isShuffled: true,
        }),
        filters,
      ),
    ).toBe(true);
    expect(
      matchesLocationBaseVisibility(
        makeLocation({
          id: 'MM Shuffled Skulltula',
          isMmSkulltula: true,
          isShuffled: true,
        }),
        filters,
      ),
    ).toBe(true);
    expect(
      matchesLocationBaseVisibility(
        makeLocation({
          id: 'MM Shuffled Stray Fairy',
          isMmStrayFairy: true,
          isShuffled: true,
        }),
        filters,
      ),
    ).toBe(true);
  });
});
