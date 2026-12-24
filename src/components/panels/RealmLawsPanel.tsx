import React, { useMemo, useState } from 'react';
import {
  Crown,
  Users,
  ScrollText,
  Wine,
  Compass,
  Sun,
  Landmark,
  Handshake,
  Shield,
  Swords,
  Award,
  BookOpen,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import {
  FAITH_CATALOG,
  getFaithDef,
  getLevelOfDevotion,
  getLevelOfFame,
} from '../../data/faiths';
import { COURT_POSITIONS_CATALOG, INNOVATIONS } from '../../data/innovations';
import {
  getActiveFascinationId,
  getAlliancesFor,
  getCapitalDuchyId,
  getControlledHolySites,
  getConvertFaithCost,
  getCourtGrandeur,
  getCourtiers,
  getDeJureTitleSummaries,
  getDirectCounties,
  getHeldTitles,
  getHighestHeldTier,
  getLiegeHoldsDeJureDuchyPenalty,
  getLocalizedRankTitle,
  getLocalizedTierName,
  getOpinion,
  getPactsFor,
  getRankOrder,
  getRealmCounties,
  getRealmSummary,
  getTooManyDuchiesPenalty,
  getUnlockedInnovations,
  hasInnovation,
  isMuslimCaliph,
  isMuslimFaith,
  isRightfulLiege,
  isZoroastrianFaith,
  localizeTitleName,
} from '../../engine/simulation';
import { CourtPositionId, CrownAuthority, GameState, SuccessionLaw, VassalContract } from '../../types/game';
import { CharacterPortrait } from '../visuals/CharacterPortrait';

interface RealmLawsPanelProps {
  state: GameState;
  onChangeAuthority: (level: CrownAuthority) => void;
  onChangeSuccession: (law: SuccessionLaw) => void;
  onTriggerDecision: (
    decision: 'feast' | 'hunt' | 'pilgrimage' | 'royal_court' | 'tournament' | 'grand_tour'
  ) => void;
  onCreateOrUsurpTitle: (targetRank: 'Duke' | 'King' | 'Emperor') => void;
  onRequestHeadOfFaithAid: () => void;
  onUpdateVassalContract: (vassalId: string, patch: Partial<VassalContract>) => void;
  onPayHomageToLiege: () => void;
  onDeclareIndependence: () => void;
  onInspectCharacter: (charId: string) => void;
  onSetFascination: (innovationId: string) => void;
  onSetCourtAmenities: (level: 1 | 2 | 3) => void;
  onAppointCourtPosition: (posId: CourtPositionId, charId: string | null) => void;
  onCommissionArtifact: () => void;
  onSecludeCourt: () => void;
  onConvertPlayerFaith: (targetFaith: string) => void;
  onEnforceRealmFaithDecree: () => void;
  onDemandVassalConversion: (vassalId: string) => void;
  onAdoptLocalCulture: () => void;
  onDivergeCulture: (newCultureName: string) => void;
  onUsurpOrCreateDeJureTitle: (tier: 'duchy' | 'kingdom' | 'empire', titleId: string) => void;
  onSetPrimaryTitle?: (titleId: string) => void;
  onGrantLandedTitle?: (titleId: string, recipientId: string) => void;
}

export const RealmLawsPanel: React.FC<RealmLawsPanelProps> = ({
  state,
  onChangeAuthority,
  onChangeSuccession,
  onTriggerDecision,
  onCreateOrUsurpTitle,
  onRequestHeadOfFaithAid,
  onUpdateVassalContract,
  onPayHomageToLiege,
  onDeclareIndependence,
  onInspectCharacter,
  onSetFascination,
  onSetCourtAmenities,
  onAppointCourtPosition,
  onCommissionArtifact,
  onSecludeCourt,
  onConvertPlayerFaith,
  onEnforceRealmFaithDecree,
  onDemandVassalConversion,
  onAdoptLocalCulture,
  onDivergeCulture,
  onUsurpOrCreateDeJureTitle,
  onSetPrimaryTitle,
  onGrantLandedTitle,
}) => {
  const player = state.characters[state.playerId];
  const [targetFaith, setTargetFaith] = useState<string>(
    player.faith === 'Oriental Orthodox' ? 'Nicene Christianity' : 'Oriental Orthodox'
  );
  const [newCultureName, setNewCultureName] = useState<string>('');
  const liege = player.liegeId ? state.characters[player.liegeId] : null;
  const summary = getRealmSummary(state, state.playerId);
  const realmCount = getRealmCounties(state, player.id).length;
  const faithDef = getFaithDef(player.faith);
  const targetFaithDef = getFaithDef(targetFaith);
  const convertCost = getConvertFaithCost(state, targetFaith);
  const controlledHolySites = getControlledHolySites(state, player.id);
  const fameInfo = getLevelOfFame(player.prestige);
  const devotionInfo = getLevelOfDevotion(player.piety);
  const capCounty = player.capitalCountyId ? state.counties[player.capitalCountyId] : null;
  const unconvertedDirectCount = getDirectCounties(state, player.id).filter(
    (c) => c.faith !== player.faith
  ).length;
  const faithEdictCost = Math.min(220, unconvertedDirectCount * 40);
  const deJureTitles = useMemo(
    () => getDeJureTitleSummaries(state, player.id),
    [state.counties, state.characters, state.titles, player.id]
  );
  const heldTitles = useMemo(
    () => getHeldTitles(state, player.id),
    [state.titles, state.counties, state.characters, player.id]
  );
  const topHeldTier = useMemo(
    () => getHighestHeldTier(state, player.id),
    [state.titles, state.counties, state.characters, player.id]
  );
  const duchyLimit = useMemo(
    () => getTooManyDuchiesPenalty(state, player.id),
    [state.titles, state.counties, state.characters, player.id]
  );
  const capDuchyId = useMemo(
    () => getCapitalDuchyId(state, player.id),
    [state.counties, state.characters, player.id]
  );
  const grantRecipients = useMemo(
    () =>
      Object.values(state.characters)
        .filter((c) => c.isAlive && c.id !== player.id && (c.liegeId === player.id || c.dynastyId === player.dynastyId) && !c.imprisonedById)
        .sort((a, b) => getRankOrder(a.rank) - getRankOrder(b.rank)),
    [state.characters, player.id, player.dynastyId]
  );
  const playerIsCaliph = isMuslimCaliph(player.faith, player.isHeadOfFaith, player.primaryTitle);
  const alliances = getAlliancesFor(state, player.id);
  const pacts = getPactsFor(state, player.id).filter(
    (p) => p.pactType === 'non_aggression' || p.pactType === 'ward_exchange'
  );
  const tributaries = Object.values(state.tributaries || {}).filter(
    (t) => t.suzerainId === player.id || t.tributaryId === player.id
  );
  const activeTruces = Object.values(state.truces || {}).filter(
    (t) => t.untilYear > state.year && (t.partyAId === player.id || t.partyBId === player.id)
  );

  const unlockedInnovs = getUnlockedInnovations(state);
  const activeFascinationId = getActiveFascinationId(state);
  const activeFascDef = INNOVATIONS.find((i) => i.id === activeFascinationId);
  const grandeur = getCourtGrandeur(state);
  const amenitiesLevel = state.courtAmenitiesLevel || 1;
  const courtiers = getCourtiers(state, state.playerId).filter((c) => c.age >= 16 && !c.imprisonedById);
  const hasAntiquarian = Boolean(
    state.courtPositions?.antiquarian && state.characters[state.courtPositions.antiquarian]?.isAlive
  );
  const commissionCost = hasAntiquarian ? 75 : 110;
  const isSecluded = (state.secludedUntilYear || 0) >= state.year;

  const allFactions = [
    state.factions.fac_liberty,
    state.factions.fac_independence,
    state.factions.fac_claimant,
  ].filter(Boolean);

  const playerRankOrd = getRankOrder(player.rank);
  const localizedCountyWord = getLocalizedTierName('county', player.faith);
  const localizedDuchyWord = getLocalizedTierName('duchy', player.faith);
  const localizedKingdomWord = getLocalizedTierName('kingdom', player.faith, playerIsCaliph && player.rank === 'King');
  const localizedEmpireWord = getLocalizedTierName('empire', player.faith, playerIsCaliph && player.rank === 'Emperor');
  const pluralizeTier = (w: string) => (w.endsWith('y') ? `${w.slice(0, -1)}ies` : `${w}s`);
  const localizedCountyPlural = pluralizeTier(localizedCountyWord);
  const localizedDuchyPlural = pluralizeTier(localizedDuchyWord);
  const localizedKingdomPlural = pluralizeTier(localizedKingdomWord);
  const titleTiers: { rank: 'Duke' | 'King' | 'Emperor'; gold: number; prestige: number; counties: number; label: string }[] = [
    { rank: 'Duke', gold: 150, prestige: 120, counties: 2, label: `Elevate to ${localizedDuchyWord}` },
    { rank: 'King', gold: 300, prestige: 250, counties: 7, label: `Crown ${localizedKingdomWord}` },
    { rank: 'Emperor', gold: 600, prestige: 500, counties: 16, label: `Proclaim ${localizedEmpireWord}` },
  ];

  const primoUnlocked = state.crownAuthority >= 3 || hasInnovation(state, 'primogeniture_law');

  return (
    <div className="space-y-4">
      {/* Pestilence / Plague Alert Banner */}
      {state.plague && (
        <div className="parchment-card rounded-2xl p-4 border-2 border-[#8E2920] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#8E2920] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-[#8E2920]">
                Pestilence Outbreak: {state.plague.name} ({state.plague.countyIds.length} Provinces)
              </h2>
              <p className="text-xs text-[#4A2E17]">
                Devastates county tax &amp; levies for ~{state.plague.monthsRemaining} months.{' '}
                {isSecluded
                  ? `Your court gates are barred in seclusion until ${state.secludedUntilYear} AD.`
                  : 'Seclude the court or appoint a Court Physician to shield your ruler.'}
              </p>
            </div>
          </div>
          {!isSecluded && (
            <button
              disabled={player.gold < 35}
              onClick={onSecludeCourt}
              className="royal-crimson-btn px-3.5 py-2 min-h-[40px] rounded-xl disabled:opacity-45 text-xs font-semibold cursor-pointer"
            >
              Seclude Court Gates (35g)
            </button>
          )}
        </div>
      )}

      {/* Sworn Fealty & Liege Interactions (when playing as a Count/Duke/King vassal) */}
      {liege && (
        <div className="parchment-card rounded-2xl p-4 space-y-3 border-2 border-[#C89B3C]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <CharacterPortrait character={liege} size={48} />
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A532E]">
                  Your Sovereign Liege
                </p>
                <button
                  onClick={() => onInspectCharacter(liege.id)}
                  className="text-base font-bold text-[#26190F] hover:text-[#8E2920] cursor-pointer text-left wrap-cell leading-snug"
                >
                  {liege.titlePrefix} {liege.firstName} · {liege.primaryTitle}
                </button>
                <p className="text-xs text-[#5E4124]">
                  Liege Opinion:{' '}
                  <strong className="font-mono-num">
                    {getOpinion(state, liege.id, player.id).total}
                  </strong>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                disabled={player.gold < 40}
                onClick={onPayHomageToLiege}
                className="px-3.5 py-2 min-h-[42px] rounded-xl bg-[#2D6137] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                Pay Homage (40g)
              </button>
              <button
                disabled={player.prestige < 75}
                onClick={onDeclareIndependence}
                className="royal-crimson-btn px-3.5 py-2 min-h-[42px] rounded-xl disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5" />
                Declare Independence (75 Pr)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sacred Faith, Holy Sites, Fame/Devotion & Religious Conversion Hub */}
      {!state.noFaithSystem && (
      <div className="parchment-card rounded-2xl p-4 space-y-3 border-2 border-[#B58932]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#26190F] flex items-center gap-2">
              <Sun className="w-4 h-4 text-[#A8327D]" />
              State Religion &amp; Faith Conversion: {player.faith}
            </h2>
            <p className="text-xs text-[#5E4124]">
              {faithDef.family} Communion · Head: <strong>{faithDef.headOfFaith}</strong> · {faithDef.bonusesSummary}
            </p>
          </div>
          <div className="text-right text-[11px] font-mono-num text-[#4A2E17]">
            <div>
              Fame: <strong>{fameInfo.title}</strong> ({fameInfo.tier}/5)
            </div>
            <div>
              Devotion: <strong>{devotionInfo.title}</strong> ({devotionInfo.tier}/5)
            </div>
          </div>
        </div>

        <p className="text-xs text-[#3B2616] leading-relaxed">{faithDef.description}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-1.5">
            <div className="font-bold text-[#26190F]">Core Tenets &amp; Doctrines</div>
            <div className="text-[11px] text-[#4A2E17]">
              Tenets: <strong>{faithDef.tenets.join(' · ')}</strong>
            </div>
            <div className="text-[11px] text-[#5E4124]">
              Marriage: {faithDef.marriageDoctrine} · Clerical Marriage: {faithDef.clericalMarriage} · Stance:{' '}
              {faithDef.pluralism}
            </div>
            <div className="text-[11px] text-[#2D6137] font-semibold">
              Controlled Holy Sites ({controlledHolySites.length}/{faithDef.holySites.length}):{' '}
              {faithDef.holySites
                .map((sid) => {
                  const name = state.counties[sid]?.name.split(' (')[0] || sid;
                  return controlledHolySites.includes(sid) ? `${name} ✓` : name;
                })
                .join(' · ')}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-2">
            <div className="font-bold text-[#26190F]">Convert Ruler Faith or Set Realm Faith</div>
            <div className="flex flex-wrap gap-2 items-center">
              <select
                value={targetFaith}
                onChange={(e) => setTargetFaith(e.target.value)}
                className="flex-1 min-w-[160px] px-2.5 py-2 min-h-[38px] rounded-lg bg-[#FBF4E2] border border-[#C6A972] text-xs text-[#26190F]"
              >
                {FAITH_CATALOG.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.family})
                  </option>
                ))}
              </select>
              <button
                disabled={targetFaith === player.faith || player.piety < convertCost}
                onClick={() => onConvertPlayerFaith(targetFaith)}
                className="px-3 py-2 min-h-[38px] rounded-xl bg-[#732968] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold cursor-pointer"
              >
                {targetFaith === player.faith ? 'Current Faith' : `Adopt Faith (${convertCost} Piety)`}
              </button>
            </div>
            <p className="text-[11px] text-[#5E4124]">
              {targetFaithDef.name}: {targetFaithDef.bonusesSummary}
            </p>
            {unconvertedDirectCount > 0 && (
              <button
                disabled={player.piety < faithEdictCost}
                onClick={onEnforceRealmFaithDecree}
                className="w-full py-1.5 px-3 min-h-[36px] rounded-xl bg-[#21160F] text-[#DFBE6F] disabled:opacity-45 text-xs font-semibold cursor-pointer"
              >
                Enforce {player.faith} Across Crown Counties ({unconvertedDirectCount} provinces · {faithEdictCost} Piety)
              </button>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Royal Court Grandeur, Amenities & Paid Court Positions */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#26190F] flex items-center gap-2">
              <Landmark className="w-4 h-4 text-[#B58932]" />
              Royal Court Grandeur ({grandeur}/10) &amp; Court Positions
            </h2>
            <p className="text-xs text-[#5E4124]">
              Splendid courts boost Prestige &amp; Vassal Opinion; paid court officers defend your ruler, heal wounds, and speed marches.
            </p>
          </div>
          <button
            disabled={player.gold < commissionCost}
            onClick={onCommissionArtifact}
            className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#B58932] text-[#1D120B] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Commission Heirloom ({commissionCost}g)
          </button>
        </div>

        {/* Court Amenities Spending */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] text-xs">
          <span className="font-bold text-[#4A2E17]">Court Amenities &amp; Hospitality Standard:</span>
          <div className="flex flex-wrap gap-1.5">
            {([
              { lvl: 1 as const, label: 'Modest (0g/mo)' },
              { lvl: 2 as const, label: 'Noble (3.5g/mo)' },
              { lvl: 3 as const, label: 'Imperial (7g/mo)' },
            ]).map((item) => (
              <button
                key={item.lvl}
                onClick={() => onSetCourtAmenities(item.lvl)}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg font-semibold cursor-pointer ${
                  amenitiesLevel === item.lvl
                    ? 'bg-[#21160F] text-[#DFBE6F]'
                    : 'bg-[#EFE0BE] text-[#3B2616] hover:bg-[#E7D3A8]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* 5 Paid Court Positions */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {COURT_POSITIONS_CATALOG.map((pos) => {
            const holderId = state.courtPositions?.[pos.id] || '';
            return (
              <div key={pos.id} className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#26190F]">{pos.title}</span>
                  <span className="font-mono-num text-[11px] font-semibold text-[#8E2920]">
                    {pos.monthlySalary}g/mo
                  </span>
                </div>
                <p className="text-[11px] text-[#5E4124] leading-snug">{pos.bonusSummary}</p>
                <select
                  value={holderId}
                  onChange={(e) => onAppointCourtPosition(pos.id, e.target.value || null)}
                  className="w-full px-2.5 py-2 min-h-[36px] rounded-lg bg-[#FBF4E2] border border-[#C6A972] text-xs text-[#26190F]"
                >
                  <option value="">Vacant Position</option>
                  {courtiers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.titlePrefix} {c.firstName} (Lrn {c.baseStats.learning} · Mar {c.baseStats.martial} · Prw {c.baseStats.prowess})
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cultural Era & Innovations */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#26190F] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#4E725A]" />
              Cultural Eras &amp; Innovations ({unlockedInnovs.length}/{INNOVATIONS.length})
            </h2>
            {activeFascDef && (
              <p className="text-xs text-[#5E4124]">
                Active Fascination: <strong>{activeFascDef.name}</strong> · Progress{' '}
                <strong className="font-mono-num">{Math.round(state.innovationProgress || 0)}%</strong>
              </p>
            )}
          </div>
          <span className="text-xs font-mono-num text-[#6B4A2B]">Culture: {player.culture}</span>
        </div>

        {/* Culture Divergence & Local Adoption */}
        <div className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {capCounty && capCounty.culture !== player.culture && (
              <button
                disabled={player.prestige < 75}
                onClick={onAdoptLocalCulture}
                className="px-3 py-1.5 min-h-[36px] rounded-lg bg-[#4E725A] text-[#FBF4E2] disabled:opacity-45 font-semibold cursor-pointer"
              >
                Adopt {capCounty.culture} Culture (75 Pr)
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="text"
              value={newCultureName}
              onChange={(e) => setNewCultureName(e.target.value)}
              placeholder={`e.g. Neo-${player.culture}`}
              className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#FBF4E2] border border-[#C6A972] text-xs text-[#26190F] w-44"
            />
            <button
              disabled={!newCultureName.trim() || player.prestige < 140}
              onClick={() => {
                onDivergeCulture(newCultureName);
                setNewCultureName('');
              }}
              className="px-3 py-1.5 min-h-[36px] rounded-lg bg-[#21160F] text-[#DFBE6F] disabled:opacity-45 font-semibold cursor-pointer"
            >
              Diverge Culture (140 Pr)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {INNOVATIONS.map((inn) => {
            const unlocked = unlockedInnovs.includes(inn.id);
            const isFasc = activeFascinationId === inn.id;
            const eraLocked = inn.minYear > state.year;
            return (
              <div
                key={inn.id}
                className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                  unlocked
                    ? 'bg-[#E5D2A5] border-[#B58932]'
                    : isFasc
                    ? 'bg-[#F4E6C5] border-2 border-[#8E2920]'
                    : 'bg-[#F6EBD5] border-[#D4BA86]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#26190F]">{inn.name}</span>
                    <span className="text-[10px] font-mono-num text-[#6B4A2B]">{inn.eraLabel}</span>
                  </div>
                  <p className="text-[11px] text-[#5E4124] mt-0.5">{inn.description}</p>
                  <p className="text-[11px] font-semibold text-[#2D6137] mt-1">{inn.effectSummary}</p>
                </div>
                {unlocked ? (
                  <span className="text-[11px] font-bold text-[#2D6137]">Unlocked</span>
                ) : eraLocked ? (
                  <span className="text-[11px] font-mono-num text-[#8A7559]">Unlocks {inn.minYear} AD</span>
                ) : (
                  <button
                    disabled={isFasc}
                    onClick={() => onSetFascination(inn.id)}
                    className={`w-full py-1.5 min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer ${
                      isFasc
                        ? 'bg-[#21160F] text-[#DFBE6F]'
                        : 'bg-[#8E2920] text-[#FBF4E2] hover:bg-[#A13127]'
                    }`}
                  >
                    {isFasc ? `Researching (${Math.round(state.innovationProgress || 0)}%)` : 'Set Cultural Fascination'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Royal Decisions & Court Audience */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#26190F]">Royal Decisions &amp; Court Celebrations</h2>
          {!state.noFaithSystem && (
            <button
              disabled={player.piety < 100}
              onClick={onRequestHeadOfFaithAid}
              className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#EFE0BE] border border-[#C6A972] hover:bg-[#E7D3A8] disabled:opacity-45 text-xs font-semibold text-[#26190F] flex items-center gap-1.5 cursor-pointer"
            >
              <Sun className="w-3.5 h-3.5 text-[#B58932]" />
              Petition Clergy (-100 Piety → +160g)
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-col justify-between gap-2.5">
            <div>
              <div className="text-sm font-bold text-[#26190F] flex items-center gap-1.5">
                <Landmark className="w-4 h-4 text-[#9C6C1E]" /> Hold Royal Court
              </div>
              <p className="text-xs text-[#5E4124] mt-1">
                Hear noble petitions for capital development, sworn friendships, or royal artifacts.
              </p>
            </div>
            <button
              disabled={player.gold < 50 || (player.royalCourtCooldown || 0) > 0}
              onClick={() => onTriggerDecision('royal_court')}
              className="royal-crimson-btn py-2 min-h-[40px] rounded-xl text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              {(player.royalCourtCooldown || 0) > 0
                ? `Cooldown (${player.royalCourtCooldown} mo)`
                : 'Open Throne Hall (50g)'}
            </button>
          </div>

          <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-col justify-between gap-2.5">
            <div>
              <div className="text-sm font-bold text-[#26190F] flex items-center gap-1.5">
                <Wine className="w-4 h-4 text-[#8E2920]" /> Hold Grand Feast
              </div>
              <p className="text-xs text-[#5E4124] mt-1">
                Win +12 Vassal Opinion, +55 Prestige, and relieve 25 Stress.
              </p>
            </div>
            <button
              disabled={player.gold < 60 || player.feastCooldown > 0}
              onClick={() => onTriggerDecision('feast')}
              className="royal-crimson-btn py-2 min-h-[40px] rounded-xl text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              {player.feastCooldown > 0 ? `Cooldown (${player.feastCooldown} mo)` : 'Host Banquet (60g)'}
            </button>
          </div>

          <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-col justify-between gap-2.5">
            <div>
              <div className="text-sm font-bold text-[#26190F] flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-[#4E725A]" /> Call Royal Hunt
              </div>
              <p className="text-xs text-[#5E4124] mt-1">
                Earn +65 Prestige, Martial XP, and soothe 20 Stress in the forest.
              </p>
            </div>
            <button
              disabled={player.gold < 45 || player.huntCooldown > 0}
              onClick={() => onTriggerDecision('hunt')}
              className="royal-crimson-btn py-2 min-h-[40px] rounded-xl text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              {player.huntCooldown > 0 ? `Cooldown (${player.huntCooldown} mo)` : 'Embark on Hunt (45g)'}
            </button>
          </div>

          {!state.noFaithSystem && (
            <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-col justify-between gap-2.5">
              <div>
                <div className="text-sm font-bold text-[#26190F] flex items-center gap-1.5">
                  <Sun className="w-4 h-4 text-[#B58932]" /> Sacred Pilgrimage
                </div>
                <p className="text-xs text-[#5E4124] mt-1">
                  Gain +110 Piety, +25 Renown, and clear 30 Stress at the high shrine.
                </p>
              </div>
              <button
                disabled={player.gold < 70 || player.pilgrimageCooldown > 0}
                onClick={() => onTriggerDecision('pilgrimage')}
                className="royal-crimson-btn py-2 min-h-[40px] rounded-xl text-xs font-semibold disabled:opacity-45 cursor-pointer"
              >
                {player.pilgrimageCooldown > 0 ? `Cooldown (${player.pilgrimageCooldown} mo)` : 'Begin Pilgrimage (70g)'}
              </button>
            </div>
          )}

          <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-col justify-between gap-2.5">
            <div>
              <div className="text-sm font-bold text-[#26190F] flex items-center gap-1.5">
                <Swords className="w-4 h-4 text-[#8E2920]" /> Grand Tournament
              </div>
              <p className="text-xs text-[#5E4124] mt-1">
                Host jousts &amp; martial recitals across pavilions for +140 Prestige and prize heirlooms.
              </p>
            </div>
            <button
              disabled={player.gold < 95 || (player.tournamentCooldown || 0) > 0}
              onClick={() => onTriggerDecision('tournament')}
              className="royal-crimson-btn py-2 min-h-[40px] rounded-xl text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              {(player.tournamentCooldown || 0) > 0
                ? `Cooldown (${player.tournamentCooldown} mo)`
                : 'Proclaim Tourney (95g)'}
            </button>
          </div>

          <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-col justify-between gap-2.5">
            <div>
              <div className="text-sm font-bold text-[#26190F] flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-[#B58932]" /> Royal Grand Tour
              </div>
              <p className="text-xs text-[#5E4124] mt-1">
                Ride across vassal lands to audit scutage (+195g), awe nobles, or calm factions.
              </p>
            </div>
            <button
              disabled={player.gold < 85 || (player.grandTourCooldown || 0) > 0}
              onClick={() => onTriggerDecision('grand_tour')}
              className="royal-crimson-btn py-2 min-h-[40px] rounded-xl text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              {(player.grandTourCooldown || 0) > 0
                ? `Cooldown (${player.grandTourCooldown} mo)`
                : 'Launch Grand Tour (85g)'}
            </button>
          </div>
        </div>
      </div>

      {/* 4-Tier Realm Title Hierarchy Ladder */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
            <Crown className="w-4 h-4 text-[#B58932]" />
            Realm Title Hierarchy ({isMuslimFaith(player.faith) ? 'Islamic' : isZoroastrianFaith(player.faith) ? 'Persian' : 'Feudal'})
          </h3>
          <span className="text-xs text-[#6B4A2B]">
            {localizedEmpireWord} → {localizedKingdomWord} → {localizedDuchyWord} → {localizedCountyWord}
          </span>
        </div>
        <p className="text-xs text-[#5E4124]">
          {localizedEmpireWord.startsWith('E') ? 'An' : 'A'} <strong>{localizedEmpireWord}</strong> consists of{' '}
          <strong>{localizedKingdomPlural}</strong> (or direct <strong>{localizedDuchyPlural}</strong> where no {localizedKingdomWord} crown exists), a{' '}
          <strong>{localizedKingdomWord}</strong> consists of <strong>{localizedDuchyPlural}</strong>, and{' '}
          {localizedDuchyWord.startsWith('E') ? 'an' : 'a'} <strong>{localizedDuchyWord}</strong> consists of{' '}
          <strong>{localizedCountyPlural}</strong>. Every {localizedCountyWord} under a crown answers to a {getLocalizedRankTitle('Duke', player.faith, player.gender)}.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(['Count', 'Duke', 'King', 'Emperor'] as const).map((r, idx) => {
            const isCurrent = playerRankOrd === idx + 1;
            return (
              <div
                key={r}
                className={`p-2.5 rounded-xl border text-center ${
                  isCurrent
                    ? 'bg-[#21160F] text-[#DFBE6F] border-[#C89B3C]'
                    : 'bg-[#F4E6C5] text-[#26190F] border-[#D4BA86]'
                }`}
              >
                <div className="text-xs font-bold">
                  {getLocalizedRankTitle(r, player.faith, player.gender)}
                </div>
                <div className={`text-[11px] ${isCurrent ? 'text-[#F5E4B8]' : 'text-[#5E4124]'}`}>
                  Rules a {getLocalizedTierName(r, player.faith)}
                </div>
                {isCurrent && (
                  <div className="text-[10px] font-semibold mt-0.5 text-[#DFBE6F]">Your Current Rank</div>
                )}
              </div>
            );
          })}
        </div>

        {/* CK3 Held Titles Registry, Duchy Limit & Primary Title Switcher */}
        {(() => {
          const topTier = topHeldTier;
          const sameTierCount = heldTitles.filter((t) => t.tier === topTier).length;
          return (
            <div className="pt-2 border-t border-[#DFCAA0] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#26190F]">
                  Your Held Titles ({heldTitles.length})
                </span>
                {playerRankOrd >= 3 && (
                  <span className={`font-mono-num text-[11px] font-semibold ${duchyLimit.penalty < 0 ? 'text-[#8E2920]' : 'text-[#2D6137]'}`}>
                    Duchies Held: {duchyLimit.heldCount}/{duchyLimit.limit}
                    {duchyLimit.penalty < 0 ? ` (${duchyLimit.penalty} Vassal Opinion)` : ''}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-0.5">
                {heldTitles.map((t) => {
                  const locName = localizeTitleName(t.name, player.faith, playerIsCaliph && t.tier === topTier);
                  const isPrimary = t.tier === topTier && (player.primaryTitle === t.name || player.primaryTitle === locName);
                  const isCapitalDuchy = t.tier === 'duchy' && t.id === capDuchyId;
                  const canGrantDuchy =
                    t.tier === 'duchy' &&
                    !isCapitalDuchy &&
                    playerRankOrd >= 3 &&
                    grantRecipients.length > 0 &&
                    Boolean(onGrantLandedTitle);
                  return (
                    <div
                      key={t.id}
                      className={`p-2 rounded-xl border text-[11px] space-y-1 ${
                        isPrimary ? 'bg-[#EFE0BE] border-[#B58932]' : 'bg-[#F6EBD5] border-[#D4BA86]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-[#26190F] wrap-cell leading-snug">{locName}</span>
                        <span className="text-[10px] uppercase text-[#7A532E] shrink-0">
                          {getLocalizedTierName(t.tier, player.faith)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isPrimary && <span className="text-[10px] font-bold text-[#2D6137]">Primary</span>}
                        {isCapitalDuchy && <span className="text-[10px] text-[#7A532E]">Capital Duchy</span>}
                        {!isPrimary && t.tier === topTier && sameTierCount > 1 && onSetPrimaryTitle && (
                          <button
                            onClick={() => onSetPrimaryTitle(t.id)}
                            className="px-2 py-0.5 rounded bg-[#21160F] text-[#DFBE6F] text-[10px] font-semibold cursor-pointer"
                          >
                            Make Primary
                          </button>
                        )}
                        {canGrantDuchy && onGrantLandedTitle && (
                          <button
                            onClick={() => {
                              const duchyCountVassal = grantRecipients.find(
                                (cand) =>
                                  cand.rank === 'Count' &&
                                  cand.liegeId === player.id &&
                                  cand.capitalCountyId &&
                                  state.counties[cand.capitalCountyId]?.duchyId === t.id
                              );
                              onGrantLandedTitle(t.id, (duchyCountVassal || grantRecipients[0]).id);
                            }}
                            className="px-2 py-0.5 rounded bg-[#2D6137] text-[#FBF4E2] text-[10px] font-semibold cursor-pointer"
                          >
                            Grant to Vassal
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Title Ascendancy */}
      {playerRankOrd < 4 && (
        <div className="parchment-card rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#B58932]" />
              Title Creation &amp; Ascendancy
            </h3>
            <span className="text-xs font-mono-num text-[#6B4A2B]">
              Current Rank: {getLocalizedRankTitle(player.rank, player.faith, player.gender, playerIsCaliph)} ({getLocalizedTierName(player.rank, player.faith, playerIsCaliph)}) · Provinces: {realmCount}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {titleTiers
              .filter((t) => getRankOrder(t.rank) > playerRankOrd)
              .map((tier) => {
                const canCreate =
                  player.gold >= tier.gold && player.prestige >= tier.prestige && realmCount >= tier.counties;
                const rulerTitle = getLocalizedRankTitle(tier.rank, player.faith, player.gender);
                return (
                  <div
                    key={tier.rank}
                    className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#26190F]">{tier.label}</div>
                      <div className="text-[11px] font-mono-num text-[#5E4124] mt-0.5">
                        Requires {tier.counties} {tier.counties === 1 ? localizedCountyWord : localizedCountyPlural} · {tier.gold}g ·{' '}
                        {tier.prestige} Pr
                      </div>
                    </div>
                    <button
                      disabled={!canCreate}
                      onClick={() => onCreateOrUsurpTitle(tier.rank)}
                      className="royal-crimson-btn py-2 min-h-[40px] rounded-xl text-xs font-semibold disabled:opacity-45 cursor-pointer"
                    >
                      Proclaim {rulerTitle}
                    </button>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* De Jure Duchies, Kingdoms & Empires Claim / Usurpation Browser */}
      {deJureTitles.length > 0 && (
        <div className="parchment-card rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#8E2920]" />
              De Jure {localizedDuchyWord}, {localizedKingdomWord} &amp; {localizedEmpireWord} Titles ({deJureTitles.filter((d) => d.heldCount >= d.requiredCount).length} Majority Held)
            </h3>
            <span className="text-xs text-[#6B4A2B]">Hold 50%+ of a De Jure title to create or usurp it</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {deJureTitles.slice(0, 15).map((dt) => {
              const tierWord = getLocalizedTierName(dt.tier, player.faith);
              return (
                <div
                  key={`${dt.tier}_${dt.titleId}`}
                  className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 text-xs font-bold text-[#26190F]">
                      <span className="wrap-cell leading-snug">{dt.titleName}</span>
                      <span className="font-mono-num text-[11px] text-[#8E2920] shrink-0">
                        {dt.heldCount}/{dt.totalCount}
                      </span>
                    </div>
                    {dt.parentTitleName && (
                      <div className="text-[11px] font-medium text-[#7A532E] wrap-cell leading-snug">
                        Part of {dt.parentTitleName}
                      </div>
                    )}
                    <div className="text-[11px] text-[#5E4124]">
                      De Jure {tierWord} · Need {dt.requiredCount} ({dt.goldCost}g · {dt.prestigeCost} Pr)
                    </div>
                    <div className={`text-[10px] font-semibold ${dt.isCreated ? 'text-[#8E2920]' : 'text-[#2D6137]'}`}>
                      {dt.alreadyHeldByPlayer
                        ? 'Held by You'
                        : dt.isCreated && dt.currentHolderName
                        ? `Held by ${dt.currentHolderName}`
                        : 'Uncreated — Can Create'}
                    </div>
                    {dt.childSummary && (
                      <div className="text-[10px] text-[#6B4A2B] mt-0.5">{dt.childSummary}</div>
                    )}
                  </div>
                  {dt.alreadyHeldByPlayer ? (
                    <span className="text-[11px] font-bold text-[#2D6137]">Held Crown Title</span>
                  ) : (
                    <button
                      disabled={!dt.canClaim}
                      onClick={() => onUsurpOrCreateDeJureTitle(dt.tier, dt.titleId)}
                      className="w-full py-1.5 min-h-[34px] rounded-lg bg-[#21160F] text-[#DFBE6F] disabled:opacity-40 text-xs font-semibold cursor-pointer"
                    >
                      {dt.isCreated ? `Usurp ${tierWord}` : `Create ${tierWord}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Alliances, Tributaries & Truces */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
          <Handshake className="w-4 h-4 text-[#2D6137]" />
          Diplomatic Treaties, Alliances &amp; Truces
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-1.5">
            <div className="font-bold text-[#26190F]">Alliances &amp; Pacts ({alliances.length + pacts.length})</div>
            {alliances.length === 0 && pacts.length === 0 ? (
              <p className="text-[#6B4A2B]">No active pacts. Open the Diplomacy Envoy Desk to negotiate treaties.</p>
            ) : (
              <>
                {alliances.map((a) => {
                  const otherId = a.memberAId === player.id ? a.memberBId : a.memberAId;
                  const other = state.characters[otherId];
                  if (!other) return null;
                  return (
                    <button
                      key={a.id}
                      onClick={() => onInspectCharacter(other.id)}
                      className="block w-full text-left py-1 text-[#2D6137] font-semibold hover:underline cursor-pointer"
                    >
                      Alliance: {other.titlePrefix} {other.firstName} ({other.primaryTitle})
                    </button>
                  );
                })}
                {pacts.map((p) => {
                  const otherId = p.memberAId === player.id ? p.memberBId : p.memberAId;
                  const other = state.characters[otherId];
                  if (!other) return null;
                  return (
                    <button
                      key={p.id}
                      onClick={() => onInspectCharacter(other.id)}
                      className="block w-full text-left py-0.5 text-[#3B5C7A] font-medium hover:underline cursor-pointer"
                    >
                      {p.pactType === 'non_aggression' ? 'Non-Aggression' : 'Wards'}: {other.firstName} (until {p.expiresYear} AD)
                    </button>
                  );
                })}
              </>
            )}
          </div>

          <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-1.5">
            <div className="font-bold text-[#26190F]">Tributary Pacts ({tributaries.length})</div>
            {tributaries.length === 0 ? (
              <p className="text-[#6B4A2B]">No states paying or receiving tribute.</p>
            ) : (
              tributaries.map((t) => {
                const isSuz = t.suzerainId === player.id;
                const other = state.characters[isSuz ? t.tributaryId : t.suzerainId];
                return (
                  <div key={t.id} className="text-[#3B2616]">
                    {other?.firstName}:{' '}
                    <span className="font-mono-num font-semibold">
                      {isSuz ? `+${t.monthlyGold}g/mo` : `-${t.monthlyGold}g/mo`}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-1.5">
            <div className="font-bold text-[#26190F]">Active Truces ({activeTruces.length})</div>
            {activeTruces.length === 0 ? (
              <p className="text-[#6B4A2B]">No active peace truces restricting warfare.</p>
            ) : (
              activeTruces.map((tr) => {
                const other = state.characters[tr.partyAId === player.id ? tr.partyBId : tr.partyAId];
                return (
                  <div key={tr.id} className="text-[#8E2920] font-medium">
                    {other?.firstName} · Expires {tr.untilYear} AD
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Crown Authority & Succession Laws */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="parchment-card rounded-2xl p-4 space-y-3">
          <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
            <Crown className="w-4 h-4 text-[#B58932]" />
            Crown Authority (Level {state.crownAuthority})
          </h3>
          <p className="text-xs text-[#5E4124]">
            Higher authority raises vassal levies &amp; tax obligations, unlocks heir designation at Level 4, and fuels Liberty Factions.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {([
              { lvl: 1 as CrownAuthority, name: '1 · Autonomous' },
              { lvl: 2 as CrownAuthority, name: '2 · Limited' },
              { lvl: 3 as CrownAuthority, name: '3 · High Crown' },
              { lvl: 4 as CrownAuthority, name: '4 · Absolute' },
            ]).map((item) => {
              const active = state.crownAuthority === item.lvl;
              return (
                <button
                  key={item.lvl}
                  disabled={active || player.prestige < 100}
                  onClick={() => onChangeAuthority(item.lvl)}
                  className={`py-2.5 px-3 min-h-[42px] rounded-xl text-xs font-semibold cursor-pointer ${
                    active
                      ? 'bg-[#21160F] text-[#DFBE6F] border border-[#C89B3C]'
                      : 'bg-[#EFE0BE] text-[#26190F] border border-[#C6A972] hover:bg-[#E7D3A8] disabled:opacity-45'
                  }`}
                >
                  {item.name} {!active ? '(100 Pr)' : ''}
                </button>
              );
            })}
          </div>
        </div>

        <div className="parchment-card rounded-2xl p-4 space-y-3">
          <h3 className="text-base font-bold text-[#26190F]">Succession Laws</h3>
          <p className="text-xs text-[#5E4124]">
            Determines whether your royal domain splits among sons or passes intact to your eldest heir.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {([
              { id: 'confederate_partition' as SuccessionLaw, name: 'Confederate Partition' },
              { id: 'partition' as SuccessionLaw, name: 'Partition' },
              { id: 'high_partition' as SuccessionLaw, name: 'High Partition' },
              { id: 'primogeniture' as SuccessionLaw, name: 'Primogeniture (Auth 3+)' },
            ]).map((law) => {
              const active = state.successionLaw === law.id;
              const locked = law.id === 'primogeniture' && !primoUnlocked;
              return (
                <button
                  key={law.id}
                  disabled={active || locked || player.prestige < 150}
                  onClick={() => onChangeSuccession(law.id)}
                  className={`py-2.5 px-3 min-h-[42px] rounded-xl text-xs font-semibold cursor-pointer ${
                    active
                      ? 'bg-[#21160F] text-[#DFBE6F] border border-[#C89B3C]'
                      : 'bg-[#EFE0BE] text-[#26190F] border border-[#C6A972] hover:bg-[#E7D3A8] disabled:opacity-45'
                  }`}
                >
                  {law.name} {!active ? '(150 Pr)' : ''}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* All Active Factions Against Your Crown */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#8E2920]" />
            Realm Factions (Combined Power: {summary.factionPowerRatio}%)
          </h3>
          <span className="text-xs text-[#6B4A2B]">
            Factions press ultimatums at 100% Discontent when power reaches 65%+
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {allFactions.map((fac) => (
            <div key={fac.id} className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#26190F]">{fac.name}</span>
                <span className="font-mono-num text-xs font-semibold text-[#8E2920]">
                  {fac.memberIds.length} {fac.memberIds.length === 1 ? 'lord' : 'lords'}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#DFCCA4] overflow-hidden">
                <div className="h-full bg-[#8E2920]" style={{ width: `${Math.min(100, fac.discontent)}%` }} />
              </div>
              <div className="text-[11px] font-mono-num text-[#5E4124]">
                Discontent: {fac.discontent}%
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Vassals & Feudal Contracts */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#4E725A]" />
          Feudal Vassals ({summary.vassals.length}) &amp; Contracts
        </h3>

        {summary.vassals.length === 0 ? (
          <p className="text-xs text-[#6B4A2B]">You hold no major landed vassals beneath your direct banner.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {summary.vassals.map((v) => {
              const op = getOpinion(state, v.id, state.playerId);
              const inAnyFaction = allFactions.some((f) => f.memberIds.includes(v.id));
              const contract: VassalContract = state.vassalContracts?.[v.id] || {
                taxLevel: 'normal',
                levyLevel: 'normal',
                titleProtection: false,
              };

              return (
                <div
                  key={v.id}
                  className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-2.5"
                >
                  <div
                    onClick={() => onInspectCharacter(v.id)}
                    className="flex items-center justify-between gap-3 cursor-pointer hover:opacity-85"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CharacterPortrait character={v} size={44} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#26190F] wrap-cell leading-snug">
                          {v.titlePrefix} {v.firstName}
                        </div>
                        <div className="text-[11px] text-[#5E4124] wrap-cell leading-snug">
                          {v.rank} · {v.primaryTitle} {inAnyFaction ? '· Faction Member' : ''}
                        </div>
                        {(() => {
                          const rf = isRightfulLiege(state, v.id, player.id);
                          const hd = getLiegeHoldsDeJureDuchyPenalty(state, v.id, player.id);
                          if (!rf.isRightful || hd.penalty < 0) {
                            return (
                              <div className="text-[10px] font-semibold text-[#8E2920] wrap-cell leading-snug">
                                {!rf.isRightful ? 'Not Rightful Liege (-20)' : ''}
                                {!rf.isRightful && hd.penalty < 0 ? ' · ' : ''}
                                {hd.penalty < 0 ? `Holds ${hd.duchyName || 'Duchy'} (-25)` : ''}
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`font-mono-num text-sm font-bold ${
                          op.total >= 15 ? 'text-[#2D6137]' : op.total <= -15 ? 'text-[#8E2920]' : 'text-[#5E4124]'
                        }`}
                      >
                        {op.total >= 0 ? `+${op.total}` : op.total}
                      </div>
                      <div className="text-[10px] text-[#6B4A2B]">Opinion</div>
                    </div>
                  </div>

                  {/* Vassal Contract Controls */}
                  <div className="pt-2 border-t border-[#DFCAA0] space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#5E4124]">Feudal Tax</span>
                      <div className="flex gap-1">
                        {(['low', 'normal', 'high'] as const).map((lvl) => (
                          <button
                            key={lvl}
                            onClick={() => onUpdateVassalContract(v.id, { taxLevel: lvl })}
                            className={`px-2 py-1 min-h-[28px] rounded capitalize cursor-pointer font-medium ${
                              contract.taxLevel === lvl
                                ? 'bg-[#21160F] text-[#DFBE6F]'
                                : 'bg-[#EFE0BE] text-[#3B2616] hover:bg-[#E7D3A8]'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#5E4124]">Levy Quota</span>
                      <div className="flex gap-1">
                        {(['low', 'normal', 'high'] as const).map((lvl) => (
                          <button
                            key={lvl}
                            onClick={() => onUpdateVassalContract(v.id, { levyLevel: lvl })}
                            className={`px-2 py-1 min-h-[28px] rounded capitalize cursor-pointer font-medium ${
                              contract.levyLevel === lvl
                                ? 'bg-[#21160F] text-[#DFBE6F]'
                                : 'bg-[#EFE0BE] text-[#3B2616] hover:bg-[#E7D3A8]'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[#5E4124] flex items-center gap-1">
                        <Shield className="w-3 h-3 text-[#4E725A]" /> Title Revocation Protection
                      </span>
                      <button
                        onClick={() =>
                          onUpdateVassalContract(v.id, { titleProtection: !contract.titleProtection })
                        }
                        className={`px-2.5 py-1 min-h-[28px] rounded font-semibold cursor-pointer ${
                          contract.titleProtection
                            ? 'bg-[#2D6137] text-[#FBF4E2]'
                            : 'bg-[#EFE0BE] text-[#3B2616]'
                        }`}
                      >
                        {contract.titleProtection ? 'Protected (+10 Op)' : 'Unprotected'}
                      </button>
                    </div>

                    {!state.noFaithSystem && v.faith !== player.faith && (
                      <div className="pt-1">
                        <button
                          onClick={() => onDemandVassalConversion(v.id)}
                          className="w-full py-1.5 min-h-[30px] rounded-lg bg-[#732968] text-[#FBF4E2] font-semibold cursor-pointer"
                        >
                          Demand Religious Conversion ({v.faith} → {player.faith})
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Royal Chronicle */}
      <div className="parchment-card rounded-2xl p-4 space-y-2.5">
        <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
          <ScrollText className="w-4 h-4 text-[#6B4A2B]" />
          Illuminated Chronicle of the Realm
        </h3>
        <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
          {state.chronicle.map((entry) => (
            <div key={entry.id} className="text-xs py-1.5 border-b border-[#E0CAA0] text-[#3B2616]">
              <span className="font-mono-num font-bold text-[#8E2920] mr-2">
                {entry.year}.{String(entry.month).padStart(2, '0')}
              </span>
              <span>{entry.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
