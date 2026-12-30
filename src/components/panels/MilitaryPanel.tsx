import React from 'react';
import { Swords, Shield, Flag, Compass, Plus, Users, Sun, Coins } from 'lucide-react';
import { MEN_AT_ARMS_CATALOG } from '../../data/buildings';
import { canFaithRaid, getLevelOfFame } from '../../data/faiths';
import { MERCENARY_COMPANIES } from '../../data/innovations';
import {
  areAllied,
  getActiveTruce,
  getAlliancesFor,
  getCourtiers,
  getEffectiveStats,
  getRealmCounties,
  getRealmSummary,
  getTopLiegeId,
} from '../../engine/simulation';
import { GameState, MenAtArmsType } from '../../types/game';
import { CharacterPortrait } from '../visuals/CharacterPortrait';

interface MilitaryPanelProps {
  state: GameState;
  onToggleRaiseArmy: () => void;
  onOrderArmyMove: (countyId: string) => void;
  onRecruitMAA: (type: MenAtArmsType) => void;
  onConcludeWar: (warId: string, mode: 'enforce' | 'white_peace' | 'tribute') => void;
  onCallAllyToWar: (warId: string, allyId: string) => void;
  onAssignCommander: (armyId: string, charId: string) => void;
  onHireMercenary: (companyId: string) => void;
  onRaiseHolyOrder: () => void;
  onPledgeGreatHolyWar: () => void;
  onInviteKnight: () => void;
  onRaidCounty: (countyId: string) => void;
}

