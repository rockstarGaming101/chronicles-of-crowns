import React, { useEffect } from 'react';
import {
  Ban,
  Coins,
  Compass,
  Crown,
  Eye,
  Feather,
  Flame,
  Gem,
  Handshake,
  HeartPulse,
  Lock,
  Scale,
  ScrollText,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Users,
  Zap,
} from 'lucide-react';
import { getEffectiveStats } from '../../engine/simulation';
import { TRAITS } from '../../data/traits';
import { EventOption, EventOptionIcon, GameEvent, GameState } from '../../types/game';
import { gameAudio } from '../../utils/audio';
import { MANUSCRIPT_ARTWORKS } from '../visuals/ArtworkCatalog';
import { CharacterPortrait } from '../visuals/CharacterPortrait';

interface EventModalProps {
  event: GameEvent;
  state: GameState;
  onSelectOption: (option: EventOption) => void;
}

const OPTION_ICON_META: Record<
  EventOptionIcon,
  { Icon: React.ComponentType<{ className?: string }>; bg: string; fg: string }
> = {
  swords: { Icon: Swords, bg: 'bg-[#5A1E18]', fg: 'text-[#FFD6B8]' },
  shield: { Icon: Shield, bg: 'bg-[#2C3A47]', fg: 'text-[#CFE3F5]' },
  coins: { Icon: Coins, bg: 'bg-[#5C4415]', fg: 'text-[#FFE28A]' },
  crown: { Icon: Crown, bg: 'bg-[#4E3814]', fg: 'text-[#FFD966]' },
  cross: { Icon: Flame, bg: 'bg-[#3C2F52]', fg: 'text-[#E5D4FF]' },
  heart: { Icon: HeartPulse, bg: 'bg-[#1D4A36]', fg: 'text-[#9FF2C7]' },
  skull: { Icon: Skull, bg: 'bg-[#36181A]', fg: 'text-[#F5A8A0]' },
  handshake: { Icon: Handshake, bg: 'bg-[#1F4152]', fg: 'text-[#AEE0FA]' },
  scroll: { Icon: ScrollText, bg: 'bg-[#433322]', fg: 'text-[#F2DEC0]' },
  sparkles: { Icon: Sparkles, bg: 'bg-[#574018]', fg: 'text-[#FFE89C]' },
  flame: { Icon: Flame, bg: 'bg-[#612714]', fg: 'text-[#FFBE8C]' },
  eye: { Icon: Eye, bg: 'bg-[#2B223B]', fg: 'text-[#D6C4F7]' },
  compass: { Icon: Compass, bg: 'bg-[#1C3B42]', fg: 'text-[#A6E3EB]' },
  gem: { Icon: Gem, bg: 'bg-[#4B284B]', fg: 'text-[#F5C6FF]' },
  feather: { Icon: Feather, bg: 'bg-[#333845]', fg: 'text-[#DDE3F5]' },
  ban: { Icon: Ban, bg: 'bg-[#402D22]', fg: 'text-[#E3CBB8]' },
  scale: { Icon: Scale, bg: 'bg-[#2B3D2C]', fg: 'text-[#CBE8BF]' },
};

