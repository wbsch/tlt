import { describe, expect, it } from 'vitest';
import { OoTMMTracker } from '../../packs/ootmm/src/tracker';

type WorldWithAreas = {
  areas: Record<string, { exits?: Record<string, unknown> }>;
};

/**
 * Regression test for aliased one-way entrances (shuffled Child Owl Flights
 * under `erOneWaysAnywhere`). OoTMM's one-way pools use `alias: true`, meaning
 * several one-way sources may legally land on the same destination entrance.
 * The tracker must not route these through the plando entrance pass, which
 * treats every destination as unique and would silently drop the second source
 * (leaving its vanilla edge, e.g. Death Mountain Summit → Kakariko Rooftop,
 * incorrectly reachable).
 */
describe('tracker aliased entrance wiring', () => {
  it('wires two shuffled owl flights onto the same overworld destination', async () => {
    const tracker = new OoTMMTracker();
    await tracker.initialize({
      games: 'ootmm',
      erOverworld: 'full',
      erOneWays: 'full',
      erOneWaysAnywhere: true,
      erOneWaysOwls: true,
      plando: {
        entrances: {
          OOT_FIELD_OWL: 'OOT_CRATER_FROM_GORON_CITY',
          OOT_VILLAGE_OWL: 'OOT_CRATER_FROM_GORON_CITY',
        },
      },
    } as Parameters<OoTMMTracker['initialize']>[0]);

    const worlds = (tracker as unknown as { worlds: WorldWithAreas[] }).worlds;
    const areas = worlds[0].areas;

    // First owl: Lake Hylia must no longer drop at Hyrule Field, and instead
    // land where OOT_CRATER_FROM_GORON_CITY leads (DMC Bottom).
    const lakeHyliaExits = areas['OOT Lake Hylia Owl Flight']?.exits ?? {};
    expect('OOT Hyrule Field' in lakeHyliaExits).toBe(false);
    expect('OOT Death Mountain Crater Bottom' in lakeHyliaExits).toBe(true);

    // Second owl: Death Mountain Summit must no longer drop at Kakariko
    // Rooftop, and instead land at DMC Bottom as well (aliased destination).
    const dmtSummitExits = areas['OOT Death Mountain Summit']?.exits ?? {};
    expect('OOT Kakariko Rooftop' in dmtSummitExits).toBe(false);
    expect('OOT Death Mountain Crater Bottom' in dmtSummitExits).toBe(true);
  }, 30000);

  it('wires a wallmaster to an eligible interior exit destination', async () => {
    const tracker = new OoTMMTracker();
    await tracker.initialize({
      games: 'ootmm',
      erIndoors: 'full',
      erWallmasters: 'full',
      plando: {
        entrances: {
          MM_WALLMASTER_DAMPE: 'MM_CLOCK_TOWN_EAST_FROM_STOCK_POT_INN_ROOF',
        },
      },
    } as Parameters<OoTMMTracker['initialize']>[0]);

    const worlds = (tracker as unknown as { worlds: WorldWithAreas[] }).worlds;
    const wallmasterExits =
      worlds[0].areas['MM Beneath The Graveyard Night 3 Wallmaster']?.exits ??
      {};

    expect('MM Stock Pot Inn Roof' in wallmasterExits).toBe(true);
  }, 30000);

  it('wires a one-way entrance to an eligible interior exit destination', async () => {
    const tracker = new OoTMMTracker();
    await tracker.initialize({
      games: 'ootmm',
      erIndoors: 'full',
      erOneWays: 'full',
      erOneWaysAnywhere: true,
      erOneWaysOwls: true,
      plando: {
        entrances: {
          OOT_FIELD_OWL: 'MM_CLOCK_TOWN_EAST_FROM_STOCK_POT_INN_ROOF',
        },
      },
    } as Parameters<OoTMMTracker['initialize']>[0]);

    const worlds = (tracker as unknown as { worlds: WorldWithAreas[] }).worlds;
    const owlExits = worlds[0].areas['OOT Lake Hylia Owl Flight']?.exits ?? {};

    expect('MM Stock Pot Inn Roof' in owlExits).toBe(true);
  }, 30000);

  it('wires a one-way entrance to a dungeon destination while dungeon ER is off', async () => {
    const tracker = new OoTMMTracker();
    await tracker.initialize({
      games: 'ootmm',
      erOneWays: 'full',
      erOneWaysAnywhere: true,
      erOneWaysMajor: true,
      plando: {
        entrances: {
          MM_SWAMP_FROM_IKANA_CANYON: 'MM_TEMPLE_WOODFALL',
        },
      },
    } as Parameters<OoTMMTracker['initialize']>[0]);

    const worlds = (tracker as unknown as { worlds: WorldWithAreas[] }).worlds;
    const oneWayExits = worlds[0].areas['MM Ikana Valley']?.exits ?? {};

    expect('MM Woodfall Temple' in oneWayExits).toBe(true);
  }, 30000);
});
