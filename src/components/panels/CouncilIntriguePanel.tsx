import React, { useState } from 'react';
import { Scroll, Eye, KeyRound, Lock, Coins, Skull, Flame, Sun, LogOut } from 'lucide-react';
import { getCourtiers, getEffectiveStats, getImprisonChance, isSubjectOf } from '../../engine/simulation';
import { CouncilSeat, CouncilTaskId, GameState } from '../../types/game';
import { CharacterPortrait } from '../visuals/CharacterPortrait';

interface CouncilIntriguePanelProps {
  state: GameState;
  onAssignCouncilor: (seat: CouncilSeat, charId: string) => void;
  onChangeTask: (
    seat: CouncilSeat,
    taskId: CouncilTaskId,
    targetCountyId?: string | null,
    targetCharacterId?: string | null
  ) => void;
  onHandleSecret: (secretId: string, action: 'blackmail' | 'expose') => void;
  onHandlePrisoner: (
    prisonerId: string,
    action: 'ransom' | 'execute' | 'release_hook' | 'torture' | 'convert' | 'banish'
  ) => void;
  onImprisonTarget: (targetId: string) => void;
}

const SEAT_META: Record<
  CouncilSeat,
  {
    title: string;
    statKey: 'diplomacy' | 'martial' | 'stewardship' | 'intrigue' | 'learning';
    tasks: { id: CouncilTaskId; label: string; needsForeignCounty?: boolean; needsRealmCounty?: boolean; needsTargetChar?: boolean }[];
  }
> = {
  chancellor: {
    title: 'Chancellor',
    statKey: 'diplomacy',
    tasks: [
      { id: 'domestic_affairs', label: 'Domestic Affairs (+Vassal Opinion)' },
      { id: 'foreign_affairs', label: 'Foreign Affairs (+Prestige)' },
    ],
  },
  marshal: {
    title: 'Marshal',
    statKey: 'martial',
    tasks: [
      { id: 'organize_army', label: 'Organize Levies (+Realm Troops)' },
      { id: 'increase_control', label: 'Increase County Control', needsRealmCounty: true },
    ],
  },
  steward: {
    title: 'Steward',
    statKey: 'stewardship',
    tasks: [
      { id: 'collect_taxes', label: 'Collect Royal Taxes (+Gold)' },
      { id: 'increase_dev', label: 'Increase Development', needsRealmCounty: true },
    ],
  },
  spymaster: {
    title: 'Spymaster',
    statKey: 'intrigue',
    tasks: [
      { id: 'disrupt_schemes', label: 'Disrupt Hostile Schemes' },
      { id: 'find_secrets', label: 'Find Court Secrets', needsTargetChar: true },
    ],
  },
  chaplain: {
    title: 'Court Chaplain',
    statKey: 'learning',
    tasks: [
      { id: 'religious_relations', label: 'Religious Relations (+Piety)' },
      { id: 'fabricate_claim', label: 'Fabricate County Claim', needsForeignCounty: true },
      { id: 'convert_faith', label: 'Convert County Faith', needsRealmCounty: true },
    ],
  },
};