function inferOptionIcon(opt: EventOption): EventOptionIcon {
  if (opt.icon) return opt.icon;
  if (opt.customAction === 'recruit_knight' || opt.customAction === 'faction_defy' || opt.customAction === 'hunt_trophy') {
    return 'swords';
  }
  if (opt.customAction === 'gain_hook' || opt.customAction === 'expose_secret') return 'eye';
  if (opt.customAction === 'make_rival') return 'skull';
  if (opt.customAction === 'make_friend') return 'handshake';
  if (opt.customAction === 'grant_artifact') return 'gem';
  if (opt.customAction === 'pilgrimage_blessing') return 'cross';
  if (opt.customAction === 'develop_capital') return 'compass';
  if (opt.customAction === 'faction_concede') return 'scale';
  if (opt.customAction === 'start_feast_bonus') return 'sparkles';
  if (opt.requiredStat?.stat === 'martial' || opt.requiredStat?.stat === 'prowess') return 'swords';
  if (opt.requiredStat?.stat === 'intrigue') return 'eye';
  if (opt.requiredStat?.stat === 'stewardship') return 'coins';
  if (opt.requiredStat?.stat === 'diplomacy') return 'handshake';
  if (opt.requiredStat?.stat === 'learning') return 'feather';
  if (opt.goldDelta && opt.goldDelta > 0) return 'coins';
  if (opt.healthDelta && opt.healthDelta > 0) return 'heart';
  if (opt.dreadDelta && opt.dreadDelta >= 12) return 'skull';
  if (opt.pietyDelta && opt.pietyDelta >= 30) return 'cross';
  if (opt.opinionDelta && opt.opinionDelta > 0) return 'handshake';
  if (opt.prestigeDelta && opt.prestigeDelta >= 50) return 'crown';
  if (opt.goldDelta && opt.goldDelta < 0) return 'coins';
  if (opt.stressDelta && opt.stressDelta < 0) return 'heart';
  return 'scroll';
}

interface OutcomeChip {
  text: string;
  tone: 'good' | 'bad' | 'warn' | 'gold' | 'faith' | 'neutral';
}

function buildOutcomeChips(opt: EventOption, noFaithSystem?: boolean): OutcomeChip[] {
  const chips: OutcomeChip[] = [];
  if (opt.goldDelta) {
    chips.push({
      text: `${opt.goldDelta > 0 ? '+' : ''}${opt.goldDelta} Gold`,
      tone: opt.goldDelta > 0 ? 'gold' : 'warn',
    });
  }
  if (opt.prestigeDelta) {
    chips.push({
      text: `${opt.prestigeDelta > 0 ? '+' : ''}${opt.prestigeDelta} Prestige`,
      tone: opt.prestigeDelta > 0 ? 'good' : 'bad',
    });
  }
  if (opt.pietyDelta && !noFaithSystem) {
    chips.push({
      text: `${opt.pietyDelta > 0 ? '+' : ''}${opt.pietyDelta} Piety`,
      tone: opt.pietyDelta > 0 ? 'faith' : 'bad',
    });
  }
  if (opt.dreadDelta) {
    chips.push({
      text: `${opt.dreadDelta > 0 ? '+' : ''}${opt.dreadDelta} Dread`,
      tone: 'warn',
    });
  }
  if (opt.opinionDelta) {
    chips.push({
      text: `${opt.opinionDelta > 0 ? '+' : ''}${opt.opinionDelta} Opinion`,
      tone: opt.opinionDelta > 0 ? 'good' : 'bad',
    });
  }
  if (opt.stressDelta) {
    chips.push({
      text: `${opt.stressDelta > 0 ? '+' : ''}${opt.stressDelta} Stress`,
      tone: opt.stressDelta < 0 ? 'good' : 'bad',
    });
  }
  if (opt.healthDelta) {
    chips.push({
      text: `${opt.healthDelta > 0 ? '+' : ''}${opt.healthDelta} Health`,
      tone: opt.healthDelta > 0 ? 'good' : 'bad',
    });
  }
  if (opt.addTrait) {
    chips.push({
      text: `Trait: ${TRAITS[opt.addTrait]?.name || opt.addTrait}`,
      tone: 'gold',
    });
  }
  if (opt.customAction === 'gain_hook') chips.push({ text: 'Strong Hook', tone: 'faith' });
  if (opt.customAction === 'make_friend') chips.push({ text: 'New Friend', tone: 'good' });
  if (opt.customAction === 'make_rival') chips.push({ text: 'Rival', tone: 'bad' });
  if (opt.customAction === 'grant_artifact') chips.push({ text: 'Masterwork Relic', tone: 'gold' });
  if (opt.customAction === 'recruit_knight') chips.push({ text: 'New Champion', tone: 'gold' });
  if (opt.customAction === 'develop_capital') chips.push({ text: '+1 Capital Dev', tone: 'good' });
  if (opt.customAction === 'faction_concede') chips.push({ text: '-1 Crown Auth', tone: 'bad' });
  if (opt.customAction === 'faction_defy') chips.push({ text: 'Civil War!', tone: 'bad' });
  if (chips.length === 0 && opt.effectSummary) {
    chips.push({ text: opt.effectSummary, tone: 'neutral' });
  }
  return chips;
}

