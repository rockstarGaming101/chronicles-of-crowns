import { BookmarkScenario, GameState, HistoricalEraId } from '../types/game';
import { buildTitlesRegistry } from '../engine/simulation';
import { BOOKMARK_SCENARIOS } from './bookmarks';
import { buildEra452State } from './era452';
import { buildEra1066State } from './era1066';
import { buildEraAgotState } from './eraAgot';

export { BOOKMARK_SCENARIOS };

function buildByEra(eraId: HistoricalEraId, scenario: BookmarkScenario): GameState {
  if (eraId === '1066ad') return buildEra1066State(scenario);
  if (eraId === 'agot') return buildEraAgotState(scenario);
  return buildEra452State(scenario);
}

export function createInitialGameState(
  bookmarkOrEraId = 'william_1066',
  customPlayerId?: string
): GameState {
  if (bookmarkOrEraId === '452ad' || bookmarkOrEraId === '1066ad' || bookmarkOrEraId === 'agot') {
    const defaultScenario =
      BOOKMARK_SCENARIOS.find((b) => b.eraId === bookmarkOrEraId) || BOOKMARK_SCENARIOS[0];
    const scenario: BookmarkScenario = customPlayerId
      ? {
          ...defaultScenario,
          id: `custom_${bookmarkOrEraId}_${customPlayerId}`,
          playerId: customPlayerId,
        }
      : defaultScenario;
    const built = buildByEra(bookmarkOrEraId, scenario);
    built.titles = buildTitlesRegistry(built.counties, built.characters);
    return built;
  }

  const found = BOOKMARK_SCENARIOS.find((b) => b.id === bookmarkOrEraId) || BOOKMARK_SCENARIOS[0];
  const scenario: BookmarkScenario = customPlayerId
    ? { ...found, playerId: customPlayerId }
    : found;
  const built = buildByEra(scenario.eraId, scenario);
  built.titles = buildTitlesRegistry(built.counties, built.characters);
  return built;
}

const previewCache: Partial<Record<HistoricalEraId, GameState>> = {};

export function getCampaignWorldPreview(eraId: HistoricalEraId): GameState {
  if (!previewCache[eraId]) {
    previewCache[eraId] = createInitialGameState(eraId);
  }
  return previewCache[eraId]!;
}
