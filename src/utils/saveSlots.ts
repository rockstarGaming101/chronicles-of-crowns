import { GameState } from '../types/game';

export const LEGACY_SAVE_KEY = 'chronicle_of_crowns_v5';
const META_INDEX_KEY = 'chronicle_of_crowns_slots_meta_v1';

export type SaveSlotId = 'auto' | 'slot_1' | 'slot_2' | 'slot_3';

export interface SaveSlotDefinition {
  id: SaveSlotId;
  label: string;
  isAuto: boolean;
}

export const SAVE_SLOTS: SaveSlotDefinition[] = [
  { id: 'auto', label: 'Autosave', isAuto: true },
  { id: 'slot_1', label: 'Chronicle I', isAuto: false },
  { id: 'slot_2', label: 'Chronicle II', isAuto: false },
  { id: 'slot_3', label: 'Chronicle III', isAuto: false },
];

export interface SaveSlotMeta {
  slotId: SaveSlotId;
  label: string;
  isAuto: boolean;
  rulerName: string;
  rulerRank: string;
  primaryTitle: string;
  dynastyName: string;
  eraId: string;
  year: number;
  month: number;
  day: number;
  countyCount: number;
  gold: number;
  savedAt: number;
}

function slotStorageKey(slotId: SaveSlotId): string {
  return `chronicle_of_crowns_slot_${slotId}`;
}

function buildMeta(slotId: SaveSlotId, state: GameState): SaveSlotMeta {
  const def = SAVE_SLOTS.find((s) => s.id === slotId) || SAVE_SLOTS[0];
  const player = state.characters[state.playerId];
  const dynasty = player ? state.dynasties[player.dynastyId] : undefined;

  let countyCount = 0;
  for (const c of Object.values(state.counties)) {
    let cur: GameState['characters'][string] | undefined = state.characters[c.holderId];
    let guard = 0;
    while (cur && guard < 12) {
      if (cur.id === state.playerId) {
        countyCount += 1;
        break;
      }
      cur = cur.liegeId ? state.characters[cur.liegeId] : undefined;
      guard += 1;
    }
  }

  return {
    slotId,
    label: def.label,
    isAuto: def.isAuto,
    rulerName: player ? `${player.titlePrefix} ${player.firstName}` : 'Unknown Ruler',
    rulerRank: player?.rank || 'Count',
    primaryTitle: player?.primaryTitle || 'Realm',
    dynastyName: dynasty?.name || 'Unknown House',
    eraId: state.eraId,
    year: state.year,
    month: state.month,
    day: state.day,
    countyCount: Math.max(1, countyCount),
    gold: Math.floor(player?.gold ?? 0),
    savedAt: Date.now(),
  };
}

function readMetaMap(): Partial<Record<SaveSlotId, SaveSlotMeta>> {
  try {
    const raw = localStorage.getItem(META_INDEX_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Record<SaveSlotId, SaveSlotMeta>>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMetaMap(map: Partial<Record<SaveSlotId, SaveSlotMeta>>): void {
  try {
    localStorage.setItem(META_INDEX_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

/** Migrate legacy single-slot localStorage save into the Autosave slot transparently. */
export function migrateLegacySaveIfNeeded(): void {
  if (typeof window === 'undefined') return;
  try {
    const autoKey = slotStorageKey('auto');
    if (localStorage.getItem(autoKey)) return;
    const legacyRaw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (!legacyRaw) return;
    const parsed = JSON.parse(legacyRaw) as GameState;
    if (parsed && parsed.playerId && parsed.characters && parsed.counties && Object.keys(parsed.counties).length > 0) {
      saveToSlot('auto', parsed);
    }
  } catch {
    // Ignore corrupt legacy save
  }
}

export function saveToSlot(slotId: SaveSlotId, state: GameState): SaveSlotMeta | null {
  if (typeof window === 'undefined') return null;
  try {
    localStorage.setItem(slotStorageKey(slotId), JSON.stringify(state));
    const meta = buildMeta(slotId, state);
    const map = readMetaMap();
    map[slotId] = meta;
    writeMetaMap(map);
    return meta;
  } catch {
    return null;
  }
}

export function loadFromSlot(slotId: SaveSlotId): GameState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(slotStorageKey(slotId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState & { cheatImmortal?: boolean };
    if (!parsed?.playerId || !parsed?.counties || Object.keys(parsed.counties).length === 0) return null;
    if ('cheatImmortal' in parsed) delete parsed.cheatImmortal;
    return parsed;
  } catch {
    return null;
  }
}

export function deleteSaveSlot(slotId: SaveSlotId): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(slotStorageKey(slotId));
    const map = readMetaMap();
    delete map[slotId];
    writeMetaMap(map);
    if (slotId === 'auto') {
      localStorage.removeItem(LEGACY_SAVE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function listSaveSlots(): Array<{ def: SaveSlotDefinition; meta: SaveSlotMeta | null }> {
  if (typeof window === 'undefined') {
    return SAVE_SLOTS.map((def) => ({ def, meta: null }));
  }
  migrateLegacySaveIfNeeded();
  const map = readMetaMap();
  return SAVE_SLOTS.map((def) => {
    const exists = Boolean(localStorage.getItem(slotStorageKey(def.id)));
    if (!exists) return { def, meta: null };
    const cached = map[def.id] || null;
    if (cached) return { def, meta: cached };
    // Backfill metadata if slot JSON exists without cached metadata
    const loaded = loadFromSlot(def.id);
    if (!loaded) return { def, meta: null };
    const rebuilt = buildMeta(def.id, loaded);
    map[def.id] = rebuilt;
    writeMetaMap(map);
    return { def, meta: rebuilt };
  });
}

export function hasAnySave(): boolean {
  return listSaveSlots().some((entry) => entry.meta !== null);
}

export function formatSavedTimestamp(ts: number): string {
  try {
    const d = new Date(ts);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
      ' · ' +
      d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Saved';
  }
}
