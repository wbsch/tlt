import { describe, expect, it } from 'vitest';
import {
  buildPathHintExcludedLocationIds,
  resolveAlwaysSometimesHintLocationIds,
  resolveFixedHintLocationIds,
  resolveRegionHintLocationIds,
} from '../../packs/ootmm/src/utils/pathHintExclusions';

const LOCATIONS = [
  {
    id: 'OOT Skulltula House 10 Tokens@0',
    name: 'OOT Skulltula House 10 Tokens',
  },
  {
    id: 'OOT Death Mountain Trail Prescription@0',
    name: 'OOT Death Mountain Trail Prescription',
  },
  {
    id: 'OOT Death Mountain Trail Claim Check@0',
    name: 'OOT Death Mountain Trail Claim Check',
  },
  {
    id: 'OOT Death Mountain Trail Biggoron Sword@0',
    name: 'OOT Death Mountain Trail Biggoron Sword',
  },
  {
    id: 'OOT Kakariko Potion Shop Buy Blue Potion@0',
    name: 'OOT Kakariko Potion Shop Buy Blue Potion',
  },
];

describe('fixed hint exclusions', () => {
  it('resolves fixed hint locations regardless of recorded hints', () => {
    expect(Array.from(resolveFixedHintLocationIds(LOCATIONS))).toEqual([
      'OOT Skulltula House 10 Tokens@0',
    ]);
  });

  it('excludes fixed hint locations even when no hints are recorded', () => {
    const excluded = buildPathHintExcludedLocationIds({
      locations: LOCATIONS,
      alwaysSometimesHints: [],
      regionHints: [],
      placements: [],
      regionLocationMap: new Map(),
    });
    expect(excluded.has('OOT Skulltula House 10 Tokens@0')).toBe(true);
  });

  it('ignores unknown locations', () => {
    expect(
      resolveFixedHintLocationIds([
        { id: 'unknown@0', name: 'OOT Does Not Exist' },
      ]).size,
    ).toBe(0);
  });
});

describe('Always/Sometimes hint exclusions', () => {
  it('excludes nothing until the hint is recorded', () => {
    const excluded = resolveAlwaysSometimesHintLocationIds([], LOCATIONS);
    expect(excluded.size).toBe(0);
  });

  it('excludes every location covered by a recorded check', () => {
    const excluded = resolveAlwaysSometimesHintLocationIds(
      [{ location: 'OOT_BIGGORON', itemId: 'OOT_BOW' }],
      LOCATIONS,
    );
    expect(Array.from(excluded).sort()).toEqual([
      'OOT Death Mountain Trail Biggoron Sword@0',
      'OOT Death Mountain Trail Claim Check@0',
      'OOT Death Mountain Trail Prescription@0',
    ]);
  });

  it('also excludes the check locations for a recorded junk hint', () => {
    const excluded = resolveAlwaysSometimesHintLocationIds(
      [{ location: 'OOT_BIGGORON', itemId: 'JUNK' }],
      LOCATIONS,
    );
    expect(excluded.has('OOT Death Mountain Trail Prescription@0')).toBe(true);
  });

  it('ignores unknown hint check ids', () => {
    expect(
      resolveAlwaysSometimesHintLocationIds(
        [{ location: 'UNKNOWN_CHECK', itemId: 'OOT_BOW' }],
        LOCATIONS,
      ).size,
    ).toBe(0);
  });
});

