import React, { useMemo, useState } from 'react';
import {
  X,
  Castle,
  Coins,
  Shield,
  Swords,
  Hammer,
  HeartHandshake,
  Eye,
  Skull,
  Gift,
  Crown,
  Handshake,
  Scale,
  AlertTriangle,
  MapPin,
  UserPlus,
  Ban,
  Sun,
  Lock,
  Heart,
  Users,
} from 'lucide-react';
import { BUILDINGS } from '../../data/buildings';
import { FAITH_CATALOG, canFaithRaid } from '../../data/faiths';
import {
  areAllied,
  evaluateDiplomaticAction,
  getActiveTruce,
  getCountyMetrics,
  getDirectCounties,
  getEffectiveStats,
  getFeudalChainForCounty,
  getImprisonChance,
  getLocalizedRankTitle,
  getLocalizedTierName,
  getOpinion,
  getRankOrder,
  getTitleChainForCounty,
  getTopLiegeId,
  hasNonAggressionPact,
  isMuslimCaliph,
  isRightfulLiege,
  localizeTitleName,
} from '../../engine/simulation';
import { BuildingType, CasusBelliType, GameState, SchemeType } from '../../types/game';
import { CharacterPortrait } from '../visuals/CharacterPortrait';
import { CoatOfArms } from '../visuals/CoatOfArms';

interface CountyDrawerProps {
  state: GameState;
  countyId: string;
  onClose: () => void;
  onSelectCounty: (countyId: string) => void;
  onBuild: (countyId: string, buildingType: BuildingType) => void;
  onDeclareWar: (targetRulerId: string, cb: CasusBelliType, targetCountyId: string) => void;
  onStartScheme: (type: SchemeType, targetId: string) => void;
  onSendGift: (targetId: string) => void;
  onFormAlliance: (targetId: string) => void;
  onOfferVassalization: (targetId: string) => void;
  onDemandTribute: (targetId: string) => void;
  onSanctionClaim: (countyId: string) => void;
  onGrantCounty: (countyId: string, recipientId: string) => void;
  onRevokeCounty: (countyId: string) => void;
  onMoveCapital: (countyId: string) => void;
  onCreateTitleHere: (rank: 'Duke' | 'King', countyId: string) => void;
  onOpenDiplomacy: (rulerId: string) => void;
  onInspectCharacter: (charId: string) => void;
  onAttemptImprison: (targetId: string) => void;
  onSetCountyFaith: (countyId: string, faithName: string) => void;
  onSetCountyCulture: (countyId: string) => void;
  onRaidCounty: (countyId: string) => void;
}