export const MilitaryPanel: React.FC<MilitaryPanelProps> = ({
  state,
  onToggleRaiseArmy,
  onOrderArmyMove,
  onRecruitMAA,
  onConcludeWar,
  onCallAllyToWar,
  onAssignCommander,
  onHireMercenary,
  onRaiseHolyOrder,
  onPledgeGreatHolyWar,
  onInviteKnight,
  onRaidCounty,
}) => {
  const player = state.characters[state.playerId];
  const pStats = getEffectiveStats(state, player.id);
  const fameInfo = getLevelOfFame(player.prestige);
  const knightCap = 6 + fameInfo.knightCapBonus;
  const summary = getRealmSummary(state, state.playerId);
  const playerArmies = Object.values(state.armies).filter((a) => a.ownerId === state.playerId);
  const army =
    playerArmies.find((a) => !a.isMercenary && !a.isHolyOrder && !a.id.startsWith('army_ally_')) || playerArmies[0];
  const extraArmies = playerArmies.filter((a) => army && a.id !== army.id);
  const activeWars = Object.values(state.wars).filter(
    (w) => w.attackerId === state.playerId || w.defenderId === state.playerId
  );
  const alliances = getAlliancesFor(state, state.playerId);
  const commanderPool = [
    player,
    ...getCourtiers(state, state.playerId).filter((c) => c.isAlive && c.age >= 16 && !c.imprisonedById),
  ];

  const currentCounty = army ? state.counties[army.countyId] : null;
  const neighbors = currentCounty ? currentCounty.neighbors.map((id) => state.counties[id]).filter(Boolean) : [];
  const ghw = state.greatHolyWar;
  const hasHolyOrderRaised = Boolean(state.armies.army_holy_order);

  const canRaid = canFaithRaid(player.faith) || pStats.martial >= 12;
  const borderRaidTargets = canRaid
    ? getRealmCounties(state, player.id)
        .flatMap((rc) => rc.neighbors.map((nid) => state.counties[nid]).filter(Boolean))
        .filter((nc, idx, arr) => {
          if (arr.findIndex((x) => x.id === nc.id) !== idx) return false;
          const top = getTopLiegeId(state, nc.holderId);
          return top !== player.id && !areAllied(state, player.id, top) && !getActiveTruce(state, player.id, top);
        })
        .slice(0, 6)
    : [];

  return (
    <div className="space-y-4">
      {/* Great Holy War / Crusade Banner */}
      {ghw && !state.noFaithSystem && (
        <div className="parchment-card rounded-2xl p-4 space-y-2.5 border-2 border-[#C89B3C]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#8E2920]">
                {ghw.active ? 'Great Holy War Underway' : `Preparing (${ghw.preparationMonths} mo)`}
              </p>
              <h2 className="text-base font-bold text-[#26190F]">
                {ghw.name} · Target: {state.counties[ghw.targetCountyId]?.name}
              </h2>
              <p className="text-xs text-[#5E4124]">
                Calling Faith: {ghw.callingFaith} · Warscore: {ghw.warscore}%
              </p>
            </div>
            {ghw.pledgedIds.includes(player.id) ? (
              <span className="px-3 py-2 rounded-xl bg-[#2D6137] text-[#FBF4E2] text-xs font-semibold">
                Banners Pledged
              </span>
            ) : (
              <button
                disabled={player.gold < 50}
                onClick={onPledgeGreatHolyWar}
                className="royal-crimson-btn px-4 py-2 min-h-[42px] rounded-xl disabled:opacity-45 text-xs font-semibold cursor-pointer"
              >
                Pledge Banners (-50g → +150 Piety)
              </button>
            )}
          </div>
        </div>
      )}

      {/* Active Wars */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <h2 className="text-base font-bold text-[#26190F] flex items-center gap-2">
          <Flag className="w-4 h-4 text-[#8E2920]" />
          Active Wars ({activeWars.length})
        </h2>

        {activeWars.length === 0 ? (
          <p className="text-xs text-[#6B4A2B]">
            Your banners rest in peace. Select any rival county on the map to declare war with a valid Casus Belli.
          </p>
        ) : (
          <div className="space-y-3">
            {activeWars.map((war) => {
              const isAttacker = war.attackerId === state.playerId;
              const enemyId = isAttacker ? war.defenderId : war.attackerId;
              const enemy = state.characters[enemyId];
              const playerScore = isAttacker ? war.warscore : -war.warscore;
              const canEnforce = playerScore >= 80;
              const canTribute = playerScore >= 55;
              const callableAllies = alliances
                .map((al) => {
                  const otherId = al.memberAId === state.playerId ? al.memberBId : al.memberAId;
                  return state.characters[otherId];
                })
                .filter((ch): ch is NonNullable<typeof ch> => {
                  if (!ch || !ch.isAlive || ch.id === enemyId) return false;
                  return !state.armies[`army_ally_${ch.id}`];
                });

              return (
                <div key={war.id} className="p-3.5 rounded-xl bg-[#F4E6C5] border border-[#C89B3C] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#26190F]">{war.name}</div>
                      <div className="text-xs text-[#5E4124]">
                        Against {enemy?.titlePrefix} {enemy?.firstName} · Target: {state.counties[war.targetCountyId]?.name}
                      </div>
                    </div>
                    <span
                      className={`font-mono-num text-sm font-bold ${
                        playerScore >= 0 ? 'text-[#2D6137]' : 'text-[#8E2920]'
                      }`}
                    >
                      Warscore {playerScore > 0 ? `+${playerScore}` : playerScore}%
                    </span>
                  </div>

                  {/* Warscore Bar */}
                  <div className="h-2.5 rounded-full bg-[#DFCCA4] overflow-hidden relative">
                    <div
                      className={`h-full transition-[width] ${playerScore >= 0 ? 'bg-[#4E725A]' : 'bg-[#8E2920]'}`}
                      style={{ width: `${Math.min(100, Math.abs(playerScore))}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={!canEnforce}
                      onClick={() => onConcludeWar(war.id, 'enforce')}
                      className="royal-crimson-btn px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Enforce Demands {canEnforce ? '(Ready!)' : '(Need +80%)'}
                    </button>
                    <button
                      disabled={!canTribute}
                      onClick={() => onConcludeWar(war.id, 'tribute')}
                      className="px-4 py-2 min-h-[40px] rounded-xl bg-[#B58932] text-[#1D120B] disabled:opacity-40 text-xs font-semibold cursor-pointer"
                    >
                      Force Tributary Peace {canTribute ? '(Ready!)' : '(Need +55%)'}
                    </button>
                    <button
                      onClick={() => onConcludeWar(war.id, 'white_peace')}
                      className="px-4 py-2 min-h-[40px] rounded-xl bg-[#EFE0BE] border border-[#B5945B] text-xs font-semibold text-[#26190F] cursor-pointer"
                    >
                      Offer White Peace
                    </button>
                    {callableAllies.map((ally) => (
                      <button
                        key={ally.id}
                        disabled={player.prestige < 40}
                        onClick={() => onCallAllyToWar(war.id, ally.id)}
                        className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#3B5C7A] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        Call Ally: {ally.firstName} (40 Pr)
                      </button>
                    ))}
                  </div>

                  {war.recentBattles.length > 0 && (
                    <div className="pt-2 border-t border-[#D4BA86] space-y-1">
                      <div className="text-[11px] font-bold text-[#4A2E17]">Recent Battles &amp; Knightly Duels</div>
                      {war.recentBattles.slice(0, 3).map((b, i) => (
                        <div key={i} className="text-[11px] text-[#5E4124]">
                          Battle of {b.countyName}: Attacker lost {b.attackerLosses} · Defender lost {b.defenderLosses}
                          {b.slainKnights.length > 0 ? ` · Slain: ${b.slainKnights.join(', ')}` : ''}
                          {b.capturedCharacters.length > 0 ? ` · Captured: ${b.capturedCharacters.join(', ')}` : ''}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Royal Host & Commander Assignment */}
      {army && (
        <div className="parchment-card rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
                <Swords className="w-4 h-4 text-[#8E2920]" />
                {army.name}
              </h3>
              <p className="text-xs text-[#5E4124]">
                Levies: <strong className="font-mono-num">{army.levies}/{army.maxLevies}</strong> · Men-at-Arms:{' '}
                <strong className="font-mono-num">{army.menAtArms.reduce((s, r) => s + r.size, 0)}</strong> · Stationed in{' '}
                <strong>{currentCounty?.name}</strong>
              </p>
            </div>
            <button
              onClick={onToggleRaiseArmy}
              className={`px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer ${
                army.isRaised
                  ? 'bg-[#21160F] text-[#DFBE6F] border border-[#C89B3C]'
                  : 'royal-crimson-btn'
              }`}
            >
              {army.isRaised ? 'Disband Host' : 'Raise All Armies'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[#4A2E17]">Field Commander:</span>
            <select
              value={army.commanderId || player.id}
              onChange={(e) => onAssignCommander(army.id, e.target.value)}
              className="px-2.5 py-2 min-h-[38px] rounded-lg bg-[#FBF4E2] border border-[#B5945B] text-xs text-[#26190F]"
            >
              {commanderPool.map((c) => {
                const cs = getEffectiveStats(state, c.id);
                const tag = c.traits.includes('holy_warrior')
                  ? ' · Holy Warrior'
                  : c.traits.includes('siege_engineer')
                  ? ' · Siege Engineer'
                  : '';
                return (
                  <option key={c.id} value={c.id}>
                    {c.titlePrefix} {c.firstName} (Martial {cs.martial}{tag})
                  </option>
                );
              })}
            </select>
          </div>

          {army.isRaised && (
            <div className="p-3 rounded-xl bg-[#EFE0BE] border border-[#C6A972] space-y-2">
              <div className="text-xs font-bold text-[#26190F] flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#8E2920]" />
                March Orders (from {currentCounty?.name})
              </div>
              <div className="flex flex-wrap gap-2">
                {neighbors.map((nc) => (
                  <button
                    key={nc.id}
                    onClick={() => onOrderArmyMove(nc.id)}
                    className="px-3 py-2 min-h-[38px] rounded-lg bg-[#FBF4E2] border border-[#B5945B] hover:border-[#8E2920] text-xs font-medium text-[#26190F] cursor-pointer"
                  >
                    March → {nc.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {extraArmies.length > 0 && (
            <div className="pt-2 border-t border-[#D4BA86] space-y-1.5">
              <div className="text-xs font-bold text-[#4A2E17]">Active Auxiliary, Mercenary &amp; Holy Hosts</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {extraArmies.map((ea) => (
                  <div key={ea.id} className="p-2.5 rounded-xl bg-[#EFE0BE] border border-[#C6A972] text-xs">
                    <div className="font-bold text-[#26190F]">{ea.name}</div>
                    <div className="text-[11px] text-[#5E4124]">
                      {ea.levies + ea.menAtArms.reduce((s, r) => s + r.size, 0)} men · At{' '}
                      {state.counties[ea.countyId]?.name}
                      {ea.expiresYear ? ` · Contract ends ${ea.expiresYear} AD` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mercenary Companies & Holy Orders */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
            <Coins className="w-4 h-4 text-[#B58932]" />
            {state.noFaithSystem ? 'Sellsword Companies' : 'Mercenary Companies & Holy Orders'}
          </h3>
          {!state.noFaithSystem && (
            <button
              disabled={hasHolyOrderRaised || player.piety < 180}
              onClick={onRaiseHolyOrder}
              className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#2D6137] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Sun className="w-3.5 h-3.5 text-[#DFBE6F]" />
              {hasHolyOrderRaised ? 'Holy Order Active' : 'Raise Holy Order (180 Piety)'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {MERCENARY_COMPANIES.filter((m) => m.minYear <= state.year).map((merc) => {
            const hired = Boolean(state.armies[`army_${merc.id}`]);
            const canHire = !hired && player.gold >= merc.hireCost;
            return (
              <div
                key={merc.id}
                className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#26190F]">{merc.name}</span>
                    <span className="font-mono-num text-xs font-semibold text-[#8E2920]">
                      {merc.levies + merc.maaCount} men
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5E4124] mt-0.5">
                    {merc.origin} · Includes {merc.maaCount} {merc.maaName} (3-year contract)
                  </p>
                </div>
                <button
                  disabled={!canHire}
                  onClick={() => onHireMercenary(merc.id)}
                  className="w-full py-2 min-h-[38px] rounded-lg bg-[#21160F] text-[#DFBE6F] disabled:opacity-45 text-xs font-semibold cursor-pointer"
                >
                  {hired ? 'Under Contract' : `Hire Company (${merc.hireCost}g)`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Men-at-Arms Regiments */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#B58932]" />
            Men-at-Arms Regiments
          </h3>
          <span className="text-xs text-[#6B4A2B]">Total Upkeep: {summary.monthlyUpkeep}g/mo</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(Object.keys(MEN_AT_ARMS_CATALOG) as MenAtArmsType[]).map((type) => {
            const def = MEN_AT_ARMS_CATALOG[type];
            const owned = army?.menAtArms.find((r) => r.type === type);
            const canRecruit = player.gold >= def.recruitCost;
            return (
              <div
                key={type}
                className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#26190F]">{def.name}</span>
                    <span className="font-mono-num text-xs font-semibold text-[#8E2920]">
                      {owned ? `${owned.size} men` : '0 men'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5E4124] mt-0.5">{def.description}</p>
                  <div className="text-[11px] font-mono-num text-[#6B4A2B] mt-1">
                    Dmg {def.damage} · Tough {def.toughness} · Siege {def.siegePower} · {def.monthlyUpkeep}g/mo
                  </div>
                </div>
                <button
                  disabled={!canRecruit}
                  onClick={() => onRecruitMAA(type)}
                  className={`w-full py-2 min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    canRecruit
                      ? 'bg-[#8E2920] text-[#FBF4E2] hover:bg-[#A13127]'
                      : 'bg-[#DFD0AE] text-[#8A7559] cursor-not-allowed'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Recruit +{def.menPerRank} ({def.recruitCost}g)
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Border Raiding Quick Targets */}
      {canRaid && borderRaidTargets.length > 0 && (
        <div className="parchment-card rounded-2xl p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#26190F]">Frontier Raiding Targets</h3>
            <span className="text-xs text-[#6B4A2B]">
              {(player.raidCooldown || 0) > 0 ? `Cooldown: ${player.raidCooldown} mo` : 'Ready to Plunder'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {borderRaidTargets.map((rc) => (
              <button
                key={rc.id}
                disabled={(player.raidCooldown || 0) > 0}
                onClick={() => onRaidCounty(rc.id)}
                className="px-3 py-2 min-h-[38px] rounded-xl bg-[#69322B] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold cursor-pointer"
              >
                Raid {rc.name} (Dev {rc.development})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sworn Knights */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#26190F]">
              Sworn Knights ({summary.knights.length}/{knightCap})
            </h3>
            <p className="text-[11px] text-[#5E4124]">
              Fame Level: <strong>{fameInfo.title}</strong> (+{fameInfo.knightCapBonus} Knight Cap)
            </p>
          </div>
          <button
            disabled={player.gold < 45}
            onClick={onInviteKnight}
            className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#21160F] text-[#DFBE6F] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Invite Champion (45g)
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {summary.knights.map((k) => {
            const ks = getEffectiveStats(state, k.id);
            return (
              <div key={k.id} className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex items-center gap-2.5">
                <CharacterPortrait character={k} size={42} />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#26190F] wrap-cell leading-snug">
                    {k.titlePrefix} {k.firstName}
                  </div>
                  <div className="text-[11px] font-mono-num text-[#8E2920] font-semibold">
                    Prowess {ks.prowess} · Martial {ks.martial}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
