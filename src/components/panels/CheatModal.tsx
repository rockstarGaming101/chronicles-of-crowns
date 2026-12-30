import React from 'react';
import {
  Check,
  Coins,
  Crown,
  Flame,
  Heart,
  Landmark,
  Shield,
  Sparkles,
  Sun,
  Swords,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { GameState } from '../../types/game';

interface CheatModalProps {
  state: GameState;
  selectedCountyId: string | null;
  onClose: () => void;
  onGrantResources: (deltas: { gold?: number; prestige?: number; piety?: number; renown?: number }) => void;
  onMaxStats: (mode: 'max30' | 'plus5') => void;
  onRestoreVitals: (ageDelta?: number) => void;
  onToggleFlag: (flag: 'cheatYesman') => void;
  onInstantComplete: () => void;
  onMaxCounty: (countyId: string) => void;
  onAnnexCounty: (countyId: string) => void;
  onWinAllWars: () => void;
  onSpawnRetinue: () => void;
}

export const CheatModal: React.FC<CheatModalProps> = ({
  state,
  selectedCountyId,
  onClose,
  onGrantResources,
  onMaxStats,
  onRestoreVitals,
  onToggleFlag,
  onInstantComplete,
  onMaxCounty,
  onAnnexCounty,
  onWinAllWars,
  onSpawnRetinue,
}) => {
  const player = state.characters[state.playerId];
  if (!player) return null;
  const selectedCounty = selectedCountyId ? state.counties[selectedCountyId] : null;
  const activeWarCount = Object.values(state.wars).filter(
    (w) => w.attackerId === state.playerId || w.defenderId === state.playerId
  ).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
      <div className="max-w-2xl w-full parchment-surface rounded-2xl border-2 border-[#C89B3C] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="vellum-dark-bar px-5 py-3.5 border-b border-[#8D6838] flex items-center justify-between text-[#FBF4E2]">
          <div className="flex items-center gap-2.5">
            <Wand2 className="w-5 h-5 text-[#DFBE6F]" />
            <div>
              <h2 className="text-base font-bold font-display">Sovereign Treasury &amp; Arcane Cheats</h2>
              <p className="text-[11px] text-[#CBB794]">
                {state.noFaithSystem
                  ? 'Direct royal console overrides for gold, prestige, character mastery, diplomacy, and provinces.'
                  : 'Direct royal console overrides for gold, prestige, piety, character mastery, diplomacy, and provinces.'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-[#3A271B] hover:bg-[#4D3424] border border-[#8D6838] text-[#DFBE6F] flex items-center justify-center cursor-pointer"
            aria-label="Close Cheats"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {/* 1. Resources & Currency */}
          <div className="parchment-card rounded-2xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#26190F] flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#B58932]" />
              {state.noFaithSystem ? 'Treasury & Royal Currencies' : 'Treasury & Sacred Currencies'}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                onClick={() => onGrantResources({ gold: 500 })}
                className="px-3 py-2 min-h-[40px] rounded-xl bg-[#B58932] hover:bg-[#C6993F] text-[#1D120B] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5" /> +500 Gold
              </button>
              <button
                onClick={() => onGrantResources({ gold: 5000 })}
                className="px-3 py-2 min-h-[40px] rounded-xl bg-[#B58932] hover:bg-[#C6993F] text-[#1D120B] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5" /> +5,000 Gold
              </button>
              <button
                onClick={() => onGrantResources({ gold: 25000 })}
                className="px-3 py-2 min-h-[40px] rounded-xl royal-crimson-btn text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5" /> +25,000 Gold
              </button>

              <button
                onClick={() => onGrantResources({ prestige: 1000 })}
                className="px-3 py-2 min-h-[40px] rounded-xl bg-[#EFE0BE] hover:bg-[#E7D3A8] border border-[#B5945B] text-[#26190F] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#9C6C1E]" /> +1,000 Prestige
              </button>
              {!state.noFaithSystem && (
                <button
                  onClick={() => onGrantResources({ piety: 1000 })}
                  className="px-3 py-2 min-h-[40px] rounded-xl bg-[#EFE0BE] hover:bg-[#E7D3A8] border border-[#B5945B] text-[#26190F] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sun className="w-3.5 h-3.5 text-[#732968]" /> +1,000 Piety
                </button>
              )}
              <button
                onClick={() => onGrantResources({ renown: 1000 })}
                className="px-3 py-2 min-h-[40px] rounded-xl bg-[#EFE0BE] hover:bg-[#E7D3A8] border border-[#B5945B] text-[#26190F] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5 text-[#8E2920]" /> +1,000 Renown
              </button>
            </div>
          </div>

          {/* 2. Sovereign Mastery, Vitals & Global Toggles */}
          <div className="parchment-card rounded-2xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#26190F] flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#8E2920]" />
              Sovereign Mastery &amp; Console Toggles ({player.titlePrefix} {player.firstName}, Age {player.age})
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => onMaxStats('max30')}
                className="px-3 py-2 min-h-[40px] rounded-xl bg-[#2D6137] text-[#FBF4E2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" /> Set All Stats 30+
              </button>
              <button
                onClick={() => onMaxStats('plus5')}
                className="px-3 py-2 min-h-[40px] rounded-xl bg-[#3B5C7A] text-[#FBF4E2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" /> +5 All Attributes
              </button>
              <button
                onClick={() => onRestoreVitals(0)}
                className="px-3 py-2 min-h-[40px] rounded-xl bg-[#EFE0BE] border border-[#B5945B] text-[#26190F] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5 text-[#8E2920]" /> Full Health &amp; Zero Stress
              </button>
              <button
                onClick={() => onRestoreVitals(-5)}
                className="px-3 py-2 min-h-[40px] rounded-xl bg-[#EFE0BE] border border-[#B5945B] text-[#26190F] text-xs font-semibold cursor-pointer"
              >
                Rejuvenate (-5 Age)
              </button>
              <button
                onClick={onInstantComplete}
                className="px-3 py-2 min-h-[40px] rounded-xl bg-[#5B4124] text-[#FBF4E2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5 text-[#DFBE6F]" /> Finish Buildings, Schemes &amp; Innovation
              </button>
            </div>

            <div className="pt-1">
              <button
                onClick={() => onToggleFlag('cheatYesman')}
                className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                  state.cheatYesman
                    ? 'bg-[#21160F] text-[#DFBE6F] border-[#C89B3C]'
                    : 'bg-[#F4E6C5] text-[#26190F] border-[#D4BA86]'
                }`}
              >
                <div>
                  <div className="text-xs font-bold">Yesman Diplomacy Mode</div>
                  <div className={`text-[11px] ${state.cheatYesman ? 'text-[#EBDCC0]' : 'text-[#5E4124]'}`}>
                    Foreign rulers accept every treaty, marriage &amp; vassalization
                  </div>
                </div>
                <span className="font-mono-num text-xs font-bold shrink-0">
                  {state.cheatYesman ? <Check className="w-4 h-4 text-[#7EC489]" /> : 'OFF'}
                </span>
              </button>
            </div>
          </div>

          {/* 3. Province & Military Overrides */}
          <div className="parchment-card rounded-2xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#26190F] flex items-center gap-2">
              <Swords className="w-4 h-4 text-[#8E2920]" />
              Army &amp; Territory Commands{' '}
              {selectedCounty ? `· Selected: ${selectedCounty.name}` : '(Select a county on the map)'}
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={onSpawnRetinue}
                className="px-3.5 py-2 min-h-[40px] rounded-xl royal-crimson-btn text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" /> Spawn +5,000 Levies &amp; 500 Guard
              </button>
              <button
                disabled={activeWarCount === 0}
                onClick={onWinAllWars}
                className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#2D6137] text-[#FBF4E2] disabled:opacity-45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5" /> Win All Active Wars ({activeWarCount})
              </button>
              {selectedCounty && (
                <>
                  <button
                    onClick={() => onMaxCounty(selectedCounty.id)}
                    className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#B58932] text-[#1D120B] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Landmark className="w-3.5 h-3.5" /> Max {selectedCounty.name} (Dev 50 + Tier III)
                  </button>
                  {selectedCounty.holderId !== player.id && (
                    <button
                      onClick={() => onAnnexCounty(selectedCounty.id)}
                      className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#4F355C] text-[#FBF4E2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Crown className="w-3.5 h-3.5 text-[#DFBE6F]" /> Annex {selectedCounty.name}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
