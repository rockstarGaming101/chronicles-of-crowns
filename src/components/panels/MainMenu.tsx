import React, { useState } from 'react';
import {
  Crown,
  FolderOpen,
  Play,
  Trash2,
  RotateCcw,
  Coins,
  MapPin,
  Clock,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  SaveSlotDefinition,
  SaveSlotId,
  SaveSlotMeta,
  formatSavedTimestamp,
} from '../../utils/saveSlots';
import { MONTH_NAMES } from '../../engine/simulation';
import { gameAudio } from '../../utils/audio';

interface MainMenuProps {
  slots: Array<{ def: SaveSlotDefinition; meta: SaveSlotMeta | null }>;
  onNewGame: () => void;
  onLoadSlot: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onReplayIntro: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  slots,
  onNewGame,
  onLoadSlot,
  onDeleteSlot,
  onReplayIntro,
}) => {
  const [showSlots, setShowSlots] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<SaveSlotId | null>(null);
  const [muted, setMuted] = useState<boolean>(gameAudio.muted);

  const filledSlots = slots.filter((s) => s.meta !== null);
  const mostRecentSlot = filledSlots
    .slice()
    .sort((a, b) => (b.meta?.savedAt || 0) - (a.meta?.savedAt || 0))[0];

  const handleToggleAudio = () => {
    const next = !muted;
    setMuted(next);
    gameAudio.setMuted(next);
    if (!next) {
      gameAudio.unlock();
      gameAudio.playParchmentTap();
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#18110C] text-[#FBF4E2] flex flex-col justify-between relative overflow-x-hidden">
      {/* Subtle Illuminated Background Atmosphere */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 22%, rgba(200, 155, 60, 0.16) 0%, rgba(44, 29, 18, 0.45) 48%, rgba(16, 11, 7, 0.96) 100%)',
        }}
      />

      {/* Top Subtle Utility Bar */}
      <header className="relative z-10 flex items-center justify-between px-4 pt-4 sm:px-6">
        <button
          type="button"
          onClick={() => {
            gameAudio.unlock();
            gameAudio.playParchmentTap();
            onReplayIntro();
          }}
          className="px-3 py-1.5 rounded-lg border border-[#5D4126] bg-[#241810]/85 hover:bg-[#352317] text-[11px] font-medium text-[#DECBA9] flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#DFBE6F]" />
          <span>Replay Intro</span>
        </button>

        <button
          type="button"
          onClick={handleToggleAudio}
          className="w-9 h-9 rounded-lg border border-[#5D4126] bg-[#241810]/85 hover:bg-[#352317] text-[#DFBE6F] flex items-center justify-center cursor-pointer"
          aria-label={muted ? 'Enable Sound Effects' : 'Mute Sound Effects'}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </header>

      {/* Center Menu Column (Portrait-First) */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-md space-y-6">
          {/* Crest & Title */}
          <div className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-b from-[#9F3126] to-[#6E1D15] border-2 border-[#DFBE6F] shadow-2xl flex items-center justify-center">
              <Crown className="w-9 h-9 text-[#FFE39A]" />
            </div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#DFBE6F] font-semibold">
              452 AD · 1453 AD
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#FBF4E2] tracking-wide drop-shadow">
              Chronicle of Crowns
            </h1>
            <p className="text-xs sm:text-sm text-[#CBB794] max-w-xs mx-auto leading-relaxed">
              Command your dynasty, forge feudal vows, and claim crowns across Europe, Africa, and Persia.
            </p>
          </div>

          {/* Primary Menu Buttons: New Game & Load Game */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                gameAudio.unlock();
                gameAudio.playHornFanfare();
                onNewGame();
              }}
              className="royal-crimson-btn w-full py-3.5 px-5 min-h-[54px] rounded-xl font-display font-bold text-base tracking-wide flex items-center justify-center gap-2.5 shadow-xl cursor-pointer transition-transform active:scale-[0.98]"
            >
              <Sparkles className="w-5 h-5 text-[#FFE39A]" />
              <span>New Game</span>
            </button>

            <button
              type="button"
              onClick={() => {
                gameAudio.unlock();
                gameAudio.playParchmentTap();
                setShowSlots((v) => !v);
              }}
              className={`w-full py-3.5 px-5 min-h-[54px] rounded-xl font-display font-bold text-base tracking-wide flex items-center justify-center gap-2.5 border transition-colors cursor-pointer shadow-lg ${
                showSlots
                  ? 'bg-[#C89B3C] border-[#F4DB96] text-[#1A110B]'
                  : 'bg-[#281B12] hover:bg-[#382619] border-[#C89B3C] text-[#FBF4E2]'
              }`}
            >
              <FolderOpen className={`w-5 h-5 ${showSlots ? 'text-[#1A110B]' : 'text-[#DFBE6F]'}`} />
              <span>Load Game</span>
              {filledSlots.length > 0 && (
                <span
                  className={`ml-1 px-2 py-0.5 rounded text-[11px] font-mono-num font-bold ${
                    showSlots ? 'bg-[#1A110B] text-[#DFBE6F]' : 'bg-[#3D2A1B] text-[#DFBE6F]'
                  }`}
                >
                  {filledSlots.length}
                </span>
              )}
            </button>

            {mostRecentSlot?.meta && !showSlots && (
              <button
                type="button"
                onClick={() => {
                  gameAudio.unlock();
                  gameAudio.playParchmentTap();
                  onLoadSlot(mostRecentSlot.def.id);
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-[#21160E]/90 hover:bg-[#2F2015] border border-[#6E4F2C] flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-[#DFBE6F] font-semibold">
                    Continue · {mostRecentSlot.def.label}
                  </div>
                  <div className="text-xs font-bold text-[#FBF4E2] wrap-cell leading-snug">
                    {mostRecentSlot.meta.rulerName} · {mostRecentSlot.meta.primaryTitle}
                  </div>
                  <div className="text-[10px] text-[#B9A484] font-mono-num">
                    {mostRecentSlot.meta.day} {MONTH_NAMES[(mostRecentSlot.meta.month || 1) - 1]?.slice(0, 3) || 'Jan'}{' '}
                    {mostRecentSlot.meta.year} {mostRecentSlot.meta.eraId === 'agot' ? 'AC' : 'AD'} · {mostRecentSlot.meta.countyCount} Counties
                  </div>
                </div>
                <Play className="w-4 h-4 text-[#DFBE6F] shrink-0" />
              </button>
            )}
          </div>

          {/* Saved Slots Panel (Always accessible & cleanly laid out for portrait) */}
          {(showSlots || filledSlots.length > 0) && (
            <section className="rounded-2xl border border-[#7D5B30] bg-[#21160F]/95 p-3.5 space-y-2.5 shadow-2xl">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#DFBE6F]">
                  Saved Chronicles
                </h2>
                <span className="text-[10px] text-[#B9A484]">
                  {filledSlots.length}/{slots.length} Used
                </span>
              </div>

              <div className="space-y-2">
                {slots.map(({ def, meta }) => {
                  const isDeleting = confirmDeleteId === def.id;
                  return (
                    <div
                      key={def.id}
                      className={`rounded-xl border p-2.5 transition-colors ${
                        meta
                          ? 'bg-[#2C1E14] border-[#6B4D2B]'
                          : 'bg-[#19110B] border-[#3B291B] opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-[#DFBE6F]">{def.label}</span>
                            {meta && (
                              <span className="text-[10px] font-mono-num text-[#B9A484]">
                                {meta.eraId === '1066ad' ? '1066' : meta.eraId === 'agot' ? 'Westeros 298 AC' : '452'} Start
                              </span>
                            )}
                          </div>

                          {meta ? (
                            <>
                              <div className="text-xs font-bold text-[#FBF4E2] wrap-cell leading-snug mt-0.5">
                                {meta.rulerName}
                              </div>
                              <div className="text-[11px] text-[#D7C4A2] wrap-cell leading-snug">
                                {meta.primaryTitle}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-[#B9A484] font-mono-num">
                                <span>
                                  {meta.day} {MONTH_NAMES[(meta.month || 1) - 1]?.slice(0, 3) || 'Jan'} {meta.year}
                                </span>
                                <span className="flex items-center gap-0.5">
                                  <MapPin className="w-2.5 h-2.5 text-[#DFBE6F]" />
                                  {meta.countyCount}
                                </span>
                                <span className="flex items-center gap-0.5">
                                  <Coins className="w-2.5 h-2.5 text-[#DFBE6F]" />
                                  {meta.gold}
                                </span>
                                <span className="flex items-center gap-0.5">
                                  <Clock className="w-2.5 h-2.5 text-[#B9A484]" />
                                  {formatSavedTimestamp(meta.savedAt)}
                                </span>
                              </div>
                            </>
                          ) : (
                            <div className="text-[11px] italic text-[#8D7A5E] mt-0.5">Empty Slot</div>
                          )}
                        </div>

                        {meta && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isDeleting ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    gameAudio.playSealStamp();
                                    setConfirmDeleteId(null);
                                    onDeleteSlot(def.id);
                                  }}
                                  className="px-2 py-1.5 rounded-lg bg-[#8E2920] border border-[#E57368] text-[10px] font-bold text-[#FBF4E2] cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1.5 rounded-lg bg-[#3A271B] border border-[#6B4D2B] text-[10px] text-[#DECBA9] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    gameAudio.unlock();
                                    gameAudio.playParchmentTap();
                                    onLoadSlot(def.id);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-[#C89B3C] hover:bg-[#DFBE6F] text-[#1A110B] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <Play className="w-3 h-3" />
                                  <span>Load</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    gameAudio.playParchmentTap();
                                    setConfirmDeleteId(def.id);
                                  }}
                                  className="p-1.5 rounded-lg bg-[#21160F] hover:bg-[#4A1C17] border border-[#5D4126] text-[#CBB794] hover:text-[#F49D92] cursor-pointer"
                                  aria-label={`Delete ${def.label}`}
                                  title={`Delete ${def.label}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>

      <footer className="relative z-10 pb-4 text-center text-[10px] text-[#9E8B6E]">
        Medieval Grand Strategy · Saved Locally on This Device
      </footer>
    </div>
  );
};
