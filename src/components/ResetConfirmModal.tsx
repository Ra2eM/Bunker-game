import {useState} from 'react';
import {AlertTriangle, Check, RotateCcw, X} from 'lucide-react';

interface ResetConfirmModalProps {
  onConfirm: (chapter: 1 | 2) => void;
  onClose: () => void;
  unlockedChapter2?: boolean;
  currentChapter?: number;
}

export function ResetConfirmModal({
  onConfirm,
  onClose,
  unlockedChapter2 = false,
  currentChapter = 1,
}: ResetConfirmModalProps) {
  const defaultChapter: 1 | 2 =
    unlockedChapter2 || currentChapter === 2 ? 2 : 1;
  const [selectedChapter, setSelectedChapter] = useState<1 | 2>(defaultChapter);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-md max-h-[94dvh] overflow-y-auto custom-scroll bg-[#181B1E] border border-red-500/35 rounded-2xl p-3.5 sm:p-5 short:p-3 space-y-3 sm:space-y-4 short:space-y-2.5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-500/15 border border-red-500/35 flex items-center justify-center text-red-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#F3EFE6] leading-none">
                Confirm Reset Run?
              </h2>
              <p className="text-[11px] text-[#9CA3AF] mt-1">
                {unlockedChapter2
                  ? 'Chapter 2 is unlocked! Resetting starts on Chapter 2 by default (or switch below).'
                  : 'Your current run progress and base inventory will be reset.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation"
            className="min-w-[34px] min-h-[34px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-[#111315] border border-white/10 rounded-xl p-3 space-y-2">
          <p className="text-xs font-semibold text-[#D6CFC2]">
            Choose Starting Chapter:
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSelectedChapter(1)}
              className={`min-h-[48px] px-3 rounded-xl border font-bold text-xs flex flex-col items-center justify-center gap-0.5 transition relative ${
                selectedChapter === 1
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-[#9CA3AF]'
              }`}
            >
              <span className="flex items-center gap-1">
                {selectedChapter === 1 && <Check className="w-3.5 h-3.5 text-amber-300" />}
                Chapter 1
              </span>
              <span className="text-[10px] font-normal opacity-80">Shelter & Ruins</span>
            </button>

            <button
              type="button"
              disabled={!unlockedChapter2}
              onClick={() => setSelectedChapter(2)}
              className={`min-h-[48px] px-3 rounded-xl border font-bold text-xs flex flex-col items-center justify-center gap-0.5 transition relative ${
                !unlockedChapter2
                  ? 'bg-white/5 border-white/10 text-[#6B7280] opacity-45 cursor-not-allowed'
                  : selectedChapter === 2
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/35 text-sky-200'
              }`}
            >
              <span className="flex items-center gap-1">
                {selectedChapter === 2 && <Check className="w-3.5 h-3.5 text-amber-300" />}
                Chapter 2
              </span>
              <span className="text-[10px] font-normal opacity-80">
                {unlockedChapter2 ? 'Desert Civilization' : 'Locked (Beat Ch.1)'}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(selectedChapter)}
            className="flex-1 min-h-[40px] rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Ch.{selectedChapter}
          </button>
        </div>
      </div>
    </div>
  );
}
