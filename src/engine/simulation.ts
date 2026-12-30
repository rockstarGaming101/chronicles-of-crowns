import { BUILDINGS, MEN_AT_ARMS_CATALOG } from '../data/buildings';
import {
  canFaithRaid,
  getFaithDef,
  getFaithHostility,
  getLevelOfDevotion,
  getLevelOfFame,
} from '../data/faiths';
import {
  COURT_POSITIONS_CATALOG,
  INNOVATIONS,
  MERCENARY_COMPANIES,
} from '../data/innovations';
import { DYNASTY_LEGACIES, LIFESTYLE_PERKS } from '../data/lifestyles';
import {
  MERCHANT_TEMPLATES,
  TRADE_COMMODITIES,
  getCountyCorridors,
  getCountyTradeCommodity,
} from '../data/tradeNetwork';
import { TRAITS } from '../data/traits';
import {
  Alliance,
  Army,
  Attributes,
  BuildingType,
  CasusBelliType,
  Character,
  CouncilSeat,
  CouncilTaskId,
  County,
  CourtPositionId,
  CrownAuthority,
  DiplomaticActionId,
  DiplomaticEvaluation,
  DiplomaticStance,
  DynastyLegacyBranch,
  EventOption,
  Faction,
  GameEvent,
  GameState,
  LandedTitle,
  LifestyleBranch,
  MenAtArmsType,
  Rank,
  SchemeType,
  SuccessionLaw,
  TitleTier,
  TradeCommodityId,
  TradeCorridorId,
  TraitId,
  Truce,
  VassalContract,
} from '../types/game';

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function getEffectiveStats(state: GameState, charId: string): Attributes {
  const c = state.characters[charId];
  if (!c) return { diplomacy: 5, martial: 5, stewardship: 5, intrigue: 5, learning: 5, prowess: 5 };

  const stats: Attributes = { ...c.baseStats };

  // Traits
  for (const tid of c.traits) {
    const t = TRAITS[tid];
    if (!t) continue;
    if (t.modifiers.diplomacy) stats.diplomacy += t.modifiers.diplomacy;
    if (t.modifiers.martial) stats.martial += t.modifiers.martial;
    if (t.modifiers.stewardship) stats.stewardship += t.modifiers.stewardship;
    if (t.modifiers.intrigue) stats.intrigue += t.modifiers.intrigue;
    if (t.modifiers.learning) stats.learning += t.modifiers.learning;
    if (t.modifiers.prowess) stats.prowess += t.modifiers.prowess;
  }

  // Lifestyle perks
  for (const pid of c.unlockedPerks) {
    const p = LIFESTYLE_PERKS.find((x) => x.id === pid);
    if (!p?.statBonus) continue;
    if (p.statBonus.diplomacy) stats.diplomacy += p.statBonus.diplomacy;
    if (p.statBonus.martial) stats.martial += p.statBonus.martial;
    if (p.statBonus.stewardship) stats.stewardship += p.statBonus.stewardship;
    if (p.statBonus.intrigue) stats.intrigue += p.statBonus.intrigue;
    if (p.statBonus.learning) stats.learning += p.statBonus.learning;
    if (p.statBonus.prowess) stats.prowess += p.statBonus.prowess;
  }

  // Dynasty legacies
  const dyn = state.dynasties[c.dynastyId];
  if (dyn) {
    for (const leg of dyn.unlockedLegacies) {
      if (leg.branch === 'warfare' && leg.tier >= 1) {
        stats.martial += 2;
        stats.prowess += 2;
      }
      if (leg.branch === 'warfare' && leg.tier >= 3) {
        stats.prowess += 4;
      }
      if (leg.branch === 'guile' && leg.tier >= 1) stats.intrigue += 2;
      if (leg.branch === 'guile' && leg.tier >= 3) stats.intrigue += 3;
      if (leg.branch === 'blood' && leg.tier >= 2) {
        stats.diplomacy += 2;
        stats.learning += 2;
      }
    }
  }

  // Owned Artifacts
  for (const art of Object.values(state.artifacts)) {
    if (art.ownerId === charId) {
      if (art.modifiers.diplomacy) stats.diplomacy += art.modifiers.diplomacy;
      if (art.modifiers.martial) stats.martial += art.modifiers.martial;
      if (art.modifiers.stewardship) stats.stewardship += art.modifiers.stewardship;
      if (art.modifiers.intrigue) stats.intrigue += art.modifiers.intrigue;
      if (art.modifiers.learning) stats.learning += art.modifiers.learning;
      if (art.modifiers.prowess) stats.prowess += art.modifiers.prowess;
    }
  }

  // Spouse Assist (for landed rulers)
  if (c.spouseId && state.characters[c.spouseId]?.isAlive) {
    const spouse = state.characters[c.spouseId];
    stats.diplomacy += Math.floor(spouse.baseStats.diplomacy / 4);
    stats.stewardship += Math.floor(spouse.baseStats.stewardship / 4);
    stats.learning += Math.floor(spouse.baseStats.learning / 4);
  }

  // Faith & Held Holy Sites Modifiers
  const fDef = getFaithDef(c.faith);
  if (fDef.learningBonus) stats.learning += fDef.learningBonus;
  if (fDef.martialBonus) stats.martial += fDef.martialBonus;
  if (fDef.stewardshipBonus) stats.stewardship += fDef.stewardshipBonus;
  if (c.faith === 'Nicene Christianity') stats.diplomacy += 1;
  if (c.rank !== 'Baron' && fDef.holySites.length > 0) {
    const myTop = getTopLiegeId(state, c.id);
    let heldSites = 0;
    for (const sid of fDef.holySites) {
      const sc = state.counties[sid];
      if (sc && getTopLiegeId(state, sc.holderId) === myTop) heldSites += 1;
    }
    if (heldSites >= 1) stats.learning += 1;
    if (heldSites >= 2) stats.martial += 1;
    if (heldSites >= 3) stats.stewardship += 1;
  }

  return {
    diplomacy: Math.max(1, stats.diplomacy),
    martial: Math.max(1, stats.martial),
    stewardship: Math.max(1, stats.stewardship),
    intrigue: Math.max(1, stats.intrigue),
    learning: Math.max(1, stats.learning),
    prowess: Math.max(1, stats.prowess),
  };
}

export function getOpinion(
  state: GameState,
  observerId: string,
  targetId: string
): { total: number; reasons: { label: string; value: number }[] } {
  if (observerId === targetId) return { total: 100, reasons: [{ label: 'Self', value: 100 }] };
  const obs = state.characters[observerId];
  const tgt = state.characters[targetId];
  if (!obs || !tgt) return { total: 0, reasons: [] };

  const reasons: { label: string; value: number }[] = [];
  const tgtStats = getEffectiveStats(state, targetId);

  // Diplomacy charm
  const diploMod = Math.floor((tgtStats.diplomacy - 8) * 1.5);
  if (diploMod !== 0) reasons.push({ label: 'Personal Diplomacy', value: diploMod });

  // Trait interactions & vassal opinions
  for (const tid of tgt.traits) {
    const tDef = TRAITS[tid];
    if (!tDef) continue;
    if (obs.liegeId === targetId && tDef.vassalOpinion) {
      reasons.push({ label: `${tDef.name} (Liege)`, value: tDef.vassalOpinion });
    }
    if (obs.traits.includes(tid) && tDef.sameTraitOpinion) {
      reasons.push({ label: `Shared Trait: ${tDef.name}`, value: tDef.sameTraitOpinion });
    }
    if (tDef.oppositeId && obs.traits.includes(tDef.oppositeId)) {
      reasons.push({ label: `Opposite Traits (${tDef.name})`, value: -12 });
    }
  }

  // Same Dynasty
  if (obs.dynastyId === tgt.dynastyId) {
    reasons.push({ label: 'Same Dynasty', value: 10 });
  }

  // Spouse / Parent / Child
  if (obs.spouseId === targetId) reasons.push({ label: 'Spouse', value: 25 });
  if (obs.fatherId === targetId || obs.motherId === targetId) reasons.push({ label: 'Parent', value: 25 });
  if (obs.childIds.includes(targetId)) reasons.push({ label: 'Child', value: 30 });

  // Friends & Rivals
  if (obs.friendIds.includes(targetId)) reasons.push({ label: 'Close Friend', value: 45 });
  if (obs.rivalIds.includes(targetId)) reasons.push({ label: 'Sworn Rival', value: -55 });

  // Culture & Faith (skipped when noFaithSystem is active, e.g. Westeros campaign)
  if (obs.culture !== tgt.culture) reasons.push({ label: 'Foreign Culture', value: -10 });
  if (!state.noFaithSystem && obs.faith !== tgt.faith) {
    const hostility = getFaithHostility(obs.faith, tgt.faith);
    const penalty = hostility === 'Astray' ? -8 : hostility === 'Hostile' ? -18 : -30;
    reasons.push({ label: `${hostility} Faith (${tgt.faith})`, value: penalty });
  }
  const tgtFame = getLevelOfFame(tgt.prestige);
  if (tgtFame.opinionBonus > 0 && obs.liegeId === targetId) {
    reasons.push({ label: `Fame: ${tgtFame.title}`, value: tgtFame.opinionBonus });
  }
  if (!state.noFaithSystem) {
    const tgtDev = getLevelOfDevotion(tgt.piety);
    if (tgtDev.opinionBonus !== 0 && (obs.faith === tgt.faith || obs.traits.includes('zealous'))) {
      reasons.push({ label: `Devotion: ${tgtDev.title}`, value: tgtDev.opinionBonus });
    }
  }

  // Crown Authority penalty on vassals
  if (obs.liegeId === targetId && targetId === state.playerId) {
    if (state.crownAuthority === 3) reasons.push({ label: 'High Crown Authority', value: -10 });
    if (state.crownAuthority === 4) reasons.push({ label: 'Absolute Crown Authority', value: -25 });
  }

  // Council Domestic Affairs bonus if target is player
  if (targetId === state.playerId && obs.liegeId === state.playerId) {
    const chan = state.council.chancellor;
    if (chan.councilorId && chan.taskId === 'domestic_affairs') {
      const chanStats = getEffectiveStats(state, chan.councilorId);
      reasons.push({ label: 'Chancellor Domestic Affairs', value: Math.floor(chanStats.diplomacy * 0.8) });
    }
  }

  // Artifacts & Dynasty Legacies
  if (obs.liegeId === targetId) {
    for (const art of Object.values(state.artifacts)) {
      if (art.ownerId === targetId && art.vassalOpinion) {
        reasons.push({ label: art.name, value: art.vassalOpinion });
      }
    }
    const dyn = state.dynasties[targetId ? tgt.dynastyId : ''];
    if (dyn?.unlockedLegacies.some((l) => l.branch === 'law' && l.tier >= 1)) {
      reasons.push({ label: 'Dynasty Legacy: Feudal Precedent', value: 8 });
    }
    for (const pid of tgt.unlockedPerks) {
      const p = LIFESTYLE_PERKS.find((x) => x.id === pid);
      if (p?.vassalOpinion) reasons.push({ label: `Perk: ${p.name}`, value: p.vassalOpinion });
    }
  }

  // Vassal Contract Modifiers
  if (obs.liegeId === targetId) {
    const vc = state.vassalContracts?.[obs.id];
    if (vc) {
      if (vc.taxLevel === 'high') reasons.push({ label: 'High Feudal Tax Contract', value: -12 });
      else if (vc.taxLevel === 'low') reasons.push({ label: 'Low Feudal Tax Contract', value: 8 });
      if (vc.levyLevel === 'high') reasons.push({ label: 'High Levy Contract', value: -12 });
      else if (vc.levyLevel === 'low') reasons.push({ label: 'Low Levy Contract', value: 8 });
      if (vc.titleProtection) reasons.push({ label: 'Title Revocation Protected', value: 10 });
    }
    // CK3 De Jure & Title Limit Opinion Rules
    const tooMany = getTooManyDuchiesPenalty(state, targetId);
    if (tooMany.penalty < 0) {
      reasons.push({
        label: `Too Many Duchies (${tooMany.heldCount}/${tooMany.limit})`,
        value: tooMany.penalty,
      });
    }
    const rightful = isRightfulLiege(state, obs.id, targetId);
    if (!rightful.isRightful) {
      reasons.push({ label: 'Not Rightful Liege', value: -20 });
    }
    const holdsDuchy = getLiegeHoldsDeJureDuchyPenalty(state, obs.id, targetId);
    if (holdsDuchy.penalty < 0) {
      reasons.push({
        label: `Liege Holds ${holdsDuchy.duchyName || 'De Jure Duchy'}`,
        value: holdsDuchy.penalty,
      });
    }
  }

  // Court Grandeur, Innovations & Lovers Opinion
  if (obs.liegeId === targetId && targetId === state.playerId) {
    const grandeur = getCourtGrandeur(state);
    if (grandeur >= 7) reasons.push({ label: 'Splendid Royal Court', value: Math.round((grandeur - 5) * 3) });
    else if (grandeur <= 2) reasons.push({ label: 'Mean Court Grandeur', value: -6 });
    if (hasInnovation(state, 'codex_juris')) reasons.push({ label: 'Codex of Written Law', value: 5 });
    if (hasInnovation(state, 'primogeniture_law')) reasons.push({ label: 'Chartered Primogeniture', value: 6 });
  }
  if (obs.loverIds?.includes(targetId)) {
    reasons.push({ label: 'Secret Lover', value: 40 });
  }

  // Alliance Bond, Trade Charters, Guarantees & Embargoes
  if (areAllied(state, observerId, targetId)) {
    reasons.push({ label: 'Sworn Alliance', value: 25 });
  }
  if (hasTradeCharter(state, observerId, targetId)) {
    reasons.push({ label: 'Commercial Trade Charter', value: 16 });
  }
  if (hasDefensivePact(state, observerId, targetId)) {
    reasons.push({ label: 'Defensive Pact', value: 14 });
  }
  if (Object.values(state.guarantees || {}).some((g) => g.guarantorId === targetId && g.protectedId === observerId)) {
    reasons.push({ label: 'Guaranteed Sovereignty', value: 22 });
  }
  if (hasEmbargoBetween(state, observerId, targetId)) {
    reasons.push({ label: 'Active Trade Embargo', value: -35 });
  }

  // Foreign Chancery Stance
  if (targetId === state.playerId) {
    const stance = state.diplomaticStance || 'conciliatory';
    if (stance === 'conciliatory' && obs.liegeId !== targetId) {
      reasons.push({ label: 'Conciliatory Envoys', value: 10 });
    } else if (stance === 'aggressive' && obs.liegeId !== targetId) {
      reasons.push({ label: 'Bellicose Rhetoric', value: -8 });
    } else if (stance === 'mercantile' && hasTradeCharter(state, observerId, targetId)) {
      reasons.push({ label: 'Mercantile Brotherhood', value: 10 });
    }
  }

  // Direct overrides (gifts, sway, tyranny)
  const ov = obs.opinionOverrides[targetId];
  if (ov) reasons.push({ label: 'Recent Actions & Diplomacy', value: ov });

  const total = clamp(reasons.reduce((acc, r) => acc + r.value, 0), -100, 100);
  return { total, reasons };
}

export function getAllVassals(state: GameState, liegeId: string): Character[] {
  return Object.values(state.characters).filter((c) => c.isAlive && c.liegeId === liegeId && c.rank !== 'Baron');
}

export function getCourtiers(state: GameState, liegeId: string): Character[] {
  return Object.values(state.characters).filter((c) => c.isAlive && c.liegeId === liegeId);
}

export function getTopLiegeId(state: GameState, charId: string): string {
  let curr = state.characters[charId];
  let safety = 0;
  while (curr && curr.liegeId && safety < 8) {
    curr = state.characters[curr.liegeId];
    safety++;
  }
  return curr?.id || charId;
}

export function getDirectCounties(state: GameState, holderId: string): County[] {
  return Object.values(state.counties).filter((c) => c.holderId === holderId);
}

export function isSubjectOf(state: GameState, charId: string, liegeId: string): boolean {
  let curr: Character | undefined = state.characters[charId];
  let safety = 0;
  while (curr && safety < 8) {
    if (curr.id === liegeId) return true;
    curr = curr.liegeId ? state.characters[curr.liegeId] : undefined;
    safety++;
  }
  return false;
}

export function getRealmCounties(state: GameState, rulerId: string): County[] {
  return Object.values(state.counties).filter((c) => isSubjectOf(state, c.holderId, rulerId));
}

export function getRankOrder(rank: Rank): number {
  return rank === 'Emperor' ? 4 : rank === 'King' ? 3 : rank === 'Duke' ? 2 : rank === 'Count' ? 1 : 0;
}

export function getFeudalChainForCounty(
  state: GameState,
  countyId: string
): { holder: Character | null; chain: Character[]; topLiege: Character | null } {
  const county = state.counties[countyId];
  if (!county) return { holder: null, chain: [], topLiege: null };
  const holder: Character | null = state.characters[county.holderId] || null;
  const chain: Character[] = [];
  let curr: Character | null = holder;
  let guard = 0;
  while (curr && guard < 8) {
    chain.push(curr);
    curr = curr.liegeId ? state.characters[curr.liegeId] || null : null;
    guard++;
  }
  return {
    holder,
    chain,
    topLiege: chain[chain.length - 1] || holder,
  };
}

export function getPactsFor(state: GameState, rulerId: string): Alliance[] {
  return Object.values(state.alliances || {}).filter(
    (a) => a.memberAId === rulerId || a.memberBId === rulerId
  );
}

export function getAlliancesFor(state: GameState, rulerId: string): Alliance[] {
  return getPactsFor(state, rulerId).filter((a) => !a.pactType || a.pactType === 'alliance');
}

export function areAllied(state: GameState, aId: string, bId: string): boolean {
  if (!aId || !bId || aId === bId) return false;
  return Object.values(state.alliances || {}).some(
    (a) =>
      (!a.pactType || a.pactType === 'alliance') &&
      ((a.memberAId === aId && a.memberBId === bId) || (a.memberAId === bId && a.memberBId === aId))
  );
}

export function hasNonAggressionPact(state: GameState, aId: string, bId: string): boolean {
  if (!aId || !bId || aId === bId) return false;
  return Object.values(state.alliances || {}).some(
    (a) =>
      a.pactType === 'non_aggression' &&
      (!a.expiresYear || a.expiresYear > state.year) &&
      ((a.memberAId === aId && a.memberBId === bId) || (a.memberAId === bId && a.memberBId === aId))
  );
}

export function hasWardExchange(state: GameState, aId: string, bId: string): boolean {
  if (!aId || !bId || aId === bId) return false;
  return Object.values(state.alliances || {}).some(
    (a) =>
      a.pactType === 'ward_exchange' &&
      (!a.expiresYear || a.expiresYear > state.year) &&
      ((a.memberAId === aId && a.memberBId === bId) || (a.memberAId === bId && a.memberBId === aId))
  );
}

export function hasActiveHookOn(state: GameState, ownerId: string, targetId: string) {
  return (
    Object.values(state.hooks || {}).find((h) => h.ownerId === ownerId && h.targetId === targetId) ||
    null
  );
}

export function getActiveTruce(state: GameState, aId: string, bId: string): Truce | null {
  if (!aId || !bId || aId === bId) return null;
  return (
    Object.values(state.truces || {}).find(
      (t) =>
        t.untilYear > state.year &&
        ((t.partyAId === aId && t.partyBId === bId) || (t.partyAId === bId && t.partyBId === aId))
    ) || null
  );
}

export function evaluateDiplomaticAction(
  state: GameState,
  action: DiplomaticActionId,
  targetId: string,
  useHook = false
): DiplomaticEvaluation {
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || player.id === target.id) {
    return { action, score: -100, threshold: 0, willAccept: false, canForceWithHook: false, reasons: [] };
  }

  const reasons: { label: string; value: number }[] = [];
  const pStats = getEffectiveStats(state, player.id);
  const op = getOpinion(state, target.id, player.id).total;
  const pPow = Math.max(400, getRealmSummary(state, player.id).maxLevies + getRealmSummary(state, player.id).maaCount);
  const tPow = Math.max(400, getRealmSummary(state, target.id).maxLevies + getRealmSummary(state, target.id).maaCount);
  const rankDiff = getRankOrder(player.rank) - getRankOrder(target.rank);
  const hook = hasActiveHookOn(state, player.id, target.id);

  if (state.cheatYesman) {
    return {
      action,
      score: 100,
      threshold: 0,
      willAccept: true,
      canForceWithHook: false,
      reasons: [{ label: 'Sovereign Yesman Decree (Cheat)', value: 100 }],
    };
  }

  // Base reluctance
  const baseReluctance =
    action === 'vassalization'
      ? -45
      : action === 'purchase_county'
      ? -38
      : action === 'tribute'
      ? -35
      : action === 'demand_hostage'
      ? -30
      : action === 'alliance'
      ? -20
      : action === 'defensive_pact'
      ? -14
      : action === 'marriage'
      ? -15
      : action === 'ward_exchange'
      ? -12
      : action === 'trade_charter'
      ? -6
      : -8;
  reasons.push({ label: 'Base Reluctance', value: baseReluctance });

  if (action === 'trade_charter' && (state.diplomaticStance === 'mercantile' || player.traits.includes('generous'))) {
    reasons.push({ label: 'Mercantile Envoy Advantage', value: 12 });
  }
  if ((action === 'defensive_pact' || action === 'alliance') && state.diplomaticStance === 'conciliatory') {
    reasons.push({ label: 'Conciliatory Diplomacy', value: 8 });
  }
  if (hasEmbargoBetween(state, player.id, target.id)) {
    reasons.push({ label: 'Mutual Trade Embargo', value: -45 });
  }

  // Target Opinion
  const opFactor = Math.round(op * 0.75);
  if (opFactor !== 0) reasons.push({ label: `Opinion (${op >= 0 ? `+${op}` : op})`, value: opFactor });

  // Chancellor Diplomacy Skill
  const diploSkillBonus = Math.round((pStats.diplomacy - 8) * 1.5);
  if (diploSkillBonus !== 0) reasons.push({ label: 'Sovereign Diplomacy', value: diploSkillBonus });

  // Rank & Military Balance
  if (rankDiff !== 0) {
    reasons.push({
      label: rankDiff > 0 ? 'Higher Royal Dignity' : 'Lower Title Rank',
      value: rankDiff * (action === 'vassalization' ? 14 : 6),
    });
  }

  const powMod = clamp(Math.round(((pPow / tPow) - 1) * (action === 'tribute' || action === 'vassalization' ? 30 : 18)), -24, 38);
  if (powMod !== 0) reasons.push({ label: 'Military Strength Ratio', value: powMod });

  // Faith & Culture
  if (player.faith === target.faith) {
    reasons.push({ label: 'Same Faith', value: 10 });
  } else {
    reasons.push({ label: 'Hostile / Different Faith', value: action === 'marriage' || action === 'vassalization' ? -28 : -16 });
  }
  if (player.culture === target.culture) {
    reasons.push({ label: 'Shared Culture', value: 6 });
  }

  // Dynastic & Personal Bonds
  if (player.dynastyId === target.dynastyId) {
    reasons.push({ label: 'Dynastic Kin', value: 18 });
  }
  if (target.friendIds.includes(player.id)) {
    reasons.push({ label: 'Sworn Friend', value: 25 });
  }
  if (target.rivalIds.includes(player.id)) {
    reasons.push({ label: 'Sworn Rival', value: -55 });
  }
  if (hasNonAggressionPact(state, player.id, target.id) && action === 'alliance') {
    reasons.push({ label: 'Existing Non-Aggression Pact', value: 15 });
  }

  // De Jure Liege for Vassalization
  if (action === 'vassalization') {
    const tCap = target.capitalCountyId ? state.counties[target.capitalCountyId] : null;
    const pCap = player.capitalCountyId ? state.counties[player.capitalCountyId] : null;
    const isDeJure =
      tCap &&
      ((player.rank === 'Emperor' && (pCap?.deJureEmpireName === tCap.deJureEmpireName || player.primaryTitle === tCap.deJureEmpireName)) ||
        (player.rank === 'King' && (pCap?.deJureKingdom === tCap.deJureKingdom || player.primaryTitle === tCap.deJureKingdom)) ||
        (player.rank === 'Duke' && (pCap?.duchyId === tCap.duchyId || player.primaryTitle === tCap.duchyName)));
    if (isDeJure) {
      reasons.push({ label: 'Rightful De Jure Liege', value: 28 });
    } else {
      reasons.push({ label: 'Not De Jure Liege', value: -14 });
    }
  }

  // Hook override
  const hookBonus = hook ? (hook.strength === 'strong' ? 60 : 40) : 0;
  if (useHook && hookBonus > 0) {
    reasons.push({ label: `Leverage Hook (${hook!.strength})`, value: hookBonus });
  }

  const score = reasons.reduce((acc, r) => acc + r.value, 0);
  const scoreWithoutHook = useHook && hookBonus > 0 ? score - hookBonus : score;

  return {
    action,
    score,
    threshold: 0,
    willAccept: score >= 0,
    canForceWithHook: Boolean(hook) && scoreWithoutHook < 0 && scoreWithoutHook + hookBonus >= 0,
    reasons,
  };
}

export function getUnlockedInnovations(state: GameState): string[] {
  if (state.unlockedInnovations && state.unlockedInnovations.length > 0) {
    return state.unlockedInnovations;
  }
  if (state.year >= 1250) {
    return ['codex_juris', 'heavy_cataphracts', 'plenary_assemblies', 'manorialism', 'muster_rolls', 'battlements', 'heraldry'];
  }
  if (state.year >= 1050) {
    return ['codex_juris', 'heavy_cataphracts', 'plenary_assemblies', 'manorialism', 'muster_rolls', 'battlements'];
  }
  if (state.year >= 750) {
    return ['codex_juris', 'heavy_cataphracts', 'plenary_assemblies'];
  }
  return ['codex_juris'];
}

export function hasInnovation(state: GameState, innovationId: string): boolean {
  return getUnlockedInnovations(state).includes(innovationId);
}

export function getActiveFascinationId(state: GameState): string {
  const unlocked = getUnlockedInnovations(state);
  if (state.activeFascinationId && !unlocked.includes(state.activeFascinationId)) {
    const def = INNOVATIONS.find((i) => i.id === state.activeFascinationId);
    if (def && def.minYear <= state.year) return def.id;
  }
  const next = INNOVATIONS.find((i) => !unlocked.includes(i.id) && i.minYear <= state.year);
  return next?.id || '';
}

export function getCourtGrandeur(state: GameState): number {
  if (typeof state.courtGrandeur === 'number') return clamp(Math.round(state.courtGrandeur), 1, 10);
  const amenities = state.courtAmenitiesLevel || 1;
  return clamp(2 + amenities * 2, 1, 10);
}

export function getDomainLimit(state: GameState, charId: string): number {
  const c = state.characters[charId];
  if (!c) return 3;
  const stats = getEffectiveStats(state, charId);
  const rankBonus = c.rank === 'Emperor' ? 3 : c.rank === 'King' ? 2 : c.rank === 'Duke' ? 1 : 0;
  let innovBonus = 0;
  if (charId === state.playerId) {
    if (hasInnovation(state, 'muster_rolls')) innovBonus += 1;
    if (hasInnovation(state, 'banking_guilds')) innovBonus += 1;
  }
  return 2 + Math.floor(stats.stewardship / 5) + rankBonus + innovBonus;
}

export function getCountyMetrics(state: GameState, county: County): { tax: number; levies: number; fort: number; devGrowth: number; piety: number } {
  let tax = county.baseTax + county.development * 0.08;
  let levies = county.baseLevies + county.development * 14;
  let fort = county.fortLevel + (hasInnovation(state, 'battlements') ? 1 : 0);
  let devGrowth = 0.04 + (hasInnovation(state, 'manorialism') ? 0.06 : 0);
  let piety = 0;

  for (const b of county.buildings) {
    const def = BUILDINGS[b.type];
    if (!def) continue;
    tax += def.taxBonusPerLevel * b.level;
    levies += def.leviesBonusPerLevel * b.level;
    fort += def.fortBonusPerLevel * b.level;
    devGrowth += def.devGrowthPerLevel * b.level;
    piety += def.pietyPerLevel * b.level;
  }

  const controlFactor = 0.25 + 0.75 * (county.control / 100);
  tax *= controlFactor;
  levies *= controlFactor;

  if (county.occupiedByWarId) {
    tax *= 0.2;
    levies *= 0.15;
  }

  if (state.plague?.countyIds.includes(county.id)) {
    const plaguePenalty = state.plague.severity === 'catastrophic' ? 0.55 : state.plague.severity === 'major' ? 0.7 : 0.85;
    tax *= plaguePenalty;
    levies *= plaguePenalty;
    devGrowth = -0.1;
  }

  return {
    tax: Number(tax.toFixed(1)),
    levies: Math.round(levies),
    fort,
    devGrowth: Number(devGrowth.toFixed(2)),
    piety: Number(piety.toFixed(1)),
  };
}

export interface RealmSummary {
  monthlyTax: number;
  monthlyVassalTax: number;
  monthlyTradeIncome: number;
  monthlyUpkeep: number;
  netMonthlyGold: number;
  monthlyPrestige: number;
  monthlyPiety: number;
  monthlyRenown: number;
  maxLevies: number;
  maaCount: number;
  knights: Character[];
  domainCount: number;
  domainLimit: number;
  vassals: Character[];
  factionPowerRatio: number;
}

export function getRealmSummary(state: GameState, rulerId: string): RealmSummary {
  const ruler = state.characters[rulerId];
  if (!ruler) {
    return {
      monthlyTax: 0, monthlyVassalTax: 0, monthlyTradeIncome: 0, monthlyUpkeep: 0, netMonthlyGold: 0,
      monthlyPrestige: 0, monthlyPiety: 0, monthlyRenown: 0, maxLevies: 0,
      maaCount: 0, knights: [], domainCount: 0, domainLimit: 3, vassals: [], factionPowerRatio: 0,
    };
  }

  const stats = getEffectiveStats(state, rulerId);
  const directCounties = getDirectCounties(state, rulerId);
  const vassals = getAllVassals(state, rulerId);

  const faithDef = getFaithDef(ruler.faith);
  let taxMult = 1 + stats.stewardship * 0.02 + (ruler.faith === 'Oriental Orthodox' ? 0.1 : 0);
  let levyMult = 1 + stats.martial * 0.02;
  let monthlyPrestige =
    ruler.rank === 'Emperor' ? 2.5 : ruler.rank === 'King' ? 1.8 : ruler.rank === 'Duke' ? 1.0 : 0.5;
  let monthlyPiety = 0.4 + stats.learning * 0.05 + faithDef.pietyBonus;
  const myTopRealm = getTopLiegeId(state, rulerId);
  for (const sid of faithDef.holySites) {
    const sc = state.counties[sid];
    if (sc && getTopLiegeId(state, sc.holderId) === myTopRealm) monthlyPiety += 0.25;
  }

  for (const tid of ruler.traits) {
    const t = TRAITS[tid];
    if (t?.taxMult) taxMult += t.taxMult;
    if (t?.levyMult) levyMult += t.levyMult;
    if (t?.monthlyPrestige) monthlyPrestige += t.monthlyPrestige;
    if (t?.monthlyPiety) monthlyPiety += t.monthlyPiety;
  }

  for (const pid of ruler.unlockedPerks) {
    const p = LIFESTYLE_PERKS.find((x) => x.id === pid);
    if (p?.taxMult) taxMult += p.taxMult;
    if (p?.levyMult) levyMult += p.levyMult;
    if (p?.monthlyPrestige) monthlyPrestige += p.monthlyPrestige;
    if (p?.monthlyPiety) monthlyPiety += p.monthlyPiety;
  }

  // Council bonuses if player
  if (rulerId === state.playerId) {
    const stew = state.council.steward;
    if (stew.councilorId && stew.taskId === 'collect_taxes') {
      const sStats = getEffectiveStats(state, stew.councilorId);
      taxMult += sStats.stewardship * 0.015;
    }
    const mar = state.council.marshal;
    if (mar.councilorId && mar.taskId === 'organize_army') {
      const mStats = getEffectiveStats(state, mar.councilorId);
      levyMult += mStats.martial * 0.018;
    }
    const chan = state.council.chancellor;
    if (chan.councilorId && chan.taskId === 'foreign_affairs') {
      const cStats = getEffectiveStats(state, chan.councilorId);
      monthlyPrestige += cStats.diplomacy * 0.08;
    }
    const chap = state.council.chaplain;
    if (!state.noFaithSystem && chap.councilorId && chap.taskId === 'religious_relations') {
      const chStats = getEffectiveStats(state, chap.councilorId);
      monthlyPiety += chStats.learning * 0.08;
    }
  }

  // Cultural Innovations, Court Grandeur & Court Positions (for player)
  let courtRenownBonus = 0;
  let courtUpkeep = 0;
  if (rulerId === state.playerId) {
    if (hasInnovation(state, 'codex_juris')) taxMult += 0.06;
    if (hasInnovation(state, 'manorialism')) taxMult += 0.1;
    if (hasInnovation(state, 'banking_guilds')) taxMult += 0.14;
    if (hasInnovation(state, 'heavy_cataphracts')) levyMult += 0.08;
    if (hasInnovation(state, 'muster_rolls')) levyMult += 0.12;
    if (hasInnovation(state, 'heraldry')) monthlyPrestige += 0.6;

    const grandeur = getCourtGrandeur(state);
    monthlyPrestige += Math.max(-0.3, (grandeur - 3) * 0.25);

    const amenities = state.courtAmenitiesLevel || 1;
    courtUpkeep += (amenities - 1) * 3.5;

    const positions = state.courtPositions || {};
    for (const def of COURT_POSITIONS_CATALOG) {
      const holderId = positions[def.id];
      if (holderId && state.characters[holderId]?.isAlive && !state.characters[holderId]?.imprisonedById) {
        courtUpkeep += def.monthlySalary;
        if (def.id === 'antiquarian') {
          monthlyPrestige += 0.4;
          courtRenownBonus += 0.2;
        }
        if (def.id === 'chronicler') {
          monthlyPrestige += 0.5;
          courtRenownBonus += 0.4;
        }
      }
    }
  }

  // Over domain limit penalty
  const domainLimit = getDomainLimit(state, rulerId);
  if (directCounties.length > domainLimit) {
    const over = directCounties.length - domainLimit;
    taxMult = Math.max(0.25, taxMult - over * 0.2);
    levyMult = Math.max(0.25, levyMult - over * 0.15);
  }

  let directTax = 0;
  let directLevies = 0;
  for (const c of directCounties) {
    const m = getCountyMetrics(state, c);
    directTax += m.tax;
    directLevies += m.levies;
    monthlyPiety += m.piety;
  }
  directTax *= taxMult;
  directLevies *= levyMult;

  // Vassal contributions (single-pass O(counties) instead of O(vassals * counties))
  const baseTaxRate = rulerId === state.playerId ? 0.12 + state.crownAuthority * 0.03 : 0.18;
  const baseLevyRate = rulerId === state.playerId ? 0.22 + state.crownAuthority * 0.05 : 0.3;
  let vassalTax = 0;
  let vassalLevies = 0;
  if (vassals.length > 0) {
    const vassalDirectBucket: Record<string, { taxRate: number; levyRate: number; opMult: number }> = {};
    for (const v of vassals) {
      const vc = state.vassalContracts?.[v.id];
      const taxOffset = vc?.taxLevel === 'high' ? 0.07 : vc?.taxLevel === 'low' ? -0.05 : 0;
      const levyOffset = vc?.levyLevel === 'high' ? 0.1 : vc?.levyLevel === 'low' ? -0.08 : 0;
      const vTaxRate = Math.max(0.04, baseTaxRate + taxOffset);
      const vLevyRate = Math.max(0.08, baseLevyRate + levyOffset);
      const op = getOpinion(state, v.id, rulerId).total;
      const opMult = op >= 0 ? 1 : Math.max(0.35, 1 + op / 150);
      vassalDirectBucket[v.id] = { taxRate: vTaxRate, levyRate: vLevyRate, opMult };
    }
    for (const cnt of Object.values(state.counties)) {
      if (cnt.holderId === rulerId) continue;
      // Walk up holder's liege chain to find direct vassal of rulerId
      let curr: Character | undefined = state.characters[cnt.holderId];
      let guard = 0;
      let directVassalId: string | null = null;
      while (curr && guard < 8) {
        if (curr.liegeId === rulerId) {
          directVassalId = curr.id;
          break;
        }
        curr = curr.liegeId ? state.characters[curr.liegeId] : undefined;
        guard++;
      }
      if (!directVassalId || !vassalDirectBucket[directVassalId]) continue;
      const cfg = vassalDirectBucket[directVassalId];
      const m = getCountyMetrics(state, cnt);
      vassalTax += m.tax * cfg.taxRate * cfg.opMult;
      vassalLevies += m.levies * cfg.levyRate * cfg.opMult;
    }
  }

  // Tribute Pacts & Liege Tax
  let tributeNet = 0;
  for (const pact of Object.values(state.tributaries || {})) {
    if (pact.suzerainId === rulerId) tributeNet += pact.monthlyGold;
    if (pact.tributaryId === rulerId) tributeNet -= pact.monthlyGold;
  }

  // Armies & Knights (include regular army upkeep + Mercenary/Holy Order field levies)
  const ownedArmies = Object.values(state.armies).filter((a) => a.ownerId === rulerId);
  const playerArmy = ownedArmies.find((a) => !a.isMercenary && !a.isHolyOrder && !a.id.startsWith('army_ally_')) || ownedArmies[0];
  let monthlyUpkeep = courtUpkeep;
  let maaCount = 0;
  if (playerArmy) {
    for (const r of playerArmy.menAtArms) {
      maaCount += r.size;
      const mult = playerArmy.isRaised ? 1.8 : 0.55;
      monthlyUpkeep += (r.size / 100) * r.monthlyUpkeep * mult;
    }
    if (playerArmy.isRaised) {
      monthlyUpkeep += (playerArmy.levies / 500) * 1.6;
    }
  }
  for (const extraArmy of ownedArmies) {
    if (playerArmy && extraArmy.id === playerArmy.id) continue;
    if (extraArmy.isRaised) {
      maaCount += extraArmy.menAtArms.reduce((s, r) => s + r.size, 0);
    }
  }

  const knightCap = 6 + getLevelOfFame(ruler.prestige).knightCapBonus;
  const knights = getCourtiers(state, rulerId)
    .filter((c) => c.age >= 16 && !c.imprisonedById && (c.gender === 'male' || c.traits.includes('brave')))
    .sort((a, b) => getEffectiveStats(state, b.id).prowess - getEffectiveStats(state, a.id).prowess)
    .slice(0, knightCap);

  // Trade Network Revenue (Trade Routes + Trade Post Customs + Charters - Escort Upkeep)
  let monthlyTradeIncome = 0;
  let routeEscortCost = 0;
  const routes = Object.values(state.tradeRoutes || {}).filter((r) => r.ownerId === rulerId);
  for (const r of routes) {
    if (!r.disrupted) {
      const mPrice = state.marketMultipliers?.[r.commodity] ?? 1;
      const agent = r.merchantId ? state.merchants?.[r.merchantId] : null;
      const agentMult = agent ? 1 + agent.stewardship * 0.03 + (agent.specialty === r.commodity ? 0.18 : 0) : 1;
      monthlyTradeIncome += r.monthlyProfit * mPrice * agentMult;
    }
    if (r.escortLevel === 'armed_caravan') routeEscortCost += 1.2;
  }
  const posts = Object.values(state.tradePosts || {}).filter((p) => p.ownerId === rulerId);
  for (const p of posts) {
    const cnt = state.counties[p.countyId];
    if (!cnt) continue;
    const tollMult = p.tollPolicy === 'heavy' ? 1.5 : p.tollPolicy === 'free' ? 0.55 : 1.0;
    monthlyTradeIncome += (1.1 + p.level * 1.15 + getCountyCorridors(cnt.id).length * 0.9) * tollMult;
  }
  if (rulerId === state.playerId) {
    if (state.diplomaticStance === 'mercantile') monthlyTradeIncome *= 1.18;
    const charterBonus = Object.values(state.alliances || {}).filter(
      (a) => a.pactType === 'trade_charter' && (a.memberAId === rulerId || a.memberBId === rulerId)
    ).length;
    monthlyTradeIncome += charterBonus * 1.8;
    const embargoCount = Object.values(state.tradeEmbargoes || {}).filter(
      (e) => e.imposerId === rulerId || e.targetId === rulerId
    ).length;
    monthlyTradeIncome = Math.max(0, monthlyTradeIncome - embargoCount * 1.1);
    if (state.diplomaticStance === 'aggressive') monthlyPrestige += 0.6;
    if (state.diplomaticStance === 'conciliatory') monthlyPiety += 0.25;
  }
  monthlyUpkeep += routeEscortCost;

  const maxLevies = Math.round(directLevies + vassalLevies);
  const netMonthlyGold = Number((directTax + vassalTax + monthlyTradeIncome + tributeNet - monthlyUpkeep).toFixed(1));

  const dynMembersAlive = Object.values(state.characters).filter((c) => c.isAlive && c.dynastyId === ruler.dynastyId).length;
  const monthlyRenown = Number(
    (
      0.4 +
      dynMembersAlive * 0.25 +
      (ruler.rank === 'Emperor' ? 1.4 : ruler.rank === 'King' ? 1.0 : 0.5) +
      courtRenownBonus
    ).toFixed(1)
  );

  // Faction Power Ratio (across ALL active factions targeting this ruler)
  const factionMembersSet = new Set<string>();
  for (const f of Object.values(state.factions)) {
    if (f.targetId === rulerId) {
      for (const mid of f.memberIds) factionMembersSet.add(mid);
    }
  }
  let factionLevies = 0;
  for (const mid of factionMembersSet) {
    const mc = getRealmCounties(state, mid);
    for (const c of mc) factionLevies += getCountyMetrics(state, c).levies;
  }
  const extraMercLevies = ownedArmies
    .filter((a) => (a.isMercenary || a.isHolyOrder) && a.isRaised)
    .reduce((s, a) => s + a.levies, 0);
  const factionPowerRatio =
    maxLevies + maaCount + extraMercLevies > 0
      ? Math.round((factionLevies / (maxLevies + maaCount + extraMercLevies)) * 100)
      : 0;

  return {
    monthlyTax: Number(directTax.toFixed(1)),
    monthlyVassalTax: Number(vassalTax.toFixed(1)),
    monthlyTradeIncome: Number(monthlyTradeIncome.toFixed(1)),
    monthlyUpkeep: Number(monthlyUpkeep.toFixed(1)),
    netMonthlyGold,
    monthlyPrestige: Number(monthlyPrestige.toFixed(1)),
    monthlyPiety: Number(monthlyPiety.toFixed(1)),
    monthlyRenown,
    maxLevies,
    maaCount,
    knights,
    domainCount: directCounties.length,
    domainLimit,
    vassals,
    factionPowerRatio,
  };
}

export function getSuccessionLine(state: GameState, rulerId: string): Character[] {
  const ruler = state.characters[rulerId];
  if (!ruler) return [];
  const disinherited = new Set(state.disinheritedIds || []);

  const livingChildren = ruler.childIds
    .map((id) => state.characters[id])
    .filter((c) => c && c.isAlive && !disinherited.has(c.id) && !c.traits.includes('bastard'))
    .sort((a, b) => {
      if (rulerId === state.playerId && state.designatedHeirId) {
        if (a.id === state.designatedHeirId) return -1;
        if (b.id === state.designatedHeirId) return 1;
      }
      if (a.gender !== b.gender) return a.gender === 'male' ? -1 : 1;
      return b.age - a.age;
    });

  if (livingChildren.length > 0) return livingChildren;

  return Object.values(state.characters)
    .filter((c) => c.isAlive && c.id !== rulerId && c.dynastyId === ruler.dynastyId && !disinherited.has(c.id))
    .sort((a, b) => {
      if (rulerId === state.playerId && state.designatedHeirId) {
        if (a.id === state.designatedHeirId) return -1;
        if (b.id === state.designatedHeirId) return 1;
      }
      return b.prestige - a.prestige;
    });
}

export function getSuccessionHeir(state: GameState, rulerId: string): Character | null {
  return getSuccessionLine(state, rulerId)[0] || null;
}

export function getSuccessionBreakdown(
  state: GameState,
  rulerId: string
): { heir: Character; primaryTitleShare: string; counties: County[] }[] {
  const ruler = state.characters[rulerId];
  const line = getSuccessionLine(state, rulerId);
  if (!ruler || line.length === 0) return [];

  const ownedCounties = getDirectCounties(state, rulerId).sort((a, b) => {
    if (a.id === ruler.capitalCountyId) return -1;
    if (b.id === ruler.capitalCountyId) return 1;
    return b.development - a.development;
  });

  if (ownedCounties.length === 0) {
    return [{ heir: line[0], primaryTitleShare: ruler.primaryTitle, counties: [] }];
  }

  const eligibleHeirs = line.filter((h) => h.gender === line[0].gender).slice(0, 3);
  if (state.successionLaw === 'primogeniture' || eligibleHeirs.length <= 1 || ownedCounties.length <= 1) {
    return [{ heir: line[0], primaryTitleShare: ruler.primaryTitle, counties: ownedCounties }];
  }

  const buckets = new Map<string, County[]>();
  for (const h of eligibleHeirs) buckets.set(h.id, []);

  if (state.successionLaw === 'high_partition') {
    const primaryCount = Math.max(1, Math.ceil(ownedCounties.length * 0.6));
    ownedCounties.forEach((cnt, idx) => {
      if (idx < primaryCount) {
        buckets.get(eligibleHeirs[0].id)!.push(cnt);
      } else {
        const subIdx = 1 + ((idx - primaryCount) % (eligibleHeirs.length - 1));
        buckets.get(eligibleHeirs[subIdx].id)!.push(cnt);
      }
    });
  } else {
    ownedCounties.forEach((cnt, idx) => {
      const target = eligibleHeirs[idx % eligibleHeirs.length];
      buckets.get(target.id)!.push(cnt);
    });
  }

  return eligibleHeirs
    .filter((h) => (buckets.get(h.id)?.length || 0) > 0 || h.id === eligibleHeirs[0].id)
    .map((h, i) => ({
      heir: h,
      primaryTitleShare: i === 0 ? ruler.primaryTitle : `Appanage of ${buckets.get(h.id)?.[0]?.name || 'Domain'}`,
      counties: buckets.get(h.id) || [],
    }));
}

export function advanceSimulationDay(prev: GameState): GameState {
  if (prev.isPaused || prev.gameOver || prev.pendingEvents.length > 0) return prev;

  // Fast-path days 1..29 to eliminate heavy structuredClone calls on mobile CPU/battery
  if (prev.day < 30) {
    let needsFullClone = false;
    let hasRaisedArmy = false;
    for (const a of Object.values(prev.armies)) {
      if (a.expiresYear && prev.year >= a.expiresYear) {
        needsFullClone = true;
        break;
      }
      if (a.isRaised) {
        hasRaisedArmy = true;
        if (
          (a.targetCountyId && a.marchProgress + 20 >= 100) ||
          (!a.targetCountyId && (a.siegeProgress >= 35 || (a.siegingCountyId !== null && a.siegeProgress >= 20)))
        ) {
          needsFullClone = true;
          break;
        }
      }
    }
    if (!hasRaisedArmy && !needsFullClone) {
      return { ...prev, day: prev.day + 1 };
    }
    if (!needsFullClone) {
      const nextArmies: Record<string, Army> = {};
      for (const [aid, a] of Object.entries(prev.armies)) {
        nextArmies[aid] = a.isRaised ? { ...a } : a;
      }
      const lightState: GameState = { ...prev, day: prev.day + 1, armies: nextArmies };
      return processDailyWarfare(lightState);
    }
  }

  let state: GameState = structuredClone(prev);
  state.day += 1;

  // 1. Daily Army Marching, Battles & Sieges
  state = processDailyWarfare(state);

  // 2. Check Month Rollover
  if (state.day > 30) {
    state.day = 1;
    state.month += 1;
    if (state.month > 12) {
      state.month = 1;
      state.year += 1;
      if (state.year >= 1453) {
        const player = state.characters[state.playerId];
        const dyn = player ? state.dynasties[player.dynastyId] : null;
        const realmSize = getRealmCounties(state, state.playerId).length;
        state.year = 1453;
        state.month = 1;
        state.day = 1;
        state.isPaused = true;
        state.chronicle.unshift({
          id: uid('chr'),
          year: 1453,
          month: 1,
          text: `On 1 January 1453, the grand medieval chronicle concluded with ${player?.titlePrefix} ${player?.firstName} ruling ${realmSize} provinces.`,
          category: 'dynasty',
        });
        state.gameOver = {
          isVictory: true,
          reason: `On 1 January 1453 AD, your dynasty’s thousand-year chronicle reaches its historic close at the dawn of the Renaissance. ${dyn?.name || 'Your House'} leaves an indelible mark across ${realmSize} provinces.`,
          legacyScore: Math.round(
            (dyn?.splendor || 300) +
              (player?.prestige || 0) +
              realmSize * 85 +
              (1453 - (state.startYear || 452)) * 18
          ),
        };
        return state;
      }
      state = processYearlyAging(state);
    }
    state = processMonthlyEconomyAndCouncil(state);
  }

  return state;
}

function processDailyWarfare(state: GameState): GameState {
  const armies = Object.values(state.armies);

  for (const army of armies) {
    if (army.expiresYear && state.year >= army.expiresYear) {
      delete state.armies[army.id];
      continue;
    }
    if (!army.isRaised) continue;

    // Master of Horse speeds up player army marches
    const hasHorseMaster =
      army.ownerId === state.playerId &&
      Boolean(
        state.courtPositions?.master_of_horse &&
          state.characters[state.courtPositions.master_of_horse]?.isAlive
      );
    const marchStep = hasHorseMaster ? 16 : 12;

    // Marching
    if (army.targetCountyId && army.targetCountyId !== army.countyId) {
      army.marchProgress += marchStep;
      if (army.marchProgress >= 100) {
        army.countyId = army.targetCountyId;
        army.targetCountyId = null;
        army.marchProgress = 0;

        // Check for enemy army in the same county
        const enemyArmy = Object.values(state.armies).find(
          (other) =>
            other.isRaised &&
            other.id !== army.id &&
            other.countyId === army.countyId &&
            areAtWar(state, army.ownerId, other.ownerId)
        );
        if (enemyArmy) {
          resolveFieldBattle(state, army, enemyArmy);
        }
      }
    } else {
      // Check if standing in hostile county for siege
      const county = state.counties[army.countyId];
      const activeWar = findWarBetweenRulerAndCounty(state, army.ownerId, county);
      if (activeWar && county && county.occupiedByRulerId !== army.ownerId) {
        army.siegingCountyId = county.id;
        const metrics = getCountyMetrics(state, county);
        const maaSiege = army.menAtArms.reduce((s, r) => s + (r.size / 25) * r.siegePower, 0);
        const cmdr = army.commanderId ? state.characters[army.commanderId] : null;
        const cmdrStats = cmdr ? getEffectiveStats(state, cmdr.id) : { martial: 8 };
        let siegeMult = cmdr?.traits.includes('siege_engineer') ? 1.45 : 1;
        if (army.ownerId === state.playerId) {
          if (hasInnovation(state, 'trebuchets')) siegeMult += 0.35;
          if (hasInnovation(state, 'bombards')) siegeMult += 0.6;
        }
        const siegeSpeed = ((4 + maaSiege * 0.45 + cmdrStats.martial * 0.25) * siegeMult) / Math.max(1, metrics.fort * 0.65);
        army.siegeProgress = clamp(army.siegeProgress + siegeSpeed, 0, 100);

        if (army.siegeProgress >= 100) {
          army.siegeProgress = 0;
          army.siegingCountyId = null;
          county.occupiedByWarId = activeWar.id;
          county.occupiedByRulerId = army.ownerId;
          county.control = Math.max(25, county.control - 25);

          const isAttacker = activeWar.attackerId === army.ownerId;
          const warGain = county.id === activeWar.targetCountyId ? 45 : 28;
          activeWar.warscore = clamp(activeWar.warscore + (isAttacker ? warGain : -warGain), -100, 100);

          // Chance to capture county holder or courtier
          const holder = state.characters[county.holderId];
          if (holder && holder.isAlive && !holder.imprisonedById && Math.random() < 0.35) {
            holder.imprisonedById = army.ownerId;
            state.chronicle.unshift({
              id: uid('chr'),
              year: state.year,
              month: state.month,
              text: `${holder.titlePrefix} ${holder.firstName} was taken prisoner upon the fall of ${county.name}!`,
              category: 'war',
            });
            if (holder.id === activeWar.defenderId && isAttacker) {
              activeWar.warscore = 100;
            }
          }

          state.chronicle.unshift({
            id: uid('chr'),
            year: state.year,
            month: state.month,
            text: `${army.name} stormed the walls of ${county.name} after a fierce siege.`,
            category: 'war',
          });

          if (army.ownerId === state.playerId) {
            state.pendingEvents.push({
              id: uid('evt'),
              title: `The Fall of ${county.name}`,
              category: 'Siege Victory',
              illustration: 'battle',
              body: `After weeks of bombardment and escalade, the garrison of ${county.name} lowered its banner before ${army.name}. The keep is occupied in your name, shifting the balance of war.`,
              involvedCharacterIds: [army.ownerId, county.holderId],
              options: [
                {
                  id: 'opt_secure',
                  label: 'Post Garrison & Spare the Townsfolk',
                  effectSummary: '+25 Prestige · Preserves County Development',
                  prestigeDelta: 25,
                },
                {
                  id: 'opt_plunder',
                  label: 'Levy War Spoils from the Coffers',
                  effectSummary: '+85 Gold · +8 Dread · -15 Popular Opinion',
                  goldDelta: 85,
                  dreadDelta: 8,
                },
              ],
            });
          }
        }
      } else {
        army.siegingCountyId = null;
        army.siegeProgress = 0;
      }
    }
  }

  return state;
}

function areAtWar(state: GameState, rulerA: string, rulerB: string): boolean {
  const topA = getTopLiegeId(state, rulerA);
  const topB = getTopLiegeId(state, rulerB);
  return Object.values(state.wars).some(
    (w) => (w.attackerId === topA && w.defenderId === topB) || (w.attackerId === topB && w.defenderId === topA)
  );
}

function findWarBetweenRulerAndCounty(state: GameState, armyOwnerId: string, county?: County) {
  if (!county) return null;
  const countyTop = getTopLiegeId(state, county.holderId);
  const armyTop = getTopLiegeId(state, armyOwnerId);
  if (countyTop === armyTop) return null;
  return (
    Object.values(state.wars).find(
      (w) =>
        (w.attackerId === armyTop && w.defenderId === countyTop) ||
        (w.defenderId === armyTop && w.attackerId === countyTop)
    ) || null
  );
}

function computeMaaCounterMult(own: Army['menAtArms'], foe: Army['menAtArms']): number {
  let mult = 1;
  const hasType = (list: Army['menAtArms'], t: MenAtArmsType) => list.some((r) => r.type === t && r.size > 0);
  if (hasType(own, 'crossbowmen') && hasType(foe, 'armored_footmen')) mult += 0.14;
  if (hasType(own, 'armored_footmen') && hasType(foe, 'light_horsemen')) mult += 0.14;
  if (hasType(own, 'light_horsemen') && hasType(foe, 'crossbowmen')) mult += 0.14;
  return mult;
}

function resolveFieldBattle(state: GameState, atkArmy: Army, defArmy: Army) {
  const county = state.counties[atkArmy.countyId];
  const atkOwner = state.characters[atkArmy.ownerId];
  const defOwner = state.characters[defArmy.ownerId];
  const atkCmdChar = atkArmy.commanderId ? state.characters[atkArmy.commanderId] : atkOwner;
  const defCmdChar = defArmy.commanderId ? state.characters[defArmy.commanderId] : defOwner;
  const atkCmd = atkCmdChar ? getEffectiveStats(state, atkCmdChar.id) : { martial: 8, prowess: 8 };
  const defCmd = defCmdChar ? getEffectiveStats(state, defCmdChar.id) : { martial: 8, prowess: 8 };

  const terrainDefBonus = county?.terrain === 'mountains' ? 1.35 : county?.terrain === 'hills' ? 1.2 : county?.terrain === 'forest' ? 1.12 : 1;

  // Knight Prowess + Commander Trait bonuses
  const diffFaith = !state.noFaithSystem && atkOwner && defOwner && atkOwner.faith !== defOwner.faith;
  let atkMult = 1 + atkCmd.martial * 0.035;
  let defMult = 1 + defCmd.martial * 0.035;
  if (diffFaith && atkCmdChar?.traits.includes('holy_warrior')) atkMult += 0.25;
  if (diffFaith && defCmdChar?.traits.includes('holy_warrior')) defMult += 0.25;
  if (atkArmy.ownerId === state.playerId && hasInnovation(state, 'bombards')) atkMult += 0.15;
  if (defArmy.ownerId === state.playerId && hasInnovation(state, 'bombards')) defMult += 0.15;
  atkMult *= computeMaaCounterMult(atkArmy.menAtArms, defArmy.menAtArms);
  defMult *= computeMaaCounterMult(defArmy.menAtArms, atkArmy.menAtArms);

  const atkPower = (atkArmy.levies * 10 + atkArmy.menAtArms.reduce((s, r) => s + r.size * r.damage, 0)) * atkMult;
  const defPower =
    (defArmy.levies * 10 + defArmy.menAtArms.reduce((s, r) => s + r.size * r.damage, 0)) *
    defMult *
    terrainDefBonus;

  const atkWon = atkPower >= defPower * (0.9 + Math.random() * 0.2);
  const atkLossRate = atkWon ? 0.14 : 0.38;
  const defLossRate = atkWon ? 0.38 : 0.14;

  const atkLosses = Math.round(atkArmy.levies * atkLossRate);
  const defLosses = Math.round(defArmy.levies * defLossRate);

  atkArmy.levies = Math.max(80, atkArmy.levies - atkLosses);
  defArmy.levies = Math.max(80, defArmy.levies - defLosses);

  // Knight Prowess Duels: Chance to slay, scar, or capture opposing commanders/knights
  const slainKnights: string[] = [];
  const capturedCharacters: string[] = [];
  const winArmy = atkWon ? atkArmy : defArmy;
  const loseArmy = atkWon ? defArmy : atkArmy;
  const winKnights = getCourtiers(state, winArmy.ownerId)
    .filter((k) => k.isAlive && k.age >= 16 && !k.imprisonedById)
    .sort((a, b) => getEffectiveStats(state, b.id).prowess - getEffectiveStats(state, a.id).prowess);
  const loseKnights = getCourtiers(state, loseArmy.ownerId)
    .filter((k) => k.isAlive && k.age >= 16 && !k.imprisonedById && k.id !== loseArmy.ownerId)
    .sort((a, b) => getEffectiveStats(state, b.id).prowess - getEffectiveStats(state, a.id).prowess);

  if (loseKnights.length > 0 && Math.random() < 0.48) {
    const champion = winKnights[0];
    const victim = loseKnights[Math.floor(Math.random() * Math.min(3, loseKnights.length))];
    const champProwess = champion ? getEffectiveStats(state, champion.id).prowess : 12;
    const victimProwess = getEffectiveStats(state, victim.id).prowess;
    if (champProwess >= victimProwess - 3 && Math.random() < 0.45) {
      slainKnights.push(`${victim.titlePrefix} ${victim.firstName}`);
      killCharacter(state, victim.id, `Slain in Single Combat at ${county?.name || 'the field'}`);
    } else {
      victim.imprisonedById = winArmy.ownerId;
      if (!victim.traits.includes('wounded')) victim.traits.push('wounded');
      capturedCharacters.push(`${victim.titlePrefix} ${victim.firstName}`);
    }
    if (champion && !champion.traits.includes('scarred') && Math.random() < 0.35) {
      champion.traits.push('scarred');
    }
  }

  // Retreat defeated army to neighbor or capital
  const loser = atkWon ? defArmy : atkArmy;
  const loserCap = state.characters[loser.ownerId]?.capitalCountyId;
  if (loserCap && loserCap !== loser.countyId) {
    loser.countyId = loserCap;
  }

  const war = Object.values(state.wars).find(
    (w) =>
      (w.attackerId === atkArmy.ownerId && w.defenderId === defArmy.ownerId) ||
      (w.defenderId === atkArmy.ownerId && w.attackerId === defArmy.ownerId)
  );
  if (war) {
    const winnerId = atkWon ? atkArmy.ownerId : defArmy.ownerId;
    const isWarAttackerWinner = war.attackerId === winnerId;
    war.warscore = clamp(war.warscore + (isWarAttackerWinner ? 24 : -24), -100, 100);
    if (isWarAttackerWinner) war.battlesWonAttacker += 1;
    else war.battlesWonDefender += 1;

    war.recentBattles.unshift({
      year: state.year,
      month: state.month,
      countyName: county?.name || 'Borderlands',
      attackerName: atkArmy.name,
      defenderName: defArmy.name,
      attackerLosses: atkLosses,
      defenderLosses: defLosses,
      winner: atkWon ? 'attacker' : 'defender',
      slainKnights,
      capturedCharacters,
    });
    if (war.recentBattles.length > 20) {
      war.recentBattles = war.recentBattles.slice(0, 20);
    }

    const pId = state.playerId;
    if (atkArmy.ownerId === pId || defArmy.ownerId === pId) {
      const playerWon = winnerId === pId;
      const duelNotes =
        slainKnights.length > 0
          ? ` In the knightly mêlée, ${slainKnights.join(', ')} fell beneath royal steel.`
          : capturedCharacters.length > 0
          ? ` Your horsemen captured ${capturedCharacters.join(', ')} in chainmail!`
          : '';
      state.pendingEvents.push({
        id: uid('evt'),
        title: playerWon ? `Victory at ${county?.name}` : `Setback at ${county?.name}`,
        category: 'Pitched Battle',
        illustration: 'battle',
        body: (playerWon
          ? `Steel rang across ${county?.name || 'the valley'} as your vanguard shattered ${defArmy.name}. ${defLosses} enemy levies fell upon the field while your bannermen held the ridge.`
          : `Despite fierce knightly charges on ${county?.name || 'the field'}, enemy arrows and terrain turned the tide. ${atkLosses} of your men perished as the host withdrew in order.`) + duelNotes,
        involvedCharacterIds: [atkArmy.ownerId, defArmy.ownerId],
        options: [
          {
            id: 'opt_battle_ack',
            label: playerWon ? 'Sound the Horns of Victory' : 'Regroup the Vanguard',
            effectSummary: playerWon ? '+45 Prestige · +15 Warscore' : '-10 Prestige · +5 Stress',
            prestigeDelta: playerWon ? 45 : -10,
            stressDelta: playerWon ? -5 : 5,
          },
        ],
      });
    }
  }
}

function processMonthlyEconomyAndCouncil(state: GameState): GameState {
  const player = state.characters[state.playerId];
  if (!player) return state;

  // Player Economy & Resources
  const summary = getRealmSummary(state, state.playerId);
  player.gold = Math.max(-250, Number((player.gold + summary.netMonthlyGold).toFixed(1)));
  player.prestige = Number((player.prestige + summary.monthlyPrestige).toFixed(1));
  player.piety = Number((player.piety + summary.monthlyPiety).toFixed(1));

  // Cooldowns & Expired Truces
  if (player.feastCooldown > 0) player.feastCooldown -= 1;
  if (player.huntCooldown > 0) player.huntCooldown -= 1;
  if (player.pilgrimageCooldown > 0) player.pilgrimageCooldown -= 1;
  if ((player.royalCourtCooldown || 0) > 0) player.royalCourtCooldown = (player.royalCourtCooldown || 0) - 1;
  if ((player.tournamentCooldown || 0) > 0) player.tournamentCooldown = (player.tournamentCooldown || 0) - 1;
  if ((player.grandTourCooldown || 0) > 0) player.grandTourCooldown = (player.grandTourCooldown || 0) - 1;
  if ((player.raidCooldown || 0) > 0) player.raidCooldown = (player.raidCooldown || 0) - 1;
  if ((state.congressCooldown || 0) > 0) state.congressCooldown = (state.congressCooldown || 0) - 1;

  if (state.truces) {
    for (const [tid, truce] of Object.entries(state.truces)) {
      if (truce.untilYear <= state.year) delete state.truces[tid];
    }
  }
  if (state.alliances) {
    for (const [aid, pact] of Object.entries(state.alliances)) {
      if (pact.expiresYear && pact.expiresYear <= state.year) delete state.alliances[aid];
    }
  }

  // Monthly Trade Market & Route Status Tick
  const activeWarsCnt = Object.keys(state.wars).length;
  state.marketMultipliers = state.marketMultipliers || {};
  for (const commKey of Object.keys(TRADE_COMMODITIES) as TradeCommodityId[]) {
    const prevM = state.marketMultipliers[commKey] ?? 1.0;
    const warBias = (commKey === 'iron' || commKey === 'grain' ? activeWarsCnt * 0.04 : -activeWarsCnt * 0.015);
    const drift = (Math.random() - 0.48) * 0.08 + warBias * 0.25;
    state.marketMultipliers[commKey] = Number(clamp(prevM + drift, 0.72, 1.55).toFixed(2));
  }
  if (state.tradeRoutes) {
    for (const route of Object.values(state.tradeRoutes)) {
      const orig = state.counties[route.originCountyId];
      const dest = state.counties[route.destCountyId];
      const destTop = dest ? getTopLiegeId(state, dest.holderId) : '';
      const embargoed = destTop ? hasEmbargoBetween(state, route.ownerId, destTop) : false;
      const warZone = Boolean(orig?.occupiedByWarId || dest?.occupiedByWarId);
      const plagued = Boolean(state.plague?.countyIds.includes(route.destCountyId));
      route.disrupted = embargoed || (warZone && route.escortLevel !== 'armed_caravan') || (plagued && route.escortLevel !== 'armed_caravan');
      if (!route.disrupted && dest && Math.random() < 0.08) {
        dest.development = Math.min(50, dest.development + 1);
      }
    }
  }

  // Dynasty Renown
  const dyn = state.dynasties[player.dynastyId];
  if (dyn) {
    dyn.renown = Number((dyn.renown + summary.monthlyRenown).toFixed(1));
    dyn.splendor = Number((dyn.splendor + summary.monthlyRenown).toFixed(1));
  }

  // Lifestyle XP
  const pStats = getEffectiveStats(state, player.id);
  const focus = player.lifestyleFocus;
  const xpGain = 18 + Math.floor(pStats.learning * 0.7) + Math.floor(pStats[focus] * 0.6);
  player.lifestyleXp[focus] += xpGain;

  // Replenish unraised levies & Men-at-Arms
  const playerArmy = Object.values(state.armies).find((a) => a.ownerId === state.playerId);
  if (playerArmy) {
    playerArmy.maxLevies = summary.maxLevies;
    if (!playerArmy.isRaised) {
      playerArmy.levies = Math.min(playerArmy.maxLevies, playerArmy.levies + Math.max(40, Math.round(playerArmy.maxLevies * 0.08)));
      for (const r of playerArmy.menAtArms) {
        if (r.size < r.maxSize) r.size = Math.min(r.maxSize, r.size + 10);
      }
    }
  }

  // County Construction & Development
  for (const county of Object.values(state.counties)) {
    if (county.constructing) {
      county.constructing.monthsLeft -= 1;
      if (county.constructing.monthsLeft <= 0) {
        const existing = county.buildings.find((b) => b.type === county.constructing!.type);
        if (existing) existing.level = county.constructing.targetLevel;
        else county.buildings.push({ type: county.constructing.type, level: county.constructing.targetLevel });

        if (county.holderId === state.playerId) {
          state.chronicle.unshift({
            id: uid('chr'),
            year: state.year,
            month: state.month,
            text: `Construction of ${BUILDINGS[county.constructing.type].name} (Tier ${county.constructing.targetLevel}) completed in ${county.name}.`,
            category: 'realm',
          });
        }
        county.constructing = null;
      }
    }
    const m = getCountyMetrics(state, county);
    if (Math.random() < m.devGrowth) {
      county.development = Math.min(50, county.development + 1);
    }
    if (!county.occupiedByWarId && county.control < 100 && Math.random() < 0.35) {
      county.control = Math.min(100, county.control + 2);
    }
  }

  // Sync stress tiers downward when stress recovers
  if (player.stress < 90 && (player.stressTierTriggered || 0) > 0) player.stressTierTriggered = 0;
  else if (player.stress < 190 && (player.stressTierTriggered || 0) > 1) player.stressTierTriggered = 1;
  else if (player.stress < 270 && (player.stressTierTriggered || 0) > 2) player.stressTierTriggered = 2;

  // Court Physician wound recovery & Court Grandeur drift
  const phyId = state.courtPositions?.physician;
  if (phyId && state.characters[phyId]?.isAlive && player.traits.includes('wounded') && Math.random() < 0.28) {
    player.traits = player.traits.filter((t) => t !== 'wounded');
    if (!player.traits.includes('scarred')) player.traits.push('scarred');
    player.health = clamp(player.health + 10, 1, 100);
    state.chronicle.unshift({
      id: uid('chr'),
      year: state.year,
      month: state.month,
      text: `Court Physician ${state.characters[phyId].firstName} healed ${player.firstName}’s battle wounds.`,
      category: 'dynasty',
    });
  }

  const amenities = state.courtAmenitiesLevel || 1;
  const relicCount = Object.values(state.artifacts).filter((a) => a.ownerId === player.id).length;
  const hasChron = Boolean(state.courtPositions?.chronicler && state.characters[state.courtPositions.chronicler]?.isAlive);
  const targetGrandeur = clamp(2 + amenities * 2 + Math.min(2, relicCount) + (hasChron ? 1 : 0), 1, 10);
  const curGrandeur = getCourtGrandeur(state);
  if (curGrandeur < targetGrandeur) state.courtGrandeur = curGrandeur + 1;
  else if (curGrandeur > targetGrandeur) state.courtGrandeur = curGrandeur - 1;

  // Cultural Innovation Progress
  const fascId = getActiveFascinationId(state);
  if (fascId) {
    const capDev = state.counties[player.capitalCountyId || '']?.development || 10;
    const gain = 6 + Math.floor(pStats.learning * 0.6) + Math.floor(capDev * 0.25);
    const nextProg = (state.innovationProgress || 0) + gain;
    if (nextProg >= 100) {
      const unlocked = [...getUnlockedInnovations(state)];
      if (!unlocked.includes(fascId)) unlocked.push(fascId);
      state.unlockedInnovations = unlocked;
      state.innovationProgress = 0;
      const def = INNOVATIONS.find((i) => i.id === fascId);
      const nextDef = INNOVATIONS.find((i) => !unlocked.includes(i.id) && i.minYear <= state.year);
      state.activeFascinationId = nextDef?.id || '';
      if (def) {
        state.chronicle.unshift({
          id: uid('chr'),
          year: state.year,
          month: state.month,
          text: `Cultural Innovation Unlocked: ${def.name} (${def.effectSummary})!`,
          category: 'realm',
        });
      }
    } else {
      state.innovationProgress = nextProg;
    }
  }

  // Council Tasks
  processCouncilTasks(state);

  // Schemes
  processSchemes(state);

  // Pregnancies & Heir Births
  processPregnancies(state);

  // Plagues & Great Holy Wars (Crusades/Jihads)
  processPlagueAndCrusades(state);

  // Factions & AI Realm Logic
  processFactionsAndAI(state);

  // CK2-style Court Event Density: ~1 every 1.6 months (38% -> 68% -> 100% guaranteed)
  if (state.pendingEvents.length > 0) {
    state.monthsSinceEvent = 0;
  } else {
    const gap = (state.monthsSinceEvent ?? 0) + 1;
    const chance = gap >= 3 ? 1 : gap === 2 ? 0.68 : 0.38;
    if (Math.random() < chance) {
      const evt = generateDynamicCourtEvent(state);
      state.pendingEvents.push(evt);
      state.monthsSinceEvent = 0;
      const history = state.recentEventTitles ? [...state.recentEventTitles] : [];
      history.push(evt.title);
      state.recentEventTitles = history.slice(-10);
    } else {
      state.monthsSinceEvent = gap;
    }
  }

  if (state.chronicle.length > 140) {
    state.chronicle = state.chronicle.slice(0, 140);
  }

  return state;
}

function processCouncilTasks(state: GameState) {
  const player = state.characters[state.playerId];
  // Marshal Increase Control
  const mar = state.council.marshal;
  if (mar.councilorId && mar.taskId === 'increase_control' && mar.targetCountyId) {
    const c = state.counties[mar.targetCountyId];
    if (c && c.control < 100) {
      const mStats = getEffectiveStats(state, mar.councilorId);
      c.control = Math.min(100, c.control + 3 + Math.floor(mStats.martial / 4));
    }
  }

  // Steward Increase Development
  const stew = state.council.steward;
  if (stew.councilorId && stew.taskId === 'increase_dev') {
    const target = state.counties[stew.targetCountyId || player.capitalCountyId || 'thracia'];
    if (target) {
      const sStats = getEffectiveStats(state, stew.councilorId);
      stew.progress += 8 + Math.floor(sStats.stewardship / 2);
      if (stew.progress >= 100) {
        stew.progress = 0;
        target.development = Math.min(50, target.development + 1);
      }
    }
  }

  // Spymaster Find Secrets (targeting specific foreign court or scanning rival courts)
  const spy = state.council.spymaster;
  if (spy.councilorId && spy.taskId === 'find_secrets') {
    const spStats = getEffectiveStats(state, spy.councilorId);
    spy.progress += 10 + Math.floor(spStats.intrigue * 0.9);
    if (spy.progress >= 100) {
      spy.progress = 0;
      const targetFocusId = spy.targetCharacterId || null;
      let hiddenSecret = Object.values(state.secrets).find(
        (s) =>
          !s.exposed &&
          !s.knownByIds.includes(state.playerId) &&
          s.ownerId !== state.playerId &&
          (!targetFocusId || s.ownerId === targetFocusId)
      );

      // Dynamically uncover fresh court secrets if none remain
      if (!hiddenSecret) {
        const cand =
          (targetFocusId && state.characters[targetFocusId]?.isAlive ? state.characters[targetFocusId] : null) ||
          Object.values(state.characters).find((c) => c.isAlive && c.id !== state.playerId && c.rank !== 'Baron');
        if (cand) {
          const secId = uid('sec');
          const templates = [
            { type: 'embezzlement' as const, desc: `${cand.titlePrefix} ${cand.firstName} quietly skimmed royal tax silver into private chests.` },
            { type: 'illicit_affair' as const, desc: `${cand.titlePrefix} ${cand.firstName} keeps secret late-night trysts inside the abbey cloister.` },
            { type: 'murder_plot' as const, desc: `${cand.titlePrefix} ${cand.firstName} once paid an apothecary to silence a rival claimant.` },
          ];
          const chosen = templates[Math.floor(Math.random() * templates.length)];
          hiddenSecret = {
            id: secId,
            type: chosen.type,
            ownerId: cand.id,
            description: chosen.desc,
            knownByIds: [],
            exposed: false,
          };
          state.secrets[secId] = hiddenSecret;
        }
      }

      if (hiddenSecret) {
        hiddenSecret.knownByIds.push(state.playerId);
        const target = state.characters[hiddenSecret.ownerId];
        state.pendingEvents.push({
          id: uid('evt'),
          title: `Whispered Secret Uncovered: ${target?.firstName}`,
          category: 'Spymaster Report',
          illustration: 'intrigue',
          body: `Your Spymaster slipped a ciphered letter beneath your chamber door: "${hiddenSecret.description}" This knowledge may be used to blackmail ${target?.titlePrefix} ${target?.firstName} for a Hook—or shatter their standing at court.`,
          involvedCharacterIds: [spy.councilorId, hiddenSecret.ownerId],
          options: [
            {
              id: 'opt_keep_quiet',
              label: 'File It Silently for Blackmail',
              effectSummary: '+20 Intrigue XP · Secret Available in Intrigue Panel',
            },
          ],
        });
      }
    }
  }

  // Chaplain Fabricate Claim or Convert Faith
  const chap = state.council.chaplain;
  if (chap.councilorId && chap.taskId === 'fabricate_claim' && chap.targetCountyId) {
    const targetCounty = state.counties[chap.targetCountyId];
    if (targetCounty && !player.claims.includes(targetCounty.id)) {
      const chStats = getEffectiveStats(state, chap.councilorId);
      chap.progress += 9 + Math.floor(chStats.learning * 0.85);
      if (chap.progress >= 100) {
        chap.progress = 0;
        player.claims.push(targetCounty.id);
        state.chronicle.unshift({
          id: uid('chr'),
          year: state.year,
          month: state.month,
          text: `Ancient charters forged by ${state.characters[chap.councilorId]?.firstName} granted a righteous claim on ${targetCounty.name}.`,
          category: 'intrigue',
        });
        state.pendingEvents.push({
          id: uid('evt'),
          title: `Charter of Claim: ${targetCounty.name}`,
          category: 'Chancery & Faith',
          illustration: 'throne',
          body: `${state.characters[chap.councilorId]?.titlePrefix} ${state.characters[chap.councilorId]?.firstName} unrolls an ink-stained parchment sealed with antique wax, asserting your ancestral title over ${targetCounty.name}. You may now press this claim by sword.`,
          involvedCharacterIds: [chap.councilorId, targetCounty.holderId],
          options: [
            {
              id: 'opt_claim_press',
              label: 'Press the Parchment Claim (-55 Gold)',
              effectSummary: 'Grants Permanent Claim on ' + targetCounty.name,
              goldDelta: -55,
              prestigeDelta: 25,
            },
          ],
        });
      }
    }
  } else if (!state.noFaithSystem && chap.councilorId && chap.taskId === 'convert_faith' && chap.targetCountyId) {
    const targetCounty = state.counties[chap.targetCountyId];
    if (targetCounty && targetCounty.faith !== player.faith) {
      const chStats = getEffectiveStats(state, chap.councilorId);
      chap.progress += 10 + Math.floor(chStats.learning * 0.8);
      if (chap.progress >= 100) {
        chap.progress = 0;
        targetCounty.faith = player.faith;
        state.chronicle.unshift({
          id: uid('chr'),
          year: state.year,
          month: state.month,
          text: `The parishes of ${targetCounty.name} embraced ${player.faith}.`,
          category: 'realm',
        });
      }
    }
  }
}

function processSchemes(state: GameState) {
  for (const scheme of Object.values(state.schemes)) {
    const owner = state.characters[scheme.ownerId];
    const target = state.characters[scheme.targetId];
    if (!owner || !target || !target.isAlive) {
      delete state.schemes[scheme.id];
      continue;
    }

    const ownerStats = getEffectiveStats(state, owner.id);
    const speed = scheme.isHostile ? 11 + Math.floor(ownerStats.intrigue * 0.9) : 16 + Math.floor(ownerStats.diplomacy * 0.85);
    scheme.progress += speed;

    if (scheme.progress >= 100) {
      const succeeded = Math.random() * 100 < scheme.successChance;
      delete state.schemes[scheme.id];

      if (scheme.type === 'sway') {
        target.opinionOverrides[owner.id] = clamp((target.opinionOverrides[owner.id] || 0) + (succeeded ? 20 : -5), -100, 100);
        if (owner.id === state.playerId) {
          state.chronicle.unshift({
            id: uid('chr'),
            year: state.year,
            month: state.month,
            text: succeeded
              ? `Diplomatic gifts and warm letters won favor with ${target.titlePrefix} ${target.firstName}.`
              : `Your overtures to ${target.firstName} fell flat.`,
            category: 'diplomacy',
          });
        }
      } else if (scheme.type === 'befriend') {
        if (succeeded) {
          if (!owner.friendIds.includes(target.id)) owner.friendIds.push(target.id);
          if (!target.friendIds.includes(owner.id)) target.friendIds.push(owner.id);
          owner.stress = Math.max(0, owner.stress - 20);
          if (owner.id === state.playerId) {
            state.chronicle.unshift({
              id: uid('chr'),
              year: state.year,
              month: state.month,
              text: `${owner.firstName} and ${target.titlePrefix} ${target.firstName} swore a bond of close friendship.`,
              category: 'diplomacy',
            });
          }
        }
      } else if (scheme.type === 'seduce') {
        if (succeeded) {
          owner.loverIds = owner.loverIds || [];
          target.loverIds = target.loverIds || [];
          if (!owner.loverIds.includes(target.id)) owner.loverIds.push(target.id);
          if (!target.loverIds.includes(owner.id)) target.loverIds.push(owner.id);
          target.opinionOverrides[owner.id] = clamp((target.opinionOverrides[owner.id] || 0) + 40, -100, 100);
          owner.stress = Math.max(0, owner.stress - 25);
          if (Math.random() < 0.35) {
            const secId = uid('sec');
            state.secrets[secId] = {
              id: secId,
              type: 'illicit_affair',
              ownerId: owner.id,
              description: `Whispers of a secret romance between ${owner.firstName} and ${target.firstName}.`,
              knownByIds: [target.id],
              exposed: false,
            };
          }
          if (owner.id === state.playerId) {
            state.chronicle.unshift({
              id: uid('chr'),
              year: state.year,
              month: state.month,
              text: `Beneath moonlit cloisters, ${target.titlePrefix} ${target.firstName} became your devoted lover.`,
              category: 'intrigue',
            });
          }
        }
      } else if (scheme.type === 'fabricate_hook') {
        if (succeeded) {
          const hkId = uid('hook');
          state.hooks[hkId] = {
            id: hkId,
            ownerId: owner.id,
            targetId: target.id,
            strength: 'weak',
            reason: `Fabricated debt ledger against ${target.firstName}`,
          };
        }
      } else if (scheme.type === 'murder') {
        if (succeeded) {
          killCharacter(state, target.id, 'Suspicious Circumstance');
          if (owner.id === state.playerId) {
            state.pendingEvents.push({
              id: uid('evt'),
              title: `A Quiet Funeral for ${target.firstName}`,
              category: 'Hostile Scheme',
              illustration: 'intrigue',
              body: `A poisoned chalice at dusk achieved what armies could not. ${target.titlePrefix} ${target.firstName} breathed their last before dawn, leaving whispers in the cloisters—and an altered realm.`,
              involvedCharacterIds: [owner.id, target.id],
              options: [
                {
                  id: 'opt_murder_done',
                  label: 'Send Official Condolences',
                  effectSummary: '+20 Dread · +25 Intrigue XP',
                  dreadDelta: 15,
                  stressDelta: owner.traits.includes('just') ? 25 : -10,
                },
              ],
            });
          }
        } else if (owner.id === state.playerId) {
          target.opinionOverrides[owner.id] = clamp((target.opinionOverrides[owner.id] || 0) - 45, -100, 100);
          state.pendingEvents.push({
            id: uid('evt'),
            title: `Assassination Foiled!`,
            category: 'Scheme Compromised',
            illustration: 'intrigue',
            body: `Your hired cutthroat slipped on the wet cobbles outside ${target.firstName}’s solar and confessed beneath iron tongs. Your name is whispered in fury across the court!`,
            involvedCharacterIds: [target.id],
            options: [
              {
                id: 'opt_deny_all',
                label: 'Denounce the Rogue as a Madman',
                effectSummary: '-35 Prestige · -45 Opinion with ' + target.firstName,
                prestigeDelta: -35,
                stressDelta: 15,
              },
            ],
          });
        }
      }
    }
  }
}

function processPregnancies(state: GameState) {
  const player = state.characters[state.playerId];
  if (player && player.spouseId && state.characters[player.spouseId]?.isAlive) {
    const wife = player.gender === 'female' ? player : state.characters[player.spouseId];
    const husband = player.gender === 'male' ? player : state.characters[player.spouseId];
    if (wife && husband && !wife.isPregnant && wife.age < 42 && player.childIds.length < 5 && Math.random() < 0.05) {
      wife.isPregnant = true;
      wife.pregnantFatherId = husband.id;
      wife.pregnancyMonths = 0;
    }
  }

  for (const c of Object.values(state.characters)) {
    if (!c.isAlive || !c.isPregnant) continue;
    c.pregnancyMonths = (c.pregnancyMonths || 0) + 1;
    if (c.pregnancyMonths >= 9) {
      c.isPregnant = false;
      const fatherId = c.pregnantFatherId;
      c.pregnantFatherId = null;
      c.pregnancyMonths = 0;

      const father = fatherId ? state.characters[fatherId] : null;
      const isBoy = Math.random() < 0.52;
      const boyNames = ['Theodosius', 'Valentinian', 'Constantius', 'Theodoric', 'Ardashir', 'Kavadh', 'Cormac'];
      const girlNames = ['Honoria', 'Justina', 'Eudocia', 'Amalasuntha', 'Purandokht', 'Brigid', 'Serena'];
      const name = isBoy
        ? boyNames[Math.floor(Math.random() * boyNames.length)]
        : girlNames[Math.floor(Math.random() * girlNames.length)];

      const childId = uid('char');
      const dynId = father ? father.dynastyId : c.dynastyId;
      const inheritGenius =
        (c.traits.includes('genius') || father?.traits.includes('genius')) && Math.random() < 0.35;
      const inheritHerc =
        (c.traits.includes('herculean') || father?.traits.includes('herculean')) && Math.random() < 0.3;

      const childTraits: TraitId[] = [];
      if (inheritGenius) childTraits.push('genius');
      if (inheritHerc) childTraits.push('herculean');

      const child: Character = {
        id: childId,
        firstName: name,
        titlePrefix: isBoy ? 'Prince' : 'Lady',
        dynastyId: dynId,
        gender: isBoy ? 'male' : 'female',
        age: 0,
        health: 95,
        isAlive: true,
        rank: 'Baron',
        primaryTitle: `Scion of ${state.dynasties[dynId]?.name || 'the Realm'}`,
        liegeId: father?.id || c.liegeId,
        capitalCountyId: father?.capitalCountyId || c.capitalCountyId,
        culture: c.culture,
        faith: c.faith,
        traits: childTraits,
        baseStats: { diplomacy: 3, martial: 3, stewardship: 3, intrigue: 3, learning: 3, prowess: 2 },
        gold: 0,
        prestige: 20,
        piety: 10,
        dread: 0,
        stress: 0,
        spouseId: null,
        fatherId: father?.id || null,
        motherId: c.id,
        childIds: [],
        rivalIds: [],
        friendIds: [],
        opinionOverrides: {},
        appearance: {
          skinTone: c.appearance.skinTone,
          hairColor: Math.random() < 0.5 ? c.appearance.hairColor : father?.appearance.hairColor || c.appearance.hairColor,
          hairStyle: isBoy ? 'short' : 'wavy',
          beardStyle: 'none',
          outfitColor: c.appearance.outfitColor,
          accentTrim: c.appearance.accentTrim,
        },
        imprisonedById: null,
        claims: [],
        lifestyleFocus: isBoy ? 'martial' : 'diplomacy',
        lifestyleXp: { diplomacy: 0, martial: 0, stewardship: 0, intrigue: 0, learning: 0 },
        unlockedPerks: [],
        feastCooldown: 0,
        huntCooldown: 0,
        pilgrimageCooldown: 0,
      };

      state.characters[childId] = child;
      c.childIds.push(childId);
      if (father) father.childIds.push(childId);

      if (c.id === state.playerId || father?.id === state.playerId) {
        state.chronicle.unshift({
          id: uid('chr'),
          year: state.year,
          month: state.month,
          text: `A ${isBoy ? 'son' : 'daughter'}, ${name}, was born to ${state.dynasties[dynId]?.name}!`,
          category: 'dynasty',
        });

        // Uses the user's attached illuminated medieval manuscript artwork for Birth of an Heir!
        state.pendingEvents.push({
          id: uid('evt'),
          title: `A Royal Heir is Born: ${name}`,
          category: 'Dynasty Cradle',
          illustration: 'birth',
          body: `Minstrels sound the long brass horns beneath the gilded arches! A healthy ${isBoy ? 'son' : 'daughter'} named ${name} has entered the world, carrying the blood of ${state.dynasties[dynId]?.name}${inheritGenius ? ' and a spark of rare genius' : ''}.`,
          involvedCharacterIds: [state.playerId, childId],
          options: [
            {
              id: 'opt_celebrate_heir',
              label: 'Proclaim a Realm-Wide Joyous Feast',
              effectSummary: '+60 Prestige · +30 Dynasty Renown · Relieves 20 Stress',
              prestigeDelta: 60,
              stressDelta: -20,
            },
            {
              id: 'opt_bless_heir',
              label: 'Dedicate the Child at the High Altar',
              effectSummary: '+50 Piety · +20 Prestige',
              pietyDelta: 50,
              prestigeDelta: 20,
            },
          ],
        });
      }
    }
  }
}

function processYearlyAging(state: GameState): GameState {
  for (const c of Object.values(state.characters)) {
    if (!c.isAlive) continue;
    c.age += 1;

    // Childhood maturation at 16 (Guardian & Education Focus aware)
    if (c.age === 16) {
      const focus = c.educationFocus || 'martial';
      const guardian = c.guardianId && state.characters[c.guardianId]?.isAlive ? state.characters[c.guardianId] : null;
      const gStat = guardian ? guardian.baseStats[focus] : 10;
      const bonus = gStat >= 15 ? 3 : gStat >= 11 ? 2 : 1;

      c.baseStats.diplomacy += focus === 'diplomacy' ? 5 + bonus : 3;
      c.baseStats.martial += focus === 'martial' ? 5 + bonus : 3;
      c.baseStats.stewardship += focus === 'stewardship' ? 5 + bonus : 3;
      c.baseStats.intrigue += focus === 'intrigue' ? 5 + bonus : 3;
      c.baseStats.learning += focus === 'learning' ? 5 + bonus : 3;
      c.baseStats.prowess += focus === 'martial' ? 6 + bonus : 4;

      const eduByFocus: Record<LifestyleBranch, TraitId> = {
        diplomacy: 'grey_eminence',
        martial: 'brilliant_strategist',
        stewardship: 'midas_touched',
        intrigue: 'elusive_shadow',
        learning: 'mastermind_theologian',
      };
      const eduPool: TraitId[] = ['brilliant_strategist', 'grey_eminence', 'midas_touched', 'elusive_shadow', 'mastermind_theologian'];
      if (!c.traits.some((t) => eduPool.includes(t))) {
        c.traits.push(c.educationFocus ? eduByFocus[c.educationFocus] : eduPool[Math.floor(Math.random() * eduPool.length)]);
      }
      if (guardian) {
        const virtue = guardian.traits.find((t) => ['brave', 'just', 'diligent', 'zealous', 'calm'].includes(t));
        if (virtue && !c.traits.includes(virtue) && Math.random() < 0.65) c.traits.push(virtue);
      }
    }

    // Aging health decline after 50
    if (c.age >= 50) {
      const decline = c.unlockedPerks.includes('iron_constitution') ? 2 : 4;
      c.health = Math.max(0, c.health - decline - (c.age > 65 ? 3 : 0));
      if (c.health <= 0 || (c.age > 68 && Math.random() < 0.25)) {
        killCharacter(state, c.id, 'Old Age & Natural Infirmity');
      }
    }
  }
  return state;
}

export function killCharacter(state: GameState, charId: string, reason: string) {
  const c = state.characters[charId];
  if (!c || !c.isAlive) return;

  c.isAlive = false;
  c.deathReason = reason;
  c.deathYear = state.year;

  const breakdown = getSuccessionBreakdown(state, charId);
  const heir = breakdown[0]?.heir || getSuccessionHeir(state, charId);

  // Clear court positions held by deceased
  if (state.courtPositions) {
    for (const [pos, holder] of Object.entries(state.courtPositions)) {
      if (holder === charId) delete state.courtPositions[pos as CourtPositionId];
    }
  }

  // Transfer Counties & Landed Titles across Partition Breakdown
  ensureTitlesRegistry(state);
  const ownedCounties = getDirectCounties(state, charId);
  if (heir && ownedCounties.length > 0) {
    if (breakdown.length > 1) {
      for (const share of breakdown) {
        for (const cnt of share.counties) {
          cnt.holderId = share.heir.id;
          assignTitleHolder(state, cnt.id, share.heir.id);
        }
        if (share.heir.id !== heir.id && share.counties.length > 0) {
          share.heir.liegeId = heir.id;
          if (share.heir.rank === 'Baron') {
            share.heir.rank = 'Count';
            share.heir.titlePrefix = getLocalizedRankTitle('Count', share.heir.faith, share.heir.gender, share.heir.isHeadOfFaith);
            share.heir.primaryTitle = localizeTitleName(`County of ${share.counties[0].name}`, share.heir.faith);
            share.heir.capitalCountyId = share.counties[0].id;
          }
          if (c.capitalCountyId && !share.heir.claims.includes(c.capitalCountyId)) {
            share.heir.claims.push(c.capitalCountyId);
          }
        }
      }
    } else {
      for (const cnt of ownedCounties) {
        cnt.holderId = heir.id;
        assignTitleHolder(state, cnt.id, heir.id);
      }
    }

    // Transfer all remaining duchy/kingdom/empire landed titles held by the deceased to primary heir
    if (state.titles) {
      for (const t of Object.values(state.titles)) {
        if (t.holderId === charId && t.tier !== 'county') {
          assignTitleHolder(state, t.id, heir.id);
        }
      }
    }

    // Transfer Vassals & Artifacts & Gold
    for (const v of Object.values(state.characters)) {
      if (v.isAlive && v.liegeId === charId && v.id !== heir.id) {
        v.liegeId = heir.id;
      }
    }
    for (const art of Object.values(state.artifacts)) {
      if (art.ownerId === charId) art.ownerId = heir.id;
    }
    heir.gold += Math.round(c.gold * 0.9);
    heir.rank = c.rank;
    if (c.isHeadOfFaith) heir.isHeadOfFaith = true;
    const heirIsCaliph = isMuslimCaliph(heir.faith, heir.isHeadOfFaith, c.primaryTitle);
    heir.primaryTitle = localizeTitleName(c.primaryTitle, heir.faith, heirIsCaliph);
    heir.liegeId = c.liegeId;
    heir.titlePrefix = getLocalizedRankTitle(c.rank, heir.faith, heir.gender, heirIsCaliph);
  } else if (heir && state.titles) {
    // Still transfer any non-county landed titles held by deceased
    for (const t of Object.values(state.titles)) {
      if (t.holderId === charId) {
        assignTitleHolder(state, t.id, heir.id);
      }
    }
  }

  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${c.titlePrefix} ${c.firstName} died of ${reason} at age ${c.age}.${heir ? ` ${heir.firstName} inherited ${c.primaryTitle}.` : ''}`,
    category: 'dynasty',
  });

  if (charId === state.playerId) {
    if (heir && heir.dynastyId === c.dynastyId) {
      state.playerId = heir.id;
      state.designatedHeirId = null;
      // Rebuild player's royal army ownership
      for (const army of Object.values(state.armies)) {
        if (army.ownerId === charId) {
          army.ownerId = heir.id;
          if (!army.isMercenary && !army.isHolyOrder) {
            army.name = `${heir.firstName}'s Royal Host`;
          }
          army.commanderId = heir.id;
        }
      }
      state.pendingEvents.push({
        id: uid('evt'),
        title: `The King is Dead — Long Live ${heir.firstName}!`,
        category: 'Royal Succession',
        illustration: 'throne',
        body: `${c.titlePrefix} ${c.firstName} has passed into history (${reason}) at age ${c.age}. Now the crown rests upon ${heir.firstName}, who must secure the loyalty of the realm's vassals and uphold the legacy of ${state.dynasties[heir.dynastyId]?.name}.`,
        involvedCharacterIds: [heir.id],
        options: [
          {
            id: 'opt_coronation',
            label: 'Take the Coronation Oath',
            effectSummary: '+50 Prestige · +40 Piety · Begins New Reign',
            prestigeDelta: 50,
            pietyDelta: 40,
          },
        ],
      });
    } else {
      const dyn = state.dynasties[c.dynastyId];
      state.gameOver = {
        reason: `${c.titlePrefix} ${c.firstName} perished without a dynastic heir to inherit ${c.primaryTitle}.`,
        legacyScore: Math.round((dyn?.splendor || 200) + c.prestige + Math.max(0, state.year - (state.startYear || 452)) * 25),
      };
    }
  }
}

function processPlagueAndCrusades(state: GameState) {
  const player = state.characters[state.playerId];
  if (!player) return;

  // 1. Plague progression or outbreak
  if (state.plague) {
    state.plague.monthsRemaining -= 1;
    // Spread to 1 neighboring province
    if (state.plague.countyIds.length < 18 && Math.random() < 0.65) {
      const src = state.counties[state.plague.countyIds[Math.floor(Math.random() * state.plague.countyIds.length)]];
      const nextCand = src?.neighbors.find((nid) => !state.plague!.countyIds.includes(nid));
      if (nextCand) state.plague.countyIds.push(nextCand);
    }

    const cap = player.capitalCountyId;
    const isSecluded = (state.secludedUntilYear || 0) >= state.year;
    const hasPhysician = Boolean(state.courtPositions?.physician && state.characters[state.courtPositions.physician]?.isAlive);
    if (cap && state.plague.countyIds.includes(cap) && !isSecluded && Math.random() < (hasPhysician ? 0.12 : 0.28)) {
      const hit = hasPhysician ? 3 : 8;
      player.health = Math.max(5, player.health - hit);
    }

    if (state.plague.monthsRemaining <= 0) {
      state.chronicle.unshift({
        id: uid('chr'),
        year: state.year,
        month: state.month,
        text: `${state.plague.name} has finally abated across the provinces.`,
        category: 'realm',
      });
      state.plague = null;
    }
  } else if (
    (state.year === 541 && state.month === 6) ||
    (state.year === 1347 && state.month === 10) ||
    Math.random() < 0.012
  ) {
    const hubs = ['thracia', 'alexandria', 'venice', 'palermo', 'baghdad', 'rome'];
    const validHub = hubs.find((h) => state.counties[h]) || Object.keys(state.counties)[0];
    const plagueNames = ['Red Marsh Fever', 'Great Levant Pestilence', 'Sweating Sickness', 'Pale Death'];
    const pName =
      state.year >= 540 && state.year <= 545
        ? 'Plague of Justinian'
        : state.year >= 1346 && state.year <= 1352
        ? 'The Black Death'
        : plagueNames[Math.floor(Math.random() * plagueNames.length)];
    state.plague = {
      id: uid('plg'),
      name: pName,
      countyIds: [validHub],
      monthsRemaining: 10,
      severity: state.year >= 1346 && state.year <= 1352 ? 'catastrophic' : 'major',
    };
    state.chronicle.unshift({
      id: uid('chr'),
      year: state.year,
      month: state.month,
      text: `Outbreak! ${pName} struck ${state.counties[validHub]?.name} along sea trade lanes.`,
      category: 'realm',
    });
  }

  // 2. Great Holy Wars (Crusades / Jihads) after 1095 AD (disabled in noFaithSystem campaigns)
  if (state.noFaithSystem) {
    state.greatHolyWar = null;
  } else if (state.greatHolyWar) {
    const ghw = state.greatHolyWar;
    if (!ghw.active) {
      ghw.preparationMonths -= 1;
      if (ghw.preparationMonths <= 0) ghw.active = true;
    } else {
      const playerPledged = ghw.pledgedIds.includes(player.id);
      const swing = (playerPledged ? 14 : 6) + Math.floor(Math.random() * 14) - 6;
      ghw.warscore = clamp(ghw.warscore + swing, -100, 100);
      if (ghw.warscore >= 100 || ghw.warscore <= -100) {
        const won = ghw.warscore >= 100;
        const tgtCounty = state.counties[ghw.targetCountyId];
        if (won && playerPledged) {
          player.gold += 220;
          player.prestige += 150;
          const dyn = state.dynasties[player.dynastyId];
          if (dyn) dyn.renown += 100;
          const artId = uid('art');
          state.artifacts[artId] = {
            id: artId,
            name: `Banner of the ${ghw.name}`,
            slot: 'banner',
            rarity: 'illustrious',
            description: `Sacred war banner carried during the ${ghw.name} for ${tgtCounty?.name || 'the Holy Land'}.`,
            ownerId: player.id,
            modifiers: { martial: 3, prowess: 3 },
            monthlyPrestige: 0.7,
            vassalOpinion: 8,
          };
          if (state.pendingEvents.length === 0) {
            state.pendingEvents.push({
              id: uid('evt'),
              title: `Triumph in the ${ghw.name}!`,
              category: 'Great Holy War',
              illustration: 'battle',
              body: `Sacred bells ring from Rome to Jerusalem! Your pledged knights helped triumph in the ${ghw.name} for ${tgtCounty?.name}. Spoils, renown, and an Illustrious Relic Banner are bestowed upon your house.`,
              involvedCharacterIds: [player.id],
              options: [
                {
                  id: 'opt_ghw_glory',
                  label: 'Receive the Crusade Spoils (+220g)',
                  effectSummary: 'Illustrious Banner Awarded · +150 Prestige · +100 Renown',
                },
              ],
            });
          }
        }
        state.chronicle.unshift({
          id: uid('chr'),
          year: state.year,
          month: state.month,
          text: won ? `${ghw.name} ended in decisive faithful triumph for ${tgtCounty?.name}!` : `${ghw.name} was repulsed by defenders of ${tgtCounty?.name}.`,
          category: 'war',
        });
        state.greatHolyWar = null;
      }
    }
  } else if (state.year >= 1095 && Math.random() < 0.015) {
    const jer = state.counties.jerusalem || state.counties.toledo || Object.values(state.counties)[0];
    if (jer) {
      const defTop = state.characters[getTopLiegeId(state, jer.holderId)];
      const isIslamic = defTop?.faith.includes('Islam');
      const ghwName = isIslamic ? 'First Sacred Crusade' : 'Grand Holy Jihad';
      const callingFaith = isIslamic ? 'Catholic' : 'Sunni Islam';
      state.greatHolyWar = {
        id: uid('ghw'),
        name: ghwName,
        callingFaith,
        defendingFaith: defTop?.faith || 'Local Faith',
        targetCountyId: jer.id,
        preparationMonths: 4,
        active: false,
        pledgedIds: [],
        warscore: 0,
      };
      state.chronicle.unshift({
        id: uid('chr'),
        year: state.year,
        month: state.month,
        text: `A ${ghwName} has been proclaimed for ${jer.name}! Open the Military tab to pledge banners.`,
        category: 'war',
      });
    }
  }
}

function processFactionsAndAI(state: GameState) {
  const player = state.characters[state.playerId];
  if (!player) return;

  const vassals = getAllVassals(state, state.playerId);
  const summary = getRealmSummary(state, state.playerId);

  // Ensure all 3 CK3 Faction types exist (Liberty, Independence, Claimant)
  if (!state.factions.fac_independence) {
    state.factions.fac_independence = {
      id: 'fac_independence',
      name: 'Independence League',
      type: 'independence',
      leaderId: vassals[0]?.id || '',
      memberIds: [],
      discontent: 0,
      targetId: state.playerId,
    };
  }
  const dynClaimant = Object.values(state.characters).find(
    (c) => c.isAlive && c.id !== player.id && c.dynastyId === player.dynastyId && c.age >= 16
  );
  if (!state.factions.fac_claimant) {
    state.factions.fac_claimant = {
      id: 'fac_claimant',
      name: dynClaimant ? `Claimant Faction for ${dynClaimant.firstName}` : 'Claimant Faction',
      type: 'claimant',
      leaderId: vassals[0]?.id || '',
      memberIds: [],
      discontent: 0,
      targetId: state.playerId,
      claimantId: dynClaimant?.id,
    };
  } else if (dynClaimant) {
    state.factions.fac_claimant.claimantId = dynClaimant.id;
    state.factions.fac_claimant.name = `Claimant Faction for ${dynClaimant.firstName}`;
  }

  // Precompute vassal opinions once per month instead of repeating per faction
  const vassalOpinions = new Map<string, number>();
  for (const v of vassals) {
    vassalOpinions.set(v.id, getOpinion(state, v.id, state.playerId).total);
  }

  // Update memberships across Liberty, Independence, Claimant
  const libertyFac = state.factions.fac_liberty;
  if (libertyFac && libertyFac.targetId === state.playerId) {
    libertyFac.memberIds = vassals.filter((v) => (vassalOpinions.get(v.id) ?? 0) < -5).map((v) => v.id);
    if (libertyFac.memberIds.length > 0) libertyFac.leaderId = libertyFac.memberIds[0];
  }

  const indepFac = state.factions.fac_independence;
  if (indepFac) {
    indepFac.targetId = state.playerId;
    indepFac.memberIds = vassals
      .filter(
        (v) =>
          (vassalOpinions.get(v.id) ?? 0) < 5 &&
          (v.culture !== player.culture || v.faith !== player.faith)
      )
      .map((v) => v.id);
    if (indepFac.memberIds.length > 0) indepFac.leaderId = indepFac.memberIds[0];
  }

  const claimFac = state.factions.fac_claimant;
  if (claimFac) {
    claimFac.targetId = state.playerId;
    claimFac.memberIds = dynClaimant
      ? vassals.filter((v) => (vassalOpinions.get(v.id) ?? 0) < -12).map((v) => v.id)
      : [];
    if (claimFac.memberIds.length > 0) claimFac.leaderId = claimFac.memberIds[0];
  }

  // Advance Discontent & Trigger Ultimatums
  const allPlayerFactions: Faction[] = [libertyFac, indepFac, claimFac].filter((f): f is Faction => Boolean(f));
  for (const fac of allPlayerFactions) {
    if (fac.memberIds.length > 0 && summary.factionPowerRatio >= 65) {
      fac.discontent = clamp(fac.discontent + 9, 0, 100);
    } else {
      fac.discontent = clamp(fac.discontent - 6, 0, 100);
    }

    if (fac.discontent >= 100 && fac.memberIds.length > 0 && state.pendingEvents.length === 0) {
      fac.discontent = 40;
      const leader = state.characters[fac.memberIds[0]];
      const isIndep = fac.type === 'independence';
      const isClaim = fac.type === 'claimant';
      state.pendingEvents.push({
        id: uid('evt'),
        title: `Faction Ultimatum: ${fac.name}`,
        category: 'Vassal Crisis',
        illustration: 'throne',
        body: isIndep
          ? `${leader?.titlePrefix} ${leader?.firstName} and provincial magnates demand solemn sovereign independence from your crown—or civil war!`
          : isClaim
          ? `${leader?.titlePrefix} ${leader?.firstName} marches beneath the banner of ${dynClaimant?.firstName || 'a rival claimant'}, demanding you step down in favor of their champion!`
          : `${leader?.titlePrefix} ${leader?.firstName} and the banded lords of the ${fac.name} demand you curb Crown Authority immediately—or face open civil rebellion across the marches!`,
        involvedCharacterIds: [state.playerId, ...(leader ? [leader.id] : [])],
        options: [
          {
            id: 'opt_concede',
            label: isIndep ? 'Grant Them Freedom Without Bloodshed' : 'Yield to the Charter Demands',
            effectSummary: isIndep
              ? 'Rebels Leave Realm Peacefully · -80 Prestige'
              : 'Lowers Crown Authority by 1 · Avoids Civil War · -60 Prestige',
            prestigeDelta: isIndep ? -80 : -60,
            customAction: isIndep ? 'abdicate_to_heir' : 'faction_concede',
          },
          {
            id: 'opt_defy',
            label: 'Defy the Traitors — To Arms!',
            effectSummary: 'Starts Civil War Against Faction Leader · +35 Prestige',
            prestigeDelta: 35,
            customAction: 'faction_defy',
          },
        ],
      });
    }
  }

  // Escalating 3-Tier Stress Mental Breaks (0-300)
  const triggeredTier = player.stressTierTriggered || 0;
  if (player.stress >= 285 && triggeredTier < 3 && state.pendingEvents.length === 0) {
    player.stressTierTriggered = 3;
    state.pendingEvents.push({
      id: uid('evt'),
      title: 'Tier 3 Stress Collapse: Breaking Point',
      category: 'Stress Crisis',
      illustration: 'intrigue',
      body: 'Years of crushing grief and betrayal leave your heart pounding erratically upon the throne. Physicians warn that without retreat, this crown may claim your life.',
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_tier3_endure',
          label: 'Cling to the Scepter Regardless',
          effectSummary: '-75 Stress · -22 Health · +20 Dread',
          stressDelta: -75,
          healthDelta: -22,
          dreadDelta: 20,
        },
        {
          id: 'opt_tier3_abdicate',
          label: 'Abdicate Crown to Your Primary Heir',
          effectSummary: 'Passes Rule Peacefully to Your Heir',
          customAction: 'abdicate_to_heir',
        },
      ],
    });
  } else if (player.stress >= 200 && triggeredTier < 2 && state.pendingEvents.length === 0) {
    player.stressTierTriggered = 2;
    state.pendingEvents.push({
      id: uid('evt'),
      title: 'Tier 2 Mental Break: Shadow Over the Court',
      category: 'Stress Crisis',
      illustration: 'intrigue',
      body: 'Furious outbursts in the council hall alienate courtiers as sleep evades you. How will you weather this torment?',
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_tier2_lashing',
          label: 'Retreat Into Solitary Vigil',
          effectSummary: '-50 Stress · -10 Health · -30 Prestige',
          stressDelta: -50,
          healthDelta: -10,
          prestigeDelta: -30,
        },
        {
          id: 'opt_tier2_lavish',
          label: 'Squander Coin on Endless Banquets',
          effectSummary: '-60 Stress · -85 Gold',
          stressDelta: -60,
          goldDelta: -85,
        },
      ],
    });
  } else if (player.stress >= 100 && triggeredTier < 1 && state.pendingEvents.length === 0) {
    player.stressTierTriggered = 1;
    state.pendingEvents.push({
      id: uid('evt'),
      title: 'Tier 1 Mental Break: Coping With the Crown',
      category: 'Stress Crisis',
      illustration: 'intrigue',
      body: 'Sleepless nights and endless parchment petitions have pushed your spirit to the brink. Which coping discipline will you adopt permanently?',
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_cope_journaler',
          label: 'Confide Thoughts to a Private Journal',
          effectSummary: 'Gain Journaler Trait (+2 Learning) · -35 Stress',
          addTrait: 'journaler',
          stressDelta: -35,
        },
        {
          id: 'opt_cope_athletic',
          label: 'Exhaust Anxiety in Tilt-Yard Drills',
          effectSummary: 'Gain Athletic Trait (+4 Prowess) · -35 Stress',
          addTrait: 'athletic',
          stressDelta: -35,
        },
        {
          id: 'opt_cope_flagellant',
          label: 'Seek Harsh Penance in Secret Vigils',
          effectSummary: 'Gain Flagellant Trait (+Piety) · -45 Stress · -6 Health',
          addTrait: 'flagellant',
          stressDelta: -45,
          healthDelta: -6,
        },
      ],
    });
  }

  // Light Living World AI tick (AI rulers marry & chronicle neighbor politics)
  if (Math.random() < 0.1) {
    const unmarriedAI = Object.values(state.characters).filter(
      (c) => c.isAlive && c.id !== player.id && !c.spouseId && c.age >= 18 && c.age <= 38 && c.rank !== 'Baron'
    );
    const bride = unmarriedAI.find((c) => c.gender === 'female');
    const groom = unmarriedAI.find((c) => c.gender === 'male' && c.id !== bride?.id);
    if (bride && groom) {
      bride.spouseId = groom.id;
      groom.spouseId = bride.id;
      state.chronicle.unshift({
        id: uid('chr'),
        year: state.year,
        month: state.month,
        text: `Envoys report a foreign royal match between ${groom.titlePrefix} ${groom.firstName} and ${bride.firstName}.`,
        category: 'diplomacy',
      });
    }
  }

  // AI War movement towards player or opponent
  for (const war of Object.values(state.wars)) {
    const enemyRulerId = war.attackerId === state.playerId ? war.defenderId : war.attackerId;
    let enemyArmy = Object.values(state.armies).find((a) => a.ownerId === enemyRulerId);
    if (!enemyArmy) {
      const eSummary = getRealmSummary(state, enemyRulerId);
      const cap = state.characters[enemyRulerId]?.capitalCountyId || 'baghdad';
      enemyArmy = {
        id: uid('army'),
        ownerId: enemyRulerId,
        name: `${state.characters[enemyRulerId]?.firstName}'s Host`,
        countyId: cap,
        targetCountyId: null,
        marchProgress: 0,
        levies: Math.max(450, eSummary.maxLevies),
        maxLevies: Math.max(450, eSummary.maxLevies),
        menAtArms: [
          {
            id: uid('maa'),
            type: 'armored_footmen',
            name: 'Armored Footmen',
            size: 150,
            maxSize: 200,
            damage: 30,
            toughness: 26,
            siegePower: 1,
            monthlyUpkeep: 1.5,
          },
        ],
        commanderId: enemyRulerId,
        supplies: 100,
        isRaised: true,
        siegeProgress: 0,
        siegingCountyId: null,
      };
      state.armies[enemyArmy.id] = enemyArmy;
    } else if (!enemyArmy.isRaised) {
      enemyArmy.isRaised = true;
    }

    if (!enemyArmy.targetCountyId && !enemyArmy.siegingCountyId) {
      const target = state.counties[war.targetCountyId];
      if (target && target.occupiedByRulerId !== enemyRulerId && target.id !== enemyArmy.countyId) {
        const curr = state.counties[enemyArmy.countyId];
        if (curr?.neighbors.includes(target.id)) {
          enemyArmy.targetCountyId = target.id;
        } else if (curr && curr.neighbors.length > 0) {
          const next = curr.neighbors[0];
          enemyArmy.targetCountyId = next;
        }
      }
    }
  }
}

function generateDynamicCourtEvent(state: GameState): GameEvent {
  const player = state.characters[state.playerId];
  const vassals = getAllVassals(state, state.playerId);
  const randomVassal =
    vassals[Math.floor(Math.random() * vassals.length)] ||
    Object.values(state.characters).find((c) => c.id !== player.id && c.isAlive) ||
    player;
  const secondVassal =
    vassals.find((v) => v.id !== randomVassal.id) ||
    Object.values(state.characters).find((c) => c.id !== player.id && c.id !== randomVassal.id && c.isAlive) ||
    randomVassal;
  const realmCounties = getRealmCounties(state, player.id);
  const randomCounty =
    realmCounties[Math.floor(Math.random() * realmCounties.length)] ||
    state.counties[player.capitalCountyId || 'thracia'] ||
    Object.values(state.counties)[0];

  const eraLabel =
    state.year < 600
      ? 'Late Antiquity'
      : state.year < 1000
      ? 'Early Middle Ages'
      : state.year < 1300
      ? 'High Middle Ages'
      : 'Late Middle Ages';

  if (state.eraId === 'agot') {
    const wsPool: GameEvent[] = [
      {
        id: uid('evt'),
        title: 'Debt to Casterly Rock & the Iron Bank',
        category: 'Small Council',
        illustration: 'iron_throne',
        isRare: true,
        flavorQuote: 'The Iron Bank will have its due, and a Lannister always pays his debts.',
        body: `In the torchlit hall beneath the blades of the Iron Throne, your Master of Coin drops a thick ledger onto the painted table. Ravenguards from Braavos demand interest on old royal loans while ${randomVassal.titlePrefix} ${randomVassal.firstName} urges raising levies instead.`,
        involvedCharacterIds: [player.id, randomVassal.id],
        options: [
          {
            id: 'opt_ws_debt_taxes',
            label: 'Levy Emergency Harbor Tariffs on Free Cities Cogs',
            icon: 'coins',
            effectSummary: '+140 Gold · -14 Opinion',
            goldDelta: 140,
            opinionTargetId: randomVassal.id,
            opinionDelta: -14,
          },
          {
            id: 'opt_ws_debt_borrow',
            label: 'Negotiate Extended Terms with Braavosi Envoys',
            icon: 'feather',
            effectSummary: 'Stewardship 11+ · +180 Gold · +45 Prestige',
            requiredStat: { stat: 'stewardship', min: 11 },
            goldDelta: 180,
            prestigeDelta: 45,
          },
          {
            id: 'opt_ws_debt_defy',
            label: 'Tear Up the Seal & Threaten Privateers',
            icon: 'skull',
            effectSummary: '+20 Dread · +60 Prestige · +10 Stress',
            dreadDelta: 20,
            prestigeDelta: 60,
            stressDelta: 10,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'Whispers of Dragonfire from the East',
        category: 'Rumors Across the Narrow Sea',
        illustration: 'dragon_fire',
        isRare: true,
        flavorQuote: 'When the red star bleeds in the sky, shadows wake in Asshai and across Essos.',
        body: `A salt-caked merchant captain arrives at ${randomCounty?.name} swearing he saw three winged shadows wheel above burning towers in Qarth. Lords whisper in the corridors whether the Targaryen bloodline is truly extinct.`,
        involvedCharacterIds: [player.id, randomVassal.id],
        options: [
          {
            id: 'opt_ws_dragon_spies',
            label: 'Fund Little Birds in Pentos & Qarth (-75 Gold)',
            icon: 'eye',
            effectSummary: '-75 Gold · Gain Strong Hook · +50 Prestige',
            goldDelta: -75,
            prestigeDelta: 50,
            customAction: 'gain_hook',
          },
          {
            id: 'opt_ws_dragon_scorpions',
            label: 'Commission Heavy Iron Scorpions on the Battlements',
            icon: 'shield',
            effectSummary: '+85 Prestige · +12 Dread · -8 Stress',
            prestigeDelta: 85,
            dreadDelta: 12,
            stressDelta: -8,
          },
          {
            id: 'opt_ws_dragon_mock',
            label: 'Laugh Off Tavern Tales Over Arbor Gold',
            icon: 'sparkles',
            effectSummary: '-18 Stress · +16 Opinion with Bannermen',
            stressDelta: -18,
            opinionTargetId: randomVassal.id,
            opinionDelta: 16,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'Horn Blasts Beyond the Haunted Forest',
        category: 'The Watch on the Wall',
        illustration: 'winter_wall',
        isRare: true,
        flavorQuote: 'One blast for rangers returning. Two for wildlings. Three for something older than winter.',
        body: `A frostbitten crow from Castle Black brings a black-sealed plea to ${randomCounty?.name}: whole Free Folk villages lie abandoned north of the Wall, and rangers report blue-eyed shapes moving through the blizzard.`,
        involvedCharacterIds: [player.id],
        options: [
          {
            id: 'opt_ws_wall_steel',
            label: 'Send Timber, Dragonglass & Fifty Men (-65 Gold)',
            icon: 'swords',
            effectSummary: '-65 Gold · +120 Prestige · New Champion',
            goldDelta: -65,
            prestigeDelta: 120,
            customAction: 'recruit_knight',
          },
          {
            id: 'opt_ws_wall_honor',
            label: 'Pledge Your House Word to Defend the North',
            icon: 'crown',
            effectSummary: '+90 Prestige · Brave Trait · -10 Stress',
            prestigeDelta: 90,
            addTrait: 'brave',
            stressDelta: -10,
          },
          {
            id: 'opt_ws_wall_ignore',
            label: 'Let the Night’s Watch Guard Their Own Ice',
            icon: 'ban',
            effectSummary: '+60 Gold Saved · +8 Dread · +8 Stress',
            goldDelta: 60,
            dreadDelta: 8,
            stressDelta: 8,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'Trial by Combat in the Black Cells',
        category: 'High Justice',
        illustration: 'dungeon_trial',
        isRare: true,
        flavorQuote: 'When ink and witnesses fail, let steel decide which lord spoke truth.',
        body: `Accused of treasonous letters bearing wax from ${secondVassal.firstName}, ${randomVassal.titlePrefix} ${randomVassal.firstName} rattles chains inside the damp dungeon beneath ${randomCounty?.name} and cries out for trial by combat.`,
        involvedCharacterIds: [player.id, randomVassal.id],
        options: [
          {
            id: 'opt_ws_trial_champ',
            label: 'Name a Fearsome Kingsguard Champion',
            icon: 'swords',
            effectSummary: 'Martial 11+ · +100 Prestige · +18 Dread',
            requiredStat: { stat: 'martial', min: 11 },
            prestigeDelta: 100,
            dreadDelta: 18,
          },
          {
            id: 'opt_ws_trial_ransom',
            label: 'Accept Heavy Gold Ransom & Silence the Scandal',
            icon: 'coins',
            effectSummary: '+135 Gold · +15 Opinion · -6 Stress',
            goldDelta: 135,
            opinionTargetId: randomVassal.id,
            opinionDelta: 15,
            stressDelta: -6,
          },
          {
            id: 'opt_ws_trial_wall',
            label: 'Sentence Him to Take the Black in Exile',
            icon: 'scale',
            effectSummary: '+75 Prestige · +14 Dread · Gain Hook',
            prestigeDelta: 75,
            dreadDelta: 14,
            customAction: 'gain_hook',
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'Ironborn Longships Off the Sunset Coast',
        category: 'Storm & Sail',
        illustration: 'storm_fleet',
        isRare: true,
        flavorQuote: 'What is dead may never die—but rises harder and stronger upon the tide.',
        body: `Black sails loom through driving sleet off ${randomCounty?.name}! Twenty dragon-prowed longships strike coastal fishing villages before dawn, shouting for the iron price.`,
        involvedCharacterIds: [player.id],
        options: [
          {
            id: 'opt_ws_fleet_counter',
            label: 'Launch Fire-Ships Through the Squall (-60 Gold)',
            icon: 'flame',
            effectSummary: '-60 Gold · +115 Prestige · +16 Dread',
            goldDelta: -60,
            prestigeDelta: 115,
            dreadDelta: 16,
          },
          {
            id: 'opt_ws_fleet_fortify',
            label: 'Reinforce Sea Towers & Chain the Harbor',
            icon: 'shield',
            effectSummary: '+1 Capital Dev · +55 Prestige',
            prestigeDelta: 55,
            customAction: 'develop_capital',
          },
          {
            id: 'opt_ws_fleet_parley',
            label: 'Offer Silver Salvage for Safe Merchant Passage',
            icon: 'coins',
            effectSummary: '-45 Gold · +40 Prestige · -14 Stress',
            goldDelta: -45,
            prestigeDelta: 40,
            stressDelta: -14,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'Lanterns Over the Painted War Table',
        category: 'Campaign Strategy',
        illustration: 'war_council',
        isRare: true,
        flavorQuote: 'Wars are won at midnight over wooden counters long before spears cross a ford.',
        body: `Your generals crowd around the carved map of Westeros inside the war tent outside ${randomCounty?.name}. ${randomVassal.firstName} favors a bold forced march across the river ford, while older knights counsel starving the enemy castle behind palisades.`,
        involvedCharacterIds: [player.id, randomVassal.id],
        options: [
          {
            id: 'opt_ws_council_march',
            label: 'Order a Night Forced March to Catch Them Unawares',
            icon: 'swords',
            effectSummary: 'Martial 10+ · +110 Prestige · +14 Dread',
            requiredStat: { stat: 'martial', min: 10 },
            prestigeDelta: 110,
            dreadDelta: 14,
          },
          {
            id: 'opt_ws_council_vassal',
            label: `Adopt ${randomVassal.firstName}’s Flanking Plan`,
            icon: 'handshake',
            effectSummary: `+28 Opinion · New Friend · +55 Prestige`,
            opinionTargetId: randomVassal.id,
            opinionDelta: 28,
            prestigeDelta: 55,
            customAction: 'make_friend',
          },
          {
            id: 'opt_ws_council_scout',
            label: 'Bribe Rival Baggage Masters for Their March Orders',
            icon: 'eye',
            effectSummary: '-40 Gold · +75 Prestige · Gain Strong Hook',
            goldDelta: -40,
            prestigeDelta: 75,
            customAction: 'gain_hook',
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'The Name-Day Tourney of the Seven Kingdoms',
        category: 'Royal Tourney',
        illustration: 'tourney',
        flavorQuote: 'Lords empty their vaults for velvet pavilions while hedges knights dream of glory.',
        body: `Trumpets blare across the meadows of ${randomCounty?.name}! Hundreds of bannermen, hedge knights, and singing fools gather for jousting, archery, and melee prizes.`,
        involvedCharacterIds: [player.id, randomVassal.id],
        options: [
          {
            id: 'opt_ws_tourney_sponsor',
            label: 'Put Up a Golden Dragon Purse (-70 Gold)',
            icon: 'crown',
            effectSummary: '-70 Gold · +130 Prestige · +20 Opinion',
            goldDelta: -70,
            prestigeDelta: 130,
            opinionTargetId: randomVassal.id,
            opinionDelta: 20,
            stressDelta: -20,
          },
          {
            id: 'opt_ws_tourney_ride',
            label: 'Enter the Lists in Blackened Plate Yourself',
            icon: 'swords',
            effectSummary: 'Prowess 12+ · +150 Prestige · Brave Trait',
            requiredStat: { stat: 'prowess', min: 12 },
            prestigeDelta: 150,
            addTrait: 'brave',
            stressDelta: -16,
          },
          {
            id: 'opt_ws_tourney_wager',
            label: 'Back the Mystery Knight with Quiet Coin',
            icon: 'coins',
            effectSummary: '+110 Gold · +35 Prestige',
            goldDelta: 110,
            prestigeDelta: 35,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'A Red Feast Under Guest Right',
        category: 'Feast & Politics',
        illustration: 'feast',
        flavorQuote: 'Bread and salt bind hall and hearth—yet singers recall halls that ran crimson.',
        body: `Harps fill the timber hall of ${randomCounty?.name} as ${randomVassal.titlePrefix} ${randomVassal.firstName} offers warm bread, salt, and dark Dornish wine. Yet your spymaster notes armed retainers lingering near the upper balcony.`,
        involvedCharacterIds: [player.id, randomVassal.id],
        options: [
          {
            id: 'opt_ws_feast_toast',
            label: 'Raise a Generous Toast & Honor Guest Right',
            icon: 'handshake',
            effectSummary: '+30 Opinion · +60 Prestige · -22 Stress',
            opinionTargetId: randomVassal.id,
            opinionDelta: 30,
            prestigeDelta: 60,
            stressDelta: -22,
          },
          {
            id: 'opt_ws_feast_watch',
            label: 'Double Your Guards & Quietly Gather Leverage',
            icon: 'eye',
            effectSummary: 'Intrigue 10+ · Gain Strong Hook · +40 Prestige',
            requiredStat: { stat: 'intrigue', min: 10 },
            prestigeDelta: 40,
            customAction: 'gain_hook',
          },
          {
            id: 'opt_ws_feast_rival',
            label: 'Confront the Host Before Every Bannerman',
            icon: 'skull',
            effectSummary: '+16 Dread · +45 Prestige · Become Rivals',
            dreadDelta: 16,
            prestigeDelta: 45,
            customAction: 'make_rival',
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'The White Boar of the Kingswood',
        category: 'Royal Hunt',
        illustration: 'hunt',
        flavorQuote: 'Wine and boar spears have felled more kings than battlefields.',
        body: `Beneath towering red oaks, hounds corner a colossal tusked boar snarling through brambles. Your hunting companions raise gilded horns, waiting to see who steps forward with the boar spear.`,
        involvedCharacterIds: [player.id, randomVassal.id],
        options: [
          {
            id: 'opt_ws_boar_charge',
            label: 'Stand Firm & Drive the Spear Home',
            icon: 'swords',
            effectSummary: '+125 Prestige · +10 Dread · -5 Health',
            prestigeDelta: 125,
            dreadDelta: 10,
            healthDelta: -5,
            stressDelta: -18,
          },
          {
            id: 'opt_ws_boar_gift',
            label: `Grant the Kill & Horns to ${randomVassal.firstName}`,
            icon: 'handshake',
            effectSummary: '+28 Opinion · New Friend · -12 Stress',
            opinionTargetId: randomVassal.id,
            opinionDelta: 28,
            stressDelta: -12,
            customAction: 'make_friend',
          },
          {
            id: 'opt_ws_boar_return',
            label: 'Leave the Beast & Feast Early in the Pavilion',
            icon: 'heart',
            effectSummary: '+6 Health · -24 Stress · -15 Prestige',
            healthDelta: 6,
            stressDelta: -24,
            prestigeDelta: -15,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'The Red Comet Over the Red Keep',
        category: 'Celestial Omen',
        illustration: 'omen',
        isRare: true,
        flavorQuote: 'Maesters call it a messenger of summer’s end; princes call it their own crown.',
        body: `A bleeding red comet scars the twilight sky above ${randomCounty?.name}. Smallfolk whisper of dragons, kings falling, and the long winter waiting past the Neck.`,
        involvedCharacterIds: [player.id],
        options: [
          {
            id: 'opt_ws_comet_citadel',
            label: 'Dispatch Ravens to the Citadel Maesters',
            icon: 'feather',
            effectSummary: 'Learning 10+ · +1 Capital Dev · +80 Prestige',
            requiredStat: { stat: 'learning', min: 10 },
            prestigeDelta: 80,
            customAction: 'develop_capital',
          },
          {
            id: 'opt_ws_comet_claim',
            label: 'Proclaim It the Star of Your House’s Ascent',
            icon: 'crown',
            effectSummary: '+95 Prestige · +14 Dread · -10 Stress',
            prestigeDelta: 95,
            dreadDelta: 14,
            stressDelta: -10,
          },
          {
            id: 'opt_ws_comet_grain',
            label: 'Stockpile Grain Cellars Before Winter Arrives',
            icon: 'compass',
            effectSummary: '+75 Gold Efficiency · -14 Stress',
            goldDelta: 75,
            stressDelta: -14,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'Valyrian Steel on the Auction Block',
        category: 'Rare Heirloom',
        illustration: 'trade',
        isRare: true,
        flavorQuote: 'Spells folded into rippling dark steel cannot be hammered again.',
        body: `A Volantene merchant slips through the postern gate of ${randomCounty?.name} unrolling oilcloth over a smoky, ripple-forged dagger and jeweled maps of Old Valyria.`,
        involvedCharacterIds: [player.id],
        options: [
          {
            id: 'opt_ws_valyrian_buy',
            label: 'Purchase the Heirloom Blade (-110 Gold)',
            icon: 'gem',
            effectSummary: '-110 Gold · Masterwork Relic · +95 Prestige',
            goldDelta: -110,
            prestigeDelta: 95,
            customAction: 'grant_artifact',
          },
          {
            id: 'opt_ws_valyrian_seize',
            label: 'Confiscate It as Unlawful Smuggled Crown Property',
            icon: 'skull',
            effectSummary: '+18 Dread · Masterwork Relic · -15 Opinion',
            dreadDelta: 18,
            opinionTargetId: randomVassal.id,
            opinionDelta: -15,
            customAction: 'grant_artifact',
          },
          {
            id: 'opt_ws_valyrian_tax',
            label: 'Allow the Sale for a Fat Harbor Duty',
            icon: 'coins',
            effectSummary: '+125 Gold · +25 Prestige',
            goldDelta: 125,
            prestigeDelta: 25,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'Tears of Lys in the Council Goblet',
        category: 'Deadly Plot',
        illustration: 'intrigue',
        isRare: true,
        flavorQuote: 'Clear, odorless, and sweet as summer—a whisper in the dark that stops a heart.',
        body: `Your taster grows pale and drops your silver cup after supper with ${randomVassal.firstName}. Beneath the flagstones of the chamber, your guards uncover a vial bearing a Braavosi glassmaker’s mark.`,
        involvedCharacterIds: [player.id, randomVassal.id],
        options: [
          {
            id: 'opt_ws_lys_hook',
            label: 'Conceal the Evidence & Hold It Over Your Rival',
            icon: 'eye',
            effectSummary: 'Gain Strong Hook · +55 Prestige · +12 Dread',
            prestigeDelta: 55,
            dreadDelta: 12,
            customAction: 'gain_hook',
          },
          {
            id: 'opt_ws_lys_denounce',
            label: 'Publicly Denounce the Plot Before the Court',
            icon: 'skull',
            effectSummary: '+85 Prestige · +20 Dread · Become Rivals',
            prestigeDelta: 85,
            dreadDelta: 20,
            customAction: 'make_rival',
          },
          {
            id: 'opt_ws_lys_heal',
            label: 'Summon the Grand Maester for Antidotes (-50 Gold)',
            icon: 'heart',
            effectSummary: '-50 Gold · +10 Health · -16 Stress',
            goldDelta: -50,
            healthDelta: 10,
            stressDelta: -16,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'The Great Spring Fever Strikes the Docks',
        category: 'Pestilence',
        illustration: 'plague',
        flavorQuote: 'No castle moat keeps out the coughing sailor who slips beneath the water gate.',
        body: `Fevered dockhands collapse along the quays of ${randomCounty?.name}. Maesters boil vinegar and urge sealing the castle drawbridge before the sickness reaches your household.`,
        involvedCharacterIds: [player.id, randomVassal.id],
        options: [
          {
            id: 'opt_ws_fever_maester',
            label: 'Pay Citadel Maesters for Quarantine & Tonics (-70 Gold)',
            icon: 'heart',
            effectSummary: '-70 Gold · +10 Health · +40 Prestige',
            goldDelta: -70,
            healthDelta: 10,
            prestigeDelta: 40,
          },
          {
            id: 'opt_ws_fever_shut',
            label: 'Raise the Drawbridge & Burn Infected Piers',
            icon: 'shield',
            effectSummary: '+5 Health · +16 Dread · -14 Opinion',
            healthDelta: 5,
            dreadDelta: 16,
            opinionTargetId: randomVassal.id,
            opinionDelta: -14,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'A Bastard Knight of Promise',
        category: 'Household Guard',
        illustration: 'battle',
        flavorQuote: 'A sword remembers the arm that swings it, never the ink of its father’s line.',
        body: `Outside the smithy of ${randomCounty?.name}, a young hedge knight bearing a plain white shield defeats three castle men-at-arms with blunted tourney swords and asks only for bread and armor.`,
        involvedCharacterIds: [player.id],
        options: [
          {
            id: 'opt_ws_bastard_hire',
            label: 'Knight Him Into Your Sworn Household (-45 Gold)',
            icon: 'swords',
            effectSummary: '-45 Gold · New High-Prowess Champion · +40 Prestige',
            goldDelta: -45,
            prestigeDelta: 40,
            customAction: 'recruit_knight',
          },
          {
            id: 'opt_ws_bastard_coin',
            label: 'Hand Him a Pouch of Silver & Good Luck',
            icon: 'coins',
            effectSummary: '-15 Gold · +25 Prestige · -10 Stress',
            goldDelta: -15,
            prestigeDelta: 25,
            stressDelta: -10,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'Bending the Knee Beneath Banners',
        category: 'Feudal Homage',
        illustration: 'coronation',
        flavorQuote: 'Keep your bannermen proud, rich enough to feast you, and poor enough to need you.',
        body: `Proud lords from neighboring holds gather inside ${randomCounty?.name} to renew their oaths beneath crossed swords and silk house banners.`,
        involvedCharacterIds: [player.id, randomVassal.id],
        options: [
          {
            id: 'opt_ws_knee_gold',
            label: 'Collect Traditional Homage Silver',
            icon: 'coins',
            effectSummary: '+95 Gold · +65 Prestige · -8 Opinion',
            goldDelta: 95,
            prestigeDelta: 65,
            opinionTargetId: randomVassal.id,
            opinionDelta: -8,
          },
          {
            id: 'opt_ws_knee_mercy',
            label: 'Grant Tax Remission & Embrace Your Bannermen',
            icon: 'handshake',
            effectSummary: '+28 Opinion · +45 Prestige · -16 Stress',
            opinionTargetId: randomVassal.id,
            opinionDelta: 28,
            prestigeDelta: 45,
            stressDelta: -16,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'The March of Sellswords on the Kingsroad',
        category: 'Free Companies',
        illustration: 'crusade',
        flavorQuote: 'Golden Company steel marches true—so long as the gold chests rattle loud.',
        body: `A gilded banner flutters along the dusty kingsroad near ${randomCounty?.name}. Veteran captains offer their spears and armored cavalry before rival lords hire them first.`,
        involvedCharacterIds: [player.id],
        options: [
          {
            id: 'opt_ws_merc_retain',
            label: 'Retain Their Captain as Your War Commander (-60 Gold)',
            icon: 'swords',
            effectSummary: '-60 Gold · New Champion · +65 Prestige',
            goldDelta: -60,
            prestigeDelta: 65,
            customAction: 'recruit_knight',
          },
          {
            id: 'opt_ws_merc_toll',
            label: 'Tax Their Baggage Train & Send Them South',
            icon: 'coins',
            effectSummary: '+85 Gold · +12 Dread',
            goldDelta: 85,
            dreadDelta: 12,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'A New Heir Beneath the Weirwood Moon',
        category: 'Dynasty & Legacy',
        illustration: 'birth',
        flavorQuote: 'Every name inscribed in the lineage book buys another winter of endurance.',
        body: `A solemn midwife presents a healthy noble infant to the house stewards while ravens carry tidings across the Seven Kingdoms. Musicians wait to compose your house’s new song.`,
        involvedCharacterIds: [player.id],
        options: [
          {
            id: 'opt_ws_heir_celebrate',
            label: 'Throw Open the Castle Gates & Celebrate (-45 Gold)',
            icon: 'crown',
            effectSummary: '-45 Gold · +110 Prestige · -25 Stress',
            goldDelta: -45,
            prestigeDelta: 110,
            stressDelta: -25,
          },
          {
            id: 'opt_ws_heir_maester',
            label: 'Record Omens & Begin Early Tutelage',
            icon: 'feather',
            effectSummary: '+55 Prestige · +1 Capital Dev',
            prestigeDelta: 55,
            customAction: 'develop_capital',
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'Royal Progress Along the Kingsroad',
        category: 'Crown Authority',
        illustration: 'throne',
        flavorQuote: 'Let the realm see your banners in silk and steel, lest they forget who rules.',
        body: `Your progress halts outside ${randomCounty?.name}, where townsfolk petition for fair weights and repaired bridges while ${randomVassal.firstName} watches your generosity closely.`,
        involvedCharacterIds: [player.id, randomVassal.id],
        options: [
          {
            id: 'opt_ws_prog_roads',
            label: 'Fund Stone Paving & Watchtowers (-55 Gold)',
            icon: 'compass',
            effectSummary: '-55 Gold · +1 Capital Dev · +70 Prestige',
            goldDelta: -55,
            prestigeDelta: 70,
            customAction: 'develop_capital',
          },
          {
            id: 'opt_ws_prog_dues',
            label: 'Collect Royal Hospitality Dues from Local Merchants',
            icon: 'coins',
            effectSummary: '+90 Gold · -10 Opinion',
            goldDelta: 90,
            opinionTargetId: randomVassal.id,
            opinionDelta: -10,
          },
        ],
      },
    ];
    const recentWs = new Set(state.recentEventTitles || []);
    const freshWs = wsPool.filter((e) => !recentWs.has(e.title));
    const pickWs = freshWs.length > 0 ? freshWs : wsPool;
    return pickWs[Math.floor(Math.random() * pickWs.length)];
  }

  const pool: GameEvent[] = [
    {
      id: uid('evt'),
      title: 'Annona Grain Ships & Provincial Tolls',
      category: 'Realm Administration',
      illustration: 'throne',
      body: `Two provincial delegates kneel before your dais bearing wax-sealed ledgers. ${randomVassal?.titlePrefix} ${randomVassal?.firstName} insists harbor tariffs in ${randomCounty?.name} belong to their local seat, while your treasury scribes demand full crown tribute.`,
      involvedCharacterIds: [player.id, randomVassal.id],
      options: [
        {
          id: 'opt_rule_crown',
          label: 'Enforce the Crown Fiscus',
          effectSummary: `+80 Gold · -12 Opinion with ${randomVassal.firstName}`,
          goldDelta: 80,
          opinionTargetId: randomVassal.id,
          opinionDelta: -12,
          stressDelta: player.traits.includes('generous') ? 10 : 0,
        },
        {
          id: 'opt_rule_vassal',
          label: `Grant Local Remission to ${randomVassal.firstName}`,
          effectSummary: `+20 Opinion with ${randomVassal.firstName} · +35 Prestige`,
          prestigeDelta: 35,
          opinionTargetId: randomVassal.id,
          opinionDelta: 20,
          stressDelta: player.traits.includes('greedy') ? 12 : -5,
        },
      ],
    },
    {
      id: uid('evt'),
      title: state.year < 650 ? 'Migrating Warbands Beyond the Frontier' : 'Raiders Along the Border Marches',
      category: `${eraLabel} Frontier`,
      illustration: 'battle',
      body: `Scouts gallop into ${randomCounty?.name}: armed riders and supply wagons gather beyond the border watchtowers. Will you buy peace with gold or reinforce the frontier garrison with steel?`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_pay_foederati',
          label: 'Pay Subsidies & Enlist Mercenaries (-65 Gold)',
          effectSummary: '-65 Gold · +75 Prestige · Calms Border Tension',
          goldDelta: -65,
          prestigeDelta: 75,
          stressDelta: -10,
        },
        {
          id: 'opt_steel_frontier',
          label: 'Hold the March with Steel & Siegecraft',
          effectSummary: '+40 Prestige · +12 Dread · +6 Stress',
          prestigeDelta: 40,
          dreadDelta: 12,
          stressDelta: 6,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'A Veteran Champion Seeks Banner Service',
      category: 'Military Retinue',
      illustration: 'hunt',
      body: `During a martial inspection outside ${randomCounty?.name}, a battle-scarred commander offers his blade, warhorse, and oath of fealty to your household guard.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_hire_knight',
          label: 'Enlist Him in Your Guard (-40 Gold)',
          effectSummary: 'Adds High-Prowess Commander to Court · +25 Prestige',
          goldDelta: -40,
          prestigeDelta: 25,
          customAction: 'recruit_knight',
        },
        {
          id: 'opt_send_on',
          label: 'Bless His Journey Onward',
          effectSummary: '+20 Piety',
          pietyDelta: 20,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Debate of the Synods & Sacred Scribes',
      category: `${eraLabel} Faith`,
      illustration: 'feast',
      body: 'Scholars and clerics petition your court to fund illuminated parchment codices, great libraries, and solemn endowments across your realm.',
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_fund_codex',
          label: 'Patronize the Scriptorium (-55 Gold)',
          effectSummary: '-55 Gold · +80 Piety · +45 Prestige',
          goldDelta: -55,
          pietyDelta: 80,
          prestigeDelta: 45,
          stressDelta: -12,
        },
        {
          id: 'opt_keep_gold',
          label: 'Reserve Coin for Frontier Garrisons',
          effectSummary: '+25 Gold saved · +5 Stress',
          goldDelta: 25,
          stressDelta: 5,
        },
      ],
    },
    {
      id: uid('evt'),
      title: `The Grand Tourney at ${randomCounty?.name}`,
      category: 'Martial Pageant',
      illustration: 'tourney',
      flavorQuote: 'Let lance and banner speak where parchment grows silent.',
      body: `Heralds proclaim a glittering tournament before the walls of ${randomCounty?.name}. Nobles from neighboring duchies gather beneath painted pavilions to test lance and sword.`,
      involvedCharacterIds: [player.id, randomVassal.id],
      options: [
        {
          id: 'opt_tourney_compete',
          label: 'Enter the Lists in Person',
          icon: 'swords',
          effectSummary: '+95 Prestige · +15 Dread · Risk of Strain (-4 Health)',
          prestigeDelta: 95,
          dreadDelta: 15,
          healthDelta: -4,
        },
        {
          id: 'opt_tourney_preside',
          label: 'Preside on the Gilded Dais (-50 Gold)',
          icon: 'crown',
          effectSummary: `-50 Gold · +45 Prestige · +18 Opinion with ${randomVassal.firstName}`,
          goldDelta: -50,
          prestigeDelta: 45,
          opinionTargetId: randomVassal.id,
          opinionDelta: 18,
          stressDelta: -15,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Caravans of Silk, Spice & Amber',
      category: 'Trade & Guilds',
      illustration: 'trade',
      flavorQuote: 'Every ship that enters port weighs gold against ambition.',
      body: `Foreign merchants arrive at ${randomCounty?.name} requesting a chartered bazaar and armed road escorts across your realm.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_charter_guild',
          label: 'Charter the Merchants (-60 Gold)',
          icon: 'compass',
          effectSummary: '+135 Gold Return · +30 Prestige',
          goldDelta: 75,
          prestigeDelta: 30,
        },
        {
          id: 'opt_heavy_tariff',
          label: 'Impose Immediate Customs Seizure',
          icon: 'coins',
          effectSummary: '+65 Gold · +10 Dread · -15 Prestige',
          goldDelta: 65,
          dreadDelta: 10,
          prestigeDelta: -15,
        },
      ],
    },
    {
      id: uid('evt'),
      title: `Vassal Border Feud: ${randomVassal.firstName} vs ${secondVassal.firstName}`,
      category: 'Feudal Justice',
      illustration: 'throne',
      body: `${randomVassal.titlePrefix} ${randomVassal.firstName} and ${secondVassal.titlePrefix} ${secondVassal.firstName} march armed retainers to the edge of ${randomCounty?.name} over disputed pasturelands and mill tolls. Both demand your royal judgment.`,
      involvedCharacterIds: [randomVassal.id, secondVassal.id],
      options: [
        {
          id: 'opt_just_compromise',
          label: 'Divide the Lands Equally Under Law',
          effectSummary: '+55 Prestige · +10 Opinion with Both · -8 Stress',
          prestigeDelta: 55,
          opinionTargetId: randomVassal.id,
          opinionDelta: 10,
          stressDelta: -8,
        },
        {
          id: 'opt_fine_both',
          label: 'Fine Both Lords for Breaching Peace',
          effectSummary: `+95 Gold · +12 Dread · -15 Opinion with ${randomVassal.firstName}`,
          goldDelta: 95,
          dreadDelta: 12,
          opinionTargetId: randomVassal.id,
          opinionDelta: -15,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'A Physician & Fever in the Wards',
      category: 'Pestilence & Medicine',
      illustration: 'plague',
      flavorQuote: 'A sharp lance stops a horseman, yet no sword turns back the fever.',
      body: `A creeping marsh fever strikes the villages surrounding ${randomCounty?.name}. A learned travelling physician offers rare eastern poultices—for a princely fee.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_hire_physician',
          label: 'Fund Infirmaries & Quarantine (-65 Gold)',
          icon: 'heart',
          effectSummary: '+6 Health · +40 Piety · Protects Populace',
          goldDelta: -65,
          healthDelta: 6,
          pietyDelta: 40,
        },
        {
          id: 'opt_pray_deliverance',
          label: 'Lead Processions of Prayer',
          icon: 'cross',
          effectSummary: '+55 Piety · +8 Stress',
          pietyDelta: 55,
          stressDelta: 8,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Whispered Insult in the Banquet Hall',
      category: 'Court Rivalry',
      illustration: 'intrigue',
      body: `During evening wine, word reaches your ear that ${randomVassal.firstName} mocked your lineage behind gilded screens before foreign envoys.`,
      involvedCharacterIds: [player.id, randomVassal.id],
      options: [
        {
          id: 'opt_public_rebuke',
          label: 'Humiliate Them Before the Court',
          effectSummary: `+45 Prestige · +18 Dread · -22 Opinion with ${randomVassal.firstName}`,
          prestigeDelta: 45,
          dreadDelta: 18,
          opinionTargetId: randomVassal.id,
          opinionDelta: -22,
        },
        {
          id: 'opt_gracious_laugh',
          label: 'Turn the Jest Aside with Charm',
          effectSummary: `+15 Opinion with ${randomVassal.firstName} · -12 Stress`,
          opinionTargetId: randomVassal.id,
          opinionDelta: 15,
          stressDelta: -12,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Peasant Petition Against Bailiffs',
      category: 'Provincial Unrest',
      illustration: 'throne',
      body: `Mud-stained elders from ${randomCounty?.name} block the abbey road, begging mercy against harsh grain requisitions imposed during your latest levy.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_mercy_peasants',
          label: 'Lower Tithes & Punish Corrupt Bailiffs (-40 Gold)',
          effectSummary: '+45 Piety · +35 Prestige · -10 Stress',
          goldDelta: -40,
          pietyDelta: 45,
          prestigeDelta: 35,
          stressDelta: -10,
        },
        {
          id: 'opt_crush_rebels',
          label: 'Disperse the Crowd with Heavy Cavalry',
          effectSummary: '+30 Gold · +18 Dread · -15 Piety',
          goldDelta: 30,
          dreadDelta: 18,
          pietyDelta: -15,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Ancient Reliquary Beneath the Abbey Floor',
      category: 'Sacred Discovery',
      illustration: 'hunt',
      body: `Stonemasons repairing a crumbling foundation in ${randomCounty?.name} unearth a silver casket bound in imperial seals and ancient gold coins.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_shrine_relic',
          label: 'Enshrine the Relic in the High Temple',
          effectSummary: '+90 Piety · +50 Prestige',
          pietyDelta: 90,
          prestigeDelta: 50,
        },
        {
          id: 'opt_melt_hoard',
          label: 'Claim the Ancient Gold for the Crown',
          effectSummary: '+120 Gold · -20 Piety',
          goldDelta: 120,
          pietyDelta: -20,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Whispers Beneath the Moonlit Arcade',
      category: 'Courtly Romance & Intrigue',
      illustration: 'feast',
      body: 'Lute melodies drift across the candlelit courtyard as a spirited courtier slips a perfumed ribbon and veiled poem into your sleeve.',
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_romance_embrace',
          label: 'Answer the Rendezvous in Secret',
          effectSummary: '-25 Stress · +30 Prestige',
          stressDelta: -25,
          prestigeDelta: 30,
        },
        {
          id: 'opt_romance_refuse',
          label: 'Uphold Strict Vows & Discipline',
          effectSummary: '+45 Piety · +8 Stress',
          pietyDelta: 45,
          stressDelta: 8,
        },
      ],
    },
    {
      id: uid('evt'),
      title:
        state.year >= 1350
          ? 'Bombards & Humanist Scholars'
          : state.year >= 1090
          ? 'Pilgrims & Armed Expeditions Eastward'
          : 'Great Embassies Along the Crossroads',
      category: `${eraLabel} Turning Point`,
      illustration: 'throne',
      body:
        state.year >= 1350
          ? 'Italian humanists, master gunsmiths, and Greek manuscript scribes offer to transform your court as the 1453 horizon draws nearer.'
          : state.year >= 1090
          ? 'Zealous knights, pious pilgrims, and frontier emirs stir across Jerusalem, Antioch, and Rome, reshaping alliances across the Mediterranean.'
          : 'Envoys bearing silk, astrolabes, and illuminated treaties arrive from distant courts, testing your dynasty’s place in world history.',
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_milestone_arms',
          label: 'Modernize Arsenal & Fortifications (-80 Gold)',
          effectSummary: '+110 Prestige · +15 Dread',
          goldDelta: -80,
          prestigeDelta: 110,
          dreadDelta: 15,
        },
        {
          id: 'opt_milestone_scholars',
          label: 'Patronize Scholars & Chroniclers (-50 Gold)',
          effectSummary: '+85 Piety · +65 Prestige · -20 Stress',
          goldDelta: -50,
          pietyDelta: 85,
          prestigeDelta: 65,
          stressDelta: -20,
        },
      ],
    },
    {
      id: uid('evt'),
      title: `Petition Day: Guilds vs Lords in ${randomCounty?.name}`,
      category: 'High Royal Court',
      illustration: 'throne',
      body: `Merchants and master smiths of ${randomCounty?.name} petition for a Royal Charter freeing their stalls from ${randomVassal.firstName}’s arbitrary market tolls.`,
      involvedCharacterIds: [player.id, randomVassal.id],
      options: [
        {
          id: 'opt_steward_charter',
          label: 'Draft an Imperial Commercial Ordinance',
          effectSummary: 'Stewardship 12+ · +90 Gold · +1 Development in Capital',
          requiredStat: { stat: 'stewardship', min: 12 },
          goldDelta: 90,
          prestigeDelta: 40,
          customAction: 'develop_capital',
        },
        {
          id: 'opt_side_vassal',
          label: `Uphold ${randomVassal.firstName}’s Feudal Toll Rights`,
          effectSummary: `+25 Opinion with ${randomVassal.firstName} · Make Friend`,
          opinionTargetId: randomVassal.id,
          opinionDelta: 25,
          customAction: 'make_friend',
        },
        {
          id: 'opt_compromise_tolls',
          label: 'Split Duties Between Crown and Town',
          effectSummary: '+45 Gold · +35 Prestige · -8 Stress',
          goldDelta: 45,
          prestigeDelta: 35,
          stressDelta: -8,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Ciphered Letters in the Candlelight',
      category: 'Court Intrigue',
      illustration: 'intrigue',
      body: `A servant hands your guard a half-burned cipher stamped with ${randomVassal.firstName}’s wax ring, hinting at secret dispatches to a foreign court.`,
      involvedCharacterIds: [player.id, randomVassal.id],
      options: [
        {
          id: 'opt_blackmail_cipher',
          label: 'Seal the Letter & Summon Them Privately',
          effectSummary: 'Intrigue 11+ · Gain Strong Leverage Hook on ' + randomVassal.firstName,
          requiredStat: { stat: 'intrigue', min: 11 },
          opinionTargetId: randomVassal.id,
          prestigeDelta: 30,
          customAction: 'gain_hook',
        },
        {
          id: 'opt_confront_openly',
          label: 'Burn It in Full Council & Demand Fealty',
          effectSummary: `+55 Prestige · +16 Dread · -20 Opinion (Rivalry)`,
          prestigeDelta: 55,
          dreadDelta: 16,
          opinionTargetId: randomVassal.id,
          opinionDelta: -20,
          customAction: 'make_rival',
        },
        {
          id: 'opt_diplomatic_pardon',
          label: 'Extend Quiet Royal Pardon',
          effectSummary: `Diplomacy 12+ · +25 Opinion · Relieves 15 Stress`,
          requiredStat: { stat: 'diplomacy', min: 12 },
          opinionTargetId: randomVassal.id,
          opinionDelta: 25,
          stressDelta: -15,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'The Illuminated Masterwork Commission',
      category: 'Court Patronage',
      illustration: 'feast',
      body: `A renowned armorer and manuscript illuminator from ${randomCounty?.name} presents sketches for a dynastic heirloom worthy of kings.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_commission_heirloom',
          label: 'Fund the Masterwork (-85 Gold)',
          effectSummary: 'Grants Masterwork Artifact · +75 Prestige · +25 Renown',
          goldDelta: -85,
          prestigeDelta: 75,
          customAction: 'grant_artifact',
        },
        {
          id: 'opt_scholastic_treatise',
          label: 'Commission Historical Chronicles Instead',
          effectSummary: 'Learning 12+ · +90 Piety · +45 Prestige',
          requiredStat: { stat: 'learning', min: 12 },
          pietyDelta: 90,
          prestigeDelta: 45,
          stressDelta: -10,
        },
        {
          id: 'opt_decline_artisans',
          label: 'Dismiss the Artisans Politely',
          icon: 'ban',
          effectSummary: '+20 Gold saved',
          goldDelta: 20,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Challenge of Honor in the Tilt-Yard',
      category: 'Chivalry & Prowess',
      illustration: 'tourney',
      flavorQuote: 'A crown held by fear trembles before a single laughing knight.',
      body: `A proud knight mocks your bannermen before visiting envoys, swearing none at your court dare meet him with blunted lances at dawn.`,
      involvedCharacterIds: [player.id, secondVassal.id],
      options: [
        {
          id: 'opt_champion_duel',
          label: 'Ride Into the Lists Personally',
          icon: 'swords',
          effectSummary: 'Martial 13+ · +115 Prestige · +18 Dread · -15 Stress',
          requiredStat: { stat: 'martial', min: 13 },
          prestigeDelta: 115,
          dreadDelta: 18,
          stressDelta: -15,
        },
        {
          id: 'opt_brave_knight_duel',
          label: 'Champion the Realm with Your Brave Spirit',
          icon: 'shield',
          effectSummary: 'Requires Brave Trait · +95 Prestige · +25 Opinion',
          requiredTrait: 'brave',
          prestigeDelta: 95,
          opinionTargetId: secondVassal.id,
          opinionDelta: 25,
        },
        {
          id: 'opt_banish_braggart',
          label: 'Order Guards to Escort Him to the Gate',
          icon: 'ban',
          effectSummary: '+25 Prestige · +10 Dread',
          prestigeDelta: 25,
          dreadDelta: 10,
        },
      ],
    },
    // ============ ICONIC CK2-STYLE ILLUSTRATED CHRONICLE EVENTS ============
    {
      id: uid('evt'),
      title: 'The Great Comet Across the Heavens',
      category: 'Celestial Omen',
      illustration: 'omen',
      isRare: true,
      flavorQuote: 'When stars trail fire across the night, peasants tremble and kings count their spears.',
      body: `A blazing golden comet arcs above ${randomCounty?.name}, illuminating the castle ramparts after dusk. Merchants bar their doors, monks ring alarm bells, and your astronomer awaits your word.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_comet_study',
          label: 'Chart Its Course with the Royal Astronomer',
          icon: 'feather',
          effectSummary: 'Learning 11+ · +90 Prestige · -20 Stress · +1 Capital Dev',
          requiredStat: { stat: 'learning', min: 11 },
          prestigeDelta: 90,
          stressDelta: -20,
          customAction: 'develop_capital',
        },
        {
          id: 'opt_comet_penance',
          label: 'Proclaim Three Days of Solemn Penance',
          icon: 'cross',
          effectSummary: '+110 Piety · +35 Prestige · -10 Stress',
          pietyDelta: 110,
          prestigeDelta: 35,
          stressDelta: -10,
        },
        {
          id: 'opt_comet_triumph',
          label: 'Declare It a Sign of Your Coming Conquests',
          icon: 'crown',
          effectSummary: '+65 Prestige · +14 Dread · +6 Stress',
          prestigeDelta: 65,
          dreadDelta: 14,
          stressDelta: 6,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'The White Stag of the Whispering Wood',
      category: 'Legendary Hunt',
      illustration: 'hunt',
      isRare: true,
      flavorQuote: 'Many a lord rode after that pale ghost and returned old, scarred, or silent.',
      body: `Deep beneath the misty oaks outside ${randomCounty?.name}, hounds freeze before a magnificent snow-white stag crowned with ivory antlers. Your huntsmen hold their breath.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_stag_pursue',
          label: 'Spur Alone Through the Thorns',
          icon: 'swords',
          effectSummary: 'Brave Trait · +120 Prestige · -22 Stress · -5 Health',
          addTrait: 'brave',
          prestigeDelta: 120,
          stressDelta: -22,
          healthDelta: -5,
        },
        {
          id: 'opt_stag_spare',
          label: 'Lower Your Bow & Respect the Sacred Beast',
          icon: 'heart',
          effectSummary: '+95 Piety · -18 Stress',
          pietyDelta: 95,
          stressDelta: -18,
        },
        {
          id: 'opt_stag_hounds',
          label: 'Set the Pack Loose for a Noble Trophy',
          icon: 'crown',
          effectSummary: '+65 Prestige · +10 Dread · +1 Artifact Relic',
          prestigeDelta: 65,
          dreadDelta: 10,
          customAction: 'grant_artifact',
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Gates of Death: Sickness at the Walls',
      category: 'Pestilence Crisis',
      illustration: 'plague',
      isRare: true,
      flavorQuote: 'Close the iron portcullis before the coughing cart enters the bailey.',
      body: `Refugees fleeing a deadly flux pound on the gates of ${randomCounty?.name} by lantern light. Your marshal urges sealing the walls, while the abbey begs mercy for the sick.`,
      involvedCharacterIds: [player.id, randomVassal.id],
      options: [
        {
          id: 'opt_plague_apothecary',
          label: 'Summon Eastern Apothecaries (-75 Gold)',
          icon: 'heart',
          effectSummary: '-75 Gold · +10 Health · +70 Piety',
          goldDelta: -75,
          healthDelta: 10,
          pietyDelta: 70,
        },
        {
          id: 'opt_plague_shut_gates',
          label: 'Bar the Gates & Enforce Seclusion',
          icon: 'shield',
          effectSummary: '+4 Health · +14 Dread · -15 Opinion',
          healthDelta: 4,
          dreadDelta: 14,
          opinionTargetId: randomVassal.id,
          opinionDelta: -15,
        },
        {
          id: 'opt_plague_charity',
          label: 'Open the Abbey Courtyard to the Suffering',
          icon: 'cross',
          effectSummary: '+115 Piety · +45 Prestige · -4 Health',
          pietyDelta: 115,
          prestigeDelta: 45,
          healthDelta: -4,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'The Alchemist & Secret of Greek Fire',
      category: 'Arcane Lore',
      illustration: 'omen',
      flavorQuote: 'Green flame burns upon water—and swallows gold faster than any army.',
      body: `A soot-stained exile arrives from Constantinople carrying sealed clay jars that hiss with sulfurous oil. He claims he can turn both sea and iron into ash for a patron.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_alch_fund',
          label: 'Finance His Nighttime Crucibles (-70 Gold)',
          icon: 'flame',
          effectSummary: '-70 Gold · +95 Prestige · +16 Dread',
          goldDelta: -70,
          prestigeDelta: 95,
          dreadDelta: 16,
        },
        {
          id: 'opt_alch_seize',
          label: 'Seize His Notes & Coin as a Charlatan',
          icon: 'skull',
          effectSummary: '+85 Gold · +10 Dread · -20 Piety',
          goldDelta: 85,
          dreadDelta: 10,
          pietyDelta: -20,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'The Road to the Sacred City',
      category: 'Pilgrimage & Arms',
      illustration: 'crusade',
      flavorQuote: 'Beneath painted crosses and desert dust, every pilgrim searches for redemption.',
      body: `Hundreds of dusty pilgrims and knightly retinues gather outside ${randomCounty?.name} before marching toward distant shrines. Both zealots and lords look to your coffers.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_crusade_escort',
          label: 'Fund Armed Escorts & Hospices (-60 Gold)',
          icon: 'shield',
          effectSummary: '-60 Gold · +115 Piety · +55 Prestige',
          goldDelta: -60,
          pietyDelta: 115,
          prestigeDelta: 55,
          stressDelta: -10,
        },
        {
          id: 'opt_crusade_join',
          label: 'Send Your Banner with a Sworn Champion',
          icon: 'swords',
          effectSummary: '+85 Prestige · +60 Piety · New Champion',
          prestigeDelta: 85,
          pietyDelta: 60,
          customAction: 'recruit_knight',
        },
        {
          id: 'opt_crusade_tax',
          label: 'Collect Passage Tolls on the Baggage Train',
          icon: 'coins',
          effectSummary: '+90 Gold · -35 Piety',
          goldDelta: 90,
          pietyDelta: -35,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Shattered Lances at the Grand Melee',
      category: 'Grand Tournament',
      illustration: 'tourney',
      flavorQuote: 'Splinters fly higher than falcons when rivals meet before the gallery.',
      body: `Dust clouds choke the tilt-yard as ${randomVassal.firstName} unhorses three champions in a row. The cheering crowd turns toward your pavilion for the final judgment.`,
      involvedCharacterIds: [player.id, randomVassal.id],
      options: [
        {
          id: 'opt_melee_wager',
          label: 'Back the Boldest Rider with Heavy Gold',
          icon: 'coins',
          effectSummary: '+110 Gold · +30 Prestige · -10 Stress',
          goldDelta: 110,
          prestigeDelta: 30,
          stressDelta: -10,
        },
        {
          id: 'opt_melee_laurel',
          label: `Crown ${randomVassal.firstName} with the Silver Laurel`,
          icon: 'handshake',
          effectSummary: `+28 Opinion with ${randomVassal.firstName} · New Friend`,
          opinionTargetId: randomVassal.id,
          opinionDelta: 28,
          prestigeDelta: 45,
          customAction: 'make_friend',
        },
        {
          id: 'opt_melee_ride',
          label: 'Take the Field Yourself for Glory',
          icon: 'swords',
          effectSummary: 'Martial 12+ · +135 Prestige · -18 Stress',
          requiredStat: { stat: 'martial', min: 12 },
          prestigeDelta: 135,
          stressDelta: -18,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Bankers of the Maritime Republics',
      category: 'Silk & Spice Trade',
      illustration: 'trade',
      flavorQuote: 'A galley full of cinnamon funds more spears than a hundred barren hills.',
      body: `Silken-robed factors from distant harbors lay gold florins and brass astrolabes across your council table, offering to finance permanent warehouses along the quays of ${randomCounty?.name}.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_bank_warehouse',
          label: 'Co-Fund the Harbor Guildhouse (-55 Gold)',
          icon: 'compass',
          effectSummary: '-55 Gold · +1 Capital Dev · +60 Prestige',
          goldDelta: -55,
          prestigeDelta: 60,
          customAction: 'develop_capital',
        },
        {
          id: 'opt_bank_loan',
          label: 'Demand Immediate Royal Charter Fees',
          icon: 'coins',
          effectSummary: 'Stewardship 11+ · +155 Gold · +25 Prestige',
          requiredStat: { stat: 'stewardship', min: 11 },
          goldDelta: 155,
          prestigeDelta: 25,
        },
        {
          id: 'opt_bank_seize',
          label: 'Collect a Forced War Contribution',
          icon: 'skull',
          effectSummary: '+110 Gold · +16 Dread · -20 Prestige',
          goldDelta: 110,
          dreadDelta: 16,
          prestigeDelta: -20,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Solemn Homage Under the Rose Window',
      category: 'Royal Ceremony',
      illustration: 'coronation',
      isRare: true,
      flavorQuote: 'Gold bends the neck; incense hides the smiles of rivals.',
      body: `Beneath soaring stained-glass arches thick with incense, your vassals kneel upon crimson carpet to renew their feudal oaths before the clergy and chronicle scribes.`,
      involvedCharacterIds: [player.id, randomVassal.id],
      options: [
        {
          id: 'opt_coron_homage',
          label: 'Demand Full Feudal Homage & Scutage',
          icon: 'crown',
          effectSummary: '+95 Gold · +85 Prestige · -10 Opinion',
          goldDelta: 95,
          prestigeDelta: 85,
          opinionTargetId: randomVassal.id,
          opinionDelta: -10,
        },
        {
          id: 'opt_coron_grace',
          label: 'Bestow Royal Mercy & Forgive Old Debts',
          icon: 'handshake',
          effectSummary: '+25 Opinion · +75 Piety · -18 Stress',
          opinionTargetId: randomVassal.id,
          opinionDelta: 25,
          pietyDelta: 75,
          stressDelta: -18,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'The Poisoned Chalice in the High Hall',
      category: 'Deadly Plot',
      illustration: 'intrigue',
      isRare: true,
      flavorQuote: 'Bitter almonds never lie, even inside a king’s silver cup.',
      body: `As candles gutter during a late council supper, a frightened cupbearer whispers that ${randomVassal.firstName}’s servant slipped pale powder into your spiced wine.`,
      involvedCharacterIds: [player.id, randomVassal.id],
      options: [
        {
          id: 'opt_poison_hook',
          label: 'Swap the Goblets & Hold Them in Your Debt',
          icon: 'eye',
          effectSummary: 'Intrigue 11+ · Gain Strong Hook · +55 Prestige',
          requiredStat: { stat: 'intrigue', min: 11 },
          opinionTargetId: randomVassal.id,
          prestigeDelta: 55,
          customAction: 'gain_hook',
        },
        {
          id: 'opt_poison_expose',
          label: 'Expose the Treason Before Every Guard',
          icon: 'skull',
          effectSummary: '+20 Dread · +45 Prestige · Makes Rival',
          dreadDelta: 20,
          prestigeDelta: 45,
          opinionTargetId: randomVassal.id,
          opinionDelta: -30,
          customAction: 'make_rival',
        },
        {
          id: 'opt_poison_burn',
          label: 'Pour the Wine Aside & Quietly Double the Guard',
          icon: 'shield',
          effectSummary: '+4 Health · +10 Stress',
          healthDelta: 4,
          stressDelta: 10,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'A Child Prodigy Among the Pages',
      category: 'Court Education',
      illustration: 'coronation',
      flavorQuote: 'Nurture a sharp mind today, and it may save your crown tomorrow.',
      body: `During evening scripture, a young page astonishes the bishops by reciting old treaties in three tongues and spotting errors in the realm’s tax rolls.`,
      involvedCharacterIds: [player.id, secondVassal.id],
      options: [
        {
          id: 'opt_prodigy_tutor',
          label: 'Sponsor Royal Tutelage (-35 Gold)',
          icon: 'feather',
          effectSummary: '-35 Gold · +70 Piety · +50 Prestige',
          goldDelta: -35,
          pietyDelta: 70,
          prestigeDelta: 50,
          stressDelta: -10,
        },
        {
          id: 'opt_prodigy_foster',
          label: `Place Them with ${secondVassal.firstName}’s Household`,
          icon: 'handshake',
          effectSummary: `+24 Opinion with ${secondVassal.firstName} · New Friend`,
          opinionTargetId: secondVassal.id,
          opinionDelta: 24,
          customAction: 'make_friend',
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Relics of the Distant Martyr',
      category: 'Sacred Pilgrimage',
      illustration: 'crusade',
      flavorQuote: 'Faith moves armies—and sometimes empties the royal purse.',
      body: `Returning pilgrims bring a hammered-brass reliquary wrapped in red samite from beyond the sea, swearing it protected their caravan through siege and storm.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_relic_enshrine',
          label: 'Purchase & Enshrine the Relic (-65 Gold)',
          icon: 'gem',
          effectSummary: '-65 Gold · Masterwork Relic · +110 Piety',
          goldDelta: -65,
          pietyDelta: 110,
          customAction: 'grant_artifact',
        },
        {
          id: 'opt_relic_verify',
          label: 'Summon Scholars to Authenticate the Seals',
          icon: 'scroll',
          effectSummary: 'Learning 12+ · +90 Piety · +60 Prestige',
          requiredStat: { stat: 'learning', min: 12 },
          pietyDelta: 90,
          prestigeDelta: 60,
        },
        {
          id: 'opt_relic_bless',
          label: 'Give the Pilgrims Safe Passage & Thanks',
          icon: 'cross',
          effectSummary: '+40 Piety · -8 Stress',
          pietyDelta: 40,
          stressDelta: -8,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'The Hermit of the High Pass',
      category: 'Wandering Sage',
      illustration: 'omen',
      flavorQuote: 'The mountain remembers kings whose names even tombs have forgotten.',
      body: `During a mountain journey above ${randomCounty?.name}, a white-bearded hermit shares bitter tea beside a cairn and warns you of vanity before offering calm counsel.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_hermit_meditate',
          label: 'Sit in Silence Until Dawn',
          icon: 'heart',
          effectSummary: '-30 Stress · +65 Piety · +4 Health',
          stressDelta: -30,
          pietyDelta: 65,
          healthDelta: 4,
        },
        {
          id: 'opt_hermit_chapel',
          label: 'Build a Wayside Shrine (-40 Gold)',
          icon: 'cross',
          effectSummary: '-40 Gold · +105 Piety · +35 Prestige',
          goldDelta: -40,
          pietyDelta: 105,
          prestigeDelta: 35,
        },
      ],
    },
  ];

  if (state.year < 520) {
    pool.push(
      {
        id: uid('evt'),
        title: 'Embassy After Chalcedon: Alexandrian Bishops Appeal',
        category: '452 AD Ecumenical Crisis',
        illustration: 'throne',
        body: 'Bishops bearing dusty scrolls from Egypt and Syria enter your hall, debating the dual versus united nature of Christ proclaimed after the Council of Chalcedon (451 AD).',
        involvedCharacterIds: [player.id],
        options: [
          {
            id: 'opt_452_aid_sees',
            label: 'Endow the Apostolic Monasteries (-45 Gold)',
            effectSummary: '-45 Gold · +95 Piety · +25 Prestige',
            goldDelta: -45,
            pietyDelta: 95,
            prestigeDelta: 25,
          },
          {
            id: 'opt_452_imperial_edict',
            label: 'Enforce Strict Conciliar Taxation',
            effectSummary: '+85 Gold · +10 Dread',
            goldDelta: 85,
            dreadDelta: 10,
          },
        ],
      },
      {
        id: uid('evt'),
        title: 'Horsemen of the Danube: Steppe Tribute Demand',
        category: '452 AD Frontier Threat',
        illustration: 'battle',
        body: `Outriders wearing lamellar coats gallop toward ${randomCounty?.name}, bearing Hunnic envoys who demand chests of solidi lest the Great Khan turn his tumens westward.`,
        involvedCharacterIds: [player.id],
        options: [
          {
            id: 'opt_452_defy_huns',
            label: 'Send Iron Instead of Gold',
            effectSummary: '+90 Prestige · +18 Dread · +12 Martial XP',
            prestigeDelta: 90,
            dreadDelta: 18,
          },
          {
            id: 'opt_452_buy_truce',
            label: 'Dispatch Sealed Solidus Coffers (-70 Gold)',
            effectSummary: '-70 Gold · Avoids Border Raids · -10 Stress',
            goldDelta: -70,
            stressDelta: -10,
          },
        ],
      }
    );
  }

  // Additional CK2-style events showcasing the 6 new painted artworks across 452 AD & 1066 AD
  pool.push(
    {
      id: uid('evt'),
      title: 'The Sword-Forged Throne of Petitions',
      category: 'Imperial Audience',
      illustration: 'iron_throne',
      isRare: true,
      flavorQuote: 'A sovereign sits softly only when rivals forget the weight of iron beneath the velvet.',
      body: `Torchlight dances over gilded banners in the audience hall of ${randomCounty?.name}. Rival barons clash over ancestral grazing rights while ${randomVassal.firstName} waits to see whether your word bends to gold or iron.`,
      involvedCharacterIds: [player.id, randomVassal.id],
      options: [
        {
          id: 'opt_hist_iron_law',
          label: 'Rule Strictly by Ancient Charter & Seal',
          icon: 'scale',
          effectSummary: '+85 Prestige · +10 Dread · -10 Stress',
          prestigeDelta: 85,
          dreadDelta: 10,
          stressDelta: -10,
        },
        {
          id: 'opt_hist_iron_gold',
          label: 'Sell Royal Arbitration Charters to Both Parties',
          icon: 'coins',
          effectSummary: '+125 Gold · -10 Opinion',
          goldDelta: 125,
          opinionTargetId: randomVassal.id,
          opinionDelta: -10,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Siege-Fire Over the Harbor Citadel',
      category: 'Siege Warfare',
      illustration: 'dragon_fire',
      isRare: true,
      flavorQuote: 'Naphtha and pitch turn proud stone towers into roaring beacons visible three leagues out.',
      body: `An ambitious engineer unveils sealed bronze siphons before your marshals at ${randomCounty?.name}, boasting they can hurl unquenchable liquid flame across harbor booms and siege walls alike.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_hist_fire_fund',
          label: 'Finance the Arsenal & Guard Its Secrets (-75 Gold)',
          icon: 'flame',
          effectSummary: '-75 Gold · +115 Prestige · +16 Dread',
          goldDelta: -75,
          prestigeDelta: 115,
          dreadDelta: 16,
        },
        {
          id: 'opt_hist_fire_ban',
          label: 'Forbid Such Infernal Weapons Before the Clergy',
          icon: 'cross',
          effectSummary: '+90 Piety · +30 Prestige · -12 Stress',
          pietyDelta: 90,
          prestigeDelta: 30,
          stressDelta: -12,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Blizzard at the Frozen March Fortress',
      category: 'Winter Frontier',
      illustration: 'winter_wall',
      flavorQuote: 'Snow silences hooves—until the sentry torch blinks out upon the parapet.',
      body: `Heavy gales bury the mountain pass guarding ${randomCounty?.name}. Frostbitten sentries plead for firewood, wolf pelts, and relief spears before the raiders strike through the drift.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_hist_winter_supply',
          label: 'Dispatch Supply Wagons & Veteran Rangers (-55 Gold)',
          icon: 'shield',
          effectSummary: '-55 Gold · +85 Prestige · New Champion',
          goldDelta: -55,
          prestigeDelta: 85,
          customAction: 'recruit_knight',
        },
        {
          id: 'opt_hist_winter_hold',
          label: 'Command the Garrison to Endure Until Thaw',
          icon: 'swords',
          effectSummary: '+45 Prestige · +12 Dread · +6 Stress',
          prestigeDelta: 45,
          dreadDelta: 12,
          stressDelta: 6,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Chains & Confessions in the Oubliette',
      category: 'High Justice',
      illustration: 'dungeon_trial',
      flavorQuote: 'Down where daylight never reaches, proud dukes remember the softness of parchment.',
      body: `A captured conspirator linked to ${randomVassal.firstName} sits shackled beneath ${randomCounty?.name}. Your torturer sharpens iron tongs while the bishop counsels mercy.`,
      involvedCharacterIds: [player.id, randomVassal.id],
      options: [
        {
          id: 'opt_hist_dung_hook',
          label: 'Extract Signed Letters Implicating His Allies',
          icon: 'eye',
          effectSummary: 'Gain Strong Hook · +16 Dread',
          dreadDelta: 16,
          customAction: 'gain_hook',
        },
        {
          id: 'opt_hist_dung_mercy',
          label: 'Grant Clemency Upon a Solemn Oath of Peace',
          icon: 'heart',
          effectSummary: '+75 Piety · +22 Opinion · -14 Stress',
          pietyDelta: 75,
          opinionTargetId: randomVassal.id,
          opinionDelta: 22,
          stressDelta: -14,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Tempest & War-Galleys Off the Cliffs',
      category: 'Naval Campaign',
      illustration: 'storm_fleet',
      isRare: true,
      flavorQuote: 'No captain commands the wind—only the courage of the oarsmen at his benches.',
      body: `A howling squall scatters merchant cogs and escort galleys beneath the sea cliffs of ${randomCounty?.name}. Lighthouse braziers burn low as salvagers rush toward the foaming rocks.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_hist_fleet_rescue',
          label: 'Launch Harbor Longboats to Save the Fleet (-45 Gold)',
          icon: 'compass',
          effectSummary: '-45 Gold · +95 Prestige · +1 Capital Dev',
          goldDelta: -45,
          prestigeDelta: 95,
          customAction: 'develop_capital',
        },
        {
          id: 'opt_hist_fleet_salvage',
          label: 'Claim Royal Salvage Rights Over Washed Chests',
          icon: 'coins',
          effectSummary: '+130 Gold · +8 Dread · -20 Piety',
          goldDelta: 130,
          dreadDelta: 8,
          pietyDelta: -20,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Midnight Council Over the Map Table',
      category: 'War Strategy',
      illustration: 'war_council',
      flavorQuote: 'Fortune favors the marshal who counts forage wagons before sharpening lances.',
      body: `By sputtering tallow light, your marshal and ${randomVassal.firstName} debate whether to fortify hill castles around ${randomCounty?.name} or push scouts boldly across the enemy border.`,
      involvedCharacterIds: [player.id, randomVassal.id],
      options: [
        {
          id: 'opt_hist_war_bold',
          label: 'Approve the Bold Cavalry Sweep',
          icon: 'swords',
          effectSummary: 'Martial 10+ · +105 Prestige · +10 Dread',
          requiredStat: { stat: 'martial', min: 10 },
          prestigeDelta: 105,
          dreadDelta: 10,
        },
        {
          id: 'opt_hist_war_friend',
          label: `Praise ${randomVassal.firstName}’s Counsel Before the Lords`,
          icon: 'handshake',
          effectSummary: '+25 Opinion · New Friend · +45 Prestige',
          opinionTargetId: randomVassal.id,
          opinionDelta: 25,
          prestigeDelta: 45,
          customAction: 'make_friend',
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Reliquary Fraud at the Cathedral Fair',
      category: 'Court Scandal',
      illustration: 'dungeon_trial',
      flavorQuote: 'Every fair sells splinters enough to build three ships—and thrice as many pardons.',
      body: `Town reeves arrest a traveling peddler inside ${randomCounty?.name} hawking tarnished brass teeth as sacred relics of an ancient martyr.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_hist_relic_burn',
          label: 'Confiscate the Coin & Banish the Swindler',
          icon: 'scale',
          effectSummary: '+75 Gold · +55 Piety',
          goldDelta: 75,
          pietyDelta: 55,
        },
        {
          id: 'opt_hist_relic_hush',
          label: 'Quietly Keep the Peddler’s Jeweled Chest',
          icon: 'coins',
          effectSummary: '+115 Gold · -25 Piety',
          goldDelta: 115,
          pietyDelta: -25,
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'The Black-Armored Envoy at Dusk',
      category: 'Foreign Chancery',
      illustration: 'war_council',
      flavorQuote: 'A velvet pouch can hide a dagger—or a marriage contract worth three provinces.',
      body: `An unannounced rider cloaked in dark fur requests private audience in the map room of ${randomCounty?.name}, bearing sealed proposals from a rival crown.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_hist_envoy_deal',
          label: 'Accept Secret Commercial Concessions',
          icon: 'coins',
          effectSummary: '+110 Gold · +35 Prestige',
          goldDelta: 110,
          prestigeDelta: 35,
        },
        {
          id: 'opt_hist_envoy_spies',
          label: 'Have Your Spymaster Tail Him Back to His Master',
          icon: 'eye',
          effectSummary: 'Gain Strong Hook · +45 Prestige',
          prestigeDelta: 45,
          customAction: 'gain_hook',
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'A Storm-Tossed Treasure Wreck',
      category: 'Maritime Fortune',
      illustration: 'storm_fleet',
      flavorQuote: 'What the sea breaks, the crown claims—if its bailiffs arrive before the fishermen.',
      body: `A battered spice carrack runs aground near ${randomCounty?.name}, scattering cedar chests of silk, cloves, and golden bezants across the dark shingle.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_hist_wreck_claim',
          label: 'Send Royal Bailiffs to Secure Every Chest',
          icon: 'coins',
          effectSummary: '+145 Gold · +30 Prestige',
          goldDelta: 145,
          prestigeDelta: 30,
        },
        {
          id: 'opt_hist_wreck_aid',
          label: 'Return Half the Cargo for a Permanent Trade Charter',
          icon: 'compass',
          effectSummary: '+1 Capital Dev · +75 Prestige · +20 Piety',
          prestigeDelta: 75,
          pietyDelta: 20,
          customAction: 'develop_capital',
        },
      ],
    },
    {
      id: uid('evt'),
      title: 'Crown of Blades & Oaths of Fealty',
      category: 'Royal Dignity',
      illustration: 'iron_throne',
      flavorQuote: 'Flattery rusts quickly; only memory of fair rule outlasts the king.',
      body: `Chroniclers lay freshly inked vellum before your seat, asking which triumph of your reign shall lead this year’s royal annals.`,
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_hist_annal_sword',
          label: 'Celebrate Martial Victories & Dread',
          icon: 'swords',
          effectSummary: '+100 Prestige · +14 Dread',
          prestigeDelta: 100,
          dreadDelta: 14,
        },
        {
          id: 'opt_hist_annal_peace',
          label: 'Celebrate Law, Mercy & Building Works',
          icon: 'crown',
          effectSummary: '+70 Prestige · +55 Piety · -16 Stress',
          prestigeDelta: 70,
          pietyDelta: 55,
          stressDelta: -16,
        },
      ],
    }
  );

  const recentHist = new Set(state.recentEventTitles || []);
  const freshHist = pool.filter((e) => !recentHist.has(e.title));
  const pickHist = freshHist.length > 0 ? freshHist : pool;
  return pickHist[Math.floor(Math.random() * pickHist.length)];
}

// ============================================================================
// PLAYER ACTIONS
// ============================================================================

export function resolveEventOption(prev: GameState, eventId: string, option: EventOption): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  state.pendingEvents = state.pendingEvents.filter((e) => e.id !== eventId);
  if (!player) return state;

  if (option.goldDelta) player.gold = Number((player.gold + option.goldDelta).toFixed(1));
  if (option.prestigeDelta) player.prestige = Math.max(0, Number((player.prestige + option.prestigeDelta).toFixed(1)));
  if (option.pietyDelta) player.piety = Math.max(0, Number((player.piety + option.pietyDelta).toFixed(1)));
  if (option.dreadDelta) player.dread = clamp(player.dread + option.dreadDelta, 0, 100);
  if (option.stressDelta) player.stress = clamp(player.stress + option.stressDelta, 0, 300);
  if (option.healthDelta) player.health = clamp(player.health + option.healthDelta, 1, 100);
  if (option.opinionTargetId && option.opinionDelta) {
    const tgt = state.characters[option.opinionTargetId];
    if (tgt) {
      tgt.opinionOverrides[player.id] = clamp((tgt.opinionOverrides[player.id] || 0) + option.opinionDelta, -100, 100);
    }
  }
  if (option.id === 'opt_452_defy_huns') {
    player.lifestyleXp.martial = (player.lifestyleXp.martial || 0) + 12;
  }
  if (option.addTrait && !player.traits.includes(option.addTrait)) {
    player.traits.push(option.addTrait);
  }
  if (option.removeTrait && player.traits.includes(option.removeTrait)) {
    player.traits = player.traits.filter((t) => t !== option.removeTrait);
  }

  if (option.customAction === 'recruit_knight') {
    const kId = uid('char');
    const names = ['Flavius Aetius', 'Gaius Marcellinus', 'Valerius Maximus', 'Bauto', 'Ardashir', 'Godfrey de Bouillon', 'Roger de Montgomery'];
    const name = names[Math.floor(Math.random() * names.length)];
    state.characters[kId] = {
      id: kId,
      firstName: name,
      titlePrefix: 'Sir',
      dynastyId: player.dynastyId,
      gender: 'male',
      age: 24 + Math.floor(Math.random() * 10),
      health: 90,
      isAlive: true,
      rank: 'Baron',
      primaryTitle: 'Sworn Household Commander',
      liegeId: player.id,
      capitalCountyId: player.capitalCountyId,
      culture: player.culture,
      faith: player.faith,
      traits: ['brave', 'scarred'],
      baseStats: { diplomacy: 6, martial: 12, stewardship: 5, intrigue: 5, learning: 5, prowess: 16 },
      gold: 15,
      prestige: 60,
      piety: 30,
      dread: 8,
      stress: 0,
      spouseId: null,
      fatherId: null,
      motherId: null,
      childIds: [],
      rivalIds: [],
      friendIds: [],
      opinionOverrides: { [player.id]: 35 },
      appearance: {
        skinTone: '#E5BC93',
        hairColor: '#4A311D',
        hairStyle: 'short',
        beardStyle: 'trimmed',
        outfitColor: '#7A3528',
        accentTrim: '#C89B3C',
      },
      imprisonedById: null,
      claims: [],
      lifestyleFocus: 'martial',
      lifestyleXp: { diplomacy: 0, martial: 0, stewardship: 0, intrigue: 0, learning: 0 },
      unlockedPerks: [],
      feastCooldown: 0,
      huntCooldown: 0,
      pilgrimageCooldown: 0,
    };
  } else if (option.customAction === 'faction_concede') {
    if (state.crownAuthority > 1) {
      state.crownAuthority = (state.crownAuthority - 1) as CrownAuthority;
    }
    if (state.factions.fac_liberty) state.factions.fac_liberty.discontent = 10;
  } else if (option.customAction === 'faction_defy') {
    const leaderId = state.factions.fac_liberty?.memberIds[0];
    if (leaderId) {
      const leaderCap = state.characters[leaderId]?.capitalCountyId || 'serbia';
      const wId = uid('war');
      state.wars[wId] = {
        id: wId,
        name: 'Liberty Rebellion War',
        attackerId: leaderId,
        defenderId: player.id,
        casusBelli: 'liberty',
        targetCountyId: leaderCap,
        warscore: 0,
        startYear: state.year,
        battlesWonAttacker: 0,
        battlesWonDefender: 0,
        recentBattles: [],
      };
    }
  } else if (option.customAction === 'make_friend' && option.opinionTargetId) {
    const tgt = state.characters[option.opinionTargetId];
    if (tgt && !player.friendIds.includes(tgt.id)) {
      player.friendIds.push(tgt.id);
      if (!tgt.friendIds.includes(player.id)) tgt.friendIds.push(player.id);
    }
  } else if (option.customAction === 'make_rival' && option.opinionTargetId) {
    const tgt = state.characters[option.opinionTargetId];
    if (tgt && !player.rivalIds.includes(tgt.id)) {
      player.rivalIds.push(tgt.id);
      if (!tgt.rivalIds.includes(player.id)) tgt.rivalIds.push(player.id);
    }
  } else if (option.customAction === 'gain_hook' && option.opinionTargetId) {
    const tgt = state.characters[option.opinionTargetId];
    if (tgt) {
      const hId = uid('hook');
      state.hooks[hId] = {
        id: hId,
        ownerId: player.id,
        targetId: tgt.id,
        strength: 'strong',
        reason: 'Intercepted ciphered correspondence at court',
      };
    }
  } else if (option.customAction === 'grant_artifact') {
    const templates = [
      { name: 'Illuminated Mirror of Princes', slot: 'book' as const, modifiers: { diplomacy: 2, learning: 2 }, desc: 'Gold-leafed treatise on statecraft and royal duty.' },
      { name: 'Damascus-Steel Sovereign Blade', slot: 'weapon' as const, modifiers: { martial: 2, prowess: 3 }, desc: 'Pattern-welded sword forged for royal ceremonies.' },
      { name: 'Gilded Falconer Signet', slot: 'regalia' as const, modifiers: { stewardship: 2, intrigue: 1 }, desc: 'Jeweled ring stamped with the dynasty crest.' },
    ];
    const t = templates[Math.floor(Math.random() * templates.length)];
    const artId = uid('art');
    state.artifacts[artId] = {
      id: artId,
      name: t.name,
      slot: t.slot,
      rarity: 'masterwork',
      description: t.desc,
      ownerId: player.id,
      modifiers: t.modifiers,
      monthlyPrestige: 0.4,
      vassalOpinion: 5,
    };
    const dyn = state.dynasties[player.dynastyId];
    if (dyn) dyn.renown += 25;
  } else if (option.customAction === 'develop_capital') {
    const cap = state.counties[player.capitalCountyId || ''];
    if (cap) {
      cap.development = Math.min(50, cap.development + 1);
      cap.control = Math.min(100, cap.control + 5);
    }
  } else if (option.customAction === 'abdicate_to_heir') {
    const heir = getSuccessionHeir(state, player.id);
    if (heir) {
      killCharacter(state, player.id, 'Abdication Under Burden of Crown');
    }
  }

  return state;
}

export function buildInCounty(prev: GameState, countyId: string, buildingType: BuildingType): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const county = state.counties[countyId];
  if (!player || !county || county.holderId !== player.id || county.constructing) return prev;

  const existing = county.buildings.find((b) => b.type === buildingType);
  const nextLevel = (existing?.level || 0) + 1;
  if (nextLevel > 4) return prev;

  const def = BUILDINGS[buildingType];
  if (!def) return prev;
  const cost = Math.round(def.baseCost * (1 + (nextLevel - 1) * 0.45));
  if (player.gold < cost) return prev;

  player.gold = Number((player.gold - cost).toFixed(1));
  county.constructing = {
    type: buildingType,
    targetLevel: nextLevel,
    monthsLeft: def.buildMonths,
  };
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Laid foundations for ${def.name} (Tier ${nextLevel}) in ${county.name}.`,
    category: 'realm',
  });
  return state;
}

export function assignCouncilor(prev: GameState, seat: CouncilSeat, charId: string): GameState {
  const state: GameState = structuredClone(prev);
  state.council[seat].councilorId = charId;
  state.council[seat].progress = 0;
  return state;
}

export function updateCouncilTask(
  prev: GameState,
  seat: CouncilSeat,
  taskId: CouncilTaskId,
  targetCountyId?: string | null,
  targetCharacterId?: string | null
): GameState {
  const state: GameState = structuredClone(prev);
  state.council[seat].taskId = taskId;
  state.council[seat].targetCountyId = targetCountyId ?? null;
  state.council[seat].targetCharacterId = targetCharacterId ?? null;
  state.council[seat].progress = 0;
  return state;
}

export function startScheme(prev: GameState, type: SchemeType, targetId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target) return prev;

  const isHostile = type === 'murder' || type === 'fabricate_hook';
  // Allow 1 hostile and 1 personal scheme at once
  const existing = Object.values(state.schemes).find((s) => s.ownerId === player.id && s.isHostile === isHostile);
  if (existing) delete state.schemes[existing.id];

  const pStats = getEffectiveStats(state, player.id);
  const tStats = getEffectiveStats(state, target.id);
  const baseSuccess = isHostile
    ? clamp(45 + (pStats.intrigue - tStats.intrigue) * 3, 15, 92)
    : clamp(60 + (pStats.diplomacy - tStats.intrigue) * 2, 25, 95);

  const sId = uid('sch');
  state.schemes[sId] = {
    id: sId,
    type,
    ownerId: player.id,
    targetId,
    progress: 10,
    successChance: baseSuccess,
    secrecy: clamp(65 + (pStats.intrigue - tStats.intrigue) * 2, 20, 95),
    agentIds: [],
    isHostile,
    discovered: false,
  };
  return state;
}

export function declareWar(prev: GameState, targetRulerId: string, casusBelli: CasusBelliType, targetCountyId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const defenderTop = getTopLiegeId(state, targetRulerId);
  if (!player || defenderTop === player.id) return prev;

  const truce = getActiveTruce(state, player.id, defenderTop);
  const hadNap = hasNonAggressionPact(state, player.id, defenderTop);
  const trucePenalty = truce ? 100 : 0;
  const napPenalty = hadNap ? 80 : 0;
  const costPrestige = (casusBelli === 'duchy_conquest' ? 120 : 60) + trucePenalty + napPenalty;
  if (player.prestige < costPrestige) return prev;
  player.prestige -= costPrestige;

  if (truce && state.truces) {
    delete state.truces[truce.id];
    for (const v of getAllVassals(state, player.id)) {
      v.opinionOverrides[player.id] = clamp((v.opinionOverrides[player.id] || 0) - 15, -100, 100);
    }
  }

  // Dissolve alliance or non-aggression pact if attacking
  if (state.alliances) {
    for (const [aid, a] of Object.entries(state.alliances)) {
      if ((a.memberAId === player.id && a.memberBId === defenderTop) || (a.memberBId === player.id && a.memberAId === defenderTop)) {
        if (!a.pactType || a.pactType === 'alliance' || a.pactType === 'non_aggression') {
          delete state.alliances[aid];
        }
      }
    }
    if (hadNap) {
      for (const v of getAllVassals(state, player.id)) {
        v.opinionOverrides[player.id] = clamp((v.opinionOverrides[player.id] || 0) - 20, -100, 100);
      }
    }
  }

  const county = state.counties[targetCountyId];
  const wId = uid('war');
  state.wars[wId] = {
    id: wId,
    name:
      casusBelli === 'duchy_conquest' && county
        ? `${player.firstName}'s War for ${county.duchyName}`
        : `${player.firstName}'s War for ${county?.name || 'Title'}`,
    attackerId: player.id,
    defenderId: defenderTop,
    casusBelli,
    targetCountyId,
    warscore: 0,
    startYear: state.year,
    battlesWonAttacker: 0,
    battlesWonDefender: 0,
    recentBattles: [],
  };

  // Raise player army automatically
  const playerArmy = Object.values(state.armies).find((a) => a.ownerId === player.id);
  if (playerArmy) playerArmy.isRaised = true;

  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} declared war upon ${state.characters[defenderTop]?.firstName} for ${
      casusBelli === 'duchy_conquest' && county ? county.duchyName : county?.name
    }${truce ? ' (breaking an active truce)' : hadNap ? ' (breaking a Non-Aggression Pact)' : ''}!`,
    category: 'war',
  });
  return state;
}

export function concludeWar(prev: GameState, warId: string, mode: 'enforce' | 'white_peace' | 'tribute'): GameState {
  const state: GameState = structuredClone(prev);
  const war = state.wars[warId];
  if (!war) return prev;

  const player = state.characters[state.playerId];
  const isPlayerAttacker = war.attackerId === player.id;
  const enemyId = isPlayerAttacker ? war.defenderId : war.attackerId;
  const playerScore = isPlayerAttacker ? war.warscore : -war.warscore;

  if (mode === 'enforce') {
    if (playerScore < 80) return prev;

    if (war.casusBelli === 'independence' && isPlayerAttacker) {
      player.liegeId = null;
      player.prestige += 180;
      const dyn = state.dynasties[player.dynastyId];
      if (dyn) dyn.renown += 65;
      state.chronicle.unshift({
        id: uid('chr'),
        year: state.year,
        month: state.month,
        text: `${player.titlePrefix} ${player.firstName} won Sovereign Independence by force of arms!`,
        category: 'war',
      });
    } else {
      const targetCounty = state.counties[war.targetCountyId];
      if (isPlayerAttacker && targetCounty) {
        ensureTitlesRegistry(state);
        const displacedHolders = new Set<string>();
        if (war.casusBelli === 'duchy_conquest') {
          const conqueredNames: string[] = [];
          for (const c of Object.values(state.counties)) {
            if (c.duchyId === targetCounty.duchyId && isSubjectOf(state, c.holderId, war.defenderId)) {
              if (c.holderId !== player.id) displacedHolders.add(c.holderId);
              c.holderId = player.id;
              assignTitleHolder(state, c.id, player.id);
              c.control = 65;
              conqueredNames.push(c.name);
            }
          }
          if (conqueredNames.length === 0) {
            if (targetCounty.holderId !== player.id) displacedHolders.add(targetCounty.holderId);
            targetCounty.holderId = player.id;
            assignTitleHolder(state, targetCounty.id, player.id);
            targetCounty.control = 65;
            conqueredNames.push(targetCounty.name);
          }
          for (const dhId of displacedHolders) syncCharacterRankFromTitles(state, dhId);
          player.prestige += 110 + conqueredNames.length * 35;
          const dyn = state.dynasties[player.dynastyId];
          if (dyn) dyn.renown += 40 + conqueredNames.length * 15;
          state.chronicle.unshift({
            id: uid('chr'),
            year: state.year,
            month: state.month,
            text: `Duchy Conquest! ${targetCounty.duchyName} (${conqueredNames.join(', ')}) was ceded to ${player.titlePrefix} ${player.firstName}.`,
            category: 'war',
          });
        } else {
          const prevHolderId = targetCounty.holderId;
          targetCounty.holderId = player.id;
          assignTitleHolder(state, targetCounty.id, player.id);
          targetCounty.control = 65;
          if (prevHolderId && prevHolderId !== player.id) syncCharacterRankFromTitles(state, prevHolderId);
          player.prestige += 120;
          const dyn = state.dynasties[player.dynastyId];
          if (dyn) dyn.renown += 45;
          state.chronicle.unshift({
            id: uid('chr'),
            year: state.year,
            month: state.month,
            text: `Victory! ${targetCounty.name} was ceded to ${player.titlePrefix} ${player.firstName} under treaty seal.`,
            category: 'war',
          });
        }
      } else if (!isPlayerAttacker) {
        const enemy = state.characters[war.attackerId];
        if (enemy) {
          enemy.imprisonedById = player.id;
          player.gold += 100;
          player.prestige += 110;
        }
      }
    }
  } else if (mode === 'tribute') {
    if (playerScore < 55) return prev;
    const enemy = state.characters[enemyId];
    if (!enemy) return prev;
    const tributeGold = enemy.rank === 'Emperor' ? 14 : enemy.rank === 'King' ? 11 : enemy.rank === 'Duke' ? 8 : 5;
    state.tributaries = state.tributaries || {};
    const existing = Object.values(state.tributaries).find(
      (t) => t.suzerainId === player.id && t.tributaryId === enemy.id
    );
    if (!existing) {
      const pId = uid('trib');
      state.tributaries[pId] = {
        id: pId,
        suzerainId: player.id,
        tributaryId: enemy.id,
        monthlyGold: tributeGold,
      };
    }
    player.prestige += 95;
    player.gold += 45;
    enemy.opinionOverrides[player.id] = clamp((enemy.opinionOverrides[player.id] || 0) - 20, -100, 100);
    state.chronicle.unshift({
      id: uid('chr'),
      year: state.year,
      month: state.month,
      text: `Tributary Peace sealed: ${enemy.titlePrefix} ${enemy.firstName} bowed as a tributary paying ${tributeGold}g/mo to ${player.firstName}.`,
      category: 'diplomacy',
    });
  } else {
    player.prestige = Math.max(0, player.prestige - 25);
    state.chronicle.unshift({
      id: uid('chr'),
      year: state.year,
      month: state.month,
      text: `White Peace sealed in ${war.name}. Banners returned home.`,
      category: 'diplomacy',
    });
  }

  // Establish 5-year Truce between war belligerents
  state.truces = state.truces || {};
  const tId = uid('truce');
  state.truces[tId] = {
    id: tId,
    partyAId: war.attackerId,
    partyBId: war.defenderId,
    untilYear: state.year + 5,
  };

  // Clear occupation flags for this war
  for (const cnt of Object.values(state.counties)) {
    if (cnt.occupiedByWarId === warId) {
      cnt.occupiedByWarId = null;
      cnt.occupiedByRulerId = null;
    }
  }
  delete state.wars[warId];
  return state;
}

export function toggleRaiseArmy(prev: GameState): GameState {
  const state: GameState = structuredClone(prev);
  const playerArmies = Object.values(state.armies).filter((a) => a.ownerId === state.playerId);
  const army =
    playerArmies.find((a) => !a.isMercenary && !a.isHolyOrder && !a.id.startsWith('army_ally_')) || playerArmies[0];
  if (!army) return prev;
  army.isRaised = !army.isRaised;
  if (!army.isRaised) {
    army.targetCountyId = null;
    army.marchProgress = 0;
    army.siegingCountyId = null;
    army.siegeProgress = 0;
    army.countyId = state.characters[state.playerId]?.capitalCountyId || army.countyId;
  }
  return state;
}

export function orderArmyMove(prev: GameState, targetCountyId: string): GameState {
  const state: GameState = structuredClone(prev);
  const playerArmies = Object.values(state.armies).filter((a) => a.ownerId === state.playerId);
  const primary =
    playerArmies.find((a) => !a.isMercenary && !a.isHolyOrder && !a.id.startsWith('army_ally_')) || playerArmies[0];
  if (!primary || !primary.isRaised || primary.countyId === targetCountyId) return prev;
  const curr = state.counties[primary.countyId];
  if (!curr?.neighbors.includes(targetCountyId)) return prev;

  for (const a of playerArmies) {
    if (!a.isRaised) continue;
    const aCurr = state.counties[a.countyId];
    if (a.countyId === primary.countyId || aCurr?.neighbors.includes(targetCountyId)) {
      a.targetCountyId = targetCountyId;
      a.marchProgress = 0;
      a.siegingCountyId = null;
      a.siegeProgress = 0;
    }
  }
  return state;
}

export function recruitMenAtArms(prev: GameState, type: MenAtArmsType): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const playerArmies = Object.values(state.armies).filter((a) => a.ownerId === state.playerId);
  const army =
    playerArmies.find((a) => !a.isMercenary && !a.isHolyOrder && !a.id.startsWith('army_ally_')) || playerArmies[0];
  const def = MEN_AT_ARMS_CATALOG[type];
  if (!player || !army || !def || player.gold < def.recruitCost) return prev;

  player.gold = Number((player.gold - def.recruitCost).toFixed(1));
  const existing = army.menAtArms.find((r) => r.type === type);
  if (existing) {
    existing.maxSize += def.menPerRank;
    existing.size += def.menPerRank;
  } else {
    army.menAtArms.push({
      id: uid('maa'),
      type,
      name: def.name,
      size: def.menPerRank,
      maxSize: def.menPerRank,
      damage: def.damage,
      toughness: def.toughness,
      siegePower: def.siegePower,
      monthlyUpkeep: def.monthlyUpkeep,
    });
  }
  return state;
}

export function sendGift(prev: GameState, targetId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || player.gold < 60) return prev;
  player.gold -= 60;
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) + 28, -100, 100);
  if (player.traits.includes('greedy')) player.stress = clamp(player.stress + 12, 0, 300);
  return state;
}

export function arrangeMarriage(prev: GameState, charAId: string, charBId: string): GameState {
  const state: GameState = structuredClone(prev);
  const a = state.characters[charAId];
  const b = state.characters[charBId];
  if (!a || !b || a.spouseId || b.spouseId || a.age < 16 || b.age < 16) return prev;
  a.spouseId = b.id;
  b.spouseId = a.id;
  a.opinionOverrides[b.id] = clamp((a.opinionOverrides[b.id] || 0) + 20, -100, 100);
  b.opinionOverrides[a.id] = clamp((b.opinionOverrides[a.id] || 0) + 20, -100, 100);
  const player = state.characters[state.playerId];
  if (player) player.prestige += 50;

  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Royal wedding bells rang as ${a.firstName} and ${b.firstName} joined houses in matrimony.`,
    category: 'dynasty',
  });

  state.pendingEvents.push({
    id: uid('evt'),
    title: `The Marriage of ${a.firstName} & ${b.firstName}`,
    category: 'Royal Nuptials',
    illustration: 'feast',
    body: `Beneath painted arches, lutes and long brass horns echoed as ${a.firstName} of ${state.dynasties[a.dynastyId]?.name} exchanged golden rings with ${b.firstName} of ${state.dynasties[b.dynastyId]?.name}.`,
    involvedCharacterIds: [a.id, b.id],
    options: [
      {
        id: 'opt_wedding_toast',
        label: 'Raise the Golden Goblet',
        effectSummary: '+40 Prestige · -15 Stress',
        prestigeDelta: 40,
        stressDelta: -15,
      },
    ],
  });
  return state;
}

export function unlockLifestylePerk(prev: GameState, perkId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const perk = LIFESTYLE_PERKS.find((p) => p.id === perkId);
  if (!player || !perk || player.unlockedPerks.includes(perkId)) return prev;
  if (player.lifestyleXp[perk.branch] < perk.costXp) return prev;
  player.lifestyleXp[perk.branch] -= perk.costXp;
  player.unlockedPerks.push(perkId);
  return state;
}

export function setLifestyleFocus(prev: GameState, branch: LifestyleBranch): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (player) player.lifestyleFocus = branch;
  return state;
}

export function unlockDynastyLegacy(prev: GameState, branch: DynastyLegacyBranch): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const dyn = player ? state.dynasties[player.dynastyId] : null;
  if (!dyn) return prev;
  const def = DYNASTY_LEGACIES.find((d) => d.branch === branch);
  if (!def) return prev;
  const currentMax = dyn.unlockedLegacies.filter((l) => l.branch === branch).reduce((m, l) => Math.max(m, l.tier), 0);
  const nextTier = def.tiers.find((t) => t.tier === currentMax + 1);
  if (!nextTier || dyn.renown < nextTier.costRenown) return prev;
  dyn.renown -= nextTier.costRenown;
  dyn.unlockedLegacies.push({ branch, tier: nextTier.tier });
  return state;
}

export function changeCrownAuthority(prev: GameState, level: CrownAuthority): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player || player.prestige < 100 || state.crownAuthority === level) return prev;
  player.prestige -= 100;
  state.crownAuthority = level;
  return state;
}

export function changeSuccessionLaw(prev: GameState, law: SuccessionLaw): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player || player.prestige < 150 || state.successionLaw === law) return prev;
  if (law === 'primogeniture' && state.crownAuthority < 3 && !hasInnovation(state, 'primogeniture_law')) return prev;
  player.prestige -= 150;
  state.successionLaw = law;
  return state;
}

export function handlePrisoner(
  prev: GameState,
  prisonerId: string,
  action: 'ransom' | 'execute' | 'release_hook' | 'torture' | 'convert' | 'banish'
): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const p = state.characters[prisonerId];
  if (!player || !p || p.imprisonedById !== player.id) return prev;

  if (action === 'ransom') {
    const val = p.rank === 'Emperor' ? 250 : p.rank === 'King' ? 180 : p.rank === 'Duke' ? 100 : 50;
    player.gold += val;
    p.imprisonedById = null;
  } else if (action === 'release_hook') {
    p.imprisonedById = null;
    const hId = uid('hook');
    state.hooks[hId] = {
      id: hId,
      ownerId: player.id,
      targetId: p.id,
      strength: 'strong',
      reason: 'Oath sworn upon release from the dungeon',
    };
  } else if (action === 'torture') {
    player.dread = clamp(player.dread + 18, 0, 100);
    p.health = Math.max(5, p.health - 18);
    p.opinionOverrides[player.id] = clamp((p.opinionOverrides[player.id] || 0) - 45, -100, 100);
    if (player.traits.includes('just')) player.stress = clamp(player.stress + 20, 0, 300);
    if (!hasActiveHookOn(state, player.id, p.id)) {
      const hId = uid('hook');
      state.hooks[hId] = {
        id: hId,
        ownerId: player.id,
        targetId: p.id,
        strength: 'strong',
        reason: 'Confession extracted in the royal dungeon',
      };
    }
    state.chronicle.unshift({
      id: uid('chr'),
      year: state.year,
      month: state.month,
      text: `${p.firstName} endured harsh interrogation in ${player.firstName}’s dungeons.`,
      category: 'intrigue',
    });
  } else if (action === 'convert') {
    p.faith = player.faith;
    p.imprisonedById = null;
    p.opinionOverrides[player.id] = clamp((p.opinionOverrides[player.id] || 0) - 5, -100, 100);
    player.piety += 35;
    for (const c of getDirectCounties(state, p.id)) {
      c.faith = player.faith;
    }
    state.chronicle.unshift({
      id: uid('chr'),
      year: state.year,
      month: state.month,
      text: `${p.titlePrefix} ${p.firstName} embraced ${player.faith} as condition of release.`,
      category: 'realm',
    });
  } else if (action === 'banish') {
    const seizedGold = Math.max(45, Math.round(p.gold * 0.85));
    player.gold += seizedGold;
    p.gold = Math.max(0, p.gold - seizedGold);
    p.imprisonedById = null;
    if (p.liegeId === player.id && p.rank === 'Baron') {
      p.liegeId = null;
    }
    player.dread = clamp(player.dread + 12, 0, 100);
    p.opinionOverrides[player.id] = clamp((p.opinionOverrides[player.id] || 0) - 50, -100, 100);
    state.chronicle.unshift({
      id: uid('chr'),
      year: state.year,
      month: state.month,
      text: `${p.firstName} was banished from court and stripped of ${seizedGold} gold.`,
      category: 'intrigue',
    });
  } else if (action === 'execute') {
    p.imprisonedById = null;
    player.dread = clamp(player.dread + 22, 0, 100);
    if (player.traits.includes('just')) player.stress = clamp(player.stress + 30, 0, 300);
    for (const v of getAllVassals(state, player.id)) {
      v.opinionOverrides[player.id] = clamp((v.opinionOverrides[player.id] || 0) - 10, -100, 100);
    }
    killCharacter(state, p.id, 'Royal Execution');
  }
  return state;
}

export function handleSecretAction(prev: GameState, secretId: string, action: 'blackmail' | 'expose'): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const sec = state.secrets[secretId];
  if (!player || !sec) return prev;

  if (action === 'blackmail') {
    const hId = uid('hook');
    state.hooks[hId] = {
      id: hId,
      ownerId: player.id,
      targetId: sec.ownerId,
      strength: 'strong',
      reason: sec.description,
    };
    const tgt = state.characters[sec.ownerId];
    if (tgt) tgt.opinionOverrides[player.id] = clamp((tgt.opinionOverrides[player.id] || 0) - 15, -100, 100);
  } else {
    sec.exposed = true;
    const tgt = state.characters[sec.ownerId];
    if (tgt) {
      tgt.prestige = Math.max(0, tgt.prestige - 90);
      tgt.opinionOverrides[player.id] = clamp((tgt.opinionOverrides[player.id] || 0) - 35, -100, 100);
    }
  }
  return state;
}

export function triggerMajorDecision(
  prev: GameState,
  decision: 'feast' | 'hunt' | 'pilgrimage' | 'royal_court' | 'tournament' | 'grand_tour'
): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player) return prev;

  if (decision === 'feast' && player.gold >= 60 && player.feastCooldown <= 0) {
    player.gold -= 60;
    player.feastCooldown = 18;
    for (const v of getAllVassals(state, player.id)) {
      v.opinionOverrides[player.id] = clamp((v.opinionOverrides[player.id] || 0) + 12, -100, 100);
    }
    state.pendingEvents.push({
      id: uid('evt'),
      title: 'The Grand Royal Banquet',
      category: 'Courtly Decision',
      illustration: 'feast',
      body: 'Long oak tables groan beneath spiced venison, golden goblets, and honeyed pastries while minstrels play beneath the gilded arches. Every lord in attendance raises a cup to your health.',
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_feast_toast',
          label: 'Toast the Loyalty of Your Vassals',
          effectSummary: '+55 Prestige · +12 Vassal Opinion · -25 Stress',
          prestigeDelta: 55,
          stressDelta: -25,
        },
        {
          id: 'opt_feast_diplomacy',
          label: 'Hold Midnight Counsel with Guests',
          effectSummary: 'Diplomacy 12+ · +85 Prestige · +20 Renown',
          requiredStat: { stat: 'diplomacy', min: 12 },
          prestigeDelta: 85,
          stressDelta: -20,
        },
      ],
    });
  } else if (decision === 'hunt' && player.gold >= 45 && player.huntCooldown <= 0) {
    player.gold -= 45;
    player.huntCooldown = 16;
    state.pendingEvents.push({
      id: uid('evt'),
      title: 'The White Hart of the Royal Chase',
      category: 'Royal Hunt',
      illustration: 'hunt',
      body: 'Hounds bay through frost-kissed oaks as your falcon circles overhead. Deep in a sun-dappled glade stands a great white hart, antlered like a crowned king.',
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_hunt_strike',
          label: 'Loose the Hunting Spear',
          effectSummary: '+65 Prestige · +25 Martial XP · -20 Stress',
          prestigeDelta: 65,
          stressDelta: -20,
        },
        {
          id: 'opt_hunt_spare',
          label: 'Spare the Noble Beast',
          effectSummary: '+45 Piety · -25 Stress',
          pietyDelta: 45,
          stressDelta: -25,
        },
      ],
    });
  } else if (decision === 'pilgrimage' && player.gold >= 70 && player.pilgrimageCooldown <= 0) {
    player.gold -= 70;
    player.pilgrimageCooldown = 24;
    state.pendingEvents.push({
      id: uid('evt'),
      title: 'Pilgrimage to the Sunlit Shrine',
      category: 'Sacred Journey',
      illustration: 'hunt',
      body: 'Walking barefoot the final league with a wooden staff, you kneel before the gilded reliquary. Monks chant ancient hymns as quiet grace settles upon your shoulders.',
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_pilgrim_pray',
          label: 'Keep Vigil Until Dawn',
          effectSummary: '+110 Piety · +25 Renown · -30 Stress',
          pietyDelta: 110,
          stressDelta: -30,
        },
      ],
    });
  } else if (decision === 'royal_court' && player.gold >= 50 && (player.royalCourtCooldown || 0) <= 0) {
    player.gold -= 50;
    player.royalCourtCooldown = 14;
    const vassals = getAllVassals(state, player.id);
    const petitioner = vassals[0] || Object.values(state.characters).find((c) => c.id !== player.id && c.isAlive);
    state.pendingEvents.push({
      id: uid('evt'),
      title: 'Hold Royal Court: Petitions Before the Throne',
      category: 'Throne Audience',
      illustration: 'throne',
      body: `The great doors of the throne hall swing wide as chroniclers, guildmasters, and ${petitioner ? `${petitioner.titlePrefix} ${petitioner.firstName}` : 'provincial nobles'} approach the dais bearing three urgent petitions for your royal judgment.`,
      involvedCharacterIds: [player.id, ...(petitioner ? [petitioner.id] : [])],
      options: [
        {
          id: 'opt_court_grandeur',
          label: 'Invest in Court Grandeur & Charter Roads',
          effectSummary: 'Stewardship 11+ · +90 Prestige · +1 Capital Development',
          requiredStat: { stat: 'stewardship', min: 11 },
          prestigeDelta: 90,
          customAction: 'develop_capital',
        },
        {
          id: 'opt_court_charm',
          label: `Embrace ${petitioner?.firstName || 'the Envoy'} as Trusted Sworn Friend`,
          effectSummary: '+60 Prestige · Make Friend · +25 Opinion',
          prestigeDelta: 60,
          opinionTargetId: petitioner?.id,
          opinionDelta: 25,
          customAction: 'make_friend',
        },
        {
          id: 'opt_court_artisan',
          label: 'Sponsor the Royal Armory & Scriptorium',
          effectSummary: 'Grants Masterwork Artifact · +50 Prestige',
          prestigeDelta: 50,
          customAction: 'grant_artifact',
        },
      ],
    });
  } else if (decision === 'tournament' && player.gold >= 95 && (player.tournamentCooldown || 0) <= 0) {
    player.gold -= 95;
    player.tournamentCooldown = 24;
    state.pendingEvents.push({
      id: uid('evt'),
      title: 'The Grand Tournament of the Realm',
      category: 'Grand Activity',
      illustration: 'battle',
      body: 'Hundreds of silk pavilions encircle the tilting lists beneath flapping heraldic banners. Knights, poets, and marshals await your royal opening across Joust, Melee, and Poetry Recital.',
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_tourn_joust',
          label: 'Ride in the Sovereign Joust Finals',
          effectSummary: 'Martial 12+ · +140 Prestige · Masterwork Prize Artifact',
          requiredStat: { stat: 'martial', min: 12 },
          prestigeDelta: 140,
          customAction: 'grant_artifact',
        },
        {
          id: 'opt_tourn_recital',
          label: 'Award the Laurel Wreath to Scholars & Bards',
          effectSummary: '+85 Prestige · +60 Piety · -30 Stress',
          prestigeDelta: 85,
          pietyDelta: 60,
          stressDelta: -30,
        },
      ],
    });
  } else if (decision === 'grand_tour' && player.gold >= 85 && (player.grandTourCooldown || 0) <= 0) {
    player.gold -= 85;
    player.grandTourCooldown = 24;
    for (const v of getAllVassals(state, player.id)) {
      v.opinionOverrides[player.id] = clamp((v.opinionOverrides[player.id] || 0) + 8, -100, 100);
    }
    state.pendingEvents.push({
      id: uid('evt'),
      title: 'Royal Progress & Grand Tour',
      category: 'Grand Activity',
      illustration: 'throne',
      body: 'With gilded baggage trains and trumpets, your court rides from province to province—auditing noble granaries, holding open assizes, and displaying imperial majesty before vassal strongholds.',
      involvedCharacterIds: [player.id],
      options: [
        {
          id: 'opt_tour_taxation',
          label: 'Collect Scutage & Audit Vassal Treasuries',
          effectSummary: '+195 Gold · +45 Prestige',
          goldDelta: 195,
          prestigeDelta: 45,
        },
        {
          id: 'opt_tour_majesty',
          label: 'Hold Splendid Assizes & Confirm Charters',
          effectSummary: '+140 Prestige · +20 Vassal Opinion · +1 Capital Development',
          prestigeDelta: 140,
          stressDelta: -20,
          customAction: 'develop_capital',
        },
        {
          id: 'opt_tour_intimidation',
          label: 'Parade Heavy Cavalry Through Discontent Lands',
          effectSummary: '+25 Dread · +75 Prestige · Faction Discontent Halved',
          dreadDelta: 25,
          prestigeDelta: 75,
        },
      ],
    });
  }

  return state;
}

// ============================================================================
// DEEP DIPLOMACY, CONTRACTS, TITLES, COUNTY/DUCHY MANAGEMENT & LIEGE ACTIONS
// ============================================================================

function consumeHook(state: GameState, ownerId: string, targetId: string) {
  const hook = hasActiveHookOn(state, ownerId, targetId);
  if (hook && state.hooks[hook.id]) {
    delete state.hooks[hook.id];
  }
}

export function formAlliance(prev: GameState, targetId: string, useHook = false): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.id === player.id) return prev;
  if (areAllied(state, player.id, target.id)) return prev;
  if (player.prestige < 75) return prev;

  const evalResult = evaluateDiplomaticAction(state, 'alliance', target.id, useHook);
  if (!evalResult.willAccept) return prev;

  if (useHook) consumeHook(state, player.id, target.id);
  player.prestige -= 75;
  state.alliances = state.alliances || {};
  const aId = uid('ally');
  state.alliances[aId] = {
    id: aId,
    memberAId: player.id,
    memberBId: target.id,
    pactType: 'alliance',
    reason: target.dynastyId === player.dynastyId ? 'Dynastic Blood Pact' : 'Sworn Diplomatic Alliance',
    formedYear: state.year,
  };
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) + 18, -100, 100);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} sealed a formal alliance with ${target.titlePrefix} ${target.firstName}.`,
    category: 'diplomacy',
  });
  return state;
}

export function breakAlliance(prev: GameState, targetId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || !state.alliances) return prev;

  let removed = false;
  for (const [aid, a] of Object.entries(state.alliances)) {
    if (
      (!a.pactType || a.pactType === 'alliance') &&
      ((a.memberAId === player.id && a.memberBId === target.id) || (a.memberAId === target.id && a.memberBId === player.id))
    ) {
      delete state.alliances[aid];
      removed = true;
    }
  }
  if (!removed) return prev;

  player.prestige = Math.max(0, player.prestige - 50);
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) - 45, -100, 100);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} dissolved the alliance with ${target.titlePrefix} ${target.firstName}.`,
    category: 'diplomacy',
  });
  return state;
}

export function signNonAggressionPact(prev: GameState, targetId: string, useHook = false): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.id === player.id) return prev;
  if (hasNonAggressionPact(state, player.id, target.id)) return prev;
  if (player.prestige < 30) return prev;

  const evalResult = evaluateDiplomaticAction(state, 'non_aggression', target.id, useHook);
  if (!evalResult.willAccept) return prev;

  if (useHook) consumeHook(state, player.id, target.id);
  player.prestige -= 30;
  state.alliances = state.alliances || {};
  const pId = uid('nap');
  state.alliances[pId] = {
    id: pId,
    memberAId: player.id,
    memberBId: target.id,
    pactType: 'non_aggression',
    reason: '10-Year Non-Aggression Charter',
    formedYear: state.year,
    expiresYear: state.year + 10,
  };
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) + 12, -100, 100);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} and ${target.titlePrefix} ${target.firstName} swore a 10-year Non-Aggression Pact.`,
    category: 'diplomacy',
  });
  return state;
}

export function exchangeWards(prev: GameState, targetId: string, useHook = false): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.id === player.id) return prev;
  if (hasWardExchange(state, player.id, target.id) || player.gold < 25) return prev;

  const evalResult = evaluateDiplomaticAction(state, 'ward_exchange', target.id, useHook);
  if (!evalResult.willAccept) return prev;

  if (useHook) consumeHook(state, player.id, target.id);
  player.gold -= 25;
  player.prestige += 25;
  player.lifestyleXp.diplomacy += 35;
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) + 20, -100, 100);
  state.alliances = state.alliances || {};
  const wId = uid('ward');
  state.alliances[wId] = {
    id: wId,
    memberAId: player.id,
    memberBId: target.id,
    pactType: 'ward_exchange',
    reason: 'Exchange of Noble Wards',
    formedYear: state.year,
    expiresYear: state.year + 8,
  };
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Royal wards were exchanged between ${player.firstName} and ${target.firstName} to deepen trust and scholarship.`,
    category: 'diplomacy',
  });
  return state;
}

export function sendWarSubsidies(prev: GameState, targetId: string, goldAmount = 120): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || player.gold < goldAmount) return prev;

  player.gold -= goldAmount;
  target.gold += goldAmount;
  const opGain = goldAmount >= 120 ? 48 : 26;
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) + opGain, -100, 100);
  player.prestige += Math.round(goldAmount * 0.25);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.firstName} dispatched ${goldAmount} gold in royal subsidies to aid ${target.titlePrefix} ${target.firstName}.`,
    category: 'diplomacy',
  });
  return state;
}

export function sendDiplomaticInsult(prev: GameState, targetId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.id === player.id) return prev;

  player.prestige += 25;
  player.dread = clamp(player.dread + 8, 0, 100);
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) - 35, -100, 100);
  if (!player.rivalIds.includes(target.id)) player.rivalIds.push(target.id);
  if (!target.rivalIds.includes(player.id)) target.rivalIds.push(player.id);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} issued a formal diplomatic rebuke to ${target.titlePrefix} ${target.firstName}.`,
    category: 'diplomacy',
  });
  return state;
}

export function proposeDiplomaticMarriage(
  prev: GameState,
  myCharId: string,
  theirCharId: string,
  theirRulerId: string,
  useHook = false
): GameState {
  const evalResult = evaluateDiplomaticAction(prev, 'marriage', theirRulerId, useHook);
  if (!evalResult.willAccept) return prev;

  let next = arrangeMarriage(prev, myCharId, theirCharId);
  if (next === prev) return prev;
  if (useHook) consumeHook(next, next.playerId, theirRulerId);

  const ruler = next.characters[theirRulerId];
  const player = next.characters[next.playerId];
  if (ruler && player && ruler.id !== player.id && !areAllied(next, player.id, ruler.id)) {
    next.alliances = next.alliances || {};
    const aId = uid('ally');
    next.alliances[aId] = {
      id: aId,
      memberAId: player.id,
      memberBId: ruler.id,
      pactType: 'alliance',
      reason: 'Marriage Alliance',
      formedYear: next.year,
    };
    ruler.opinionOverrides[player.id] = clamp((ruler.opinionOverrides[player.id] || 0) + 22, -100, 100);
  }
  return next;
}

export function sanctionFaithClaim(prev: GameState, countyId: string): GameState {
  if (prev.noFaithSystem) return prev;
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const county = state.counties[countyId];
  if (!player || !county || player.piety < 160 || player.claims.includes(countyId)) return prev;

  const holder = state.characters[county.holderId];
  if (!holder || holder.id === player.id) return prev;

  player.piety -= 160;
  player.claims.push(countyId);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `High clerics sanctioned ${player.titlePrefix} ${player.firstName}’s rightful claim upon ${county.name}.`,
    category: 'diplomacy',
  });
  return state;
}

export function excommunicateRival(prev: GameState, targetId: string): GameState {
  if (prev.noFaithSystem) return prev;
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.id === player.id) return prev;
  if (player.piety < 140 || player.faith !== target.faith) return prev;

  player.piety -= 140;
  target.prestige = Math.max(0, target.prestige - 120);
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) - 45, -100, 100);
  for (const v of getAllVassals(state, target.id)) {
    v.opinionOverrides[target.id] = clamp((v.opinionOverrides[target.id] || 0) - 22, -100, 100);
  }
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `At ${player.firstName}’s petition, religious authorities censured ${target.titlePrefix} ${target.firstName} before the faithful!`,
    category: 'diplomacy',
  });
  return state;
}

export function grantCountyTitle(prev: GameState, countyId: string, recipientId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const county = state.counties[countyId];
  const recipient = state.characters[recipientId];
  if (!player || !county || !recipient || county.holderId !== player.id || recipient.id === player.id) return prev;
  if (getDirectCounties(state, player.id).length <= 1) return prev;

  county.holderId = recipient.id;
  ensureTitlesRegistry(state);
  assignTitleHolder(state, county.id, recipient.id);
  if (recipient.rank === 'Baron') {
    recipient.rank = 'Count';
    recipient.titlePrefix = getLocalizedRankTitle('Count', recipient.faith, recipient.gender, recipient.isHeadOfFaith);
    recipient.primaryTitle = localizeTitleName(`County of ${county.name}`, recipient.faith);
    recipient.capitalCountyId = county.id;
  }
  recipient.liegeId = player.id;
  recipient.opinionOverrides[player.id] = clamp((recipient.opinionOverrides[player.id] || 0) + 30, -100, 100);
  player.prestige += 20;
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} invested ${recipient.firstName} with the County of ${county.name}.`,
    category: 'realm',
  });
  return state;
}

export function revokeCountyTitle(prev: GameState, countyId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const county = state.counties[countyId];
  if (!player || !county || state.crownAuthority < 2) return prev;
  const holder = state.characters[county.holderId];
  if (!holder || holder.id === player.id || !isSubjectOf(state, holder.id, player.id)) return prev;
  if (state.vassalContracts?.[holder.id]?.titleProtection) return prev;

  const hasClaim = player.claims.includes(countyId);
  const hook = hasActiveHookOn(state, player.id, holder.id);
  const isTyranny = !hasClaim && !hook;
  if (hook) consumeHook(state, player.id, holder.id);
  if (hasClaim) player.claims = player.claims.filter((id) => id !== countyId);

  county.holderId = player.id;
  ensureTitlesRegistry(state);
  assignTitleHolder(state, county.id, player.id);
  syncCharacterRankFromTitles(state, holder.id);
  holder.opinionOverrides[player.id] = clamp((holder.opinionOverrides[player.id] || 0) - 55, -100, 100);
  if (isTyranny) {
    for (const v of getAllVassals(state, player.id)) {
      v.opinionOverrides[player.id] = clamp((v.opinionOverrides[player.id] || 0) - 20, -100, 100);
    }
  }
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} revoked the County of ${county.name} from ${holder.firstName}${isTyranny ? ' (Tyranny)' : ''}.`,
    category: 'realm',
  });
  return state;
}

export function moveRealmCapital(prev: GameState, countyId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const county = state.counties[countyId];
  if (!player || !county || county.holderId !== player.id || player.capitalCountyId === countyId) return prev;
  if (player.prestige < 50) return prev;

  player.prestige -= 50;
  player.capitalCountyId = countyId;
  const playerArmy = Object.values(state.armies).find((a) => a.ownerId === player.id);
  if (playerArmy && !playerArmy.isRaised) {
    playerArmy.countyId = countyId;
  }
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} moved the royal seat and chancery to ${county.name}.`,
    category: 'realm',
  });
  return state;
}

export function callAllyToWar(prev: GameState, warId: string, allyId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const ally = state.characters[allyId];
  const war = state.wars[warId];
  if (!player || !ally || !war || !areAllied(state, player.id, ally.id)) return prev;
  if (player.prestige < 40) return prev;

  const armyKey = `army_ally_${ally.id}`;
  if (state.armies[armyKey]) return prev;

  player.prestige -= 40;
  const allySummary = getRealmSummary(state, ally.id);
  const levies = Math.max(550, Math.round(allySummary.maxLevies * 0.7));
  const playerArmy = Object.values(state.armies).find((a) => a.ownerId === player.id);
  state.armies[armyKey] = {
    id: armyKey,
    ownerId: player.id,
    name: `${ally.firstName}’s Allied Host`,
    countyId: ally.capitalCountyId || playerArmy?.countyId || 'thracia',
    targetCountyId: war.targetCountyId,
    marchProgress: 0,
    levies,
    maxLevies: levies,
    menAtArms: [
      {
        id: uid('maa'),
        type: 'armored_footmen',
        name: 'Allied Banner Guard',
        size: 150,
        maxSize: 150,
        damage: 32,
        toughness: 28,
        siegePower: 1,
        monthlyUpkeep: 0,
      },
    ],
    commanderId: ally.id,
    supplies: 100,
    isRaised: true,
    siegeProgress: 0,
    siegingCountyId: null,
  };
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${ally.titlePrefix} ${ally.firstName} answered the Call to Arms with ${levies} allied warriors!`,
    category: 'war',
  });
  return state;
}

export function offerVassalization(prev: GameState, targetId: string, useHook = false): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.liegeId || target.id === player.id) return prev;
  if (getRankOrder(player.rank) <= getRankOrder(target.rank)) return prev;
  if (player.prestige < 80) return prev;

  const evalResult = evaluateDiplomaticAction(state, 'vassalization', target.id, useHook);
  if (!evalResult.willAccept) return prev;

  if (useHook) consumeHook(state, player.id, target.id);
  player.prestige -= 80;
  target.liegeId = player.id;
  player.prestige += 110;
  const dyn = state.dynasties[player.dynastyId];
  if (dyn) dyn.renown += 30;
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${target.titlePrefix} ${target.firstName} knelt in fealty as a sworn vassal of ${player.primaryTitle}.`,
    category: 'diplomacy',
  });
  return state;
}

export function demandTribute(prev: GameState, targetId: string, useHook = false): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.id === player.id || target.liegeId) return prev;
  if (player.prestige < 50) return prev;

  const already = Object.values(state.tributaries || {}).some(
    (t) => t.suzerainId === player.id && t.tributaryId === target.id
  );
  if (already) return prev;

  const evalResult = evaluateDiplomaticAction(state, 'tribute', target.id, useHook);
  if (!evalResult.willAccept) return prev;

  if (useHook) consumeHook(state, player.id, target.id);
  player.prestige -= 50;
  const tributeGold = target.rank === 'Emperor' ? 15 : target.rank === 'King' ? 12 : target.rank === 'Duke' ? 8 : 5;
  state.tributaries = state.tributaries || {};
  const pId = uid('trib');
  state.tributaries[pId] = {
    id: pId,
    suzerainId: player.id,
    tributaryId: target.id,
    monthlyGold: tributeGold,
  };
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) - 10, -100, 100);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${target.titlePrefix} ${target.firstName} agreed to pay ${tributeGold} gold monthly tribute to ${player.firstName}.`,
    category: 'diplomacy',
  });
  return state;
}

export function createOrUsurpTitle(
  prev: GameState,
  targetRank: 'Duke' | 'King' | 'Emperor',
  countyId?: string
): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player) return prev;

  if (getRankOrder(player.rank) >= getRankOrder(targetRank)) return prev;
  const realmCount = getRealmCounties(state, player.id).length;

  const reqs =
    targetRank === 'Duke'
      ? { gold: 150, prestige: 120, counties: 2 }
      : targetRank === 'King'
      ? { gold: 300, prestige: 250, counties: 7 }
      : { gold: 600, prestige: 500, counties: 16 };

  if (player.gold < reqs.gold || player.prestige < reqs.prestige || realmCount < reqs.counties) {
    return prev;
  }

  const refCounty =
    (countyId ? state.counties[countyId] : null) ||
    state.counties[player.capitalCountyId || ''] ||
    Object.values(state.counties).find((c) => c.holderId === player.id);

  player.gold -= reqs.gold;
  player.prestige -= reqs.prestige;
  player.rank = targetRank;
  const playerIsCaliph = isMuslimCaliph(player.faith, player.isHeadOfFaith, player.primaryTitle);
  player.titlePrefix = getLocalizedRankTitle(targetRank, player.faith, player.gender, playerIsCaliph);
  const rawCreatedTitle =
    targetRank === 'Duke'
      ? refCounty?.duchyName || 'Duchy'
      : targetRank === 'King'
      ? refCounty?.deJureKingdom || 'Kingdom'
      : refCounty?.deJureEmpireName || 'Empire';
  player.primaryTitle = localizeTitleName(rawCreatedTitle, player.faith, playerIsCaliph);

  ensureTitlesRegistry(state);
  const createdTitleId =
    targetRank === 'Duke'
      ? refCounty?.duchyId
      : targetRank === 'King'
      ? refCounty?.deJureKingdomId
      : refCounty?.deJureEmpireId;
  if (createdTitleId && state.titles?.[createdTitleId]) {
    const prevHolderId = state.titles[createdTitleId].holderId;
    assignTitleHolder(state, createdTitleId, player.id);
    if (prevHolderId && prevHolderId !== player.id) {
      syncCharacterRankFromTitles(state, prevHolderId);
    }
  }

  if (targetRank === 'Emperor') {
    player.liegeId = null;
  } else if (player.liegeId) {
    const liege = state.characters[player.liegeId];
    if (liege && getRankOrder(liege.rank) <= getRankOrder(targetRank)) {
      player.liegeId = null;
    }
  }

  const dyn = state.dynasties[player.dynastyId];
  if (dyn) dyn.renown += targetRank === 'Emperor' ? 120 : targetRank === 'King' ? 75 : 40;

  state.pendingEvents.push({
    id: uid('evt'),
    title: `Coronation: ${targetRank} of ${player.primaryTitle}`,
    category: 'Title Ascendancy',
    illustration: 'throne',
    body: `With golden seal and solemn acclamation, ${player.firstName} ascends to the dignity of ${targetRank}, proclaiming ${player.primaryTitle} before assembled lords and clergy.`,
    involvedCharacterIds: [player.id],
    options: [
      {
        id: 'opt_ascend_oath',
        label: 'Proclaim the New Crown',
        effectSummary: '+120 Prestige · +40 Renown',
        prestigeDelta: 120,
      },
    ],
  });

  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.firstName} was proclaimed ${targetRank} of ${player.primaryTitle}!`,
    category: 'dynasty',
  });
  return state;
}

export function requestHeadOfFaithAid(prev: GameState): GameState {
  if (prev.noFaithSystem) return prev;
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player || player.piety < 100) return prev;
  player.piety -= 100;
  player.gold += 160;
  player.prestige += 25;
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Religious elders answered ${player.firstName}’s devotion with 160 gold in holy subsidies.`,
    category: 'diplomacy',
  });
  return state;
}

export function updateVassalContract(
  prev: GameState,
  vassalId: string,
  patch: Partial<VassalContract>
): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const vassal = state.characters[vassalId];
  if (!player || !vassal || vassal.liegeId !== player.id) return prev;

  state.vassalContracts = state.vassalContracts || {};
  const current: VassalContract = state.vassalContracts[vassalId] || {
    taxLevel: 'normal',
    levyLevel: 'normal',
    titleProtection: false,
  };
  state.vassalContracts[vassalId] = { ...current, ...patch };
  vassal.opinionOverrides[player.id] = clamp((vassal.opinionOverrides[player.id] || 0) - 8, -100, 100);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Feudal charter amended for ${vassal.titlePrefix} ${vassal.firstName}.`,
    category: 'realm',
  });
  return state;
}

export function payHomageToLiege(prev: GameState): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const liege = player?.liegeId ? state.characters[player.liegeId] : null;
  if (!player || !liege || player.gold < 40) return prev;

  player.gold -= 40;
  player.prestige += 65;
  const dyn = state.dynasties[player.dynastyId];
  if (dyn) dyn.renown += 15;
  liege.opinionOverrides[player.id] = clamp((liege.opinionOverrides[player.id] || 0) + 25, -100, 100);

  state.pendingEvents.push({
    id: uid('evt'),
    title: `Homage at ${liege.primaryTitle}`,
    category: 'Feudal Fealty',
    illustration: 'throne',
    body: `Kneeling before ${liege.titlePrefix} ${liege.firstName}, you clasp hands in formal homage and reaffirm your ancestral place among the realm’s foremost pillars.`,
    involvedCharacterIds: [player.id, liege.id],
    options: [
      {
        id: 'opt_homage_ok',
        label: 'Rise With Royal Favor',
        effectSummary: `+65 Prestige · +25 Liege Opinion · -10 Stress`,
        stressDelta: -10,
      },
    ],
  });
  return state;
}

export function declareIndependence(prev: GameState): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const liege = player?.liegeId ? state.characters[player.liegeId] : null;
  if (!player || !liege) return prev;
  if (player.prestige < 75) return prev;

  player.prestige -= 75;
  const targetCountyId = liege.capitalCountyId || Object.keys(state.counties)[0];
  const wId = uid('war');
  state.wars[wId] = {
    id: wId,
    name: `${player.firstName}’s War of Independence`,
    attackerId: player.id,
    defenderId: liege.id,
    casusBelli: 'independence',
    targetCountyId,
    warscore: 0,
    startYear: state.year,
    battlesWonAttacker: 0,
    battlesWonDefender: 0,
    recentBattles: [],
  };
  const army = Object.values(state.armies).find((a) => a.ownerId === player.id);
  if (army) army.isRaised = true;

  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} renounced fealty and launched a War of Independence against ${liege.firstName}!`,
    category: 'war',
  });
  return state;
}

// ============================================================================
// CULTURAL INNOVATIONS, ROYAL COURT, STRESS COPING, IMPRISONMENT, MERCS & GHW
// ============================================================================

export function setCulturalFascination(prev: GameState, innovationId: string): GameState {
  const state: GameState = structuredClone(prev);
  const def = INNOVATIONS.find((i) => i.id === innovationId);
  if (!def || def.minYear > state.year || hasInnovation(state, innovationId)) return prev;
  state.activeFascinationId = innovationId;
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Royal scholars redirected cultural fascination toward ${def.name}.`,
    category: 'realm',
  });
  return state;
}

export function setCourtAmenities(prev: GameState, level: 1 | 2 | 3): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player || (state.courtAmenitiesLevel || 1) === level) return prev;
  state.courtAmenitiesLevel = level;
  return state;
}

export function appointCourtPosition(
  prev: GameState,
  posId: CourtPositionId,
  charId: string | null
): GameState {
  const state: GameState = structuredClone(prev);
  state.courtPositions = state.courtPositions || {};
  if (!charId) {
    delete state.courtPositions[posId];
  } else {
    const ch = state.characters[charId];
    if (!ch || !ch.isAlive || ch.imprisonedById) return prev;
    state.courtPositions[posId] = charId;
  }
  return state;
}

export function commissionArtifact(prev: GameState): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player) return prev;
  const hasAntiquarian = Boolean(
    state.courtPositions?.antiquarian && state.characters[state.courtPositions.antiquarian]?.isAlive
  );
  const cost = hasAntiquarian ? 75 : 110;
  if (player.gold < cost) return prev;

  player.gold -= cost;
  player.prestige += 45;
  const pool = [
    { name: 'Silver-Chased Astrolabe', slot: 'book' as const, modifiers: { learning: 3, stewardship: 1 }, desc: 'Engraved celestial sphere crafted in the royal workshop.' },
    { name: 'Enameled Coronation Scepter', slot: 'regalia' as const, modifiers: { diplomacy: 3, martial: 1 }, desc: 'Gilded rod set with Mediterranean garnets.' },
    { name: 'Toledo-Forged Longsword', slot: 'weapon' as const, modifiers: { prowess: 5, martial: 2 }, desc: 'Balanced knightly blade inscribed with the dynastic motto.' },
    { name: 'Purple Silk Processional Standard', slot: 'banner' as const, modifiers: { diplomacy: 2, prowess: 2 }, desc: 'Embroidered standard borne before the sovereign.' },
  ];
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const artId = uid('art');
  state.artifacts[artId] = {
    id: artId,
    name: pick.name,
    slot: pick.slot,
    rarity: hasAntiquarian ? 'illustrious' : 'masterwork',
    description: pick.desc,
    ownerId: player.id,
    modifiers: pick.modifiers,
    monthlyPrestige: hasAntiquarian ? 0.6 : 0.35,
    vassalOpinion: hasAntiquarian ? 6 : 3,
  };
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Royal artisans completed the ${pick.name} for ${player.titlePrefix} ${player.firstName}.`,
    category: 'dynasty',
  });
  return state;
}

export function secludeCourt(prev: GameState): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player || player.gold < 35) return prev;
  player.gold -= 35;
  state.secludedUntilYear = state.year + 2;
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Gates barred at ${player.primaryTitle}: ${player.firstName} secluded the court from pestilence until ${state.year + 2} AD.`,
    category: 'realm',
  });
  return state;
}

export function disinheritChild(prev: GameState, childId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const child = state.characters[childId];
  const dyn = player ? state.dynasties[player.dynastyId] : null;
  if (!player || !child || !dyn || child.fatherId !== player.id && child.motherId !== player.id) return prev;
  if (player.prestige < 120 || dyn.renown < 75) return prev;

  state.disinheritedIds = state.disinheritedIds || [];
  if (state.disinheritedIds.includes(childId)) return prev;

  player.prestige -= 120;
  dyn.renown -= 75;
  state.disinheritedIds.push(childId);
  if (state.designatedHeirId === childId) state.designatedHeirId = null;
  child.opinionOverrides[player.id] = clamp((child.opinionOverrides[player.id] || 0) - 45, -100, 100);
  if (player.traits.includes('just')) player.stress = clamp(player.stress + 15, 0, 300);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} formally disinherited ${child.firstName} from succession.`,
    category: 'dynasty',
  });
  return state;
}

export function sendToMonastery(prev: GameState, childId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const child = state.characters[childId];
  if (!player || !child || child.spouseId || player.piety < 60) return prev;
  state.disinheritedIds = state.disinheritedIds || [];
  if (state.disinheritedIds.includes(childId)) return prev;

  player.piety -= 60;
  state.disinheritedIds.push(childId);
  if (!child.traits.includes('zealous')) child.traits.push('zealous');
  if (state.designatedHeirId === childId) state.designatedHeirId = null;
  child.opinionOverrides[player.id] = clamp((child.opinionOverrides[player.id] || 0) - 18, -100, 100);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${child.firstName} took sacred monastic vows, renouncing all worldly inheritance.`,
    category: 'dynasty',
  });
  return state;
}

export function designateHeir(prev: GameState, childId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const child = state.characters[childId];
  if (!player || !child || !child.isAlive || player.prestige < 100) return prev;
  if (state.crownAuthority < 4 && !hasInnovation(state, 'royal_prerogative')) return prev;
  if (state.disinheritedIds?.includes(childId)) return prev;

  player.prestige -= 100;
  state.designatedHeirId = childId;
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} proclaimed ${child.firstName} as Designated Heir to ${player.primaryTitle}.`,
    category: 'dynasty',
  });
  return state;
}

export function copeWithStress(prev: GameState, method: 'journal' | 'exercise' | 'confide'): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player || player.stress < 15 || player.prestige < 15) return prev;

  if (method === 'journal' && !player.traits.includes('journaler')) return prev;
  if (method === 'exercise' && !player.traits.includes('athletic')) return prev;
  if (method === 'confide' && player.friendIds.length === 0) return prev;

  player.prestige -= 15;
  player.stress = Math.max(0, player.stress - (method === 'exercise' ? 35 : 30));
  return state;
}

export function getImprisonChance(state: GameState, targetId: string): number {
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || !target.isAlive || target.imprisonedById) return 0;
  const pStats = getEffectiveStats(state, player.id);
  const tStats = getEffectiveStats(state, target.id);
  const guardBonus =
    state.courtPositions?.bodyguard && state.characters[state.courtPositions.bodyguard]?.isAlive ? 10 : 0;
  const hookBonus = hasActiveHookOn(state, player.id, target.id) ? 20 : 0;
  const rankPenalty = getRankOrder(target.rank) * 8;
  return clamp(55 + (pStats.intrigue - tStats.intrigue) * 3 + guardBonus + hookBonus - rankPenalty, 18, 95);
}

export function attemptImprisonment(prev: GameState, targetId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || !target.isAlive || target.imprisonedById || target.id === player.id) return prev;
  if (!isSubjectOf(state, target.id, player.id)) return prev;

  const hasClaim = getDirectCounties(state, target.id).some((c) => player.claims.includes(c.id));
  const exposedCrime = Object.values(state.secrets).some((s) => s.ownerId === target.id && s.exposed);
  const inFaction = Object.values(state.factions).some((f) => f.memberIds.includes(target.id));
  const hook = hasActiveHookOn(state, player.id, target.id);
  const isTyranny = !hasClaim && !exposedCrime && !inFaction && !hook;

  if (isTyranny) {
    for (const v of getAllVassals(state, player.id)) {
      v.opinionOverrides[player.id] = clamp((v.opinionOverrides[player.id] || 0) - 20, -100, 100);
    }
  }

  const chance = getImprisonChance(state, target.id);
  if (Math.random() * 100 < chance) {
    target.imprisonedById = player.id;
    player.dread = clamp(player.dread + 10, 0, 100);
    state.chronicle.unshift({
      id: uid('chr'),
      year: state.year,
      month: state.month,
      text: `${target.titlePrefix} ${target.firstName} was seized by royal guards and cast into the dungeon${isTyranny ? ' (Tyranny)' : ''}.`,
      category: 'intrigue',
    });
  } else {
    target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) - 65, -100, 100);
    if (getDirectCounties(state, target.id).length > 0) {
      const wId = uid('war');
      state.wars[wId] = {
        id: wId,
        name: `${target.firstName}’s War Against Tyranny`,
        attackerId: target.id,
        defenderId: player.id,
        casusBelli: 'liberty',
        targetCountyId: target.capitalCountyId || Object.keys(state.counties)[0],
        warscore: 0,
        startYear: state.year,
        battlesWonAttacker: 0,
        battlesWonDefender: 0,
        recentBattles: [],
      };
    }
    state.chronicle.unshift({
      id: uid('chr'),
      year: state.year,
      month: state.month,
      text: `${target.titlePrefix} ${target.firstName} evaded arrest and raised their banners in rebellion!`,
      category: 'war',
    });
  }
  return state;
}

export function assignArmyCommander(prev: GameState, armyId: string, charId: string): GameState {
  const state: GameState = structuredClone(prev);
  const army = state.armies[armyId];
  const cmdr = state.characters[charId];
  if (!army || army.ownerId !== state.playerId || !cmdr || !cmdr.isAlive || cmdr.imprisonedById) return prev;
  army.commanderId = charId;
  return state;
}

export function hireMercenaryCompany(prev: GameState, companyId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const def = MERCENARY_COMPANIES.find((c) => c.id === companyId);
  if (!player || !def || player.gold < def.hireCost || def.minYear > state.year) return prev;
  const armyKey = `army_${def.id}`;
  if (state.armies[armyKey]) return prev;

  player.gold -= def.hireCost;
  state.armies[armyKey] = {
    id: armyKey,
    ownerId: player.id,
    name: def.name,
    countyId: player.capitalCountyId || Object.keys(state.counties)[0],
    targetCountyId: null,
    marchProgress: 0,
    levies: def.levies,
    maxLevies: def.levies,
    menAtArms: [
      {
        id: uid('maa'),
        type: 'armored_footmen',
        name: def.maaName,
        size: def.maaCount,
        maxSize: def.maaCount,
        damage: def.maaDamage,
        toughness: 28,
        siegePower: def.maaSiege,
        monthlyUpkeep: 0,
      },
    ],
    commanderId: player.id,
    supplies: 100,
    isRaised: true,
    siegeProgress: 0,
    siegingCountyId: null,
    isMercenary: true,
    expiresYear: state.year + 3,
  };
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Hired the ${def.name} (${def.levies + def.maaCount} men) on a 3-year gold contract!`,
    category: 'war',
  });
  return state;
}

export function raiseHolyOrder(prev: GameState): GameState {
  if (prev.noFaithSystem) return prev;
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player || player.piety < 180) return prev;
  const armyKey = 'army_holy_order';
  if (state.armies[armyKey]) return prev;

  player.piety -= 180;
  const orderName = player.faith.includes('Islam')
    ? 'Ghazi Mujahidin Order'
    : player.faith.includes('Orthodox')
    ? 'Order of Saint Demetrius'
    : 'Knights of the Sacred Sepulchre';

  state.armies[armyKey] = {
    id: armyKey,
    ownerId: player.id,
    name: orderName,
    countyId: player.capitalCountyId || Object.keys(state.counties)[0],
    targetCountyId: null,
    marchProgress: 0,
    levies: 850,
    maxLevies: 850,
    menAtArms: [
      {
        id: uid('maa'),
        type: 'light_horsemen',
        name: 'Templar Heavy Knights',
        size: 300,
        maxSize: 300,
        damage: 44,
        toughness: 32,
        siegePower: 1.5,
        monthlyUpkeep: 0,
      },
    ],
    commanderId: player.id,
    supplies: 100,
    isRaised: true,
    siegeProgress: 0,
    siegingCountyId: null,
    isHolyOrder: true,
    expiresYear: state.year + 3,
  };
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Called forth the ${orderName} (1,150 zealot knights) under your banner!`,
    category: 'war',
  });
  return state;
}

export function pledgeToGreatHolyWar(prev: GameState): GameState {
  if (prev.noFaithSystem) return prev;
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const ghw = state.greatHolyWar;
  if (!player || !ghw || player.gold < 50 || ghw.pledgedIds.includes(player.id)) return prev;

  player.gold -= 50;
  player.piety += 150;
  player.prestige += 50;
  if (!player.traits.includes('holy_warrior')) player.traits.push('holy_warrior');
  ghw.pledgedIds.push(player.id);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} took the cross and pledged banners to the ${ghw.name}!`,
    category: 'war',
  });
  return state;
}

// ============================================================================
// FAITH CONVERSION, TERRITORY FAITH DECREES, CULTURE, GUARDIANS, RAIDING & DE JURE TITLES
// ============================================================================

export function getControlledHolySites(state: GameState, charId: string): string[] {
  const ruler = state.characters[charId];
  if (!ruler) return [];
  const fDef = getFaithDef(ruler.faith);
  const myTop = getTopLiegeId(state, charId);
  return fDef.holySites.filter((sid) => {
    const sc = state.counties[sid];
    return Boolean(sc && getTopLiegeId(state, sc.holderId) === myTop);
  });
}

export function getConvertFaithCost(state: GameState, targetFaith: string): number {
  const player = state.characters[state.playerId];
  if (!player || player.faith === targetFaith) return 0;
  const capFaith = player.capitalCountyId ? state.counties[player.capitalCountyId]?.faith : '';
  const spouseFaith = player.spouseId ? state.characters[player.spouseId]?.faith : '';
  if (capFaith === targetFaith || spouseFaith === targetFaith) return 60;
  const curDef = getFaithDef(player.faith);
  const tgtDef = getFaithDef(targetFaith);
  return curDef.family === tgtDef.family ? 90 : 185;
}

export function convertPlayerFaith(prev: GameState, targetFaith: string): GameState {
  if (prev.noFaithSystem) return prev;
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player || player.faith === targetFaith) return prev;
  const cost = getConvertFaithCost(state, targetFaith);
  if (player.piety < cost) return prev;

  const oldFaith = player.faith;
  player.piety = Number((player.piety - cost).toFixed(1));
  player.faith = targetFaith;

  // Spouse, direct wards/children, and loyal courtiers may convert alongside the sovereign
  let convertedFollowers = 0;
  for (const ch of Object.values(state.characters)) {
    if (!ch.isAlive || ch.id === player.id) continue;
    const isDirectFamily =
      ch.id === player.spouseId ||
      player.childIds.includes(ch.id) ||
      (ch.liegeId === player.id && ch.rank === 'Baron');
    if (isDirectFamily) {
      ch.faith = targetFaith;
      convertedFollowers += 1;
    } else if (ch.liegeId === player.id && getOpinion(state, ch.id, player.id).total >= 15) {
      ch.faith = targetFaith;
      convertedFollowers += 1;
    }
  }

  // Capital province also receives royal mission seed if directly held
  if (player.capitalCountyId && state.counties[player.capitalCountyId]?.holderId === player.id) {
    state.counties[player.capitalCountyId].faith = targetFaith;
  }

  state.pendingEvents.push({
    id: uid('evt'),
    title: `Confession of Faith: Embracing ${targetFaith}`,
    category: 'Sacred Conversion',
    illustration: 'throne',
    body: `Leaving ${oldFaith} behind, ${player.titlePrefix} ${player.firstName} takes solemn vows within the communion of ${targetFaith}. ${convertedFollowers} household nobles and vassals followed your sacred example.`,
    involvedCharacterIds: [player.id],
    options: [
      {
        id: 'opt_faith_confirm',
        label: `Proclaim ${targetFaith} Across the Realm`,
        effectSummary: '+50 Prestige · Capital Converted',
        prestigeDelta: 50,
      },
    ],
  });

  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} converted from ${oldFaith} to ${targetFaith} (${convertedFollowers} nobles joined).`,
    category: 'faith',
  });
  return state;
}

export function setCountyFaith(prev: GameState, countyId: string, targetFaith?: string): GameState {
  if (prev.noFaithSystem) return prev;
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const county = state.counties[countyId];
  if (!player || !county) return prev;
  if (getTopLiegeId(state, county.holderId) !== player.id) return prev;

  const desiredFaith = targetFaith || player.faith;
  if (county.faith === desiredFaith) return prev;
  const cost = desiredFaith === player.faith ? 45 : 75;
  if (player.piety < cost) return prev;

  player.piety = Number((player.piety - cost).toFixed(1));
  county.faith = desiredFaith;
  county.control = Math.max(40, county.control - 4);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `By sovereign decree, the churches and shrines of ${county.name} were established under ${desiredFaith}.`,
    category: 'faith',
  });
  return state;
}

export function enforceRealmFaithDecree(prev: GameState): GameState {
  if (prev.noFaithSystem) return prev;
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player) return prev;
  const targets = getDirectCounties(state, player.id).filter((c) => c.faith !== player.faith);
  if (targets.length === 0) return prev;
  const totalCost = Math.min(220, targets.length * 40);
  if (player.piety < totalCost) return prev;

  player.piety = Number((player.piety - totalCost).toFixed(1));
  for (const c of targets) {
    c.faith = player.faith;
  }
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Royal Religious Edict established ${player.faith} across all ${targets.length} directly held crown provinces.`,
    category: 'faith',
  });
  return state;
}

export function demandVassalConversion(prev: GameState, vassalId: string, useHook = false): GameState {
  if (prev.noFaithSystem) return prev;
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const vassal = state.characters[vassalId];
  if (!player || !vassal || !vassal.isAlive || vassal.faith === player.faith) return prev;
  if (!isSubjectOf(state, vassal.id, player.id)) return prev;

  const hook = useHook ? hasActiveHookOn(state, player.id, vassal.id) : null;
  const op = getOpinion(state, vassal.id, player.id).total;
  const pStats = getEffectiveStats(state, player.id);
  const score = op + pStats.learning * 2 + (hook ? 65 : 0) - (vassal.traits.includes('zealous') ? 35 : 0);
  if (score < 10) return prev;

  if (hook) consumeHook(state, player.id, vassal.id);
  vassal.faith = player.faith;
  if (vassal.capitalCountyId && state.counties[vassal.capitalCountyId]) {
    state.counties[vassal.capitalCountyId].faith = player.faith;
  }
  vassal.opinionOverrides[player.id] = clamp((vassal.opinionOverrides[player.id] || 0) - (hook ? 5 : 10), -100, 100);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${vassal.titlePrefix} ${vassal.firstName} accepted conversion to ${player.faith}.`,
    category: 'faith',
  });
  return state;
}

export function setCountyCulture(prev: GameState, countyId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const county = state.counties[countyId];
  if (!player || !county || getTopLiegeId(state, county.holderId) !== player.id) return prev;
  if (county.culture === player.culture || player.prestige < 60) return prev;

  player.prestige -= 60;
  county.culture = player.culture;
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Royal charters promoted ${player.culture} language and customs across ${county.name}.`,
    category: 'realm',
  });
  return state;
}

export function adoptLocalCulture(prev: GameState): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const cap = player?.capitalCountyId ? state.counties[player.capitalCountyId] : null;
  if (!player || !cap || cap.culture === player.culture || player.prestige < 75) return prev;

  player.prestige -= 75;
  const oldCulture = player.culture;
  player.culture = cap.culture;
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.firstName} adopted the local ${cap.culture} courtly culture (leaving ${oldCulture}).`,
    category: 'realm',
  });
  return state;
}

export function divergeCulture(prev: GameState, customName: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const cleanName = customName.trim().slice(0, 28);
  if (!player || !cleanName || cleanName === player.culture || player.prestige < 140) return prev;

  player.prestige -= 140;
  player.culture = cleanName;
  for (const c of getDirectCounties(state, player.id)) {
    c.culture = cleanName;
  }
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `A distinct ${cleanName} cultural identity emerged from ${player.titlePrefix} ${player.firstName}'s court!`,
    category: 'realm',
  });
  return state;
}

export function assignGuardian(
  prev: GameState,
  childId: string,
  guardianId: string,
  focus: LifestyleBranch
): GameState {
  const state: GameState = structuredClone(prev);
  const child = state.characters[childId];
  const guardian = state.characters[guardianId];
  if (!child || !child.isAlive || child.age >= 16) return prev;
  if (guardianId && (!guardian || !guardian.isAlive)) return prev;

  child.guardianId = guardianId || null;
  child.educationFocus = focus;
  return state;
}

export function inviteKnight(prev: GameState): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player || player.gold < 45) return prev;

  player.gold -= 45;
  const kId = uid('char');
  const knightNames = ['Valerius', 'Baldwin', 'Sigurd', 'Leo', 'Vahan', 'Tariq', 'Geoffrey', 'Rostislav', 'Hugh', 'Alaric'];
  const name = knightNames[Math.floor(Math.random() * knightNames.length)];
  const prowess = 13 + Math.floor(Math.random() * 7);
  const martial = 10 + Math.floor(Math.random() * 6);
  state.characters[kId] = {
    id: kId,
    firstName: name,
    titlePrefix: 'Sir',
    dynastyId: player.dynastyId,
    gender: 'male',
    age: 22 + Math.floor(Math.random() * 14),
    health: 92,
    isAlive: true,
    rank: 'Baron',
    primaryTitle: 'Sworn Royal Champion',
    liegeId: player.id,
    capitalCountyId: player.capitalCountyId,
    culture: player.culture,
    faith: player.faith,
    traits: ['brave', Math.random() < 0.5 ? 'scarred' : 'athletic'],
    baseStats: { diplomacy: 6, martial, stewardship: 6, intrigue: 5, learning: 6, prowess },
    gold: 10,
    prestige: 40,
    piety: 20,
    dread: 6,
    stress: 0,
    spouseId: null,
    fatherId: null,
    motherId: null,
    childIds: [],
    rivalIds: [],
    friendIds: [],
    opinionOverrides: { [player.id]: 35 },
    appearance: {
      skinTone: '#E5BC93',
      hairColor: '#3B281B',
      hairStyle: 'short',
      beardStyle: 'trimmed',
      outfitColor: '#7A3528',
      accentTrim: '#C89B3C',
    },
    imprisonedById: null,
    claims: [],
    lifestyleFocus: 'martial',
    lifestyleXp: { diplomacy: 0, martial: 0, stewardship: 0, intrigue: 0, learning: 0 },
    unlockedPerks: [],
    feastCooldown: 0,
    huntCooldown: 0,
    pilgrimageCooldown: 0,
  };
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Sir ${name} (Prowess ${prowess}) answered the royal summons and swore knightly fealty.`,
    category: 'war',
  });
  return state;
}

export function raidNeighborCounty(prev: GameState, countyId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const county = state.counties[countyId];
  if (!player || !county) return prev;
  if ((player.raidCooldown || 0) > 0) return prev;

  const myTop = getTopLiegeId(state, player.id);
  const targetTop = getTopLiegeId(state, county.holderId);
  if (myTop === targetTop) return prev;
  if (areAllied(state, player.id, targetTop) || getActiveTruce(state, player.id, targetTop)) return prev;

  const pStats = getEffectiveStats(state, player.id);
  if (!canFaithRaid(player.faith) && pStats.martial < 12) return prev;

  const lootGold = Math.round(35 + county.development * 1.8 + Math.random() * 20);
  player.gold = Number((player.gold + lootGold).toFixed(1));
  player.prestige += 40;
  player.dread = clamp(player.dread + 6, 0, 100);
  player.raidCooldown = 12;
  county.control = Math.max(15, county.control - 14);
  const holder = state.characters[targetTop];
  if (holder) {
    holder.opinionOverrides[player.id] = clamp((holder.opinionOverrides[player.id] || 0) - 22, -100, 100);
  }
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Raiding columns plundered ${county.name}, carrying off ${lootGold} gold and +40 Prestige!`,
    category: 'war',
  });
  return state;
}

export function isMuslimFaith(faith: string): boolean {
  return /islam|sunni|shia|ibadi|muslim/i.test(faith || '');
}

export function isZoroastrianFaith(faith: string): boolean {
  return /zoroastrian/i.test(faith || '');
}

export function isMuslimCaliph(faith: string, isHeadOfFaith = false, primaryTitle = ''): boolean {
  return isMuslimFaith(faith) && (isHeadOfFaith || /Caliphate/i.test(primaryTitle || ''));
}

export function getLocalizedRankTitle(
  rank: string,
  faith: string,
  gender: string = 'male',
  isHeadOfFaith = false
): string {
  const female = gender === 'female';
  if (isMuslimFaith(faith)) {
    if (isHeadOfFaith) return female ? 'Calipha' : 'Caliph';
    switch (rank) {
      case 'Emperor': return female ? 'Badshah Begum' : 'Badshah';
      case 'King': return female ? 'Sultana' : 'Sultan';
      case 'Duke': return female ? 'Emira' : 'Emir';
      case 'Count': return female ? 'Sheikha' : 'Sheikh';
      default: return female ? 'Walida' : 'Wali';
    }
  }
  if (isZoroastrianFaith(faith)) {
    switch (rank) {
      case 'Emperor': return female ? 'Shahbanu' : 'Shahanshah';
      case 'King': return female ? 'Banu' : 'Shah';
      case 'Duke': return female ? 'Satrapi' : 'Satrap';
      case 'Count': return female ? 'Marzbana' : 'Marzban';
      default: return female ? 'Lady' : 'Lord';
    }
  }
  switch (rank) {
    case 'Emperor': return female ? 'Empress' : 'Emperor';
    case 'King': return female ? 'Queen' : 'King';
    case 'Duke': return female ? 'Duchess' : 'Duke';
    case 'Count': return female ? 'Countess' : 'Count';
    default: return female ? 'Baroness' : 'Baron';
  }
}

export function getLocalizedTierName(tierOrRank: string, faith: string, isCaliphate = false): string {
  const key = (tierOrRank || '').toLowerCase();
  if (isMuslimFaith(faith)) {
    if (isCaliphate) return 'Caliphate';
    if (key === 'empire' || key === 'emperor') return 'Empire';
    if (key === 'kingdom' || key === 'king') return 'Sultanate';
    if (key === 'duchy' || key === 'duke') return 'Emirate';
    return 'Sheikhdom';
  }
  if (isZoroastrianFaith(faith)) {
    if (key === 'empire' || key === 'emperor') return 'Empire';
    if (key === 'kingdom' || key === 'king') return 'Shahdom';
    if (key === 'duchy' || key === 'duke') return 'Satrapy';
    return 'Marzbanate';
  }
  if (key === 'empire' || key === 'emperor') return 'Empire';
  if (key === 'kingdom' || key === 'king') return 'Kingdom';
  if (key === 'duchy' || key === 'duke') return 'Duchy';
  return 'County';
}

export function localizeTitleName(rawTitle: string, faith: string, isCaliphate = false): string {
  if (isMuslimFaith(faith)) {
    return rawTitle
      .replace(/^Empire of\b/i, isCaliphate ? 'Caliphate of' : 'Empire of')
      .replace(/^Kingdom of\b/i, isCaliphate ? 'Caliphate of' : 'Sultanate of')
      .replace(/^Duchy of\b/i, 'Emirate of')
      .replace(/^County of\b/i, 'Sheikhdom of')
      .replace(/^Taifa of\b/i, 'Emirate of');
  }
  if (isZoroastrianFaith(faith)) {
    return rawTitle
      .replace(/^Kingdom of\b/i, 'Shahdom of')
      .replace(/^Duchy of\b/i, 'Satrapy of')
      .replace(/^County of\b/i, 'Marzbanate of');
  }
  return rawTitle;
}

export interface DeJureTitleSummary {
  tier: 'duchy' | 'kingdom' | 'empire';
  titleId: string;
  titleName: string;
  heldCount: number;
  totalCount: number;
  requiredCount: number;
  goldCost: number;
  prestigeCost: number;
  canClaim: boolean;
  alreadyHeldByPlayer: boolean;
  isCreated: boolean;
  currentHolderId: string | null;
  currentHolderName: string | null;
  parentTitleName: string;
  childSummary: string;
}

export function getDeJureTitleSummaries(state: GameState, playerId: string): DeJureTitleSummary[] {
  const player = state.characters[playerId];
  if (!player) return [];
  const titles = getOrBuildTitles(state);
  const duchyBuckets: Record<string, { name: string; parent: string; total: number; held: number }> = {};
  const kingdomBuckets: Record<string, { name: string; parent: string; total: number; held: number; duchies: Set<string> }> = {};
  const empireBuckets: Record<string, { name: string; total: number; held: number; kingdoms: Set<string>; duchies: Set<string> }> = {};

  for (const c of Object.values(state.counties)) {
    const inRealm = getTopLiegeId(state, c.holderId) === playerId;
    if (!duchyBuckets[c.duchyId]) {
      duchyBuckets[c.duchyId] = { name: c.duchyName, parent: c.deJureKingdom, total: 0, held: 0 };
    }
    duchyBuckets[c.duchyId].total += 1;
    if (inRealm) duchyBuckets[c.duchyId].held += 1;

    if (!kingdomBuckets[c.deJureKingdomId]) {
      kingdomBuckets[c.deJureKingdomId] = { name: c.deJureKingdom, parent: c.deJureEmpireName, total: 0, held: 0, duchies: new Set() };
    }
    kingdomBuckets[c.deJureKingdomId].total += 1;
    kingdomBuckets[c.deJureKingdomId].duchies.add(c.duchyId);
    if (inRealm) kingdomBuckets[c.deJureKingdomId].held += 1;

    if (!empireBuckets[c.deJureEmpireId]) {
      empireBuckets[c.deJureEmpireId] = { name: c.deJureEmpireName, total: 0, held: 0, kingdoms: new Set(), duchies: new Set() };
    }
    empireBuckets[c.deJureEmpireId].total += 1;
    empireBuckets[c.deJureEmpireId].kingdoms.add(c.deJureKingdomId);
    empireBuckets[c.deJureEmpireId].duchies.add(c.duchyId);
    if (inRealm) empireBuckets[c.deJureEmpireId].held += 1;
  }

  const cWord = isMuslimFaith(player.faith) ? 'Sheikhdom' : 'County';
  const cPlural = isMuslimFaith(player.faith) ? 'Sheikhdoms' : 'Counties';
  const dWord = getLocalizedTierName('duchy', player.faith);
  const dPlural = dWord === 'Duchy' ? 'Duchies' : `${dWord}s`;
  const kWord = getLocalizedTierName('kingdom', player.faith);
  const kPlural = `${kWord}s`;

  const holderMeta = (tid: string) => {
    const hId = titles[tid]?.holderId || null;
    const hChar = hId ? state.characters[hId] : null;
    return {
      isCreated: Boolean(hId && hChar?.isAlive),
      currentHolderId: hChar?.isAlive ? hId : null,
      currentHolderName: hChar?.isAlive ? `${hChar.titlePrefix} ${hChar.firstName}` : null,
      heldByPlayer: hId === playerId,
    };
  };

  const results: DeJureTitleSummary[] = [];
  for (const [did, d] of Object.entries(duchyBuckets)) {
    const req = Math.max(1, Math.ceil(d.total * 0.5));
    if (d.held >= 1) {
      const locName = localizeTitleName(d.name, player.faith);
      const hm = holderMeta(did);
      const heldAlready = hm.heldByPlayer || player.primaryTitle === d.name || player.primaryTitle === locName;
      results.push({
        tier: 'duchy',
        titleId: did,
        titleName: locName,
        heldCount: d.held,
        totalCount: d.total,
        requiredCount: req,
        goldCost: 140,
        prestigeCost: 120,
        canClaim: d.held >= req && player.gold >= 140 && player.prestige >= 120 && !heldAlready,
        alreadyHeldByPlayer: heldAlready,
        isCreated: hm.isCreated,
        currentHolderId: hm.currentHolderId,
        currentHolderName: hm.currentHolderName,
        parentTitleName: localizeTitleName(d.parent, player.faith),
        childSummary: `${d.total} ${d.total === 1 ? cWord : cPlural}`,
      });
    }
  }
  for (const [kid, k] of Object.entries(kingdomBuckets)) {
    const req = Math.max(2, Math.ceil(k.total * 0.5));
    if (k.held >= 2) {
      const locName = localizeTitleName(k.name, player.faith);
      const hm = holderMeta(kid);
      const heldAlready = hm.heldByPlayer || player.primaryTitle === k.name || player.primaryTitle === locName;
      const dc = k.duchies.size;
      results.push({
        tier: 'kingdom',
        titleId: kid,
        titleName: locName,
        heldCount: k.held,
        totalCount: k.total,
        requiredCount: req,
        goldCost: 280,
        prestigeCost: 240,
        canClaim: k.held >= req && player.gold >= 280 && player.prestige >= 240 && !heldAlready,
        alreadyHeldByPlayer: heldAlready,
        isCreated: hm.isCreated,
        currentHolderId: hm.currentHolderId,
        currentHolderName: hm.currentHolderName,
        parentTitleName: localizeTitleName(k.parent, player.faith),
        childSummary: `${dc} ${dc === 1 ? dWord : dPlural} · ${k.total} ${cPlural}`,
      });
    }
  }
  for (const [eid, e] of Object.entries(empireBuckets)) {
    const req = Math.max(5, Math.ceil(e.total * 0.5));
    if (e.held >= 3) {
      const locName = localizeTitleName(e.name, player.faith);
      const hm = holderMeta(eid);
      const heldAlready = hm.heldByPlayer || player.primaryTitle === e.name || player.primaryTitle === locName;
      const kc = e.kingdoms.size;
      const dc = e.duchies.size;
      results.push({
        tier: 'empire',
        titleId: eid,
        titleName: locName,
        heldCount: e.held,
        totalCount: e.total,
        requiredCount: req,
        goldCost: 550,
        prestigeCost: 550,
        canClaim: e.held >= req && player.gold >= 550 && player.prestige >= 550 && !heldAlready,
        alreadyHeldByPlayer: heldAlready,
        isCreated: hm.isCreated,
        currentHolderId: hm.currentHolderId,
        currentHolderName: hm.currentHolderName,
        parentTitleName: '',
        childSummary: `${kc} ${kc === 1 ? kWord : kPlural} · ${dc} ${dc === 1 ? dWord : dPlural} · ${e.total} ${cPlural}`,
      });
    }
  }
  const tierOrd = (t: string) => (t === 'empire' ? 3 : t === 'kingdom' ? 2 : 1);
  return results.sort(
    (a, b) => Number(b.canClaim) - Number(a.canClaim) || tierOrd(b.tier) - tierOrd(a.tier) || b.heldCount / b.totalCount - a.heldCount / a.totalCount
  );
}

export function usurpOrCreateDeJureTitle(
  prev: GameState,
  tier: 'duchy' | 'kingdom' | 'empire',
  titleId: string
): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player) return prev;
  ensureTitlesRegistry(state);
  const list = getDeJureTitleSummaries(state, player.id);
  const summary = list.find((item) => item.tier === tier && item.titleId === titleId);
  if (!summary || !summary.canClaim) return prev;

  const prevHolderId = state.titles?.[titleId]?.holderId || null;
  const actionWord = prevHolderId && prevHolderId !== player.id ? 'usurped' : 'created';

  player.gold -= summary.goldCost;
  player.prestige -= summary.prestigeCost;
  if (state.titles?.[titleId]) {
    assignTitleHolder(state, titleId, player.id);
  }
  if (prevHolderId && prevHolderId !== player.id) {
    const former = state.characters[prevHolderId];
    if (former) {
      former.opinionOverrides[player.id] = clamp((former.opinionOverrides[player.id] || 0) - 50, -100, 100);
      syncCharacterRankFromTitles(state, prevHolderId);
    }
  }
  const newRank: Rank = tier === 'empire' ? 'Emperor' : tier === 'kingdom' ? 'King' : 'Duke';
  if (getRankOrder(newRank) >= getRankOrder(player.rank)) {
    player.rank = newRank;
    const isCaliph = isMuslimCaliph(player.faith, player.isHeadOfFaith, summary.titleName);
    player.titlePrefix = getLocalizedRankTitle(newRank, player.faith, player.gender, isCaliph);
    player.primaryTitle = summary.titleName;
  }
  const dyn = state.dynasties[player.dynastyId];
  if (dyn) dyn.renown += tier === 'empire' ? 150 : tier === 'kingdom' ? 75 : 40;

  if (player.liegeId) {
    const liege = state.characters[player.liegeId];
    if (liege && getRankOrder(liege.rank) <= getRankOrder(newRank)) {
      player.liegeId = null;
    }
  }

  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} ${actionWord} ${summary.titleName} (${summary.heldCount}/${summary.totalCount} provinces held)!`,
    category: 'dynasty',
  });
  return state;
}

// ============================================================================
// TRADE NETWORK, MERCHANT GUILD & COMMERCIAL CHARTER SYSTEM
// ============================================================================

export function hasTradeCharter(state: GameState, aId: string, bId: string): boolean {
  if (!aId || !bId || aId === bId) return false;
  return Object.values(state.alliances || {}).some(
    (a) =>
      a.pactType === 'trade_charter' &&
      (!a.expiresYear || a.expiresYear > state.year) &&
      ((a.memberAId === aId && a.memberBId === bId) || (a.memberAId === bId && a.memberBId === aId))
  );
}

export function hasDefensivePact(state: GameState, aId: string, bId: string): boolean {
  if (!aId || !bId || aId === bId) return false;
  return Object.values(state.alliances || {}).some(
    (a) =>
      a.pactType === 'defensive_pact' &&
      (!a.expiresYear || a.expiresYear > state.year) &&
      ((a.memberAId === aId && a.memberBId === bId) || (a.memberAId === bId && a.memberBId === aId))
  );
}

export function hasEmbargoBetween(state: GameState, aId: string, bId: string): boolean {
  if (!aId || !bId || aId === bId) return false;
  return Object.values(state.tradeEmbargoes || {}).some(
    (e) =>
      (e.imposerId === aId && e.targetId === bId) || (e.imposerId === bId && e.targetId === aId)
  );
}

export function getPlayerTradeNetworkMetrics(state: GameState) {
  const player = state.characters[state.playerId];
  const stats = getEffectiveStats(state, state.playerId);
  const ownedPosts = Object.values(state.tradePosts || {}).filter((p) => p.ownerId === state.playerId);
  const ownedRoutes = Object.values(state.tradeRoutes || {}).filter((r) => r.ownerId === state.playerId);
  const maxRoutes = 2 + Math.floor(stats.stewardship / 4) + (hasInnovation(state, 'banking_guilds') ? 2 : 0) + ownedPosts.length;
  const merchants = Object.values(state.merchants || {});
  return {
    player,
    ownedPosts,
    ownedRoutes,
    maxRoutes,
    merchants,
  };
}

export function buildOrUpgradeTradePost(prev: GameState, countyId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const county = state.counties[countyId];
  if (!player || !county) return prev;
  const topOwner = getTopLiegeId(state, county.holderId);
  const permitted = topOwner === player.id || hasTradeCharter(state, player.id, topOwner);
  if (!permitted) return prev;

  state.tradePosts = state.tradePosts || {};
  const existing = state.tradePosts[countyId];
  const cost = existing ? (existing.level === 1 ? 95 : 155) : 70;
  if (player.gold < cost) return prev;
  if (existing && existing.level >= 3) return prev;

  player.gold = Number((player.gold - cost).toFixed(1));
  if (existing) {
    existing.level = (existing.level + 1) as 1 | 2 | 3;
  } else {
    state.tradePosts[countyId] = {
      countyId,
      ownerId: player.id,
      level: 1,
      tollPolicy: 'standard',
      builtYear: state.year,
    };
  }
  player.prestige += 20;
  county.development = Math.min(50, county.development + 1);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} chartered a Guild Trading Post in ${county.name} (Tier ${state.tradePosts[countyId].level}).`,
    category: 'realm',
  });
  return state;
}

export function setTradePostPolicy(prev: GameState, countyId: string, tollPolicy: 'free' | 'standard' | 'heavy'): GameState {
  const state: GameState = structuredClone(prev);
  const post = state.tradePosts?.[countyId];
  if (!post || post.ownerId !== state.playerId) return prev;
  post.tollPolicy = tollPolicy;
  return state;
}

export function recruitMerchantAgent(prev: GameState, templateIdx?: number): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player || player.gold < 65) return prev;

  state.merchants = state.merchants || {};
  const chosen =
    typeof templateIdx === 'number' && MERCHANT_TEMPLATES[templateIdx]
      ? MERCHANT_TEMPLATES[templateIdx]
      : MERCHANT_TEMPLATES[Math.floor(Math.random() * MERCHANT_TEMPLATES.length)];

  const mId = uid('merch');
  state.merchants[mId] = {
    id: mId,
    name: chosen.name,
    originTitle: chosen.originTitle,
    culture: chosen.culture,
    stewardship: chosen.stewardship + Math.floor(Math.random() * 4),
    specialty: chosen.specialty,
    assignedRouteId: null,
    loyalty: 85,
  };
  player.gold -= 65;
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Master Merchant ${chosen.name} (${chosen.originTitle}) joined ${player.firstName}’s Commercial Guild.`,
    category: 'realm',
  });
  return state;
}

export function computeRouteMonthlyProfit(
  state: GameState,
  originCounty: County,
  destCounty: County
): { profit: number; corridorId: TradeCorridorId | null; commodity: TradeCommodityId } {
  const origCorr = getCountyCorridors(originCounty.id).map((c) => c.id);
  const destCorr = getCountyCorridors(destCounty.id);
  const shared = destCorr.find((c) => origCorr.includes(c.id)) || destCorr[0] || null;
  const distKm = Math.hypot(
    originCounty.capitalLonLat[0] - destCounty.capitalLonLat[0],
    originCounty.capitalLonLat[1] - destCounty.capitalLonLat[1]
  );
  const commodity = getCountyTradeCommodity(destCounty);
  const commVal = TRADE_COMMODITIES[commodity].baseValue;
  const devBonus = (originCounty.development + destCounty.development) * 0.08;
  const corridorMult = shared ? shared.bonusMultiplier : 1.0;
  const seaBonus = originCounty.isCoastal && destCounty.isCoastal ? 1.15 : 1.0;
  const profit = Number(
    clamp((commVal * 0.55 + Math.min(5, distKm * 0.14) + devBonus * 0.3) * corridorMult * seaBonus, 2.2, 16.5).toFixed(1)
  );
  return {
    profit,
    corridorId: shared?.id || null,
    commodity,
  };
}

export function establishTradeRoute(
  prev: GameState,
  originCountyId: string,
  destCountyId: string,
  merchantId?: string | null,
  escortLevel: 'unarmed' | 'armed_caravan' = 'unarmed'
): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const orig = state.counties[originCountyId];
  const dest = state.counties[destCountyId];
  if (!player || !orig || !dest || orig.id === dest.id) return prev;
  if (getTopLiegeId(state, orig.holderId) !== player.id) return prev;

  const { ownedRoutes, maxRoutes } = getPlayerTradeNetworkMetrics(state);
  if (ownedRoutes.length >= maxRoutes || player.gold < 80) return prev;

  const destTop = getTopLiegeId(state, dest.holderId);
  if (hasEmbargoBetween(state, player.id, destTop)) return prev;

  const { profit, corridorId, commodity } = computeRouteMonthlyProfit(state, orig, dest);
  player.gold -= 80;
  player.prestige += 25;

  const rId = uid('trd');
  state.tradeRoutes = state.tradeRoutes || {};
  state.tradeRoutes[rId] = {
    id: rId,
    ownerId: player.id,
    originCountyId,
    destCountyId,
    commodity,
    merchantId: merchantId || null,
    corridorId,
    escortLevel,
    monthlyProfit: profit,
    disrupted: false,
    establishedYear: state.year,
  };

  if (merchantId && state.merchants?.[merchantId]) {
    state.merchants[merchantId].assignedRouteId = rId;
  }

  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Chartered a new ${TRADE_COMMODITIES[commodity].name} trade caravan linking ${orig.name} and ${dest.name}.`,
    category: 'diplomacy',
  });
  return state;
}

export function assignMerchantToRoute(prev: GameState, routeId: string, merchantId: string | null): GameState {
  const state: GameState = structuredClone(prev);
  const route = state.tradeRoutes?.[routeId];
  if (!route || route.ownerId !== state.playerId) return prev;

  if (route.merchantId && state.merchants?.[route.merchantId]) {
    state.merchants[route.merchantId].assignedRouteId = null;
  }
  route.merchantId = merchantId;
  if (merchantId && state.merchants?.[merchantId]) {
    // Clear merchant from any old route
    for (const r of Object.values(state.tradeRoutes || {})) {
      if (r.id !== routeId && r.merchantId === merchantId) r.merchantId = null;
    }
    state.merchants[merchantId].assignedRouteId = routeId;
  }
  return state;
}

export function toggleRouteEscort(prev: GameState, routeId: string): GameState {
  const state: GameState = structuredClone(prev);
  const route = state.tradeRoutes?.[routeId];
  if (!route || route.ownerId !== state.playerId) return prev;
  route.escortLevel = route.escortLevel === 'armed_caravan' ? 'unarmed' : 'armed_caravan';
  return state;
}

export function dissolveTradeRoute(prev: GameState, routeId: string): GameState {
  const state: GameState = structuredClone(prev);
  const route = state.tradeRoutes?.[routeId];
  if (!route || route.ownerId !== state.playerId) return prev;
  if (route.merchantId && state.merchants?.[route.merchantId]) {
    state.merchants[route.merchantId].assignedRouteId = null;
  }
  delete state.tradeRoutes![routeId];
  return state;
}

// ============================================================================
// DIPLOMACY OVERHAUL: STANCES, TRADE CHARTERS, EMBARGOES, GUARANTEES, CONGRESS
// ============================================================================

export function setDiplomaticStance(prev: GameState, stance: DiplomaticStance): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player || state.diplomaticStance === stance) return prev;
  state.diplomaticStance = stance;
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} proclaimed a ${stance.toUpperCase()} Foreign Chancery Posture.`,
    category: 'diplomacy',
  });
  return state;
}

export function signTradeCharter(prev: GameState, targetId: string, useHook = false): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.id === player.id) return prev;
  if (hasTradeCharter(state, player.id, target.id) || player.gold < 40) return prev;

  const evalRes = evaluateDiplomaticAction(state, 'trade_charter', target.id, useHook);
  if (!evalRes.willAccept) return prev;

  if (useHook) consumeHook(state, player.id, target.id);
  player.gold -= 40;
  player.prestige += 20;
  state.alliances = state.alliances || {};
  const id = uid('tcht');
  state.alliances[id] = {
    id,
    memberAId: player.id,
    memberBId: target.id,
    pactType: 'trade_charter',
    reason: 'Imperial Commercial & Guild Charter',
    formedYear: state.year,
    expiresYear: state.year + 15,
  };
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) + 15, -100, 100);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Signed a 15-Year Commercial Trade Charter between ${player.primaryTitle} and ${target.primaryTitle}.`,
    category: 'diplomacy',
  });
  return state;
}

export function toggleTradeEmbargo(prev: GameState, targetId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.id === player.id) return prev;

  state.tradeEmbargoes = state.tradeEmbargoes || {};
  const existing = Object.values(state.tradeEmbargoes).find(
    (e) => e.imposerId === player.id && e.targetId === target.id
  );
  if (existing) {
    delete state.tradeEmbargoes[existing.id];
    target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) + 15, -100, 100);
    state.chronicle.unshift({
      id: uid('chr'),
      year: state.year,
      month: state.month,
      text: `${player.firstName} lifted the commercial embargo on ${target.primaryTitle}.`,
      category: 'diplomacy',
    });
    return state;
  }

  const id = uid('emb');
  state.tradeEmbargoes[id] = {
    id,
    imposerId: player.id,
    targetId: target.id,
    formedYear: state.year,
  };
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) - 30, -100, 100);
  target.gold = Math.max(0, target.gold - 30);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.firstName} imposed a strict Trade Embargo barring merchants of ${target.primaryTitle}!`,
    category: 'diplomacy',
  });
  return state;
}

export function formDefensivePact(prev: GameState, targetId: string, useHook = false): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.id === player.id || player.prestige < 45) return prev;
  if (hasDefensivePact(state, player.id, target.id)) return prev;

  const evalRes = evaluateDiplomaticAction(state, 'defensive_pact', target.id, useHook);
  if (!evalRes.willAccept) return prev;

  if (useHook) consumeHook(state, player.id, target.id);
  player.prestige -= 45;
  state.alliances = state.alliances || {};
  const id = uid('def');
  state.alliances[id] = {
    id,
    memberAId: player.id,
    memberBId: target.id,
    pactType: 'defensive_pact',
    reason: 'Mutual Defensive Coalition',
    formedYear: state.year,
    expiresYear: state.year + 15,
  };
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) + 16, -100, 100);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.firstName} and ${target.firstName} formed a 15-Year Defensive Pact against common aggressors.`,
    category: 'diplomacy',
  });
  return state;
}

export function guaranteeIndependence(prev: GameState, targetId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.liegeId || target.id === player.id) return prev;

  state.guarantees = state.guarantees || {};
  const existing = Object.values(state.guarantees).find(
    (g) => g.guarantorId === player.id && g.protectedId === target.id
  );
  if (existing) {
    delete state.guarantees[existing.id];
    return state;
  }

  if (player.prestige < 25) return prev;
  player.prestige -= 25;
  const gId = uid('guar');
  state.guarantees[gId] = {
    id: gId,
    guarantorId: player.id,
    protectedId: target.id,
    formedYear: state.year,
  };
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) + 20, -100, 100);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} solemnly guaranteed the independence of ${target.primaryTitle}.`,
    category: 'diplomacy',
  });
  return state;
}

export function demandHostage(prev: GameState, targetId: string, useHook = false): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.id === player.id || player.prestige < 40) return prev;

  const evalRes = evaluateDiplomaticAction(state, 'demand_hostage', target.id, useHook);
  if (!evalRes.willAccept) return prev;

  if (useHook) consumeHook(state, player.id, target.id);
  player.prestige -= 40;
  player.dread = clamp(player.dread + 6, 0, 100);
  state.alliances = state.alliances || {};
  const hId = uid('hst');
  state.alliances[hId] = {
    id: hId,
    memberAId: player.id,
    memberBId: target.id,
    pactType: 'hostage',
    reason: 'Noble Hostage Surety',
    formedYear: state.year,
    expiresYear: state.year + 10,
  };
  // Also add non-aggression protection
  const napId = uid('nap');
  state.alliances[napId] = {
    id: napId,
    memberAId: player.id,
    memberBId: target.id,
    pactType: 'non_aggression',
    reason: 'Hostage Deterrent Pact',
    formedYear: state.year,
    expiresYear: state.year + 10,
  };
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${target.titlePrefix} ${target.firstName} sent a noble kinsman as royal hostage to secure peace with ${player.firstName}.`,
    category: 'diplomacy',
  });
  return state;
}

export function negotiateBorderCountyPurchase(prev: GameState, countyId: string, useHook = false): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const county = state.counties[countyId];
  if (!player || !county) return prev;
  const sellerTopId = getTopLiegeId(state, county.holderId);
  const seller = state.characters[sellerTopId];
  if (!seller || seller.id === player.id) return prev;
  if (getDirectCounties(state, county.holderId).length <= 1 && county.holderId === seller.id) return prev;

  const goldPrice = 240 + county.development * 10;
  if (player.gold < goldPrice) return prev;
  const evalRes = evaluateDiplomaticAction(state, 'purchase_county', seller.id, useHook);
  if (!evalRes.willAccept) return prev;

  if (useHook) consumeHook(state, player.id, seller.id);
  player.gold -= goldPrice;
  seller.gold += goldPrice;
  const prevHolderId = county.holderId;
  county.holderId = player.id;
  ensureTitlesRegistry(state);
  assignTitleHolder(state, county.id, player.id);
  if (prevHolderId && prevHolderId !== player.id) {
    syncCharacterRankFromTitles(state, prevHolderId);
  }
  player.prestige += 45;
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `By peaceful treaty and ${goldPrice} gold, ${seller.firstName} ceded the County of ${county.name} to ${player.firstName}.`,
    category: 'diplomacy',
  });
  return state;
}

export function brokerForeignPeace(prev: GameState, warId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const war = state.wars[warId];
  if (!player || !war || war.attackerId === player.id || war.defenderId === player.id) return prev;
  if (player.prestige < 70) return prev;

  player.prestige -= 70;
  player.piety += 45;
  const dyn = state.dynasties[player.dynastyId];
  if (dyn) dyn.renown += 35;

  const atk = state.characters[war.attackerId];
  const def = state.characters[war.defenderId];
  if (atk) atk.opinionOverrides[player.id] = clamp((atk.opinionOverrides[player.id] || 0) + 18, -100, 100);
  if (def) def.opinionOverrides[player.id] = clamp((def.opinionOverrides[player.id] || 0) + 25, -100, 100);

  state.truces = state.truces || {};
  const tId = uid('trc');
  state.truces[tId] = {
    id: tId,
    partyAId: war.attackerId,
    partyBId: war.defenderId,
    untilYear: state.year + 5,
  };
  delete state.wars[warId];
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Imperial Mediation: ${player.titlePrefix} ${player.firstName} brokered a Peace Settlement ending ${war.name}.`,
    category: 'diplomacy',
  });
  return state;
}

export function sponsorRivalRebels(prev: GameState, targetId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!player || !target || target.id === player.id || player.gold < 110) return prev;

  player.gold -= 110;
  player.lifestyleXp.intrigue += 30;
  const targetCounties = getRealmCounties(state, target.id);
  for (const c of targetCounties.slice(0, 4)) {
    c.control = Math.max(20, c.control - 18);
    c.popularOpinion = Math.max(-50, c.popularOpinion - 15);
  }
  for (const v of getAllVassals(state, target.id)) {
    v.opinionOverrides[target.id] = clamp((v.opinionOverrides[target.id] || 0) - 18, -100, 100);
  }
  target.opinionOverrides[player.id] = clamp((target.opinionOverrides[player.id] || 0) - 35, -100, 100);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `Covert agents financed insurgent barons inside ${target.primaryTitle}, destabilizing ${target.firstName}’s realm.`,
    category: 'intrigue',
  });
  return state;
}

export function hostDiplomaticCongress(prev: GameState): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player || player.gold < 120 || (state.congressCooldown || 0) > 0) return prev;

  player.gold -= 120;
  player.prestige += 95;
  player.lifestyleXp.diplomacy += 65;
  state.congressCooldown = 24;

  let attendees = 0;
  for (const r of Object.values(state.characters)) {
    if (!r.isAlive || r.id === player.id || r.rank === 'Baron' || r.liegeId) continue;
    r.opinionOverrides[player.id] = clamp((r.opinionOverrides[player.id] || 0) + 14, -100, 100);
    attendees += 1;
  }

  state.pendingEvents.push({
    id: uid('evt'),
    title: 'The Grand Diplomatic Congress',
    category: 'Foreign Chancellery',
    illustration: 'feast',
    body: `Envoys and plenipotentiaries from ${attendees} sovereign realms assembled at ${state.counties[player.capitalCountyId || '']?.name || player.primaryTitle} under royal safe-conduct. Treaties were ratified, border disputes calmed, and merchants pledged fresh caravans.`,
    involvedCharacterIds: [player.id],
    options: [
      {
        id: 'opt_congress_trade',
        label: 'Ratify Trade & Peace Accords',
        effectSummary: '+40 Gold · +35 Prestige · Diplomacy XP',
        goldDelta: 40,
        prestigeDelta: 35,
      },
      {
        id: 'opt_congress_legitimacy',
        label: 'Demand Solemn Dynastic Recognition',
        effectSummary: '+60 Prestige · +20 Piety',
        prestigeDelta: 60,
        pietyDelta: 20,
      },
    ],
  });

  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} hosted a Grand Diplomatic Congress attended by ${attendees} foreign courts.`,
    category: 'diplomacy',
  });
  return state;
}

// ============================================================================
// SOVEREIGN CHEATS / CONSOLE OVERRIDE SYSTEM
// ============================================================================

export function cheatGrantResources(
  prev: GameState,
  deltas: { gold?: number; prestige?: number; piety?: number; renown?: number }
): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player) return prev;
  if (deltas.gold) player.gold = Number((player.gold + deltas.gold).toFixed(1));
  if (deltas.prestige) player.prestige = Number((player.prestige + deltas.prestige).toFixed(1));
  if (deltas.piety) player.piety = Number((player.piety + deltas.piety).toFixed(1));
  if (deltas.renown && state.dynasties[player.dynastyId]) {
    state.dynasties[player.dynastyId].renown = Number((state.dynasties[player.dynastyId].renown + deltas.renown).toFixed(1));
    state.dynasties[player.dynastyId].splendor = Number((state.dynasties[player.dynastyId].splendor + deltas.renown).toFixed(1));
  }
  return state;
}

export function cheatMaxRulerStats(prev: GameState, mode: 'max30' | 'plus5'): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player) return prev;
  const keys: (keyof Attributes)[] = ['diplomacy', 'martial', 'stewardship', 'intrigue', 'learning', 'prowess'];
  for (const k of keys) {
    player.baseStats[k] = mode === 'max30' ? Math.max(30, player.baseStats[k]) : player.baseStats[k] + 5;
  }
  return state;
}

export function cheatRestoreVitals(prev: GameState, ageDelta = 0): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player) return prev;
  player.health = 100;
  player.stress = 0;
  player.traits = player.traits.filter((t) => t !== 'wounded');
  if (ageDelta !== 0) {
    player.age = clamp(player.age + ageDelta, 16, 120);
  }
  return state;
}

export function cheatToggleFlag(prev: GameState, flag: 'cheatYesman'): GameState {
  const state: GameState = structuredClone(prev);
  state[flag] = !state[flag];
  return state;
}

export function cheatInstantComplete(prev: GameState): GameState {
  const state: GameState = structuredClone(prev);
  for (const county of Object.values(state.counties)) {
    if (county.constructing && getTopLiegeId(state, county.holderId) === state.playerId) {
      const existing = county.buildings.find((b) => b.type === county.constructing!.type);
      if (existing) existing.level = county.constructing.targetLevel;
      else county.buildings.push({ type: county.constructing.type, level: county.constructing.targetLevel });
      county.constructing = null;
    }
  }
  for (const sch of Object.values(state.schemes)) {
    if (sch.ownerId === state.playerId) sch.progress = 99;
  }
  if (state.activeFascinationId) {
    const unlocked = [...getUnlockedInnovations(state)];
    if (!unlocked.includes(state.activeFascinationId)) unlocked.push(state.activeFascinationId);
    state.unlockedInnovations = unlocked;
    state.innovationProgress = 0;
  }
  return state;
}

export function cheatMaxCounty(prev: GameState, countyId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const county = state.counties[countyId];
  if (!player || !county) return prev;
  county.development = 50;
  county.control = 100;
  county.popularOpinion = 50;
  county.faith = player.faith;
  county.culture = player.culture;
  for (const bType of ['castle_keep', 'guildhall', 'granary'] as BuildingType[]) {
    const ex = county.buildings.find((b) => b.type === bType);
    if (ex) ex.level = Math.max(ex.level, 3);
    else county.buildings.push({ type: bType, level: 3 });
  }
  return state;
}

export function cheatAnnexCounty(prev: GameState, countyId: string): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  const county = state.counties[countyId];
  if (!player || !county) return prev;
  const prevHolderId = county.holderId;
  county.holderId = player.id;
  ensureTitlesRegistry(state);
  assignTitleHolder(state, county.id, player.id);
  if (prevHolderId && prevHolderId !== player.id) {
    syncCharacterRankFromTitles(state, prevHolderId);
  }
  county.occupiedByWarId = null;
  county.occupiedByRulerId = null;
  county.control = 100;
  return state;
}

export function cheatWinAllWars(prev: GameState): GameState {
  let state: GameState = structuredClone(prev);
  const activePlayerWars = Object.values(state.wars).filter(
    (w) => w.attackerId === state.playerId || w.defenderId === state.playerId
  );
  for (const w of activePlayerWars) {
    const isAtk = w.attackerId === state.playerId;
    state.wars[w.id].warscore = isAtk ? 100 : -100;
    state = concludeWar(state, w.id, 'enforce');
  }
  return state;
}

export function cheatSpawnRetinue(prev: GameState): GameState {
  const state: GameState = structuredClone(prev);
  const player = state.characters[state.playerId];
  if (!player) return prev;
  let playerArmy = Object.values(state.armies).find(
    (a) => a.ownerId === state.playerId && !a.isMercenary && !a.isHolyOrder
  );
  if (!playerArmy) {
    const cap = player.capitalCountyId || Object.keys(state.counties)[0] || 'wessex_london';
    const armyId = uid('army');
    playerArmy = {
      id: armyId,
      ownerId: player.id,
      name: `${player.firstName}'s Royal Host`,
      countyId: cap,
      targetCountyId: null,
      marchProgress: 0,
      levies: 0,
      maxLevies: 0,
      menAtArms: [],
      commanderId: player.id,
      supplies: 100,
      isRaised: false,
      siegeProgress: 0,
      siegingCountyId: null,
    };
    state.armies[armyId] = playerArmy;
  }
  playerArmy.levies += 5000;
  playerArmy.maxLevies += 5000;
  const ex = playerArmy.menAtArms.find((m) => m.type === 'light_horsemen');
  if (ex) {
    ex.size += 500;
    ex.maxSize += 500;
  } else {
    playerArmy.menAtArms.push({
      id: uid('maa'),
      type: 'light_horsemen',
      name: 'Imperial Sovereign Guard',
      size: 500,
      maxSize: 500,
      damage: 45,
      toughness: 30,
      siegePower: 1,
      monthlyUpkeep: 0,
    });
  }
  return state;
}

// ============================================================================
// CK3-STYLE LANDED TITLE REGISTRY, RIGHTFUL LIEGE & TITLE MANAGEMENT
// ============================================================================

export function tierToRank(tier: TitleTier): Rank {
  return tier === 'empire' ? 'Emperor' : tier === 'kingdom' ? 'King' : tier === 'duchy' ? 'Duke' : 'Count';
}

export function rankToTier(rank: Rank): TitleTier | null {
  if (rank === 'Emperor') return 'empire';
  if (rank === 'King') return 'kingdom';
  if (rank === 'Duke') return 'duchy';
  if (rank === 'Count') return 'county';
  return null;
}

function tierRankValue(tier: TitleTier): number {
  return tier === 'empire' ? 4 : tier === 'kingdom' ? 3 : tier === 'duchy' ? 2 : 1;
}

export function buildTitlesRegistry(
  counties: Record<string, County>,
  characters: Record<string, Character>
): Record<string, LandedTitle> {
  const titles: Record<string, LandedTitle> = {};
  const countyList = Object.values(counties);

  const isSubjectLocal = (charId: string, liegeId: string): boolean => {
    const seen = new Set<string>();
    let curr: Character | undefined = characters[charId];
    while (curr && !seen.has(curr.id)) {
      if (curr.id === liegeId) return true;
      seen.add(curr.id);
      curr = curr.liegeId ? characters[curr.liegeId] : undefined;
    }
    return false;
  };

  const duchyCounties: Record<string, County[]> = {};
  const kingdomCounties: Record<string, County[]> = {};
  const empireCounties: Record<string, County[]> = {};

  for (const c of countyList) {
    titles[c.id] = {
      id: c.id,
      tier: 'county',
      name: /^County of\b/i.test(c.name) ? c.name : `County of ${c.name}`,
      deJureLiegeId: c.duchyId,
      holderId: c.holderId,
    };
    (duchyCounties[c.duchyId] ||= []).push(c);
    (kingdomCounties[c.deJureKingdomId] ||= []).push(c);
    (empireCounties[c.deJureEmpireId] ||= []).push(c);

    if (!titles[c.duchyId]) {
      titles[c.duchyId] = {
        id: c.duchyId,
        tier: 'duchy',
        name: c.duchyName,
        deJureLiegeId: c.deJureKingdomId,
        holderId: null,
      };
    }
    if (!titles[c.deJureKingdomId]) {
      titles[c.deJureKingdomId] = {
        id: c.deJureKingdomId,
        tier: 'kingdom',
        name: c.deJureKingdom,
        deJureLiegeId: c.deJureEmpireId,
        holderId: null,
      };
    }
    if (!titles[c.deJureEmpireId]) {
      titles[c.deJureEmpireId] = {
        id: c.deJureEmpireId,
        tier: 'empire',
        name: c.deJureEmpireName,
        deJureLiegeId: null,
        holderId: null,
      };
    }
  }

  // Assign Duchy holders (CK3: single Duke over duchy, or King/Emperor holding >=50% demesne)
  for (const [did, dList] of Object.entries(duchyCounties)) {
    let chosenDuke: string | null = null;
    for (const c of dList) {
      const h = characters[c.holderId];
      if (h?.isAlive && h.rank === 'Duke') {
        chosenDuke = h.id;
        break;
      }
      if (h?.isAlive && h.rank === 'Count' && h.liegeId && characters[h.liegeId]?.isAlive && characters[h.liegeId].rank === 'Duke') {
        chosenDuke = h.liegeId;
        break;
      }
    }
    if (chosenDuke) {
      titles[did].holderId = chosenDuke;
      continue;
    }
    const directCounts: Record<string, number> = {};
    for (const c of dList) {
      const h = characters[c.holderId];
      if (h?.isAlive && getRankOrder(h.rank) >= 3) {
        directCounts[h.id] = (directCounts[h.id] || 0) + 1;
      }
    }
    const bestHigh = Object.entries(directCounts).sort((a, b) => b[1] - a[1])[0];
    if (bestHigh && bestHigh[1] >= Math.ceil(dList.length * 0.5)) {
      titles[did].holderId = bestHigh[0];
    }
  }

  // Assign Kingdom holders (CK3: King-rank rulers hold their capital / plurality kingdom)
  const assignedKings = new Set<string>();
  const kings = Object.values(characters).filter((c) => c.isAlive && c.rank === 'King');
  for (const k of kings) {
    const capCounty = k.capitalCountyId ? counties[k.capitalCountyId] : undefined;
    if (capCounty && titles[capCounty.deJureKingdomId] && !titles[capCounty.deJureKingdomId].holderId) {
      titles[capCounty.deJureKingdomId].holderId = k.id;
      assignedKings.add(k.id);
    }
  }
  for (const [kid, kList] of Object.entries(kingdomCounties)) {
    if (titles[kid].holderId) continue;
    const candidates = kings
      .filter((k) => !assignedKings.has(k.id))
      .map((k) => ({
        id: k.id,
        count: kList.filter((c) => isSubjectLocal(c.holderId, k.id)).length,
      }))
      .filter((x) => x.count >= 2)
      .sort((a, b) => b.count - a.count);
    if (candidates[0]) {
      titles[kid].holderId = candidates[0].id;
      assignedKings.add(candidates[0].id);
    }
  }

  // Assign Empire holders (CK3: Emperor-rank rulers hold their capital / plurality empire)
  const assignedEmps = new Set<string>();
  const emps = Object.values(characters).filter((c) => c.isAlive && c.rank === 'Emperor');
  for (const e of emps) {
    const capCounty = e.capitalCountyId ? counties[e.capitalCountyId] : undefined;
    if (capCounty && titles[capCounty.deJureEmpireId] && !titles[capCounty.deJureEmpireId].holderId) {
      titles[capCounty.deJureEmpireId].holderId = e.id;
      assignedEmps.add(e.id);
    }
  }
  for (const [eid, eList] of Object.entries(empireCounties)) {
    if (titles[eid].holderId) continue;
    const candidates = emps
      .filter((e) => !assignedEmps.has(e.id))
      .map((e) => ({
        id: e.id,
        count: eList.filter((c) => isSubjectLocal(c.holderId, e.id)).length,
      }))
      .filter((x) => x.count >= 5)
      .sort((a, b) => b.count - a.count);
    if (candidates[0]) {
      titles[eid].holderId = candidates[0].id;
      assignedEmps.add(candidates[0].id);
    }
  }

  return titles;
}

const titlesByHolderCache = new WeakMap<Record<string, LandedTitle>, Map<string, LandedTitle[]>>();

function getTitlesByHolderIndex(titles: Record<string, LandedTitle>): Map<string, LandedTitle[]> {
  let index = titlesByHolderCache.get(titles);
  if (!index) {
    index = new Map<string, LandedTitle[]>();
    for (const t of Object.values(titles)) {
      if (!t.holderId) continue;
      let list = index.get(t.holderId);
      if (!list) {
        list = [];
        index.set(t.holderId, list);
      }
      list.push(t);
    }
    for (const list of index.values()) {
      list.sort((a, b) => tierRankValue(b.tier) - tierRankValue(a.tier) || a.name.localeCompare(b.name));
    }
    titlesByHolderCache.set(titles, index);
  }
  return index;
}

export function invalidateTitlesCache(titles?: Record<string, LandedTitle> | null): void {
  if (titles) titlesByHolderCache.delete(titles);
}

export function assignTitleHolder(state: GameState, titleId: string, newHolderId: string | null): void {
  ensureTitlesRegistry(state);
  const title = state.titles?.[titleId];
  if (!title || title.holderId === newHolderId) return;
  title.holderId = newHolderId;
  titlesByHolderCache.delete(state.titles!);
}

export function getOrBuildTitles(state: GameState): Record<string, LandedTitle> {
  if (state.titles && Object.keys(state.titles).length > 0) return state.titles;
  return buildTitlesRegistry(state.counties, state.characters);
}

export function ensureTitlesRegistry(state: GameState): void {
  if (!state.titles || Object.keys(state.titles).length === 0) {
    state.titles = buildTitlesRegistry(state.counties, state.characters);
  }
}

export function getHeldTitles(state: GameState, charId: string): LandedTitle[] {
  const titles = getOrBuildTitles(state);
  const list = getTitlesByHolderIndex(titles).get(charId);
  return list ? [...list] : [];
}

export function getHighestHeldTier(state: GameState, charId: string): TitleTier | null {
  const held = getHeldTitles(state, charId);
  return held[0]?.tier || null;
}

export function getCapitalDuchyId(state: GameState, charId: string): string | null {
  const c = state.characters[charId];
  if (!c) return null;
  if (c.capitalCountyId && state.counties[c.capitalCountyId]) {
    return state.counties[c.capitalCountyId].duchyId;
  }
  return Object.values(state.counties).find((cnt) => cnt.holderId === charId)?.duchyId || null;
}

export function getTooManyDuchiesPenalty(
  state: GameState,
  charId: string
): { heldCount: number; limit: number; extraCount: number; penalty: number } {
  const c = state.characters[charId];
  if (!c || getRankOrder(c.rank) < 3) {
    return { heldCount: 0, limit: 2, extraCount: 0, penalty: 0 };
  }
  const duchyCount = getHeldTitles(state, charId).filter((t) => t.tier === 'duchy').length;
  const limit = 2;
  const extraCount = Math.max(0, duchyCount - limit);
  return {
    heldCount: duchyCount,
    limit,
    extraCount,
    penalty: extraCount * -15,
  };
}

export function isRightfulLiege(
  state: GameState,
  vassalId: string,
  liegeId: string
): { isRightful: boolean; expectedTitleName: string | null } {
  const vassal = state.characters[vassalId];
  const liege = state.characters[liegeId];
  if (!vassal || !liege || vassal.rank === 'Baron') {
    return { isRightful: true, expectedTitleName: null };
  }
  const titles = getOrBuildTitles(state);
  const vTier = rankToTier(vassal.rank);
  const held = getHeldTitles(state, vassalId);
  const vCaliph = isMuslimCaliph(vassal.faith, vassal.isHeadOfFaith, vassal.primaryTitle);
  const primary =
    held.find((t) => t.tier === vTier && (t.name === vassal.primaryTitle || localizeTitleName(t.name, vassal.faith, vCaliph) === vassal.primaryTitle)) ||
    held.find((t) => t.tier === vTier) ||
    held[0];
  if (!primary || !primary.deJureLiegeId) {
    return { isRightful: true, expectedTitleName: null };
  }

  let curId: string | null = primary.deJureLiegeId;
  const immediate = curId ? titles[curId] : undefined;
  let hops = 0;
  while (curId && hops < 3) {
    const ancestor: LandedTitle | undefined = titles[curId];
    if (!ancestor) break;
    if (ancestor.holderId === liegeId) {
      return { isRightful: true, expectedTitleName: ancestor.name };
    }
    if (ancestor.holderId && ancestor.holderId !== liegeId && ancestor.holderId !== vassalId) {
      return { isRightful: false, expectedTitleName: ancestor.name };
    }
    curId = ancestor.deJureLiegeId;
    hops++;
  }
  return {
    isRightful: false,
    expectedTitleName: immediate?.name || null,
  };
}

export function getLiegeHoldsDeJureDuchyPenalty(
  state: GameState,
  vassalId: string,
  liegeId: string
): { penalty: number; duchyName: string | null } {
  const vassal = state.characters[vassalId];
  const liege = state.characters[liegeId];
  if (!vassal || !liege || vassal.rank !== 'Count') {
    return { penalty: 0, duchyName: null };
  }
  const titles = getOrBuildTitles(state);
  const capCounty = vassal.capitalCountyId ? state.counties[vassal.capitalCountyId] : undefined;
  if (!capCounty) return { penalty: 0, duchyName: null };
  const duchyTitle = titles[capCounty.duchyId];
  if (!duchyTitle || duchyTitle.holderId !== liegeId) {
    return { penalty: 0, duchyName: null };
  }
  const liegeCapDuchyId = getCapitalDuchyId(state, liegeId);
  if (liegeCapDuchyId === duchyTitle.id) {
    return { penalty: 0, duchyName: null };
  }
  return { penalty: -25, duchyName: localizeTitleName(duchyTitle.name, vassal.faith) };
}

export function getTitleChainForCounty(
  state: GameState,
  countyId: string
): { tier: TitleTier; title: LandedTitle; holder: Character | null }[] {
  const county = state.counties[countyId];
  if (!county) return [];
  const titles = getOrBuildTitles(state);
  const ids: string[] = [county.id, county.duchyId, county.deJureKingdomId, county.deJureEmpireId];
  return ids
    .map((id) => titles[id])
    .filter((t): t is LandedTitle => Boolean(t))
    .map((t) => ({
      tier: t.tier,
      title: t,
      holder: t.holderId && state.characters[t.holderId]?.isAlive ? state.characters[t.holderId] : null,
    }));
}

export function syncCharacterRankFromTitles(state: GameState, charId: string): void {
  const ch = state.characters[charId];
  if (!ch || !ch.isAlive) return;
  const held = getHeldTitles(state, charId);
  const chCaliph = isMuslimCaliph(ch.faith, ch.isHeadOfFaith, ch.primaryTitle);
  if (held.length === 0) {
    const hasLand = Object.values(state.counties).some((c) => c.holderId === charId);
    if (!hasLand && getAllVassals(state, charId).length === 0) {
      ch.rank = 'Baron';
      ch.titlePrefix = getLocalizedRankTitle('Baron', ch.faith, ch.gender, false);
    }
    return;
  }
  const topTier = held[0].tier;
  const newRank = tierToRank(topTier);
  ch.rank = newRank;
  ch.titlePrefix = getLocalizedRankTitle(newRank, ch.faith, ch.gender, chCaliph);
  const sameTier = held.filter((t) => t.tier === topTier);
  const matchesExisting = sameTier.some(
    (t) => t.name === ch.primaryTitle || localizeTitleName(t.name, ch.faith, chCaliph) === ch.primaryTitle
  );
  if (!matchesExisting) {
    ch.primaryTitle = localizeTitleName(sameTier[0].name, ch.faith, chCaliph);
  }
  if (ch.liegeId) {
    const liege = state.characters[ch.liegeId];
    if (!liege || getRankOrder(liege.rank) <= getRankOrder(ch.rank)) {
      ch.liegeId = null;
    }
  }
}

export function setPrimaryTitle(prev: GameState, titleId: string): GameState {
  const state: GameState = structuredClone(prev);
  ensureTitlesRegistry(state);
  const player = state.characters[state.playerId];
  const title = state.titles?.[titleId];
  if (!player || !title || title.holderId !== player.id) return prev;
  const topTier = getHighestHeldTier(state, player.id);
  if (title.tier !== topTier) return prev;
  const pCaliph = isMuslimCaliph(player.faith, player.isHeadOfFaith, player.primaryTitle);
  player.primaryTitle = localizeTitleName(title.name, player.faith, pCaliph);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} proclaimed ${player.primaryTitle} as the primary crown title.`,
    category: 'realm',
  });
  return state;
}

export function grantLandedTitle(prev: GameState, titleId: string, recipientId: string): GameState {
  const state: GameState = structuredClone(prev);
  ensureTitlesRegistry(state);
  const title = state.titles?.[titleId];
  const player = state.characters[state.playerId];
  const recipient = state.characters[recipientId];
  if (!title || !player || !recipient || title.holderId !== player.id || recipient.id === player.id) return prev;
  if (title.tier === 'county') {
    return grantCountyTitle(prev, title.id, recipientId);
  }
  const playerTopTier = getHighestHeldTier(state, player.id);
  if (playerTopTier && tierRankValue(title.tier) >= tierRankValue(playerTopTier)) {
    const sameTierHeld = getHeldTitles(state, player.id).filter((t) => t.tier === title.tier);
    if (sameTierHeld.length <= 1) return prev;
  }

  assignTitleHolder(state, title.id, recipient.id);
  if (title.tier === 'duchy') {
    for (const c of Object.values(state.counties)) {
      if (c.duchyId !== title.id) continue;
      const holder = state.characters[c.holderId];
      if (holder?.isAlive && holder.id !== player.id && holder.id !== recipient.id && holder.rank === 'Count' && holder.liegeId === player.id) {
        holder.liegeId = recipient.id;
      }
    }
  }
  if (getRankOrder(tierToRank(title.tier)) > getRankOrder(recipient.rank)) {
    recipient.rank = tierToRank(title.tier);
    const recCaliph = isMuslimCaliph(recipient.faith, recipient.isHeadOfFaith, title.name);
    recipient.titlePrefix = getLocalizedRankTitle(recipient.rank, recipient.faith, recipient.gender, recCaliph);
    recipient.primaryTitle = localizeTitleName(title.name, recipient.faith, recCaliph);
  }
  if (getRankOrder(player.rank) > getRankOrder(recipient.rank)) {
    recipient.liegeId = player.id;
  }
  recipient.opinionOverrides[player.id] = clamp((recipient.opinionOverrides[player.id] || 0) + 40, -100, 100);
  syncCharacterRankFromTitles(state, player.id);
  syncCharacterRankFromTitles(state, recipient.id);
  const pCaliph = isMuslimCaliph(player.faith, player.isHeadOfFaith, title.name);
  state.chronicle.unshift({
    id: uid('chr'),
    year: state.year,
    month: state.month,
    text: `${player.titlePrefix} ${player.firstName} granted ${localizeTitleName(title.name, player.faith, pCaliph)} to ${recipient.titlePrefix} ${recipient.firstName}.`,
    category: 'realm',
  });
  return state;
}