const CHIP_STYLES: Record<OutcomeChip['tone'], string> = {
  good: 'bg-[#E2EFE5] text-[#1D5432] border-[#9EC5AA]',
  bad: 'bg-[#F5E0DC] text-[#7D241C] border-[#D9A39A]',
  warn: 'bg-[#F5EAD3] text-[#754814] border-[#D6B97D]',
  gold: 'bg-[#F7EBC6] text-[#6B4A0E] border-[#D4B055]',
  faith: 'bg-[#E9E3F5] text-[#452870] border-[#BEB0DB]',
  neutral: 'bg-[#EAE0CB] text-[#4F3B24] border-[#C9B694]',
};

export const EventModal: React.FC<EventModalProps> = ({ event, state, onSelectOption }) => {
  const artwork = MANUSCRIPT_ARTWORKS[event.illustration] || MANUSCRIPT_ARTWORKS.throne;
  const player = state.characters[state.playerId];
  const playerStats = getEffectiveStats(state, state.playerId);

  useEffect(() => {
    gameAudio.playEventStinger(event.illustration);
  }, [event.id, event.illustration]);

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-2.5 sm:p-5">
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-2xl overflow-hidden border-2 border-[#C89B3C] parchment-surface shadow-2xl">
        {/* Illuminated Oil-Painting Header */}
        <div className="relative h-44 sm:h-60 w-full shrink-0 bg-[#18100A] overflow-hidden border-b-2 border-[#9B7230]">
          <img
            src={artwork.src}
            alt={artwork.alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#160E08] via-[#160E08]/35 to-[#160E08]/25" />

          {/* Top Category Ribbon & Rare Seal */}
          <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-md bg-[#1A110B]/88 border border-[#C89B3C]/80 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#DFBE6F] shadow">
              {event.category}
            </span>
            {event.isRare && (
              <span className="px-2.5 py-1 rounded-md bg-[#7A1E18]/92 border border-[#F2CF79] text-[10px] font-bold uppercase tracking-wider text-[#FFF2C4] flex items-center gap-1 shadow">
                <Sparkles className="w-3 h-3 text-[#FFE082]" />
                Momentous Event
              </span>
            )}
          </div>

          {/* Title & Involved Character Portraits */}
          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-bold text-[#FFF6DE] leading-snug drop-shadow">
                {event.title}
              </h2>
            </div>
            <div className="flex items-end -space-x-2 shrink-0">
              {event.involvedCharacterIds.slice(0, 2).map((cid) => {
                const c = state.characters[cid];
                if (!c) return null;
                return (
                  <div key={cid} className="relative flex flex-col items-center">
                    <CharacterPortrait character={c} size={46} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Chronicle Event Text, Flavor Quote & Illustrated Choices */}
        <div className="p-4 sm:p-6 space-y-3.5 overflow-y-auto overscroll-contain min-h-0 flex-1">
          {event.involvedCharacterIds.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#6E4D29] font-medium">
              <Users className="w-3.5 h-3.5 text-[#9C6C1E] shrink-0" />
              <span>
                {event.involvedCharacterIds
                  .slice(0, 3)
                  .map((cid) => {
                    const c = state.characters[cid];
                    return c ? `${c.titlePrefix} ${c.firstName}` : null;
                  })
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          )}

          <p className="text-sm sm:text-[15px] text-[#28190E] leading-relaxed">{event.body}</p>

          {event.flavorQuote && (
            <blockquote className="border-l-2 border-[#B58932] pl-3 py-0.5 text-xs sm:text-[13px] italic text-[#634321] bg-[#EFE3C6]/65 rounded-r-md">
              “{event.flavorQuote}”
            </blockquote>
          )}

          <div className="space-y-2 pt-1.5">
            {event.options.map((opt) => {
              const statMet =
                !opt.requiredStat || playerStats[opt.requiredStat.stat] >= opt.requiredStat.min;
              const traitMet = !opt.requiredTrait || Boolean(player?.traits.includes(opt.requiredTrait));
              const available = statMet && traitMet;
              const isSpecial = Boolean(opt.requiredStat || opt.requiredTrait);

              const missingText = !statMet && opt.requiredStat
                ? `Requires ${opt.requiredStat.stat.charAt(0).toUpperCase() + opt.requiredStat.stat.slice(1)} ${opt.requiredStat.min}+`
                : !traitMet && opt.requiredTrait
                ? `Requires ${TRAITS[opt.requiredTrait]?.name || opt.requiredTrait} trait`
                : null;

              const iconKey = inferOptionIcon(opt);
              const iconMeta = OPTION_ICON_META[iconKey] || OPTION_ICON_META.scroll;
              const ChoiceIcon = iconMeta.Icon;
              const chips = buildOutcomeChips(opt, state.noFaithSystem);

              return (
                <button
                  key={opt.id}
                  disabled={!available}
                  onClick={() => {
                    if (!available) return;
                    gameAudio.playSealStamp();
                    onSelectOption(opt);
                  }}
                  className={`w-full text-left px-3 py-2.5 min-h-[54px] rounded-xl transition-colors flex items-center gap-3 border ${
                    !available
                      ? 'bg-[#E8DBC0] border-[#C9B794] opacity-60 cursor-not-allowed'
                      : isSpecial
                      ? 'bg-[#F7E8BF] border-[#B88B30] hover:bg-[#F2DEB0] hover:border-[#8E2920] cursor-pointer shadow-sm'
                      : 'parchment-card hover:bg-[#F5E5C3] hover:border-[#8E2920] cursor-pointer'
                  }`}
                >
                  {/* Small Heraldic Choice Icon Medallion */}
                  <span
                    className={`w-9 h-9 rounded-lg shrink-0 flex items-center justify-center border shadow-inner ${
                      !available
                        ? 'bg-[#8F7F67] border-[#6E604B] text-[#EFE5D1]'
                        : isSpecial
                        ? 'bg-[#6E4912] border-[#DFBE6F] text-[#FFE89C]'
                        : `${iconMeta.bg} border-[#9E7B42]/70 ${iconMeta.fg}`
                    }`}
                  >
                    {!available ? (
                      <Lock className="w-4 h-4" />
                    ) : (
                      <ChoiceIcon className="w-4 h-4" />
                    )}
                  </span>

                  {/* Label + Outcome Chips (full Excel-style word wrap) */}
                  <span className="flex-1 min-w-0 space-y-1">
                    <span className="font-display font-semibold text-sm text-[#24170D] flex items-start gap-1.5 leading-snug">
                      {isSpecial && available && (
                        <Zap className="w-3.5 h-3.5 mt-0.5 text-[#9C6C1E] shrink-0" />
                      )}
                      <span className="wrap-cell">{opt.label}</span>
                    </span>
                    <span className="flex flex-wrap items-center gap-1">
                      {missingText ? (
                        <span className="px-1.5 py-0.5 rounded border text-[10px] font-semibold leading-snug wrap-cell bg-[#E0D2B8] text-[#6E4926] border-[#BFA882]">
                          {missingText}
                        </span>
                      ) : (
                        chips.map((chip, idx) => (
                          <span
                            key={idx}
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold leading-snug wrap-cell ${CHIP_STYLES[chip.tone]}`}
                          >
                            {chip.text}
                          </span>
                        ))
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
