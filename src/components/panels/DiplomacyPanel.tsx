import React, { useMemo, useState } from 'react';
import {
  Handshake,
  Crown,
  Scale,
  Shield,
  Gift,
  Coins,
  Swords,
  HeartHandshake,
  Eye,
  Skull,
  Flame,
  Sun,
  Search,
  Check,
  X,
  KeyRound,
  BookOpen,
  Store,
  Ban,
  Landmark,
  Users,
  Sparkles,
} from 'lucide-react';
import { getFaithHostility } from '../../data/faiths';
import {
  areAllied,
  evaluateDiplomaticAction,
  getActiveTruce,
  getDirectCounties,
  getOpinion,
  getRankOrder,
  getRealmCounties,
  getRealmSummary,
  getTopLiegeId,
  hasActiveHookOn,
  hasDefensivePact,
  hasEmbargoBetween,
  hasNonAggressionPact,
  hasTradeCharter,
  hasWardExchange,
} from '../../engine/simulation';
import { DiplomaticEvaluation, DiplomaticStance, GameState, SchemeType } from '../../types/game';
import { CharacterPortrait } from '../visuals/CharacterPortrait';
import { CoatOfArms } from '../visuals/CoatOfArms';

type DipFilter = 'all' | 'neighbors' | 'pacts' | 'tributaries' | 'truces' | 'vassals';

interface DiplomacyPanelProps {
  state: GameState;
  focusedRulerId: string | null;
  onSelectRuler: (rulerId: string) => void;
  onSetStance: (stance: DiplomaticStance) => void;
  onHostCongress: () => void;
  onFormAlliance: (targetId: string, useHook: boolean) => void;
  onBreakAlliance: (targetId: string) => void;
  onSignNAP: (targetId: string, useHook: boolean) => void;
  onFormDefensivePact: (targetId: string, useHook: boolean) => void;
  onGuaranteeIndependence: (targetId: string) => void;
  onSignTradeCharter: (targetId: string, useHook: boolean) => void;
  onToggleEmbargo: (targetId: string) => void;
  onDemandHostage: (targetId: string, useHook: boolean) => void;
  onPurchaseCounty: (countyId: string, useHook: boolean) => void;
  onBrokerPeace: (warId: string) => void;
  onSponsorRebels: (targetId: string) => void;
  onExchangeWards: (targetId: string, useHook: boolean) => void;
  onOfferVassalization: (targetId: string, useHook: boolean) => void;
  onDemandTribute: (targetId: string, useHook: boolean) => void;
  onSendGift: (targetId: string) => void;
  onSendSubsidies: (targetId: string, amount: number) => void;
  onSendInsult: (targetId: string) => void;
  onExcommunicate: (targetId: string) => void;
  onStartScheme: (type: SchemeType, targetId: string) => void;
  onProposeMarriage: (myCharId: string, theirCharId: string, theirRulerId: string, useHook: boolean) => void;
  onInspectCharacter: (charId: string) => void;
  onJumpToCounty: (countyId: string) => void;
  onDemandConversion: (vassalId: string, useHook: boolean) => void;
}

