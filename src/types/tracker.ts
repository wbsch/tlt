/**
 * Base interface that all tracker packs must implement
 */
export interface TrackerPack {
  /** Unique ID for this tracker pack */
  id: string;

  /** Display name */
  name: string;

  /** Brief description */
  description: string;

  /** Initialize the tracker with settings */
  initialize(settings: Record<string, unknown>): Promise<void>;

  /** Check reachability based on current inventory */
  checkReachability(inventory: Map<string, number>): TrackerCheckResult;

  /** Get all available locations */
  getAllLocations(): LocationInfo[];

  /**
   * Optional: Get a location catalog that is not filtered for current
   * settings/UI visibility. Used by dev tooling (e.g. code search).
   */
  getAllLocationsForCodeSearch?(): LocationInfo[];

  /** Get available item IDs (if the pack supports item filtering) */
  getAvailableItemIds?(): Set<string>;

  /** Get per-item maximum counts (if the pack supports dynamic counts) */
  getItemMaxCounts?(): Map<string, number>;

  /** Get current settings */
  getSettings(): Record<string, unknown>;

  /** Optional: Trace the area path to a specific check with the current tracker state */
  traceLocationPath?(
    checkId: string,
    inventory: Map<string, number>,
  ): TrackerLocationTraceResult;

  /** Optional: Mark pre-completed dungeons to adjust logic/UI */
  setPreCompletedDungeons?(dungeons: string[]): void;

  /** Optional: Get location IDs that belong to currently selected pre-completed dungeons */
  getPreCompletedLocationIds?(): string[];

  /** Optional: Override song-event requirements used in logic */
  setSongEvents?(events: Record<string, number>): void;

  /** Optional: Read current per-location shop prices */
  getShopPrices?(): Record<string, number>;

  /** Optional: Override per-location shop prices used in logic */
  setShopPrices?(prices: Record<string, number>): void;

  /**
   * Optional: Map from location full ID (`<rawId>@<worldId>`) to its hint
   * region ID, after entrance-randomizer region propagation.
   */
  getLocationRegionMap?(): Map<string, string>;

  /**
   * Optional: Hint-region IDs that contain a blue-warp dungeon-reward check.
   * Only relevant when `dungeonRewardShuffle` is 'dungeonBlueWarps' — a
   * Foolish hint for such a region must not mark the whole dungeon as
   * collected, because the reward (and possibly keys) may still be required.
   */
  getDungeonRewardRegionIds?(): Set<string>;

  /** Optional: Patch special conditions used in logic */
  setSpecialConds?(patch: Record<string, unknown>): void;

  /** Reset tracker state */
  reset(): void;
}

/**
 * Result from checking reachability
 */
export interface TrackerCheckResult {
  /** IDs of reachable locations */
  reachableLocationIds: string[];

  /** IDs of newly reachable locations (since last check) */
  newLocationIds: string[];

  /** Can the game be completed? */
  canComplete: boolean;

  /** Additional pack-specific data */
  extra?: Record<string, unknown>;
}

export interface TrackerLocationTraceResult {
  /** Target location ID */
  checkId: string;

  /** Target location display name */
  checkName: string;

  /** Whether the check is currently reachable */
  reachable: boolean;

  /** Total currently reachable locations for context */
  totalReachableLocations: number;

  /** Area(s) containing the target check */
  checkAreaNames: string[];

  /** Reconstructed area path to the target, if available */
  areaPath: string[] | null;

  /** Additional context when the trace cannot be reconstructed */
  message: string | null;
}

/**
 * Information about a location/check
 */
export interface LocationInfo {
  /** Unique location ID */
  id: string;

  /** Display name */
  name: string;

  /** Category (e.g., "Dungeon", "Overworld", "Shop") */
  category: string;

  /** Area within the game */
  area: string;

  /** Position on map (if applicable) */
  position?: { x: number; y: number };

  /** Icon identifier */
  icon?: string;

  /** True if this location is an OoT Gold Skulltula check */
  isOotGoldSkulltula?: boolean;

  /** True if this location is an MM Ocean or Swamp Skulltula check */
  isMmSkulltula?: boolean;

  /** True if this location is an MM Stray Fairy check */
  isMmStrayFairy?: boolean;

  /** True if this location is a Gossip Stone */
  isGossipStone?: boolean;

  /** Whether this location is shuffled based on settings (if applicable) */
  isShuffled?: boolean;

  /** Show this location even if unshuffled (e.g. vanilla key locations) */
  showWhenUnshuffled?: boolean;
}

/**
 * Information about an item
 */
export interface ItemInfo {
  /** Unique item ID */
  id: string;

  /** Display name */
  name: string;

  /** Category (e.g., "Equipment", "Consumable", "Key Item") */
  category: string;

  /** Icon identifier */
  icon?: string;

  /** Maximum stack size (1 for unique items) */
  maxCount?: number;
}

/**
 * Setting definition for the settings UI
 */
export interface SettingDefinition {
  /** Setting key */
  key: string;

  /** Display label */
  label: string;

  /** Setting type */
  type: 'boolean' | 'select' | 'number' | 'text' | 'multi-select';

  /** Default value */
  default: unknown;

  /** Options (for select/multi-select) */
  options?: {
    value: unknown;
    label: string;
    description?: string;
    cond?: (settings: Record<string, unknown>) => boolean;
  }[];

  /** Description/tooltip */
  description?: string;

  /** Grouping category */
  category?: string;

  /** Optional condition for rendering */
  cond?: (settings: Record<string, unknown>) => boolean;

  /** Optional numeric bounds (for number settings) */
  min?: number | ((settings: Record<string, unknown>) => number);
  max?: number | ((settings: Record<string, unknown>) => number);

  /**
   * Renders the setting with a dedicated control instead of the generic
   * widget for its `type`.
   */
  control?: {
    kind: 'mm-age-requirement';
    /** Setting key for the "child only" flag */
    childKey: string;
    /** Setting key for the "adult only" flag */
    adultKey: string;
  };

  /** Tracked (e.g. for spoiler imports) but not rendered in the settings UI */
  hidden?: boolean;
}