describe('regional hint exclusions', () => {
  const regionMap = new Map<string, string>([
    ['region1::bow@0', 'OOT_KAKARIKO'],
    ['region1::hookshot@0', 'OOT_KAKARIKO'],
    ['region2::bow@0', 'OOT_DEATH_MOUNTAIN_TRAIL'],
    ['region1::noRegion@0', 'NONE'],
  ]);
  const placements = [
    { locationId: 'region1::bow@0', itemId: 'OOT_BOW' },
    { locationId: 'region1::hookshot@0', itemId: 'OOT_HOOKSHOT' },
    { locationId: 'region2::bow@0', itemId: 'OOT_BOW' },
    { locationId: 'region1::noRegion@0', itemId: 'OOT_BOW' },
  ];

  it('excludes nothing until a regional hint is recorded', () => {
    expect(resolveRegionHintLocationIds([], placements, regionMap).size).toBe(
      0,
    );
  });

  it('excludes only the hinted item in the hinted region', () => {
    const excluded = resolveRegionHintLocationIds(
      [{ region: 'OOT_KAKARIKO', itemId: 'OOT_BOW' }],
      placements,
      regionMap,
    );
    expect(Array.from(excluded)).toEqual(['region1::bow@0']);
  });

  it('ignores hint regions that are only region markers', () => {
    const excluded = resolveRegionHintLocationIds(
      [{ region: 'NONE', itemId: 'OOT_BOW' }],
      placements,
      regionMap,
    );
    expect(excluded.size).toBe(0);
  });

  it('ignores placements without a known region', () => {
    const excluded = resolveRegionHintLocationIds(
      [{ region: 'OOT_KAKARIKO', itemId: 'OOT_BOW' }],
      [{ locationId: 'unknown@0', itemId: 'OOT_BOW' }],
      regionMap,
    );
    expect(excluded.size).toBe(0);
  });

  it('ignores regional junk hints', () => {
    const excluded = resolveRegionHintLocationIds(
      [{ region: 'OOT_KAKARIKO', itemId: 'JUNK' }],
      placements,
      regionMap,
    );
    expect(excluded.size).toBe(0);
  });

  it('compares bottle contents via their canonical Empty Bottle id', () => {
    const map = new Map([['loc@0', 'OOT_KAKARIKO']]);
    const excluded = resolveRegionHintLocationIds(
      [{ region: 'OOT_KAKARIKO', itemId: 'OOT_BOTTLE_MILK' }],
      [{ locationId: 'loc@0', itemId: 'OOT_BOTTLE_POTION_RED' }],
      map,
    );
    expect(excluded.has('loc@0')).toBe(true);
  });
});

describe('combined path hint exclusions', () => {
  it('combines fixed, recorded Always/Sometimes and recorded regional hints', () => {
    const placements = [
      {
        locationId: 'OOT Death Mountain Trail Prescription@0',
        itemId: 'OOT_BOW',
      },
      {
        locationId: 'OOT Kakariko Potion Shop Buy Blue Potion@0',
        itemId: 'OOT_BOW',
      },
    ];
    const regionMap = new Map<string, string>([
      ['OOT Death Mountain Trail Prescription@0', 'OOT_DEATH_MOUNTAIN_TRAIL'],
      ['OOT Kakariko Potion Shop Buy Blue Potion@0', 'OOT_KAKARIKO'],
    ]);

    const withoutHints = buildPathHintExcludedLocationIds({
      locations: LOCATIONS,
      alwaysSometimesHints: [],
      regionHints: [],
      placements,
      regionLocationMap: regionMap,
    });
    expect(withoutHints.has('OOT Skulltula House 10 Tokens@0')).toBe(true);
    expect(withoutHints.has('OOT Death Mountain Trail Prescription@0')).toBe(
      false,
    );
    expect(withoutHints.has('OOT Kakariko Potion Shop Buy Blue Potion@0')).toBe(
      false,
    );

    const withHints = buildPathHintExcludedLocationIds({
      locations: LOCATIONS,
      alwaysSometimesHints: [{ location: 'OOT_BIGGORON', itemId: 'OOT_BOW' }],
      regionHints: [{ region: 'OOT_KAKARIKO', itemId: 'OOT_BOW' }],
      placements,
      regionLocationMap: regionMap,
    });
    expect(withHints.has('OOT Skulltula House 10 Tokens@0')).toBe(true);
    expect(withHints.has('OOT Death Mountain Trail Prescription@0')).toBe(true);
    expect(withHints.has('OOT Kakariko Potion Shop Buy Blue Potion@0')).toBe(
      true,
    );
  });
});