const AcceptanceBadge: React.FC<{ evaluation: DiplomaticEvaluation }> = ({ evaluation }) => {
  const positive = evaluation.willAccept;
  return (
    <span
      className={`inline-flex items-center gap-1 font-mono-num text-[11px] font-bold ${
        positive ? 'text-[#2D6137]' : 'text-[#8E2920]'
      }`}
    >
      {positive ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
      {positive ? 'Accept' : 'Refuse'} ({evaluation.score >= 0 ? `+${evaluation.score}` : evaluation.score})
    </span>
  );
};

export const DiplomacyPanel: React.FC<DiplomacyPanelProps> = ({
  state,
  focusedRulerId,
  onSelectRuler,
  onSetStance,
  onHostCongress,
  onFormAlliance,
  onBreakAlliance,
  onSignNAP,
  onFormDefensivePact,
  onGuaranteeIndependence,
  onSignTradeCharter,
  onToggleEmbargo,
  onDemandHostage,
  onPurchaseCounty,
  onBrokerPeace,
  onSponsorRebels,
  onExchangeWards,
  onOfferVassalization,
  onDemandTribute,
  onSendGift,
  onSendSubsidies,
  onSendInsult,
  onExcommunicate,
  onStartScheme,
  onProposeMarriage,
  onInspectCharacter,
  onJumpToCounty,
  onDemandConversion,
}) => {
  const [filter, setFilter] = useState<DipFilter>('all');
  const [search, setSearch] = useState('');
  const [useHook, setUseHook] = useState(false);
  const [expandedEval, setExpandedEval] = useState<string | null>(null);
  const [mySpousePick, setMySpousePick] = useState<string>('');
  const [theirSpousePick, setTheirSpousePick] = useState<string>('');
  const [buyCountyId, setBuyCountyId] = useState<string>('');

  const player = state.characters[state.playerId];
  const playerCounties = useMemo(() => getRealmCounties(state, player.id), [state, player.id]);
  const playerNeighborRealmIds = useMemo(() => {
    const ids = new Set<string>();
    for (const cnt of playerCounties) {
      for (const nId of cnt.neighbors) {
        const nCounty = state.counties[nId];
        if (!nCounty) continue;
        const top = getTopLiegeId(state, nCounty.holderId);
        if (top !== player.id) ids.add(top);
      }
    }
    return ids;
  }, [playerCounties, state, player.id]);

  // Independent sovereign rulers + direct vassals
  const diplomaticRulers = useMemo(() => {
    const list = Object.values(state.characters).filter(
      (c) =>
        c.isAlive &&
        c.id !== player.id &&
        c.rank !== 'Baron' &&
        (!c.liegeId || c.liegeId === player.id)
    );
    return list.sort((a, b) => {
      const aN = playerNeighborRealmIds.has(a.id) ? 1 : 0;
      const bN = playerNeighborRealmIds.has(b.id) ? 1 : 0;
      if (aN !== bN) return bN - aN;
      return getRankOrder(b.rank) - getRankOrder(a.rank);
    });
  }, [state.characters, player.id, playerNeighborRealmIds]);

  const filteredRulers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return diplomaticRulers.filter((r) => {
      if (q) {
        const dynName = state.dynasties[r.dynastyId]?.name.toLowerCase() || '';
        const text = `${r.firstName} ${r.primaryTitle} ${r.culture} ${r.faith} ${dynName}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      if (filter === 'neighbors') return playerNeighborRealmIds.has(r.id);
      if (filter === 'pacts') {
        return (
          areAllied(state, player.id, r.id) ||
          hasNonAggressionPact(state, player.id, r.id) ||
          hasWardExchange(state, player.id, r.id)
        );
      }
      if (filter === 'tributaries') {
        return Object.values(state.tributaries || {}).some(
          (t) =>
            (t.suzerainId === player.id && t.tributaryId === r.id) ||
            (t.tributaryId === player.id && t.suzerainId === r.id)
        );
      }
      if (filter === 'truces') return Boolean(getActiveTruce(state, player.id, r.id));
      if (filter === 'vassals') return r.liegeId === player.id;
      return true;
    });
  }, [diplomaticRulers, filter, search, state, player.id, playerNeighborRealmIds]);

  const selectedRuler =
    (focusedRulerId && state.characters[focusedRulerId]?.isAlive && focusedRulerId !== player.id
      ? state.characters[focusedRulerId]
      : null) ||
    filteredRulers[0] ||
    diplomaticRulers[0] ||
    null;

  const myMarriageCandidates = useMemo(
    () =>
      Object.values(state.characters).filter(
        (c) =>
          c.isAlive &&
          !c.spouseId &&
          c.age >= 16 &&
          (c.id === player.id || c.dynastyId === player.dynastyId || c.liegeId === player.id)
      ),
    [state.characters, player.id, player.dynastyId]
  );

  const theirMarriageCandidates = useMemo(() => {
    if (!selectedRuler) return [];
    return Object.values(state.characters).filter(
      (c) =>
        c.isAlive &&
        !c.spouseId &&
        c.age >= 16 &&
        (c.id === selectedRuler.id || c.dynastyId === selectedRuler.dynastyId || c.liegeId === selectedRuler.id)
    );
  }, [state.characters, selectedRuler]);

  const activeMyCand =
    myMarriageCandidates.find((c) => c.id === mySpousePick) || myMarriageCandidates[0] || null;
  const activeTheirCand =
    theirMarriageCandidates.find((c) => c.id === theirSpousePick) || theirMarriageCandidates[0] || null;

  // Precompute visible list metrics once instead of calling getOpinion/getRealmCounties repeatedly inside render
  const listMetrics = useMemo(() => {
    const map: Record<
      string,
      { op: number; allied: boolean; nap: boolean; atWar: boolean; realmCount: number }
    > = {};
    const warList = Object.values(state.wars);
    for (const r of filteredRulers) {
      map[r.id] = {
        op: getOpinion(state, r.id, player.id).total,
        allied: areAllied(state, player.id, r.id),
        nap: hasNonAggressionPact(state, player.id, r.id),
        atWar: warList.some(
          (w) =>
            (w.attackerId === player.id && w.defenderId === r.id) ||
            (w.defenderId === player.id && w.attackerId === r.id)
        ),
        realmCount: getRealmCounties(state, r.id).length,
      };
    }
    return map;
  }, [filteredRulers, state, player.id]);

  const filterTabs: { id: DipFilter; label: string }[] = [
    { id: 'all', label: 'All Sovereigns' },
    { id: 'neighbors', label: 'Neighbors' },
    { id: 'pacts', label: 'Allies & Pacts' },
    { id: 'tributaries', label: 'Tributaries' },
    { id: 'truces', label: 'Truces' },
    { id: 'vassals', label: 'Vassals' },
  ];

  const renderEvaluationRow = (
    key: string,
    title: string,
    costText: string,
    evalData: DiplomaticEvaluation,
    actionButton: React.ReactNode
  ) => {
    const isExpanded = expandedEval === key;
    return (
      <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#26190F] flex items-center gap-2 flex-wrap">
              <span>{title}</span>
              <AcceptanceBadge evaluation={evalData} />
            </div>
            <div className="text-[11px] text-[#5E4124] flex items-center gap-2 mt-0.5">
              <span>Cost: {costText}</span>
              <span>·</span>
              <button
                onClick={() => setExpandedEval(isExpanded ? null : key)}
                className="underline font-medium text-[#7A532E] hover:text-[#26190F] cursor-pointer"
              >
                {isExpanded ? 'Hide Scorecard' : 'View Reasons'}
              </button>
            </div>
          </div>
          {actionButton}
        </div>

        {isExpanded && (
          <div className="pt-2 border-t border-[#DFCAA0] grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
            {evalData.reasons.map((r, i) => (
              <div key={i} className="flex items-center justify-between gap-2 text-[#4A2E17] pr-2">
                <span className="wrap-cell leading-snug">{r.label}</span>
                <span
                  className={`font-mono-num font-bold ${
                    r.value > 0 ? 'text-[#2D6137]' : 'text-[#8E2920]'
                  }`}
                >
                  {r.value > 0 ? `+${r.value}` : r.value}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const foreignWars = useMemo(
    () =>
      Object.values(state.wars).filter(
        (w) => w.attackerId !== player.id && w.defenderId !== player.id
      ),
    [state.wars, player.id]
  );

  const activeStance = state.diplomaticStance || 'conciliatory';
  const stances: { id: DiplomaticStance; label: string; effect: string }[] = [
    { id: 'conciliatory', label: 'Conciliatory', effect: state.noFaithSystem ? '+10 Foreign Op' : '+10 Foreign Op · +Piety' },
    { id: 'mercantile', label: 'Mercantile', effect: '+18% Trade · Easy Charters' },
    { id: 'opportunistic', label: 'Opportunistic', effect: 'Balanced Chancery' },
    { id: 'aggressive', label: 'Bellicose', effect: '+0.6 Prestige/mo · -8 Op' },
  ];

  return (
    <div className="space-y-4">
      {/* Foreign Chancery Posture & Diplomatic Congress Strip */}
      <div className="parchment-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-[#26190F] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#8E2920]" />
            Foreign Chancery Posture
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {stances.map((st) => (
              <button
                key={st.id}
                onClick={() => onSetStance(st.id)}
                className={`px-3 py-1.5 min-h-[34px] rounded-xl border text-left cursor-pointer transition-colors ${
                  activeStance === st.id
                    ? 'bg-[#21160F] text-[#DFBE6F] border-[#C89B3C]'
                    : 'bg-[#F4E6C5] text-[#26190F] border-[#D4BA86] hover:bg-[#EAD6AE]'
                }`}
              >
                <div className="text-xs font-bold leading-tight">{st.label}</div>
                <div className={`text-[10px] ${activeStance === st.id ? 'text-[#EBDCC0]' : 'text-[#5E4124]'}`}>
                  {st.effect}
                </div>
              </button>
            ))}
          </div>
        </div>

        <button
          disabled={player.gold < 120 || (state.congressCooldown || 0) > 0}
          onClick={onHostCongress}
          className="royal-crimson-btn px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold flex items-center gap-2 disabled:opacity-45 cursor-pointer shrink-0"
        >
          <Sparkles className="w-4 h-4 text-[#DFBE6F]" />
          {(state.congressCooldown || 0) > 0
            ? `Congress Cooldown (${state.congressCooldown}m)`
            : 'Host Grand Diplomatic Congress (120g · +14 All Op)'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left Column: Diplomatic Chancellery Ledger */}
      <div className="lg:col-span-5 parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#26190F] flex items-center gap-2">
            <Handshake className="w-4 h-4 text-[#8E2920]" />
            Chancellery &amp; Foreign Envoys ({filteredRulers.length})
          </h2>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#7A532E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={state.noFaithSystem ? 'Search realm, ruler, house or culture...' : 'Search realm, ruler, faith or culture...'}
            className="w-full pl-8 pr-3 py-2 min-h-[38px] rounded-xl bg-[#FBF4E2] border border-[#C6A972] text-xs text-[#26190F] focus:outline-none focus:border-[#8E2920]"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-1.5">
          {filterTabs.map((ft) => (
            <button
              key={ft.id}
              onClick={() => setFilter(ft.id)}
              className={`px-2.5 py-1.5 min-h-[32px] rounded-lg text-[11px] font-semibold cursor-pointer ${
                filter === ft.id
                  ? 'bg-[#21160F] text-[#DFBE6F]'
                  : 'bg-[#EFE0BE] text-[#4A2E17] hover:bg-[#E7D3A8]'
              }`}
            >
              {ft.label}
            </button>
          ))}
        </div>

        {/* Ruler List */}
        <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
          {filteredRulers.length === 0 ? (
            <p className="text-xs text-[#6B4A2B] py-4 text-center">
              No foreign sovereigns match this diplomatic filter.
            </p>
          ) : (
            filteredRulers.map((r) => {
              const dyn = state.dynasties[r.dynastyId];
              const m = listMetrics[r.id] || {
                op: 0,
                allied: false,
                nap: false,
                atWar: false,
                realmCount: 0,
              };
              const op = m.op;
              const isSelected = selectedRuler?.id === r.id;
              const allied = m.allied;
              const nap = m.nap;
              const atWar = m.atWar;
              const realmCount = m.realmCount;

              return (
                <button
                  key={r.id}
                  onClick={() => {
                    setUseHook(false);
                    onSelectRuler(r.id);
                  }}
                  className={`w-full text-left p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#21160F] text-[#FBF4E2] border-[#C89B3C]'
                      : 'bg-[#F4E6C5] hover:bg-[#EAD6AE] text-[#26190F] border-[#D4BA86]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CharacterPortrait character={r} size={38} showFrame={false} className="rounded-lg" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold wrap-cell leading-snug">
                        {r.titlePrefix} {r.firstName}
                      </div>
                      <div
                        className={`text-[11px] wrap-cell leading-snug ${
                          isSelected ? 'text-[#DFBE6F]' : 'text-[#5E4124]'
                        }`}
                      >
                        {r.primaryTitle} · {realmCount} {realmCount === 1 ? 'Co.' : 'Cos.'}
                      </div>
                      {(allied || nap || atWar || r.liegeId === player.id) && (
                        <div className="text-[10px] font-semibold mt-0.5">
                          {atWar
                            ? 'AT WAR'
                            : allied
                            ? 'Allied'
                            : nap
                            ? 'Non-Aggression Pact'
                            : 'Vassal'}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono-num text-xs font-bold ${
                        op >= 15
                          ? isSelected
                            ? 'text-[#7EC489]'
                            : 'text-[#2D6137]'
                          : op <= -15
                          ? 'text-[#D46153]'
                          : isSelected
                          ? 'text-[#EBDCC0]'
                          : 'text-[#6B4A2B]'
                      }`}
                    >
                      {op >= 0 ? `+${op}` : op}
                    </span>
                    {dyn && <CoatOfArms coa={dyn.coatOfArms} size={22} />}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Column: Royal Envoy Desk */}
      <div className="lg:col-span-7 space-y-4">
        {selectedRuler ? (
          (() => {
            const dyn = state.dynasties[selectedRuler.dynastyId];
            const op = getOpinion(state, selectedRuler.id, player.id);
            const tSummary = getRealmSummary(state, selectedRuler.id);
            const pSummary = getRealmSummary(state, player.id);
            const tCountiesList = getRealmCounties(state, selectedRuler.id);
            const tCounties = tCountiesList.length;
            const allied = areAllied(state, player.id, selectedRuler.id);
            const hasNap = hasNonAggressionPact(state, player.id, selectedRuler.id);
            const hasDef = hasDefensivePact(state, player.id, selectedRuler.id);
            const hasCharter = hasTradeCharter(state, player.id, selectedRuler.id);
            const isEmbargoed = hasEmbargoBetween(state, player.id, selectedRuler.id);
            const isGuaranteed = Object.values(state.guarantees || {}).some(
              (g) => g.guarantorId === player.id && g.protectedId === selectedRuler.id
            );
            const hasWards = hasWardExchange(state, player.id, selectedRuler.id);
            const activeTruce = getActiveTruce(state, player.id, selectedRuler.id);
            const hook = hasActiveHookOn(state, player.id, selectedRuler.id);
            const isTributary = Object.values(state.tributaries || {}).some(
              (t) => t.suzerainId === player.id && t.tributaryId === selectedRuler.id
            );
            const effectiveHook = Boolean(hook && useHook);

            const evalAlliance = evaluateDiplomaticAction(state, 'alliance', selectedRuler.id, effectiveHook);
            const evalDef = evaluateDiplomaticAction(state, 'defensive_pact', selectedRuler.id, effectiveHook);
            const evalCharter = evaluateDiplomaticAction(state, 'trade_charter', selectedRuler.id, effectiveHook);
            const evalNap = evaluateDiplomaticAction(state, 'non_aggression', selectedRuler.id, effectiveHook);
            const evalWards = evaluateDiplomaticAction(state, 'ward_exchange', selectedRuler.id, effectiveHook);
            const evalHostage = evaluateDiplomaticAction(state, 'demand_hostage', selectedRuler.id, effectiveHook);
            const evalVassal = evaluateDiplomaticAction(state, 'vassalization', selectedRuler.id, effectiveHook);
            const evalTribute = evaluateDiplomaticAction(state, 'tribute', selectedRuler.id, effectiveHook);
            const evalBuyCounty = evaluateDiplomaticAction(state, 'purchase_county', selectedRuler.id, effectiveHook);
            const evalMarriage = evaluateDiplomaticAction(state, 'marriage', selectedRuler.id, effectiveHook);
            const purchasableCounties = tCountiesList.filter(
              (c) => c.holderId !== selectedRuler.id || getDirectCounties(state, c.holderId).length > 1
            );
            const purchasableCounty =
              purchasableCounties.find((c) => c.id === buyCountyId) ||
              purchasableCounties.find((c) => c.id !== selectedRuler.capitalCountyId) ||
              purchasableCounties[0] ||
              null;
            const purchasePrice = purchasableCounty ? 240 + purchasableCounty.development * 10 : 300;

            return (
              <>
                {/* Sovereign Dossier Header */}
                <div className="parchment-card rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <CharacterPortrait character={selectedRuler} size={64} />
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A532E]">
                          {selectedRuler.rank} · House {dyn?.name}
                        </p>
                        <h3 className="text-lg font-bold text-[#26190F] wrap-cell leading-snug">
                          {selectedRuler.titlePrefix} {selectedRuler.firstName} of {selectedRuler.primaryTitle}
                        </h3>
                        <p className="text-xs text-[#5E4124]">
                          {selectedRuler.culture}
                          {!state.noFaithSystem && ` · ${selectedRuler.faith} (${getFaithHostility(player.faith, selectedRuler.faith)})`} · {tCounties}{' '}
                          {tCounties === 1 ? 'County' : 'Counties'} ·{' '}
                          <span className="font-mono-num">
                            {tSummary.maxLevies + tSummary.maaCount} Soldiers
                          </span>{' '}
                          vs Yours ({pSummary.maxLevies + pSummary.maaCount})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => onInspectCharacter(selectedRuler.id)}
                        className="px-3 py-2 min-h-[38px] rounded-xl bg-[#EFE0BE] border border-[#B5945B] text-xs font-semibold text-[#26190F] hover:bg-[#E7D3A8] cursor-pointer"
                      >
                        Full Profile
                      </button>
                      {selectedRuler.capitalCountyId && (
                        <button
                          onClick={() => onJumpToCounty(selectedRuler.capitalCountyId!)}
                          className="px-3 py-2 min-h-[38px] rounded-xl bg-[#EFE0BE] border border-[#B5945B] text-xs font-semibold text-[#26190F] hover:bg-[#E7D3A8] cursor-pointer"
                        >
                          View Capital
                        </button>
                      )}
                      {dyn && <CoatOfArms coa={dyn.coatOfArms} size={36} />}
                    </div>
                  </div>

                  {/* Active Relations & Hook Lever */}
                  <div className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#3B2616]">
                      <span>
                        Opinion:{' '}
                        <strong
                          className={`font-mono-num ${
                            op.total >= 15 ? 'text-[#2D6137]' : op.total <= -15 ? 'text-[#8E2920]' : ''
                          }`}
                        >
                          {op.total >= 0 ? `+${op.total}` : op.total}
                        </strong>
                      </span>
                      {allied && <span className="text-[#2D6137] font-bold">· Sworn Alliance</span>}
                      {hasDef && <span className="text-[#2B5C9E] font-bold">· Defensive Pact</span>}
                      {hasCharter && <span className="text-[#B58932] font-bold">· Trade Charter</span>}
                      {isGuaranteed && <span className="text-[#3B5C7A] font-bold">· Independence Guaranteed</span>}
                      {isEmbargoed && <span className="text-[#8E2920] font-bold">· Embargoed</span>}
                      {hasNap && <span className="text-[#3B5C7A] font-bold">· Non-Aggression Pact</span>}
                      {hasWards && <span className="text-[#6B4A2B] font-bold">· Wards Exchanged</span>}
                      {isTributary && <span className="text-[#7A532E] font-bold">· Pays Tribute</span>}
                      {activeTruce && (
                        <span className="text-[#8E2920] font-bold">· Truce until {activeTruce.untilYear} AD</span>
                      )}
                    </div>

                    {hook && (
                      <button
                        onClick={() => setUseHook((v) => !v)}
                        className={`px-3 py-1.5 min-h-[32px] rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                          useHook
                            ? 'bg-[#4F355C] text-[#FBF4E2] border border-[#C89B3C]'
                            : 'bg-[#EFE0BE] text-[#4F355C] border border-[#B5945B]'
                        }`}
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        {useHook
                          ? `Spending ${hook.strength} Hook (+${hook.strength === 'strong' ? 60 : 40})`
                          : `Use ${hook.strength} Hook (+${hook.strength === 'strong' ? 60 : 40})`}
                      </button>
                    )}
                  </div>

                  {/* Compact Opinion Breakdown */}
                  {op.reasons.length > 0 && (
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#5E4124]">
                      {op.reasons.slice(0, 6).map((r, i) => (
                        <span key={i}>
                          {r.label}{' '}
                          <strong className={`font-mono-num ${r.value >= 0 ? 'text-[#2D6137]' : 'text-[#8E2920]'}`}>
                            {r.value >= 0 ? `+${r.value}` : r.value}
                          </strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bilateral Treaties & Acceptance Scorecards */}
                <div className="parchment-card rounded-2xl p-4 space-y-2.5">
                  <h4 className="text-sm font-bold text-[#26190F] flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#8E2920]" />
                    Treaties, Vassalization &amp; Acceptance Scorecards
                  </h4>

                  {/* Alliance / Break Alliance */}
                  {allied ? (
                    <div className="p-3 rounded-xl bg-[#EFE0BE] border border-[#C89B3C] flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs">
                        <div className="font-bold text-[#2D6137]">Sworn Military Alliance Active</div>
                        <div className="text-[11px] text-[#5E4124]">
                          You may summon {selectedRuler.firstName}’s banner host into any active war.
                        </div>
                      </div>
                      <button
                        onClick={() => onBreakAlliance(selectedRuler.id)}
                        className="px-3 py-2 min-h-[38px] rounded-xl bg-[#2A1D17] text-[#FBF4E2] border border-[#8E2920] text-xs font-semibold cursor-pointer"
                      >
                        Break Alliance (-50 Pr · -45 Op)
                      </button>
                    </div>
                  ) : (
                    renderEvaluationRow(
                      'alliance',
                      'Form Sworn Military Alliance',
                      '75 Prestige',
                      evalAlliance,
                      <button
                        disabled={!evalAlliance.willAccept || player.prestige < 75}
                        onClick={() => onFormAlliance(selectedRuler.id, effectiveHook)}
                        className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#2D6137] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Handshake className="w-3.5 h-3.5" /> Seal Alliance
                      </button>
                    )
                  )}

                  {/* Non-Aggression Pact */}
                  {!hasNap &&
                    renderEvaluationRow(
                      'non_aggression',
                      'Sign 10-Year Non-Aggression Pact',
                      '30 Prestige · +12 Opinion',
                      evalNap,
                      <button
                        disabled={!evalNap.willAccept || player.prestige < 30}
                        onClick={() => onSignNAP(selectedRuler.id, effectiveHook)}
                        className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#3B5C7A] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" /> Sign Pact
                      </button>
                    )}

                  {/* Ward Exchange */}
                  {!hasWards &&
                    renderEvaluationRow(
                      'ward_exchange',
                      'Exchange Royal Wards (8 Years)',
                      '25 Gold · +25 Prestige · +20 Opinion',
                      evalWards,
                      <button
                        disabled={!evalWards.willAccept || player.gold < 25}
                        onClick={() => onExchangeWards(selectedRuler.id, effectiveHook)}
                        className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#5B4124] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#DFBE6F]" /> Exchange Wards
                      </button>
                    )}

                  {/* Commercial Trade Charter */}
                  {!hasCharter &&
                    renderEvaluationRow(
                      'trade_charter',
                      'Sign 15-Year Commercial Trade Charter',
                      '40 Gold · Opens Foreign Trading Posts & +1.8g/mo',
                      evalCharter,
                      <button
                        disabled={!evalCharter.willAccept || player.gold < 40}
                        onClick={() => onSignTradeCharter(selectedRuler.id, effectiveHook)}
                        className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#B58932] text-[#1D120B] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Store className="w-3.5 h-3.5" /> Seal Trade Charter
                      </button>
                    )}

                  {/* Defensive Pact */}
                  {!hasDef &&
                    !allied &&
                    renderEvaluationRow(
                      'defensive_pact',
                      'Form 15-Year Mutual Defensive Pact',
                      '45 Prestige · Joint Deterrence',
                      evalDef,
                      <button
                        disabled={!evalDef.willAccept || player.prestige < 45}
                        onClick={() => onFormDefensivePact(selectedRuler.id, effectiveHook)}
                        className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#2B5C9E] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" /> Defensive Pact
                      </button>
                    )}

                  {/* Demand Noble Hostage */}
                  {!selectedRuler.liegeId &&
                    renderEvaluationRow(
                      'demand_hostage',
                      'Demand Noble Hostage Surety',
                      '40 Prestige · +6 Dread · 10-Yr Peace Guarantee',
                      evalHostage,
                      <button
                        disabled={!evalHostage.willAccept || player.prestige < 40}
                        onClick={() => onDemandHostage(selectedRuler.id, effectiveHook)}
                        className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#5B4124] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#DFBE6F]" /> Demand Hostage
                      </button>
                    )}

                  {/* Negotiate Border County Purchase */}
                  {tCounties > 1 &&
                    purchasableCounty &&
                    renderEvaluationRow(
                      'purchase_county',
                      'Negotiate Peaceful County Purchase',
                      `${purchasePrice} Gold · Transfers Province Ownership`,
                      evalBuyCounty,
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <select
                          value={purchasableCounty.id}
                          onChange={(e) => setBuyCountyId(e.target.value)}
                          className="px-2 py-1.5 min-h-[38px] rounded-xl bg-[#FBF4E2] border border-[#B5945B] text-xs text-[#26190F]"
                        >
                          {purchasableCounties.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({240 + c.development * 10}g)
                            </option>
                          ))}
                        </select>
                        <button
                          disabled={!evalBuyCounty.willAccept || player.gold < purchasePrice}
                          onClick={() => onPurchaseCounty(purchasableCounty.id, effectiveHook)}
                          className="px-3.5 py-2 min-h-[38px] rounded-xl royal-crimson-btn disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Landmark className="w-3.5 h-3.5" /> Buy Province
                        </button>
                      </div>
                    )}

                  {/* Vassalization */}
                  {!selectedRuler.liegeId &&
                    getRankOrder(player.rank) > getRankOrder(selectedRuler.rank) &&
                    renderEvaluationRow(
                      'vassalization',
                      'Demand Fealty / Offer Vassalization',
                      '80 Prestige · Incorporates Realm',
                      evalVassal,
                      <button
                        disabled={!evalVassal.willAccept || player.prestige < 80}
                        onClick={() => onOfferVassalization(selectedRuler.id, effectiveHook)}
                        className="px-3.5 py-2 min-h-[38px] rounded-xl royal-crimson-btn disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Crown className="w-3.5 h-3.5" /> Vassalize
                      </button>
                    )}

                  {/* Demand Tribute */}
                  {!selectedRuler.liegeId &&
                    !isTributary &&
                    renderEvaluationRow(
                      'tribute',
                      'Demand Monthly Gold Tribute',
                      '50 Prestige · +5 to +15g/mo',
                      evalTribute,
                      <button
                        disabled={!evalTribute.willAccept || player.prestige < 50}
                        onClick={() => onDemandTribute(selectedRuler.id, effectiveHook)}
                        className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#B58932] text-[#1D120B] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Scale className="w-3.5 h-3.5" /> Demand Tribute
                      </button>
                    )}
                </div>

                {/* Royal Marriage Alliance */}
                <div className="parchment-card rounded-2xl p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-[#26190F]">Royal Marriage &amp; Dynastic Alliance</h4>
                    <AcceptanceBadge evaluation={evalMarriage} />
                  </div>
                  {activeMyCand && activeTheirCand ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                      <select
                        value={activeMyCand.id}
                        onChange={(e) => setMySpousePick(e.target.value)}
                        className="px-2.5 py-2 min-h-[40px] rounded-xl bg-[#FBF4E2] border border-[#B5945B] text-xs text-[#26190F]"
                      >
                        {myMarriageCandidates.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.firstName} ({c.age}, {c.gender === 'male' ? 'M' : 'F'})
                          </option>
                        ))}
                      </select>
                      <select
                        value={activeTheirCand.id}
                        onChange={(e) => setTheirSpousePick(e.target.value)}
                        className="px-2.5 py-2 min-h-[40px] rounded-xl bg-[#FBF4E2] border border-[#B5945B] text-xs text-[#26190F]"
                      >
                        {theirMarriageCandidates.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.firstName} ({c.age}, {c.gender === 'male' ? 'M' : 'F'})
                          </option>
                        ))}
                      </select>
                      <button
                        disabled={!evalMarriage.willAccept || activeMyCand.id === activeTheirCand.id}
                        onClick={() =>
                          onProposeMarriage(
                            activeMyCand.id,
                            activeTheirCand.id,
                            selectedRuler.id,
                            effectiveHook
                          )
                        }
                        className="royal-crimson-btn py-2 px-3 min-h-[40px] rounded-xl text-xs font-semibold disabled:opacity-45 cursor-pointer"
                      >
                        Seal Marriage Alliance
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6B4A2B]">
                      No unmarried adult nobles (16+) available in both houses to arrange a wedding pact.
                    </p>
                  )}
                </div>

                {/* Envoys, Subsidies, Clergy & Hostile Actions */}
                <div className="parchment-card rounded-2xl p-4 space-y-2.5">
                  <h4 className="text-sm font-bold text-[#26190F] flex items-center gap-2">
                    <Swords className="w-4 h-4 text-[#8E2920]" />
                    {state.noFaithSystem ? 'Gifts, Subsidies & Covert Diplomacy' : 'Gifts, Subsidies, Clergy & Covert Diplomacy'}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={player.gold < 60}
                      onClick={() => onSendGift(selectedRuler.id)}
                      className="px-3 py-2 min-h-[40px] rounded-xl bg-[#B58932] text-[#1D120B] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5" /> Send Gift (60g · +28 Op)
                    </button>
                    <button
                      disabled={player.gold < 120}
                      onClick={() => onSendSubsidies(selectedRuler.id, 120)}
                      className="px-3 py-2 min-h-[40px] rounded-xl bg-[#2D6137] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5" /> War Subsidies (120g · +48 Op)
                    </button>
                    <button
                      onClick={() => onStartScheme('sway', selectedRuler.id)}
                      className="px-3 py-2 min-h-[40px] rounded-xl bg-[#3B5C7A] text-[#FBF4E2] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <HeartHandshake className="w-3.5 h-3.5" /> Sway Envoy
                    </button>
                    <button
                      onClick={() => onStartScheme('fabricate_hook', selectedRuler.id)}
                      className="px-3 py-2 min-h-[40px] rounded-xl bg-[#4F355C] text-[#FBF4E2] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Fabricate Hook
                    </button>
                    {!state.noFaithSystem && player.faith === selectedRuler.faith && (
                      <button
                        disabled={player.piety < 140}
                        onClick={() => onExcommunicate(selectedRuler.id)}
                        className="px-3 py-2 min-h-[40px] rounded-xl bg-[#EFE0BE] border border-[#B5945B] text-[#26190F] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sun className="w-3.5 h-3.5 text-[#8E2920]" /> Censure Rival (140 Piety)
                      </button>
                    )}
                    {!state.noFaithSystem && selectedRuler.liegeId === player.id && selectedRuler.faith !== player.faith && (
                      <button
                        onClick={() => onDemandConversion(selectedRuler.id, effectiveHook)}
                        className="px-3 py-2 min-h-[40px] rounded-xl bg-[#732968] text-[#FBF4E2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sun className="w-3.5 h-3.5 text-[#DFBE6F]" /> Demand Conversion to {player.faith}
                      </button>
                    )}
                    {!selectedRuler.liegeId && (
                      <button
                        disabled={!isGuaranteed && player.prestige < 25}
                        onClick={() => onGuaranteeIndependence(selectedRuler.id)}
                        className="px-3 py-2 min-h-[40px] rounded-xl bg-[#2B5C9E] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" />{' '}
                        {isGuaranteed ? 'Revoke Guarantee' : 'Guarantee Independence (25 Pr)'}
                      </button>
                    )}
                    <button
                      onClick={() => onToggleEmbargo(selectedRuler.id)}
                      className={`px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                        isEmbargoed
                          ? 'bg-[#EFE0BE] border border-[#2D6137] text-[#2D6137]'
                          : 'bg-[#6E261C] text-[#FBF4E2]'
                      }`}
                    >
                      <Ban className="w-3.5 h-3.5" />{' '}
                      {isEmbargoed ? 'Lift Trade Embargo' : 'Impose Trade Embargo'}
                    </button>
                    <button
                      disabled={player.gold < 110}
                      onClick={() => onSponsorRebels(selectedRuler.id)}
                      className="px-3 py-2 min-h-[40px] rounded-xl bg-[#3D291A] text-[#DFBE6F] border border-[#8D6838] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Flame className="w-3.5 h-3.5" /> Sponsor Insurgent Rebels (110g)
                    </button>
                    <button
                      onClick={() => onSendInsult(selectedRuler.id)}
                      className="px-3 py-2 min-h-[40px] rounded-xl bg-[#EFE0BE] border border-[#8E2920] text-[#8E2920] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Flame className="w-3.5 h-3.5" /> Send Diplomatic Insult
                    </button>
                    <button
                      onClick={() => onStartScheme('murder', selectedRuler.id)}
                      className="px-3 py-2 min-h-[40px] rounded-xl bg-[#2A1D17] text-[#FBF4E2] border border-[#7A3027] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Skull className="w-3.5 h-3.5 text-[#D46153]" /> Murder Plot
                    </button>
                  </div>
                </div>

                {/* Foreign War Mediation */}
                {foreignWars.length > 0 && (
                  <div className="parchment-card rounded-2xl p-4 space-y-2.5">
                    <h4 className="text-sm font-bold text-[#26190F] flex items-center gap-2">
                      <Scale className="w-4 h-4 text-[#8E2920]" />
                      Arbitrate Foreign Conflicts ({foreignWars.length})
                    </h4>
                    <div className="space-y-1.5">
                      {foreignWars.slice(0, 4).map((w) => (
                        <div
                          key={w.id}
                          className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="font-bold text-[#26190F]">{w.name}</div>
                            <div className="text-[11px] text-[#5E4124]">
                              {state.characters[w.attackerId]?.firstName} vs {state.characters[w.defenderId]?.firstName} · Since {w.startYear} AD
                            </div>
                          </div>
                          <button
                            disabled={player.prestige < 70}
                            onClick={() => onBrokerPeace(w.id)}
                            className="px-3 py-1.5 min-h-[34px] rounded-lg bg-[#2D6137] text-[#FBF4E2] disabled:opacity-45 text-[11px] font-semibold cursor-pointer"
                          >
                            Broker Peace (70 Pr · +35 Renown)
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            );
          })()
        ) : (
          <div className="parchment-card rounded-2xl p-6 text-center text-xs text-[#6B4A2B]">
            Select any ruler from the Chancellery Ledger to conduct treaties and diplomacy.
          </div>
        )}
      </div>
      </div>
    </div>
  );
};
