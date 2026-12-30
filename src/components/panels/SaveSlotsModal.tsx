import React, { useState } from 'react';
import { Save, FolderOpen, Trash2, X, Coins, MapPin, Clock } from 'lucide-react';
import {
  SaveSlotDefinition,
  SaveSlotId,
  SaveSlotMeta,
  formatSavedTimestamp,
} from '../../utils/saveSlots';
import { MONTH_NAMES } from '../../engine/simulation';
import { gameAudio } from '../../utils/audio';

interface SaveSlotsModalProps {
  slots: Array<{ def: SaveSlotDefinition; meta: SaveSlotMeta | null }>;
  onClose: () => void;
  onSaveToSlot: (slotId: SaveSlotId) => void;
  onLoadFromSlot: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
}

export const SaveSlotsModal: React.FC<SaveSlotsModalProps> = ({
  slots,
  onClose,
  onSaveToSlot,
  onLoadFromSlot,
  onDeleteSlot,
}) => {
  const [confirmOverwriteId, setConfirmOverwriteId] = useState<SaveSlotId | null>(null);
  const [justSavedId, setJustSavedId] = useState<SaveSlotId | null>(null);

  const handleSave = (slotId: SaveSlotId, hasExisting: boolean) => {
    if (hasExisting && confirmOverwriteId !== slotId) {
      setConfirmOverwriteId(slotId);
      return;
    }
    gameAudio.playSealStamp();
    onSaveToSlot(slotId);
    setConfirmOverwriteId(null);
    setJustSavedId(slotId);
    window.setTimeout(() => setJustSavedId((cur) => (cur === slotId ? null : cur)), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border-2 border-[#C89B3C] bg-[#21160F] text-[#FBF4E2] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#4B3420] bg-[#2B1D14]">
          <div className="flex items-center gap-2">
            <Save className="w-4 h-4 text-[#DFBE6F]" />
            <h2 className="font-display text-sm font-bold text-[#FBF4E2]">Save &amp; Load Chronicles</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              gameAudio.playParchmentTap();
              onClose();
            }}
            className="p-1.5 rounded-lg text-[#CBB794] hover:bg-[#3B281B] hover:text-[#FBF4E2] cursor-pointer"
            aria-label="Close Save Slots"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 space-y-2.5 max-h-[70dvh] overflow-y-auto">
          {slots.map(({ def, meta }) => {
            const awaitingOverwrite = confirmOverwriteId === def.id;
            const savedFlash = justSavedId === def.id;
            return (
              <div
                key={def.id}
                className="rounded-xl border border-[#6B4D2B] bg-[#2C1E14] p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#DFBE6F]">{def.label}</span>
                      {savedFlash && (
                        <span className="text-[10px] font-semibold text-[#7EC489]">Saved!</span>
                      )}
                    </div>
                    {meta ? (
                      <>
                        <div className="text-xs font-bold text-[#FBF4E2] wrap-cell leading-snug mt-0.5">
                          {meta.rulerName} · {meta.primaryTitle}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-[#B9A484] font-mono-num">
                          <span>
                            {meta.day} {MONTH_NAMES[(meta.month || 1) - 1]?.slice(0, 3) || 'Jan'} {meta.year} {meta.eraId === 'agot' ? 'AC' : 'AD'}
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
                      <div className="text-[11px] italic text-[#9A8566] mt-0.5">Empty Slot</div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-1 border-t border-[#4B3420]">
                  {!def.isAuto && (
                    <button
                      type="button"
                      onClick={() => handleSave(def.id, Boolean(meta))}
                      className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        awaitingOverwrite
                          ? 'bg-[#8E2920] border border-[#E57368] text-[#FBF4E2]'
                          : 'bg-[#C89B3C] hover:bg-[#DFBE6F] text-[#1A110B]'
                      }`}
                    >
                      <Save className="w-3 h-3" />
                      <span>{awaitingOverwrite ? 'Confirm Overwrite' : meta ? 'Overwrite' : 'Save Here'}</span>
                    </button>
                  )}

                  {meta && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playParchmentTap();
                          onLoadFromSlot(def.id);
                          onClose();
                        }}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#3A271B] hover:bg-[#4A3323] border border-[#8D6838] text-[#FBF4E2] text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <FolderOpen className="w-3 h-3 text-[#DFBE6F]" />
                        <span>Load</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playSealStamp();
                          setConfirmOverwriteId(null);
                          onDeleteSlot(def.id);
                        }}
                        className="p-1.5 rounded-lg bg-[#21160F] hover:bg-[#4A1C17] border border-[#5D4126] text-[#CBB794] hover:text-[#F49D92] cursor-pointer"
                        aria-label={`Delete ${def.label}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
