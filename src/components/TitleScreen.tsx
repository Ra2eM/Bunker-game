import {useRef, useState} from 'react';
import {User} from 'firebase/auth';
import {
  Cloud,
  Compass,
  HeartPulse,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Shield,
  Smartphone,
  Upload,
} from 'lucide-react';
import {SaveSummary} from '../game/storage';

interface TitleScreenProps {
  saveSummary: SaveSummary;
  user: User | null;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenCloudSaves: () => void;
  onNewGame: () => void;
  onContinue: () => void;
  onImportSave: (file: File) => Promise<{ok: boolean; error?: string}>;
}

const HERO_ART = '/src/assets/images/title_bunker_backdrop_1797172128540.jpg';

export function TitleScreen({
  saveSummary,
  user,
  isFullscreen,
  onToggleFullscreen,
  onOpenCloudSaves,
  onNewGame,
  onContinue,
  onImportSave,
}: TitleScreenProps) {
  const [imgError, setImgError] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="relative w-full h-full overflow-y-auto custom-scroll bg-[#111315] flex flex-col safe-hud-padding">
      {/* Backdrop illustration */}
      {!imgError ? (
        <img
          src={HERO_ART}
          alt="Ruined town and fortified underground bunker at dusk"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="fixed inset-0 w-full h-full object-cover object-center opacity-70 pointer-events-none"
        />
      ) : (
        <div className="fixed inset-0 bg-gradient-to-br from-[#1B1815] via-[#111315] to-[#261D14] pointer-events-none" />
      )}

      {/* Measured contrast scrim */}
      <div className="fixed inset-0 bg-gradient-to-r from-[#111315]/95 via-[#111315]/78 to-[#111315]/45 pointer-events-none" />

      {/* Top-right Account + Fullscreen bar */}
      <div className="relative sm:fixed top-0 right-0 sm:top-4 sm:right-5 short:top-2 short:right-3 z-20 flex items-center justify-end gap-2 self-end pt-1 sm:pt-0">
        <button
          type="button"
          onClick={onOpenCloudSaves}
          className="min-h-[36px] short:min-h-[32px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#181B1E]/90 hover:bg-[#22262A] border border-sky-400/35 text-[11px] sm:text-xs font-semibold text-sky-200 flex items-center gap-1.5 backdrop-blur-md transition"
        >
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName ?? 'Account'}
              referrerPolicy="no-referrer"
              className="w-4 h-4 rounded-full"
            />
          ) : (
            <Cloud className="w-4 h-4 text-sky-400" />
          )}
          <span className="max-w-[120px] sm:max-w-[140px] truncate">
            {user ? user.displayName || 'Cloud Saves' : 'Google Cloud Saves'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
          className="min-h-[36px] short:min-h-[32px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#181B1E]/85 hover:bg-[#22262A] border border-white/15 text-[11px] sm:text-xs font-semibold text-[#E2DDD5] flex items-center gap-1.5 backdrop-blur-md transition"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-4 h-4" />
              <span className="hidden md:inline">Exit Full Screen</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4" />
              <span className="hidden md:inline">Full Screen</span>
            </>
          )}
        </button>
      </div>

      {/* Main layout — adapts cleanly to 19.5:9 portrait/landscape & desktop */}
      <div className="relative z-10 my-auto w-full max-w-6xl mx-auto px-3 sm:px-8 py-3 sm:py-5 short:py-2 short:pt-9 flex flex-col justify-center gap-3.5 sm:gap-5 short:gap-2.5">
        <div className="max-w-xl space-y-2 sm:space-y-3.5 short:space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-mono-tabular text-amber-400">
            <span>Shelter 04</span>
            <span aria-hidden="true">·</span>
            <span>Post-Blast Survival Platformer</span>
            {saveSummary.bestRescued > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400">
                  Best: {saveSummary.bestRescued}/12 Saved
                </span>
              </>
            )}
          </div>

          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl short:text-3xl font-bold tracking-tight text-[#F3EFE6] leading-[0.95]">
            Ashfall Bunker
          </h1>

          <p className="text-xs sm:text-base short:text-xs text-[#D6CFC2] leading-relaxed short:leading-snug max-w-lg">
            Venture across ruined highways, subways, and relay bunkers to rescue 12 survivors, upgrade your gear, and unlock Chapter 2 to rebuild a living desert civilization.
          </p>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-0.5">
            {saveSummary.hasActiveRun && (
              <button
                type="button"
                onClick={onContinue}
                className="min-h-[40px] short:min-h-[36px] px-4 sm:px-5 py-2 short:py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg transition active:scale-[0.98] whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Continue Expedition
              </button>
            )}

            <button
              type="button"
              onClick={onNewGame}
              className={`min-h-[40px] short:min-h-[36px] px-4 sm:px-5 py-2 short:py-1.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition active:scale-[0.98] whitespace-nowrap ${
                saveSummary.hasActiveRun
                  ? 'bg-white/10 hover:bg-white/15 text-[#F3EFE6] border border-white/15'
                  : 'bg-amber-500 hover:bg-amber-400 text-[#111315] shadow-lg'
              }`}
            >
              {saveSummary.hasActiveRun ? (
                <>
                  <RotateCcw className="w-4 h-4" />
                  New Game
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  Start Game
                </>
              )}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                setImportError(null);
                const res = await onImportSave(file);
                if (!res.ok) {
                  setImportError(res.error ?? 'Failed to import save file.');
                }
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[40px] short:min-h-[36px] px-3.5 sm:px-4 py-2 short:py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[#E2DDD5] font-semibold text-xs sm:text-sm flex items-center gap-2 transition active:scale-[0.98] whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Import Save
            </button>
          </div>

          {importError && (
            <p className="text-xs text-red-400 font-medium">{importError}</p>
          )}
        </div>

        {/* Compact 3-pillar briefing strip (fits in 19.5:9 portrait & landscape) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 short:grid-cols-3 gap-2 sm:gap-3.5 short:gap-2 max-w-3xl pt-0.5">
          <div className="bg-[#181B1E]/80 backdrop-blur-md border border-white/10 rounded-xl p-2.5 sm:p-3 short:p-2">
            <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-semibold mb-0.5 sm:mb-1">
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>Rescue 12 Locals</span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] leading-snug">
              Find stranded townsfolk and escort them west into your bunker hatch.
            </p>
          </div>

          <div className="bg-[#181B1E]/80 backdrop-blur-md border border-white/10 rounded-xl p-2.5 sm:p-3 short:p-2">
            <div className="flex items-center gap-1.5 text-amber-400 text-xs font-semibold mb-0.5 sm:mb-1">
              <HeartPulse className="w-3.5 h-3.5 shrink-0" />
              <span>Scavenge & Rebuild</span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] leading-snug">
              Keep supplies stocked in Ch.1, then dig stone, coal, and iron in Ch.2.
            </p>
          </div>

          <div className="bg-[#181B1E]/80 backdrop-blur-md border border-white/10 rounded-xl p-2.5 sm:p-3 short:p-2">
            <div className="flex items-center gap-1.5 text-sky-400 text-xs font-semibold mb-0.5 sm:mb-1">
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Touch & Keyboard</span>
              <span className="sm:hidden">Controls</span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] leading-snug hidden lg:block">
              Move: A/D or Arrows · Jump: Space · Strike/Dig: F · Med: H · Enter: E
            </p>
            <p className="text-[11px] text-[#9CA3AF] leading-snug lg:hidden">
              Slide left thumb to move; right thumb jumps, swings/digs, and interacts.
            </p>
          </div>
        </div>
      </div>

      {/* Subtle corner indicator for desktop */}
      <div className="hidden lg:flex items-center gap-1.5 fixed bottom-3 right-5 text-[11px] text-[#9CA3AF] pointer-events-none">
        <Compass className="w-3.5 h-3.5 text-amber-400" />
        <span>19.5:9 Mobile & Desktop Ready</span>
      </div>
    </div>
  );
}
