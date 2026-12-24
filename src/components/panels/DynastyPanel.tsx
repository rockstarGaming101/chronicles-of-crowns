import React, { useState } from 'react';
import {
  Crown,
  Heart,
  Sparkles,
  BookOpen,
  Shield,
  Swords,
  Coins,
  Eye,
  Lock,
  ScrollText,
  Dumbbell,
  MessageCircleHeart,
  Search,
  GraduationCap,
} from 'lucide-react';
import { DYNASTY_LEGACIES, LIFESTYLE_INFO, LIFESTYLE_PERKS } from '../../data/lifestyles';
import { TRAITS } from '../../data/traits';
import {
  getCourtiers,
  getEffectiveStats,
  getImprisonChance,
  getRankOrder,
  getSuccessionBreakdown,
  getSuccessionHeir,
  hasInnovation,
  isSubjectOf,
} from '../../engine/simulation';
import { DynastyLegacyBranch, GameState, LifestyleBranch } from '../../types/game';
import { CharacterPortrait } from '../visuals/CharacterPortrait';
import { CoatOfArms } from '../visuals/CoatOfArms';

interface DynastyPanelProps {
  state: GameState;
  focusedCharId: string;
  onSelectChar: (charId: string) => void;
  onSetFocus: (branch: LifestyleBranch) => void;
  onUnlockPerk: (perkId: string) => void;
  onUnlockLegacy: (branch: DynastyLegacyBranch) => void;
  onArrangeMarriage: (charAId: string, charBId: string) => void;
  onDisinheritChild: (childId: string) => void;
  onSendToMonastery: (childId: string) => void;
  onDesignateHeir: (childId: string) => void;
  onCopeWithStress: (method: 'journal' | 'exercise' | 'confide') => void;
  onImprisonCharacter: (targetId: string) => void;
  onAssignGuardian: (childId: string, guardianId: string, focus: LifestyleBranch) => void;
  onOpenDiplomacy: (rulerId: string) => void;
}