export const CountyDrawer: React.FC<CountyDrawerProps> = ({
  state,
  countyId,
  onClose,
  onSelectCounty,
  onBuild,
  onDeclareWar,
  onStartScheme,
  onSendGift,
  onFormAlliance,
  onOfferVassalization,
  onDemandTribute,
  onSanctionClaim,
  onGrantCounty,
  onRevokeCounty,
  onMoveCapital,
  onCreateTitleHere,
  onOpenDiplomacy,
  onInspectCharacter,
  onAttemptImprison,
  onSetCountyFaith,
  onSetCountyCulture,
  onRaidCounty,
}) => {
  const [cbChoice, setCbChoice] = useState<CasusBelliType>('claim');
  const [grantTargetId, setGrantTargetId] = useState<string>('');
  const [targetCountyFaith, setTargetCountyFaith] = useState<string>('');
  const county = state.counties[countyId];
  const player = state.characters[state.playerId];
  const duchyId = county?.duchyId;

  const duchyCounties = useMemo(
    () => (duchyId ? Object.values(state.counties).filter((c) => c.duchyId === duchyId) : []),
    [state.counties, duchyId]
  );

  const grantCandidates = useMemo(
    () =>
      player
        ? Object.values(state.characters)
            .filter(
              (c) =>
                c.isAlive &&
                c.id !== player.id &&
                (c.liegeId === player.id || c.dynastyId === player.dynastyId) &&
                !c.imprisonedById
            )
            .sort((a, b) => getRankOrder(a.rank) - getRankOrder(b.rank))
        : [],
    [state.characters, player]
  );

  if (!county) return null;

  const { holder, chain, topLiege } = getFeudalChainForCounty(state, county.id);
  const holderDynasty = holder ? state.dynasties[holder.dynastyId] : null;
  const topLiegeId = topLiege?.id || getTopLiegeId(state, county.holderId);
  const isOwnedByPlayer = county.holderId === state.playerId;
  const isSameRealm = topLiegeId === state.playerId;
  const metrics = getCountyMetrics(state, county);
  const opinion = holder ? getOpinion(state, holder.id, state.playerId) : { total: 0, reasons: [] };
  const playerDirectCount = getDirectCounties(state, player.id).length;
  const selectedGrantRecipient =
    grantCandidates.find((c) => c.id === grantTargetId) || grantCandidates[0] || null;

  const diplomaticTarget = topLiege || holder;
  const alliedWithTop = diplomaticTarget ? areAllied(state, state.playerId, diplomaticTarget.id) : false;
  const napWithTop = diplomaticTarget ? hasNonAggressionPact(state, state.playerId, diplomaticTarget.id) : false;
  const activeTruce = diplomaticTarget ? getActiveTruce(state, state.playerId, diplomaticTarget.id) : null;
  const isTributary = diplomaticTarget
    ? Object.values(state.tributaries || {}).some(
        (t) => t.suzerainId === state.playerId && t.tributaryId === diplomaticTarget.id
      )
    : false;
  const topOpinion = diplomaticTarget ? getOpinion(state, diplomaticTarget.id, state.playerId).total : 0;

  const evalAlliance = diplomaticTarget
    ? evaluateDiplomaticAction(state, 'alliance', diplomaticTarget.id, false)
    : null;
  const evalVassal = diplomaticTarget
    ? evaluateDiplomaticAction(state, 'vassalization', diplomaticTarget.id, false)
    : null;
  const evalTribute = diplomaticTarget
    ? evaluateDiplomaticAction(state, 'tribute', diplomaticTarget.id, false)
    : null;

  const hasClaim = player.claims.includes(county.id);
  const differentFaith = diplomaticTarget && diplomaticTarget.faith !== player.faith;
  const alreadyAtWar = Object.values(state.wars).some(
    (w) => (w.attackerId === state.playerId && w.defenderId === topLiegeId) || (w.defenderId === state.playerId && w.attackerId === topLiegeId)
  );
  const warPrestigeCost = (cbChoice === 'duchy_conquest' ? 120 : 60) + (activeTruce ? 100 : 0) + (napWithTop ? 80 : 0);

  const vassalHasProtection = Boolean(holder && state.vassalContracts?.[holder.id]?.titleProtection);

  return (
    <div className="parchment-card rounded-2xl p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          {(() => {
            const displayFaith = holder?.faith || county.faith;
            const countyTierWord = getLocalizedTierName('county', displayFaith);
            const countyPlural = countyTierWord === 'County' ? 'Counties' : `${countyTierWord}s`;
            return (
              <>
                <p className="text-[11px] font-medium text-[#6D4C2D]">
                  {localizeTitleName(county.deJureEmpireName, displayFaith)} →{' '}
                  {localizeTitleName(county.deJureKingdom, displayFaith)} →{' '}
                  {localizeTitleName(county.duchyName, displayFaith)} ({duchyCounties.length}{' '}
                  {duchyCounties.length === 1 ? countyTierWord : countyPlural})
                </p>
                <h3 className="text-lg font-bold text-[#26190F]">
                  {countyTierWord} of {county.name}
                </h3>
              </>
            );
          })()}
          <p className="text-[11px] text-[#7A5735]">
            {county.terrain.toUpperCase()} · {county.isCoastal ? 'Coastal' : 'Inland'}
            {player.capitalCountyId === county.id ? ' · Royal Capital' : ''}
          </p>
          {state.plague?.countyIds.includes(county.id) && (
            <p className="text-[11px] font-bold text-[#8E2920] mt-0.5 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Struck by {state.plague.name}
            </p>
          )}
        </div>
        <button
          onClick={onClose}
          className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-[#EAD6AE] text-[#3B2616] cursor-pointer"
          aria-label="Close County Details"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 4-Tier CK3 De Jure Title Chain (Empire -> Kingdom -> Duchy -> County) */}
      <div className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#7A532E]">
          <span>De Jure Title Hierarchy</span>
          {holder && holder.liegeId && !isRightfulLiege(state, holder.id, holder.liegeId).isRightful && (
            <span className="text-[#8E2920] font-semibold">Not Rightful Liege (-20)</span>
          )}
        </div>
        <div className="grid grid-cols-1 gap-1">
          {[...getTitleChainForCounty(state, county.id)].reverse().map(({ tier, title, holder: tHolder }) => {
            const dispFaith = tHolder?.faith || holder?.faith || county.faith;
            const isCaliph = tHolder
              ? isMuslimCaliph(tHolder.faith, tHolder.isHeadOfFaith, tHolder.primaryTitle)
              : false;
            const isCaliphateTitle = isCaliph && tHolder?.rank === (tier === 'empire' ? 'Emperor' : tier === 'kingdom' ? 'King' : '');
            const tierWord = getLocalizedTierName(tier, dispFaith, isCaliphateTitle);
            return (
              <div
                key={title.id}
                className="flex flex-wrap items-start justify-between gap-x-2 gap-y-0.5 text-[11px] px-2 py-1.5 rounded-lg bg-[#EFE0BE]"
              >
                <div className="min-w-0 flex-1 wrap-cell leading-snug">
                  <span className="font-bold text-[#7A532E] mr-1.5">{tierWord}:</span>
                  <span className="font-semibold text-[#26190F]">
                    {localizeTitleName(title.name, dispFaith, isCaliphateTitle)}
                  </span>
                </div>
                {tHolder ? (
                  <button
                    onClick={() => onInspectCharacter(tHolder.id)}
                    className="text-[#3B2616] hover:text-[#8E2920] font-medium cursor-pointer text-left sm:text-right wrap-cell leading-snug max-w-full"
                  >
                    {getLocalizedRankTitle(tHolder.rank, tHolder.faith, tHolder.gender, isCaliph)} {tHolder.firstName}
                  </button>
                ) : (
                  <span className="text-[#7A6346] italic shrink-0">Uncreated</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Constituent Counties inside this Duchy / Emirate */}
      <div className="p-2.5 rounded-xl bg-[#F5E9CE] border border-[#D4BA86] space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold text-[#5E4124]">
          {(() => {
            const displayFaith = holder?.faith || county.faith;
            const countyTierWord = getLocalizedTierName('county', displayFaith);
            const countyPlural = countyTierWord === 'County' ? 'Counties' : `${countyTierWord}s`;
            const duchyTierWord = getLocalizedTierName('duchy', displayFaith);
            return (
              <>
                <span>
                  {localizeTitleName(county.duchyName, displayFaith)} · De Jure {countyPlural} ({duchyCounties.length})
                </span>
                {isSameRealm && player.rank === 'Count' && (
                  <button
                    disabled={playerDirectCount < 2 || player.gold < 150 || player.prestige < 120}
                    onClick={() => onCreateTitleHere('Duke', county.id)}
                    className="px-2 py-1 rounded bg-[#21160F] text-[#DFBE6F] disabled:opacity-40 text-[10px] font-semibold cursor-pointer"
                  >
                    Create {duchyTierWord} (2+ · 150g · 120 Pr)
                  </button>
                )}
              </>
            );
          })()}
        </div>
        <div className="grid grid-cols-1 gap-1 max-h-48 overflow-y-auto pr-0.5">
          {[...duchyCounties]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((dc) => {
              const dcHolder = state.characters[dc.holderId];
              const isCurr = dc.id === county.id;
              return (
                <button
                  key={dc.id}
                  onClick={() => onSelectCounty(dc.id)}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex flex-wrap items-start justify-between gap-x-2 gap-y-0.5 cursor-pointer ${
                    isCurr
                      ? 'bg-[#21160F] text-[#FBF4E2] font-semibold'
                      : 'bg-[#EFE0BE] hover:bg-[#E7D3A8] text-[#26190F]'
                  }`}
                >
                  <span className="wrap-cell leading-snug min-w-0 flex-1">
                    {dc.name} {dc.id === player.capitalCountyId ? '(Capital)' : ''}
                  </span>
                  <span className={`text-[11px] wrap-cell leading-snug sm:text-right ${isCurr ? 'text-[#DFBE6F]' : 'text-[#6B4A2B]'}`}>
                    {dcHolder ? `${dcHolder.titlePrefix} ${dcHolder.firstName}` : 'Unclaimed'} · Dev {dc.development}
                  </span>
                </button>
              );
            })}
        </div>
      </div>

      {/* Holder & Full Feudal Chain (Count -> Duke -> King -> Emperor) */}
      {holder && (
        <div className="space-y-1.5">
          <div
            onClick={() => onInspectCharacter(holder.id)}
            className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#EFE0BE] border border-[#C6A972] cursor-pointer hover:bg-[#E7D3A8]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <CharacterPortrait character={holder} size={44} />
              <div className="min-w-0">
                {(() => {
                  const holderIsCaliph = isMuslimCaliph(holder.faith, holder.isHeadOfFaith, holder.primaryTitle);
                  return (
                    <>
                      <div className="text-[10px] font-semibold text-[#7A532E] uppercase tracking-wider">
                        {getLocalizedRankTitle(holder.rank, holder.faith, holder.gender, holderIsCaliph)} · {getLocalizedTierName(holder.rank, holder.faith, holderIsCaliph)} Holder
                      </div>
                      <div className="text-sm font-semibold text-[#26190F] wrap-cell leading-snug">
                        {getLocalizedRankTitle(holder.rank, holder.faith, holder.gender, holderIsCaliph)} {holder.firstName}
                      </div>
                      <div className="text-xs text-[#5E4124] wrap-cell leading-snug">
                        {holderDynasty?.name} · {localizeTitleName(holder.primaryTitle, holder.faith, holderIsCaliph)}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {holder.id !== state.playerId && (
                <span
                  className={`font-mono-num text-xs font-semibold ${
                    opinion.total >= 15 ? 'text-[#2D6137]' : opinion.total <= -15 ? 'text-[#8E2920]' : 'text-[#5A422B]'
                  }`}
                >
                  {opinion.total >= 0 ? `+${opinion.total}` : opinion.total}
                </span>
              )}
              {holderDynasty && <CoatOfArms coa={holderDynasty.coatOfArms} size={24} />}
            </div>
          </div>

          {chain.length > 1 && (
            <div className="px-3 py-2 rounded-xl bg-[#F5E9CE] border border-[#D4BA86] space-y-1">
              <div className="text-[10px] font-bold text-[#7A532E] uppercase tracking-wider flex items-center gap-1">
                <Crown className="w-3 h-3 text-[#9C7228]" /> Feudal Hierarchy Chain
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#3B2616]">
                {chain.map((lord, idx) => (
                  <React.Fragment key={lord.id}>
                    {idx > 0 && <span className="text-[#9C7228]">→</span>}
                    <button
                      onClick={() => onInspectCharacter(lord.id)}
                      className={`hover:text-[#8E2920] cursor-pointer ${
                        idx === chain.length - 1 ? 'font-bold underline' : 'font-medium'
                      }`}
                    >
                      {(() => {
                        const lordIsCaliph = isMuslimCaliph(lord.faith, lord.isHeadOfFaith, lord.primaryTitle);
                        return `${getLocalizedRankTitle(lord.rank, lord.faith, lord.gender, lordIsCaliph)} ${lord.firstName} (${getLocalizedTierName(lord.rank, lord.faith, lordIsCaliph)})`;
                      })()}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          {diplomaticTarget && diplomaticTarget.id !== state.playerId && (alliedWithTop || napWithTop || activeTruce || isTributary) && (
            <div className="px-3 py-1.5 rounded-xl bg-[#EFE0BE] border border-[#C89B3C] text-[11px] font-medium text-[#4A2E17] flex flex-wrap gap-x-3 gap-y-1">
              {alliedWithTop && <span className="text-[#2D6137] font-semibold">Sworn Alliance Active</span>}
              {napWithTop && <span className="text-[#3B5C7A] font-semibold">Non-Aggression Pact</span>}
              {activeTruce && (
                <span className="text-[#8E2920] font-semibold">Truce until {activeTruce.untilYear} AD</span>
              )}
              {isTributary && <span className="text-[#7A532E] font-semibold">Tributary State</span>}
            </div>
          )}
        </div>
      )}

      {/* County & Vassal Governance (when in Player Realm) */}
      {isSameRealm && (
        <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-2">
          <div className="text-xs font-bold text-[#3B2616]">County &amp; Title Governance</div>
          {isOwnedByPlayer ? (
            <div className="space-y-2">
              {player.capitalCountyId !== county.id && (
                <button
                  disabled={player.prestige < 50}
                  onClick={() => onMoveCapital(county.id)}
                  className="w-full py-2 px-3 min-h-[38px] rounded-xl bg-[#EFE0BE] border border-[#B5945B] hover:bg-[#E7D3A8] disabled:opacity-45 text-xs font-semibold text-[#26190F] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#8E2920]" />
                  Move Royal Capital Here (50 Prestige)
                </button>
              )}
              {playerDirectCount > 1 && selectedGrantRecipient && (
                <div className="flex flex-wrap gap-2 items-center">
                  <select
                    value={selectedGrantRecipient.id}
                    onChange={(e) => setGrantTargetId(e.target.value)}
                    className="flex-1 min-w-[140px] px-2.5 py-2 min-h-[38px] rounded-lg bg-[#FBF4E2] border border-[#B5945B] text-xs text-[#26190F]"
                  >
                    {grantCandidates.map((cand) => (
                      <option key={cand.id} value={cand.id}>
                        {cand.titlePrefix} {cand.firstName} ({cand.rank})
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => onGrantCounty(county.id, selectedGrantRecipient.id)}
                    className="px-3 py-2 min-h-[38px] rounded-xl bg-[#2D6137] text-[#FBF4E2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Grant County
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[#5E4124]">
                {state.crownAuthority < 2
                  ? 'Requires Crown Authority 2+ to revoke vassal county.'
                  : vassalHasProtection
                  ? 'Feudal contract protects this vassal from revocation.'
                  : hasClaim
                  ? 'Justified Revocation (Claim held).'
                  : 'Revoking without claim causes -20 Vassal Opinion.'}
              </span>
              <button
                disabled={state.crownAuthority < 2 || vassalHasProtection}
                onClick={() => onRevokeCounty(county.id)}
                className="px-3 py-2 min-h-[38px] rounded-xl bg-[#8E2920] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" /> Revoke County
              </button>
            </div>
          )}

          {/* Territory Faith Decree & Culture Promotion */}
          {(() => {
            const desiredFaith = targetCountyFaith || player.faith;
            const faithCost = desiredFaith === player.faith ? 45 : 75;
            return (
              <div className="pt-2 border-t border-[#DFCAA0] space-y-2">
                {!state.noFaithSystem && (
                  <>
                    <div className="text-[11px] font-bold text-[#4A2E17]">
                      Religious Edict &amp; Cultural Decree
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                      <select
                        value={desiredFaith}
                        onChange={(e) => setTargetCountyFaith(e.target.value)}
                        className="flex-1 min-w-[140px] px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#FBF4E2] border border-[#B5945B] text-xs text-[#26190F]"
                      >
                        {FAITH_CATALOG.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name} {f.id === player.faith ? '(Your Faith)' : ''}
                          </option>
                        ))}
                      </select>
                      <button
                        disabled={county.faith === desiredFaith || player.piety < faithCost}
                        onClick={() => onSetCountyFaith(county.id, desiredFaith)}
                        className="px-3 py-1.5 min-h-[36px] rounded-xl bg-[#732968] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sun className="w-3.5 h-3.5 text-[#DFBE6F]" />
                        {county.faith === desiredFaith ? 'Faith Established' : `Set Faith (${faithCost} Piety)`}
                      </button>
                    </div>
                  </>
                )}
                {state.noFaithSystem && county.culture !== player.culture && (
                  <div className="text-[11px] font-bold text-[#4A2E17]">Cultural Decree</div>
                )}

                {county.culture !== player.culture && (
                  <button
                    disabled={player.prestige < 60}
                    onClick={() => onSetCountyCulture(county.id)}
                    className="w-full py-1.5 px-3 min-h-[36px] rounded-xl bg-[#EFE0BE] border border-[#B5945B] hover:bg-[#E7D3A8] disabled:opacity-45 text-xs font-semibold text-[#26190F] cursor-pointer"
                  >
                    Promote {player.culture} Culture in {county.name} (60 Prestige)
                  </button>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* County Metrics */}
      <div className="grid grid-cols-4 gap-2 text-center bg-[#F4E6C5] rounded-xl p-2.5 border border-[#D4BA86]">
        <div>
          <div className="text-[11px] text-[#6B4A2B] flex items-center justify-center gap-1">
            <Coins className="w-3 h-3" /> Tax
          </div>
          <div className="font-mono-num text-sm font-bold text-[#26190F]">{metrics.tax}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#6B4A2B] flex items-center justify-center gap-1">
            <Swords className="w-3 h-3" /> Levies
          </div>
          <div className="font-mono-num text-sm font-bold text-[#26190F]">{metrics.levies}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#6B4A2B] flex items-center justify-center gap-1">
            <Shield className="w-3 h-3" /> Fort
          </div>
          <div className="font-mono-num text-sm font-bold text-[#26190F]">{metrics.fort}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#6B4A2B]">Control</div>
          <div className="font-mono-num text-sm font-bold text-[#26190F]">{county.control}%</div>
        </div>
      </div>

      <div className="text-xs text-[#5E4124] flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>Development: <strong className="font-mono-num text-[#26190F]">{county.development}</strong></span>
        <span>·</span>
        <span>Culture: <strong className="text-[#26190F]">{county.culture}</strong></span>
        {!state.noFaithSystem && (
          <>
            <span>·</span>
            <span>Faith: <strong className="text-[#26190F]">{county.faith}</strong></span>
          </>
        )}
      </div>

      {/* Buildings & Construction */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-[#4A2E17] flex items-center gap-1.5">
            <Castle className="w-3.5 h-3.5" /> Holdings &amp; Buildings
          </h4>
          {county.constructing && (
            <span className="text-xs text-[#8E2920] font-medium">
              Building {BUILDINGS[county.constructing.type].name} ({county.constructing.monthsLeft} mo)
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(Object.keys(BUILDINGS) as BuildingType[]).map((bType) => {
            const def = BUILDINGS[bType];
            const existing = county.buildings.find((b) => b.type === bType);
            const lvl = existing?.level || 0;
            const cost = Math.round(def.baseCost * (1 + lvl * 0.45));
            const canBuild = isOwnedByPlayer && !county.constructing && lvl < 4 && player.gold >= cost;

            return (
              <div
                key={bType}
                className="p-2.5 rounded-xl bg-[#F5E9CE] border border-[#D4BA86] flex items-start justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#26190F] wrap-cell leading-snug">
                    {def.name} {lvl > 0 ? `(Tier ${lvl})` : ''}
                  </div>
                  <div className="text-[11px] text-[#6B4A2B] wrap-cell leading-snug mt-0.5">{def.description}</div>
                </div>
                {isOwnedByPlayer && lvl < 4 && (
                  <button
                    disabled={!canBuild}
                    onClick={() => onBuild(county.id, bType)}
                    className={`px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-medium shrink-0 flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                      canBuild
                        ? 'bg-[#8E2920] text-[#FBF4E2] hover:bg-[#A13127]'
                        : 'bg-[#DFD0AE] text-[#8A7559] cursor-not-allowed'
                    }`}
                  >
                    <Hammer className="w-3 h-3" />
                    {cost}g
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Diplomacy & War Actions for Foreign / Vassal Counties */}
      {holder && holder.id !== state.playerId && (
        <div className="pt-2 border-t border-[#D4BA86] space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onStartScheme('sway', holder.id)}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-[#3B5C7A] text-[#FBF4E2] text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:opacity-90"
            >
              <HeartHandshake className="w-3.5 h-3.5" /> Sway
            </button>
            <button
              onClick={() => onStartScheme('befriend', holder.id)}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-[#4E725A] text-[#FBF4E2] text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:opacity-90"
            >
              <Users className="w-3.5 h-3.5" /> Befriend
            </button>
            <button
              onClick={() => onStartScheme('seduce', holder.id)}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-[#7A3E53] text-[#FBF4E2] text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:opacity-90"
            >
              <Heart className="w-3.5 h-3.5" /> Seduce
            </button>
            <button
              onClick={() => onSendGift(holder.id)}
              disabled={player.gold < 60}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-[#B58932] text-[#1D120B] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5" /> Send Gift (60g)
            </button>
            <button
              onClick={() => onStartScheme('fabricate_hook', holder.id)}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-[#4F355C] text-[#FBF4E2] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> Fabricate Hook
            </button>
            <button
              onClick={() => onStartScheme('murder', holder.id)}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-[#2A1D17] text-[#FBF4E2] border border-[#7A3027] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Skull className="w-3.5 h-3.5 text-[#D46153]" /> Murder Plot
            </button>
            {isSameRealm && !holder.imprisonedById && (
              <button
                onClick={() => onAttemptImprison(holder.id)}
                className="px-3 py-2 min-h-[40px] rounded-xl bg-[#8E2920] text-[#FBF4E2] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" /> Imprison ({getImprisonChance(state, holder.id)}%)
              </button>
            )}
          </div>

          {/* Sovereign Diplomatic Pacts (Alliances, Vassalization, Tribute, Full Envoy Desk) */}
          {!isSameRealm && diplomaticTarget && diplomaticTarget.id !== state.playerId && (
            <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-2">
              <div className="text-xs font-bold text-[#3B2616] flex items-center justify-between gap-2">
                <span>
                  Envoy to {diplomaticTarget.titlePrefix} {diplomaticTarget.firstName}
                </span>
                <span className="font-mono-num text-[11px] text-[#6D4C2D]">
                  Opinion {topOpinion >= 0 ? `+${topOpinion}` : topOpinion}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => onOpenDiplomacy(diplomaticTarget.id)}
                  className="px-3 py-2 min-h-[40px] rounded-xl bg-[#21160F] text-[#DFBE6F] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Handshake className="w-3.5 h-3.5" /> Open Envoy Desk
                </button>
                {!alliedWithTop && evalAlliance && (
                  <button
                    disabled={player.prestige < 75 || !evalAlliance.willAccept}
                    onClick={() => onFormAlliance(diplomaticTarget.id)}
                    className="px-3 py-2 min-h-[40px] rounded-xl bg-[#2D6137] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Handshake className="w-3.5 h-3.5" /> Alliance ({evalAlliance.score >= 0 ? `+${evalAlliance.score}` : evalAlliance.score})
                  </button>
                )}
                {!diplomaticTarget.liegeId &&
                  getRankOrder(player.rank) > getRankOrder(diplomaticTarget.rank) &&
                  evalVassal && (
                    <button
                      disabled={player.prestige < 80 || !evalVassal.willAccept}
                      onClick={() => onOfferVassalization(diplomaticTarget.id)}
                      className="px-3 py-2 min-h-[40px] rounded-xl bg-[#5B4124] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Crown className="w-3.5 h-3.5 text-[#DFBE6F]" /> Vassalize ({evalVassal.score >= 0 ? `+${evalVassal.score}` : evalVassal.score})
                    </button>
                  )}
                {!diplomaticTarget.liegeId && !isTributary && evalTribute && (
                  <button
                    disabled={player.prestige < 50 || !evalTribute.willAccept}
                    onClick={() => onDemandTribute(diplomaticTarget.id)}
                    className="px-3 py-2 min-h-[40px] rounded-xl bg-[#EFE0BE] border border-[#B5945B] text-[#26190F] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Scale className="w-3.5 h-3.5 text-[#8E2920]" /> Tribute ({evalTribute.score >= 0 ? `+${evalTribute.score}` : evalTribute.score})
                  </button>
                )}
                {!hasClaim && !state.noFaithSystem && (
                  <button
                    disabled={player.piety < 160}
                    onClick={() => onSanctionClaim(county.id)}
                    className="px-3 py-2 min-h-[40px] rounded-xl bg-[#EFE0BE] border border-[#B5945B] text-[#26190F] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sun className="w-3.5 h-3.5 text-[#B58932]" /> Sanction Claim (160 Piety)
                  </button>
                )}
              </div>
            </div>
          )}

          {!isSameRealm && !alreadyAtWar && (
            <div className="p-3 rounded-xl bg-[#EFE0BE] border border-[#C6A972] space-y-2">
              <div className="text-xs font-bold text-[#5C1A14]">Casus Belli &amp; Declaration of War</div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={cbChoice}
                  onChange={(e) => setCbChoice(e.target.value as CasusBelliType)}
                  className="px-2.5 py-2 min-h-[40px] rounded-lg bg-[#FBF4E2] border border-[#B5945B] text-xs text-[#26190F]"
                >
                  <option value="claim">
                    Press County Claim {hasClaim ? '(Claim Held · 60 Prestige)' : '(Need Claim · 60 Prestige)'}
                  </option>
                  <option value="duchy_conquest">
                    Duchy Conquest: All Enemy Counties in {county.duchyName} (120 Pr)
                  </option>
                  {differentFaith && !state.noFaithSystem && <option value="holy_war">Holy War for County (60 Prestige)</option>}
                </select>
                <button
                  disabled={(cbChoice === 'claim' && !hasClaim) || player.prestige < warPrestigeCost}
                  onClick={() => onDeclareWar(topLiegeId, cbChoice, county.id)}
                  className="royal-crimson-btn px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                >
                  <Swords className="w-3.5 h-3.5" />
                  Declare War ({warPrestigeCost} Pr)
                </button>
              </div>
              {activeTruce && (
                <p className="text-[11px] text-[#8E2920] flex items-center gap-1 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Breaking active truce until {activeTruce.untilYear} AD adds +100 Prestige cost &amp; -15 Vassal Opinion.
                </p>
              )}
              {napWithTop && (
                <p className="text-[11px] text-[#8E2920] flex items-center gap-1 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Breaking active Non-Aggression Pact adds +80 Prestige cost &amp; -20 Vassal Opinion.
                </p>
              )}
              {cbChoice === 'claim' && !hasClaim && (
                <p className="text-[11px] text-[#7A3027]">
                  {state.noFaithSystem
                    ? `You lack a Claim on ${county.name}. Assign your Grand Maester to fabricate a claim, or declare Duchy Conquest to seize all enemy holdings in ${county.duchyName}.`
                    : `You lack a Claim on ${county.name}. Sanction one with Piety, assign your Court Chaplain, or declare Duchy Conquest to seize all enemy counties in ${county.duchyName}.`}
                </p>
              )}

              {!alliedWithTop && !activeTruce && (canFaithRaid(player.faith) || getEffectiveStats(state, player.id).martial >= 12) && (
                <div className="pt-2 border-t border-[#D4BA86] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#5E4124]">
                    Plunder border villages for quick gold &amp; prestige.
                  </span>
                  <button
                    disabled={(player.raidCooldown || 0) > 0}
                    onClick={() => onRaidCounty(county.id)}
                    className="px-3 py-1.5 min-h-[36px] rounded-lg bg-[#69322B] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold cursor-pointer"
                  >
                    {(player.raidCooldown || 0) > 0 ? `Raid (${player.raidCooldown} mo)` : 'Raid Province'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