export const CouncilIntriguePanel: React.FC<CouncilIntriguePanelProps> = ({
  state,
  onAssignCouncilor,
  onChangeTask,
  onHandleSecret,
  onHandlePrisoner,
  onImprisonTarget,
}) => {
  const [pickingSeat, setPickingSeat] = useState<CouncilSeat | null>(null);
  const courtiers = getCourtiers(state, state.playerId).filter((c) => c.age >= 16 && !c.imprisonedById);
  const foreignCounties = Object.values(state.counties).filter((c) => c.holderId !== state.playerId);
  const realmCounties = Object.values(state.counties).filter((c) => c.holderId === state.playerId);
  const foreignRulers = Object.values(state.characters).filter(
    (c) => c.isAlive && c.id !== state.playerId && c.rank !== 'Baron'
  );
  const arrestableSubjects = Object.values(state.characters)
    .filter(
      (c) =>
        c.isAlive &&
        c.id !== state.playerId &&
        !c.imprisonedById &&
        isSubjectOf(state, c.id, state.playerId)
    )
    .slice(0, 10);

  const activeSchemes = Object.values(state.schemes).filter((s) => s.ownerId === state.playerId);
  const knownSecrets = Object.values(state.secrets).filter(
    (s) => !s.exposed && s.knownByIds.includes(state.playerId) && s.ownerId !== state.playerId
  );
  const heldHooks = Object.values(state.hooks).filter((h) => h.ownerId === state.playerId);
  const prisoners = Object.values(state.characters).filter((c) => c.isAlive && c.imprisonedById === state.playerId);

  return (
    <div className="space-y-4">
      {/* Royal Council 5 Seats */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#26190F] flex items-center gap-2">
            <Scroll className="w-4 h-4 text-[#8E2920]" />
            The Royal Council
          </h2>
          <span className="text-xs text-[#6B4A2B]">Assign advisors &amp; active tasks</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(Object.keys(SEAT_META) as CouncilSeat[]).map((seat) => {
            const meta = SEAT_META[seat];
            const seatTitle = state.noFaithSystem && seat === 'chaplain' ? 'Grand Maester' : meta.title;
            const seatTasks =
              state.noFaithSystem && seat === 'chaplain'
                ? meta.tasks.filter((t) => t.id !== 'religious_relations' && t.id !== 'convert_faith')
                : meta.tasks;
            const assignment = state.council[seat];
            const councilor = assignment.councilorId ? state.characters[assignment.councilorId] : null;
            const skillVal = councilor ? getEffectiveStats(state, councilor.id)[meta.statKey] : 0;
            const activeTask = seatTasks.find((t) => t.id === assignment.taskId) || seatTasks[0];

            return (
              <div key={seat} className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {councilor && <CharacterPortrait character={councilor} size={46} />}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#8E2920]">{seatTitle}</div>
                      <div className="text-sm font-semibold text-[#26190F] wrap-cell leading-snug">
                        {councilor ? `${councilor.titlePrefix} ${councilor.firstName}` : 'Vacant Seat'}
                      </div>
                      <div className="text-[11px] font-mono-num text-[#5E4124]">
                        {meta.statKey.toUpperCase()} {skillVal}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setPickingSeat(pickingSeat === seat ? null : seat)}
                    className="px-3 py-1.5 min-h-[38px] rounded-lg bg-[#21160F] text-[#DFBE6F] text-xs font-medium shrink-0 cursor-pointer"
                  >
                    Replace
                  </button>
                </div>

                {/* Councilor Selector Dropdown */}
                {pickingSeat === seat && (
                  <div className="p-2 rounded-xl bg-[#EFE0BE] border border-[#B5945B] space-y-1.5 max-h-48 overflow-y-auto">
                    {courtiers
                      .slice()
                      .sort((a, b) => getEffectiveStats(state, b.id)[meta.statKey] - getEffectiveStats(state, a.id)[meta.statKey])
                      .map((cand) => {
                        const cSkill = getEffectiveStats(state, cand.id)[meta.statKey];
                        return (
                          <button
                            key={cand.id}
                            onClick={() => {
                              onAssignCouncilor(seat, cand.id);
                              setPickingSeat(null);
                            }}
                            className="w-full text-left px-2.5 py-1.5 rounded-lg bg-[#FBF4E2] hover:bg-[#E7D3A8] flex items-center justify-between text-xs cursor-pointer"
                          >
                            <span className="font-semibold text-[#26190F]">
                              {cand.titlePrefix} {cand.firstName}
                            </span>
                            <span className="font-mono-num text-[#8E2920] font-bold">
                              {meta.statKey.slice(0, 3).toUpperCase()} {cSkill}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                )}

                {/* Task Controls */}
                <div className="space-y-1.5">
                  <select
                    value={activeTask?.id || assignment.taskId}
                    onChange={(e) => {
                      const nextTaskId = e.target.value as CouncilTaskId;
                      const tDef = seatTasks.find((t) => t.id === nextTaskId);
                      const defCounty = tDef?.needsForeignCounty
                        ? foreignCounties[0]?.id
                        : tDef?.needsRealmCounty
                        ? realmCounties[0]?.id
                        : null;
                      onChangeTask(seat, nextTaskId, defCounty, tDef?.needsTargetChar ? foreignRulers[0]?.id || null : null);
                    }}
                    className="w-full px-2.5 py-2 min-h-[38px] rounded-lg bg-[#FBF4E2] border border-[#C6A972] text-xs text-[#26190F]"
                  >
                    {seatTasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>

                  {(activeTask?.needsForeignCounty || activeTask?.needsRealmCounty) && (
                    <select
                      value={assignment.targetCountyId || ''}
                      onChange={(e) => onChangeTask(seat, assignment.taskId, e.target.value, null)}
                      className="w-full px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#FBF4E2] border border-[#C6A972] text-xs text-[#26190F]"
                    >
                      {(activeTask.needsForeignCounty ? foreignCounties : realmCounties).map((cnt) => (
                        <option key={cnt.id} value={cnt.id}>
                          Target: {cnt.name}
                        </option>
                      ))}
                    </select>
                  )}

                  {activeTask?.needsTargetChar && (
                    <select
                      value={assignment.targetCharacterId || ''}
                      onChange={(e) => onChangeTask(seat, assignment.taskId, null, e.target.value || null)}
                      className="w-full px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#FBF4E2] border border-[#C6A972] text-xs text-[#26190F]"
                    >
                      <option value="">Target: Any Rival Court</option>
                      {foreignRulers.slice(0, 25).map((r) => (
                        <option key={r.id} value={r.id}>
                          Court of {r.titlePrefix} {r.firstName} ({r.primaryTitle})
                        </option>
                      ))}
                    </select>
                  )}

                  {assignment.progress > 0 && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-[#5E4124]">
                        <span>Task Progress</span>
                        <span className="font-mono-num">{Math.round(assignment.progress)}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#DFCCA4] overflow-hidden">
                        <div className="h-full bg-[#8E2920]" style={{ width: `${Math.min(100, assignment.progress)}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Intrigue: Active Schemes, Secrets, Hooks, Warrants & Dungeon */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Schemes & Secrets */}
        <div className="parchment-card rounded-2xl p-4 space-y-3">
          <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#5B3D6B]" />
            Active Schemes &amp; Secrets
          </h3>

          {activeSchemes.length === 0 ? (
            <p className="text-xs text-[#6B4A2B]">
              No active schemes. Tap any foreign or vassal county on the map to begin Sway, Befriend, Seduce, Murder, or Hook plots.
            </p>
          ) : (
            <div className="space-y-2">
              {activeSchemes.map((sch) => {
                const target = state.characters[sch.targetId];
                return (
                  <div key={sch.id} className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#26190F] capitalize">
                        {sch.type.replace('_', ' ')} on {target?.firstName}
                      </span>
                      <span className="font-mono-num text-[#6B4A2B]">
                        Success {sch.successChance}% · {Math.round(sch.progress)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#DFCCA4] overflow-hidden">
                      <div
                        className={`h-full ${sch.isHostile ? 'bg-[#8E2920]' : 'bg-[#3B5C7A]'}`}
                        style={{ width: `${Math.min(100, sch.progress)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Known Secrets */}
          <div className="pt-2 border-t border-[#D4BA86] space-y-2">
            <div className="text-xs font-bold text-[#4A2E17]">Discovered Secrets ({knownSecrets.length})</div>
            {knownSecrets.length === 0 ? (
              <p className="text-xs text-[#6B4A2B]">Assign your Spymaster to Find Secrets to uncover courtly leverage.</p>
            ) : (
              knownSecrets.map((sec) => {
                const owner = state.characters[sec.ownerId];
                return (
                  <div key={sec.id} className="p-2.5 rounded-xl bg-[#EFE0BE] border border-[#C6A972] space-y-2">
                    <div className="text-xs font-semibold text-[#26190F]">
                      {owner?.titlePrefix} {owner?.firstName}
                    </div>
                    <p className="text-[11px] text-[#4A2E17]">{sec.description}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => onHandleSecret(sec.id, 'blackmail')}
                        className="px-2.5 py-1.5 min-h-[38px] rounded-lg bg-[#4F355C] text-[#FBF4E2] text-xs font-medium cursor-pointer"
                      >
                        Blackmail (Strong Hook)
                      </button>
                      <button
                        onClick={() => onHandleSecret(sec.id, 'expose')}
                        className="px-2.5 py-1.5 min-h-[38px] rounded-lg bg-[#8E2920] text-[#FBF4E2] text-xs font-medium cursor-pointer"
                      >
                        Expose Secret
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Arrest Warrants for Realm Subjects */}
          {arrestableSubjects.length > 0 && (
            <div className="pt-2 border-t border-[#D4BA86] space-y-2">
              <div className="text-xs font-bold text-[#4A2E17]">Issue Royal Arrest Warrant</div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {arrestableSubjects.map((subj) => (
                  <div
                    key={subj.id}
                    className="p-2 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#26190F] wrap-cell leading-snug">
                        {subj.titlePrefix} {subj.firstName}
                      </div>
                      <div className="text-[11px] text-[#5E4124] wrap-cell leading-snug">{subj.primaryTitle}</div>
                    </div>
                    <button
                      onClick={() => onImprisonTarget(subj.id)}
                      className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#21160F] text-[#DFBE6F] text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      Imprison ({getImprisonChance(state, subj.id)}%)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Hooks & Dungeon */}
        <div className="parchment-card rounded-2xl p-4 space-y-3">
          <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#B58932]" />
            Held Hooks &amp; Royal Dungeon
          </h3>

          <div className="space-y-2">
            <div className="text-xs font-bold text-[#4A2E17]">Hooks Over Nobles ({heldHooks.length})</div>
            {heldHooks.length === 0 ? (
              <p className="text-xs text-[#6B4A2B]">No active hooks held over courtiers or vassals.</p>
            ) : (
              heldHooks.map((hk) => (
                <div key={hk.id} className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] text-xs">
                  <div className="font-bold text-[#26190F]">
                    {hk.strength.toUpperCase()} HOOK on {state.characters[hk.targetId]?.firstName}
                  </div>
                  <div className="text-[11px] text-[#5E4124]">{hk.reason}</div>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-[#D4BA86] space-y-2">
            <div className="text-xs font-bold text-[#4A2E17] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> Prisoners in Dungeon ({prisoners.length})
            </div>
            {prisoners.length === 0 ? (
              <p className="text-xs text-[#6B4A2B]">The dungeons beneath the keep stand empty.</p>
            ) : (
              prisoners.map((p) => {
                const ransomVal = p.rank === 'Emperor' ? 250 : p.rank === 'King' ? 180 : p.rank === 'Duke' ? 100 : 50;
                const playerFaith = state.characters[state.playerId]?.faith;
                return (
                  <div key={p.id} className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-2">
                    <div className="flex items-center gap-2.5">
                      <CharacterPortrait character={p} size={42} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#26190F]">
                          {p.titlePrefix} {p.firstName}
                        </div>
                        <div className="text-[11px] text-[#6B4A2B]">
                          {p.primaryTitle} · Age {p.age}{state.noFaithSystem ? '' : ` · ${p.faith}`}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => onHandlePrisoner(p.id, 'ransom')}
                        className="px-2.5 py-1.5 min-h-[38px] rounded-lg bg-[#B58932] text-[#1D120B] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Coins className="w-3 h-3" /> Ransom (+{ransomVal}g)
                      </button>
                      <button
                        onClick={() => onHandlePrisoner(p.id, 'release_hook')}
                        className="px-2.5 py-1.5 min-h-[38px] rounded-lg bg-[#3B5C7A] text-[#FBF4E2] text-xs font-medium cursor-pointer"
                      >
                        Release for Hook
                      </button>
                      {!state.noFaithSystem && p.faith !== playerFaith && (
                        <button
                          onClick={() => onHandlePrisoner(p.id, 'convert')}
                          className="px-2.5 py-1.5 min-h-[38px] rounded-lg bg-[#4E725A] text-[#FBF4E2] text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <Sun className="w-3 h-3" /> Convert (+35 Piety)
                        </button>
                      )}
                      <button
                        onClick={() => onHandlePrisoner(p.id, 'torture')}
                        className="px-2.5 py-1.5 min-h-[38px] rounded-lg bg-[#4F355C] text-[#FBF4E2] text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Flame className="w-3 h-3" /> Interrogate (+Dread)
                      </button>
                      <button
                        onClick={() => onHandlePrisoner(p.id, 'banish')}
                        className="px-2.5 py-1.5 min-h-[38px] rounded-lg bg-[#5E4124] text-[#FBF4E2] text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <LogOut className="w-3 h-3" /> Banish
                      </button>
                      <button
                        onClick={() => onHandlePrisoner(p.id, 'execute')}
                        className="px-2.5 py-1.5 min-h-[38px] rounded-lg bg-[#8E2920] text-[#FBF4E2] text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Skull className="w-3 h-3" /> Execute
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