export const DynastyPanel: React.FC<DynastyPanelProps> = ({
  state,
  focusedCharId,
  onSelectChar,
  onSetFocus,
  onUnlockPerk,
  onUnlockLegacy,
  onArrangeMarriage,
  onDisinheritChild,
  onSendToMonastery,
  onDesignateHeir,
  onCopeWithStress,
  onImprisonCharacter,
  onAssignGuardian,
  onOpenDiplomacy,
}) => {
  const [marryingCharId, setMarryingCharId] = useState<string | null>(null);
  const [finderQuery, setFinderQuery] = useState('');
  const [finderFilter, setFinderFilter] = useState<'all' | 'unmarried' | 'sovereigns' | 'knights' | 'oriental'>('all');
  const char = state.characters[focusedCharId] || state.characters[state.playerId];
  const player = state.characters[state.playerId];
  const dynasty = state.dynasties[char.dynastyId];
  const stats = getEffectiveStats(state, char.id);
  const heir = getSuccessionHeir(state, char.id);
  const breakdown = getSuccessionBreakdown(state, char.id);
  const spouse = char.spouseId ? state.characters[char.spouseId] : null;
  const lovers = (char.loverIds || []).map((id) => state.characters[id]).filter((c) => c && c.isAlive);
  const children = char.childIds.map((id) => state.characters[id]).filter(Boolean);
  const ownedArtifacts = Object.values(state.artifacts).filter((a) => a.ownerId === char.id);

  const isPlayer = char.id === state.playerId;
  const isSubject = !isPlayer && char.isAlive && !char.imprisonedById && isSubjectOf(state, char.id, player.id);
  const canDesignateHeirLaw = state.crownAuthority >= 4 || hasInnovation(state, 'royal_prerogative');
  const disinheritedSet = new Set(state.disinheritedIds || []);

  const stressTier = char.stress >= 200 ? 3 : char.stress >= 100 ? 2 : char.stress >= 40 ? 1 : 0;

  const eligibleCandidates = marryingCharId
    ? Object.values(state.characters).filter((cand) => {
        const subject = state.characters[marryingCharId];
        if (!subject || !cand.isAlive || cand.id === subject.id) return false;
        if (cand.spouseId || cand.age < 16 || cand.imprisonedById) return false;
        return cand.gender !== subject.gender;
      })
    : [];

  return (
    <div className="space-y-4">
      {/* Back to Player Ruler shortcut if inspecting another character */}
      {!isPlayer && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={() => onSelectChar(state.playerId)}
            className="px-3 py-2 min-h-[40px] rounded-xl bg-[#21160F] text-[#DFBE6F] text-xs font-medium border border-[#8D6838] cursor-pointer"
          >
            ← Return to {player.titlePrefix} {player.firstName}
          </button>
          {isSubject && (
            <button
              onClick={() => onImprisonCharacter(char.id)}
              className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#8E2920] text-[#FBF4E2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              Attempt Imprisonment ({getImprisonChance(state, char.id)}%)
            </button>
          )}
        </div>
      )}

      {/* Character Illuminated Dossier */}
      <div className="parchment-card rounded-2xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <CharacterPortrait character={char} size={76} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#7A512A]">
                  {dynasty?.name} · Age {char.age} · {char.culture}
                </span>
              </div>
              <h2 className="text-xl font-bold text-[#26190F] wrap-cell leading-snug">
                {char.titlePrefix} {char.firstName}
              </h2>
              <p className="text-xs text-[#5E4124]">
                {char.primaryTitle}{state.noFaithSystem ? '' : ` · ${char.faith}`}
              </p>
              {char.isPregnant && (
                <p className="text-xs font-semibold text-[#8E2920] mt-0.5">
                  Expecting Heir ({char.pregnancyMonths || 0}/9 months)
                </p>
              )}
              {char.imprisonedById && (
                <p className="text-xs font-semibold text-[#8E2920] mt-0.5">
                  Imprisoned in the Dungeons of {state.characters[char.imprisonedById]?.firstName}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {dynasty && (
              <div className="flex items-center gap-2.5 bg-[#EFE0BE] px-3 py-2 rounded-xl border border-[#C6A972]">
                <CoatOfArms coa={dynasty.coatOfArms} size={32} />
                <div>
                  <div className="text-xs font-bold text-[#26190F]">{dynasty.name}</div>
                  <div className="text-[11px] text-[#6B4A2B] italic">“{dynasty.motto}”</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 6 Core Attributes */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {[
            { label: 'Diplomacy', val: stats.diplomacy, icon: Crown, col: '#3B5C7A' },
            { label: 'Martial', val: stats.martial, icon: Swords, col: '#8E2920' },
            { label: 'Stewardship', val: stats.stewardship, icon: Coins, col: '#B58932' },
            { label: 'Intrigue', val: stats.intrigue, icon: Eye, col: '#5B3D6B' },
            { label: 'Learning', val: stats.learning, icon: BookOpen, col: '#4E725A' },
            { label: 'Prowess', val: stats.prowess, icon: Shield, col: '#6E4726' },
          ].map((attr) => (
            <div
              key={attr.label}
              className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] text-center"
            >
              <div className="text-[11px] font-medium text-[#5E4124] flex items-center justify-center gap-1">
                <attr.icon className="w-3 h-3" style={{ color: attr.col }} />
                {attr.label}
              </div>
              <div className="font-mono-num text-lg font-bold text-[#26190F] mt-0.5">{attr.val}</div>
            </div>
          ))}
        </div>

        {/* Health, 0-300 Stress & Dread Meters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86]">
            <div className="flex justify-between font-medium text-[#4A2E17] mb-1">
              <span>Health</span>
              <span className="font-mono-num">{char.health}% · {char.health > 70 ? 'Good' : char.health > 40 ? 'Ailing' : 'Frail'}</span>
            </div>
            <div className="h-2 rounded-full bg-[#DFCCA4] overflow-hidden">
              <div className="h-full bg-[#4E725A]" style={{ width: `${char.health}%` }} />
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86]">
            <div className="flex justify-between font-medium text-[#4A2E17] mb-1">
              <span>Stress (Tier {stressTier})</span>
              <span className="font-mono-num">{char.stress}/300</span>
            </div>
            <div className="h-2 rounded-full bg-[#DFCCA4] overflow-hidden">
              <div
                className={`h-full ${char.stress >= 200 ? 'bg-[#8E2920]' : char.stress >= 100 ? 'bg-[#C45E25]' : 'bg-[#C28A2B]'}`}
                style={{ width: `${Math.min(100, (char.stress / 300) * 100)}%` }}
              />
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86]">
            <div className="flex justify-between font-medium text-[#4A2E17] mb-1">
              <span>Dread</span>
              <span className="font-mono-num">{char.dread}/100</span>
            </div>
            <div className="h-2 rounded-full bg-[#DFCCA4] overflow-hidden">
              <div className="h-full bg-[#69322B]" style={{ width: `${char.dread}%` }} />
            </div>
          </div>
        </div>

        {/* Stress Coping Actions */}
        {isPlayer && player.stress >= 15 && (player.traits.includes('journaler') || player.traits.includes('athletic') || player.friendIds.length > 0) && (
          <div className="p-3 rounded-xl bg-[#EFE0BE] border border-[#C6A972] flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#4A2E17]">Stress Coping Decisions (15 Prestige):</span>
            <div className="flex flex-wrap gap-2">
              {player.traits.includes('journaler') && (
                <button
                  disabled={player.prestige < 15}
                  onClick={() => onCopeWithStress('journal')}
                  className="px-3 py-1.5 min-h-[38px] rounded-lg bg-[#4B6B73] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <ScrollText className="w-3.5 h-3.5" /> Write in Journal (-30 Stress)
                </button>
              )}
              {player.traits.includes('athletic') && (
                <button
                  disabled={player.prestige < 15}
                  onClick={() => onCopeWithStress('exercise')}
                  className="px-3 py-1.5 min-h-[38px] rounded-lg bg-[#4E725A] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Dumbbell className="w-3.5 h-3.5" /> Sparring Drills (-35 Stress)
                </button>
              )}
              {player.friendIds.length > 0 && (
                <button
                  disabled={player.prestige < 15}
                  onClick={() => onCopeWithStress('confide')}
                  className="px-3 py-1.5 min-h-[38px] rounded-lg bg-[#3B5C7A] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageCircleHeart className="w-3.5 h-3.5" /> Confide in Friend (-30 Stress)
                </button>
              )}
            </div>
          </div>
        )}

        {/* Traits */}
        <div>
          <h3 className="text-xs font-bold text-[#4A2E17] mb-2">Personality, Education &amp; Bloodline Traits</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {char.traits.map((tid) => {
              const t = TRAITS[tid];
              if (!t) return null;
              return (
                <div
                  key={tid}
                  className="p-2.5 rounded-xl bg-[#F6EBD5] border border-[#D4BA86] flex items-start gap-2.5"
                >
                  <div
                    className="w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold text-[#FBF4E2]"
                    style={{ backgroundColor: t.accentColor }}
                  >
                    {t.name[0]}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#26190F]">
                      {t.name} <span className="font-normal text-[#6B4A2B]">· {t.category}</span>
                    </div>
                    <p className="text-[11px] text-[#5E4124] leading-snug">{t.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Regalia & Artifacts */}
        {ownedArtifacts.length > 0 && (
          <div>
            <h3 className="text-xs font-bold text-[#4A2E17] mb-2">Royal Treasury &amp; Relics</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ownedArtifacts.map((art) => (
                <div key={art.id} className="p-2.5 rounded-xl bg-[#EFE0BE] border border-[#C89B3C]">
                  <div className="text-xs font-bold text-[#26190F]">
                    {art.name} <span className="font-normal text-[#7A512A]">· {art.rarity}</span>
                  </div>
                  <p className="text-[11px] text-[#5E4124]">{art.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Family, Partition Forecast & Succession Lineage */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#8E2920]" />
            Family, Marriage &amp; Succession
          </h3>
          {heir && (
            <span className="text-xs text-[#6B4A2B]">
              Primary Heir: <strong className="text-[#8E2920]">{heir.firstName}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Spouse Box */}
          <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86]">
            <div className="text-xs font-bold text-[#5E4124] mb-2">Royal Consort / Spouse</div>
            {spouse && spouse.isAlive ? (
              <div
                onClick={() => onSelectChar(spouse.id)}
                className="flex items-center gap-3 cursor-pointer"
              >
                <CharacterPortrait character={spouse} size={46} />
                <div>
                  <div className="text-sm font-semibold text-[#26190F]">
                    {spouse.titlePrefix} {spouse.firstName}
                  </div>
                  <div className="text-xs text-[#6B4A2B]">
                    Age {spouse.age} · {state.dynasties[spouse.dynastyId]?.name}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#6B4A2B]">Unwed</span>
                {isPlayer && char.age >= 16 && (
                  <button
                    onClick={() => setMarryingCharId(char.id)}
                    className="px-3 py-1.5 min-h-[38px] rounded-lg bg-[#8E2920] text-[#FBF4E2] text-xs font-medium cursor-pointer"
                  >
                    Find Spouse
                  </button>
                )}
              </div>
            )}
            {lovers.length > 0 && (
              <div className="mt-2 pt-2 border-t border-[#D4BA86] text-[11px] text-[#7A3027]">
                Secret Lovers: {lovers.map((l) => l.firstName).join(', ')}
              </div>
            )}
          </div>

          {/* Primary Heir & Partition Breakdown */}
          <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-2">
            <div className="text-xs font-bold text-[#5E4124]">
              Succession Forecast ({state.successionLaw.replace('_', ' ')})
            </div>
            {breakdown.length === 0 ? (
              <p className="text-xs text-[#8E2920]">No living dynastic heir — secure a marriage!</p>
            ) : (
              <div className="space-y-1.5">
                {breakdown.map((entry, idx) => (
                  <div
                    key={entry.heir.id}
                    onClick={() => onSelectChar(entry.heir.id)}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#EFE0BE] cursor-pointer hover:bg-[#E7D3A8]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CharacterPortrait character={entry.heir} size={34} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#26190F] wrap-cell leading-snug">
                          {idx + 1}. {entry.heir.firstName}{' '}
                          {state.designatedHeirId === entry.heir.id ? '(Designated)' : ''}
                        </div>
                        <div className="text-[11px] text-[#5E4124] wrap-cell leading-snug">
                          {entry.primaryTitleShare} ·{' '}
                          {entry.counties.length > 0
                            ? entry.counties.map((c) => c.name.split(' (')[0]).join(', ')
                            : 'Titular Appanage'}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Children List */}
        {children.length > 0 && (
          <div className="space-y-2 pt-1">
            <div className="text-xs font-bold text-[#5E4124]">Issue &amp; Children ({children.length})</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {children.map((ch) => {
                const isDisinherited = disinheritedSet.has(ch.id);
                const isDesignated = state.designatedHeirId === ch.id;
                return (
                  <div
                    key={ch.id}
                    className="p-2.5 rounded-xl bg-[#F7ECD6] border border-[#D4BA86] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        onClick={() => onSelectChar(ch.id)}
                        className="flex items-center gap-2.5 cursor-pointer min-w-0"
                      >
                        <CharacterPortrait character={ch} size={40} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#26190F] wrap-cell leading-snug">
                            {ch.firstName}{' '}
                            {ch.id === heir?.id
                              ? '· Primary Heir'
                              : isDisinherited
                              ? '· Disinherited'
                              : ''}
                          </div>
                          <div className="text-[11px] text-[#6B4A2B] wrap-cell leading-snug">
                            Age {ch.age} ·{' '}
                            {ch.spouseId ? `Wed to ${state.characters[ch.spouseId]?.firstName}` : 'Unmarried'}
                          </div>
                        </div>
                      </div>
                      {isPlayer && !ch.spouseId && ch.age >= 16 && ch.isAlive && (
                        <button
                          onClick={() => setMarryingCharId(ch.id)}
                          className="px-2.5 py-1.5 min-h-[38px] rounded-lg bg-[#3B5C7A] text-[#FBF4E2] text-xs font-medium shrink-0 cursor-pointer"
                        >
                          Marry
                        </button>
                      )}
                    </div>

                    {isPlayer && ch.isAlive && !isDisinherited && (
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#E4D1A5]">
                        {ch.age < 16 && (
                          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-1.5 pb-1">
                            <div className="flex items-center gap-1">
                              <GraduationCap className="w-3.5 h-3.5 text-[#5E4124] shrink-0" />
                              <select
                                value={ch.educationFocus || 'martial'}
                                onChange={(e) =>
                                  onAssignGuardian(
                                    ch.id,
                                    ch.guardianId || player.id,
                                    e.target.value as LifestyleBranch
                                  )
                                }
                                className="w-full px-2 py-1 min-h-[32px] rounded bg-[#FBF4E2] border border-[#C6A972] text-[11px] text-[#26190F]"
                              >
                                {(Object.keys(LIFESTYLE_INFO) as LifestyleBranch[]).map((br) => (
                                  <option key={br} value={br}>
                                    Focus: {LIFESTYLE_INFO[br].name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <select
                              value={ch.guardianId || player.id}
                              onChange={(e) =>
                                onAssignGuardian(ch.id, e.target.value, ch.educationFocus || 'martial')
                              }
                              className="w-full px-2 py-1 min-h-[32px] rounded bg-[#FBF4E2] border border-[#C6A972] text-[11px] text-[#26190F]"
                            >
                              {[player, ...getCourtiers(state, player.id).filter((cr) => cr.age >= 16)].map((g) => (
                                <option key={g.id} value={g.id}>
                                  Guardian: {g.firstName} (Dip {g.baseStats.diplomacy}/Mar {g.baseStats.martial}/Lrn {g.baseStats.learning})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                        {canDesignateHeirLaw && !isDesignated && (
                          <button
                            disabled={player.prestige < 100}
                            onClick={() => onDesignateHeir(ch.id)}
                            className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#B58932] text-[#1D120B] disabled:opacity-40 text-[11px] font-semibold cursor-pointer"
                          >
                            Designate Heir (100 Pr)
                          </button>
                        )}
                        {!ch.spouseId && !state.noFaithSystem && (
                          <button
                            disabled={player.piety < 60}
                            onClick={() => onSendToMonastery(ch.id)}
                            className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#4E725A] text-[#FBF4E2] disabled:opacity-40 text-[11px] font-medium cursor-pointer"
                          >
                            Take Vows (60 Piety)
                          </button>
                        )}
                        <button
                          disabled={player.prestige < 120 || (dynasty?.renown || 0) < 75}
                          onClick={() => onDisinheritChild(ch.id)}
                          className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#8E2920] text-[#FBF4E2] disabled:opacity-40 text-[11px] font-medium cursor-pointer"
                        >
                          Disinherit (120 Pr · 75 Ren)
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Marriage Picker Inline Sheet */}
        {marryingCharId && (
          <div className="p-3.5 rounded-xl bg-[#EFE0BE] border-2 border-[#8E2920] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[#26190F]">
                Select Match for {state.characters[marryingCharId]?.firstName}
              </div>
              <button
                onClick={() => setMarryingCharId(null)}
                className="text-xs font-semibold text-[#8E2920] cursor-pointer"
              >
                Cancel
              </button>
            </div>
            {eligibleCandidates.length === 0 ? (
              <p className="text-xs text-[#6B4A2B]">No unmarried adult nobles currently available in neighboring courts.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {eligibleCandidates.map((cand) => {
                  const cStats = getEffectiveStats(state, cand.id);
                  return (
                    <button
                      key={cand.id}
                      onClick={() => {
                        onArrangeMarriage(marryingCharId, cand.id);
                        setMarryingCharId(null);
                      }}
                      className="p-2.5 rounded-xl bg-[#FBF4E2] border border-[#C6A972] hover:border-[#8E2920] text-left flex items-center gap-2.5 cursor-pointer"
                    >
                      <CharacterPortrait character={cand} size={40} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#26190F] wrap-cell leading-snug">
                          {cand.titlePrefix} {cand.firstName}
                        </div>
                        <div className="text-[11px] text-[#6B4A2B] wrap-cell leading-snug">
                          Age {cand.age} · {state.dynasties[cand.dynastyId]?.name}
                        </div>
                        <div className="text-[11px] text-[#4A2E17] font-mono-num">
                          Dip {cStats.diplomacy} · Stw {cStats.stewardship} · Lrn {cStats.learning}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lifestyle Focus & Perks (Player Only) */}
      {isPlayer && (
        <div className="parchment-card rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B58932]" />
              Lifestyle Focus &amp; Perks
            </h3>
            <span className="text-xs font-mono-num text-[#6B4A2B]">
              Active XP ({LIFESTYLE_INFO[player.lifestyleFocus].name}): {player.lifestyleXp[player.lifestyleFocus]}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(LIFESTYLE_INFO) as LifestyleBranch[]).map((br) => (
              <button
                key={br}
                onClick={() => onSetFocus(br)}
                className={`px-3 py-2 min-h-[38px] rounded-xl text-xs font-semibold transition-colors cursor-pointer wrap-cell leading-snug ${
                  player.lifestyleFocus === br
                    ? 'bg-[#21160F] text-[#DFBE6F] border border-[#C89B3C]'
                    : 'bg-[#EFE0BE] text-[#4A2E17] border border-[#C6A972] hover:bg-[#E7D3A8]'
                }`}
              >
                {LIFESTYLE_INFO[br].name} ({player.lifestyleXp[br]} XP)
              </button>
            ))}
          </div>

          <p className="text-xs text-[#5E4124]">{LIFESTYLE_INFO[player.lifestyleFocus].description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {LIFESTYLE_PERKS.filter((p) => p.branch === player.lifestyleFocus).map((perk) => {
              const unlocked = player.unlockedPerks.includes(perk.id);
              const canUnlock = !unlocked && player.lifestyleXp[perk.branch] >= perk.costXp;
              return (
                <div
                  key={perk.id}
                  className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                    unlocked ? 'bg-[#E5D2A5] border-[#B58932]' : 'bg-[#F6EBD5] border-[#D4BA86]'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-[#26190F]">{perk.name}</div>
                    <p className="text-[11px] text-[#5E4124] mt-0.5">{perk.summary}</p>
                  </div>
                  <button
                    disabled={!canUnlock}
                    onClick={() => onUnlockPerk(perk.id)}
                    className={`w-full py-1.5 min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${
                      unlocked
                        ? 'bg-[#4E725A] text-[#FBF4E2] cursor-default'
                        : canUnlock
                        ? 'bg-[#8E2920] text-[#FBF4E2] hover:bg-[#A13127]'
                        : 'bg-[#DFD0AE] text-[#8A7559] cursor-not-allowed'
                    }`}
                  >
                    {unlocked ? 'Unlocked' : `Unlock (${perk.costXp} XP)`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Dynasty Legacies */}
      {dynasty && isPlayer && (
        <div className="parchment-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#26190F]">Dynasty Legacies · {dynasty.name}</h3>
            <span className="font-mono-num text-xs font-bold text-[#8E2920]">
              Renown: {Math.floor(dynasty.renown)}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DYNASTY_LEGACIES.map((branchDef) => {
              const unlockedTier = dynasty.unlockedLegacies
                .filter((l) => l.branch === branchDef.branch)
                .reduce((m, l) => Math.max(m, l.tier), 0);
              const nextTier = branchDef.tiers.find((t) => t.tier === unlockedTier + 1);
              const canUnlock = nextTier && dynasty.renown >= nextTier.costRenown;

              return (
                <div key={branchDef.branch} className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#26190F]">{branchDef.name}</span>
                    <span className="font-mono-num text-[11px] text-[#6B4A2B]">Tier {unlockedTier}/3</span>
                  </div>
                  <div className="space-y-1">
                    {branchDef.tiers.map((t) => (
                      <div
                        key={t.tier}
                        className={`text-[11px] ${
                          t.tier <= unlockedTier ? 'text-[#2D6137] font-semibold' : 'text-[#6B4A2B]'
                        }`}
                      >
                        {t.tier <= unlockedTier ? '✓ ' : '• '}
                        {t.name}: {t.effect}
                      </div>
                    ))}
                  </div>
                  {nextTier && (
                    <button
                      disabled={!canUnlock}
                      onClick={() => onUnlockLegacy(branchDef.branch)}
                      className={`w-full py-1.5 min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${
                        canUnlock
                          ? 'bg-[#B58932] text-[#1D120B] hover:bg-[#C89B3C]'
                          : 'bg-[#DFD0AE] text-[#8A7559] cursor-not-allowed'
                      }`}
                    >
                      Unlock {nextTier.name} ({nextTier.costRenown} Renown)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Character Finder & World Noble Directory */}
      <div className="parchment-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#26190F] flex items-center gap-2">
            <Search className="w-4 h-4 text-[#8E2920]" />
            Character Finder &amp; Noble Directory
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {([
              { id: 'all', label: 'All Living' },
              { id: 'unmarried', label: 'Unmarried 16+' },
              { id: 'sovereigns', label: 'Sovereigns' },
              { id: 'knights', label: 'High Prowess' },
              ...(state.noFaithSystem ? [] : [{ id: 'oriental' as const, label: 'Oriental Orthodox' }]),
            ] satisfies Array<{ id: typeof finderFilter; label: string }>).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFinderFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  finderFilter === tab.id ? 'bg-[#21160F] text-[#DFBE6F]' : 'bg-[#EFE0BE] text-[#4A2E17]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={finderQuery}
          onChange={(e) => setFinderQuery(e.target.value)}
          placeholder="Search any noble by name, dynasty, title, faith, or culture..."
          className="w-full px-3 py-2 min-h-[38px] rounded-xl bg-[#FBF4E2] border border-[#C6A972] text-xs text-[#26190F]"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
          {Object.values(state.characters)
            .filter((c) => {
              if (!c.isAlive) return false;
              if (finderFilter === 'unmarried' && (c.spouseId || c.age < 16)) return false;
              if (finderFilter === 'sovereigns' && (c.liegeId || c.rank === 'Baron')) return false;
              if (finderFilter === 'knights' && getEffectiveStats(state, c.id).prowess < 13) return false;
              if (finderFilter === 'oriental' && c.faith !== 'Oriental Orthodox') return false;
              const q = finderQuery.trim().toLowerCase();
              if (q) {
                const dynN = state.dynasties[c.dynastyId]?.name.toLowerCase() || '';
                const text = `${c.firstName} ${c.primaryTitle} ${c.faith} ${c.culture} ${dynN}`.toLowerCase();
                if (!text.includes(q)) return false;
              }
              return true;
            })
            .sort((a, b) => getRankOrder(b.rank) - getRankOrder(a.rank) || b.baseStats.prowess - a.baseStats.prowess)
            .slice(0, 24)
            .map((c) => (
              <div
                key={c.id}
                className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex items-center justify-between gap-2"
              >
                <button
                  onClick={() => onSelectChar(c.id)}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                >
                  <CharacterPortrait character={c} size={36} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#26190F] wrap-cell leading-snug">
                      {c.titlePrefix} {c.firstName} ({c.age})
                    </div>
                    <div className="text-[11px] text-[#5E4124] wrap-cell leading-snug">
                      {state.noFaithSystem ? c.culture : `${c.faith} · ${c.culture}`}
                    </div>
                  </div>
                </button>
                {c.id !== player.id && !c.liegeId && c.rank !== 'Baron' && (
                  <button
                    onClick={() => onOpenDiplomacy(c.id)}
                    className="px-2.5 py-1 rounded-lg bg-[#21160F] text-[#DFBE6F] text-[10px] font-semibold shrink-0 cursor-pointer"
                  >
                    Envoy
                  </button>
                )}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
