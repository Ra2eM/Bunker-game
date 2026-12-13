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
    <div className="relative w-full h-full overflow-hidden bg-[#111315] flex items-center safe-hud-padding">
      {/* Backdrop illustration */}
      {!imgError ? (
        <img
          src={HERO_ART}
          alt="Ruined town and fortified underground bunker at dusk"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#1B1815] via-[#111315] to-[#261D14]" />
      )}

      {/* Measured contrast scrim */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#111315]/95 via-[#111315]/75 to-[#111315]/40" />

      {/* Top-right Account + Fullscreen bar */}
      <div className="absolute top-3 right-3 sm:top-5 sm:right-5 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenCloudSaves}
          className="min-h-[40px] px-3 py-2 rounded-xl bg-[#181B1E]/90 hover:bg-[#22262A] border border-sky-400/35 text-xs font-semibold text-sky-200 flex items-center gap-2 backdrop-blur-md transition"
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
          <span className="max-w-[130px] truncate">
            {user ? user.displayName || 'Cloud Saves' : 'Google Cloud Saves'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
          className="min-h-[40px] px-3 py-2 rounded-xl bg-[#181B1E]/85 hover:bg-[#22262A] border border-white/15 text-xs font-semibold text-[#E2DDD5] flex items-center gap-1.5 backdrop-blur-md transition"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-4 h-4" />
              <span className="hidden sm:inline">Exit Full Screen</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4" />
              <span className="hidden sm:inline">Full Screen</span>
            </>
          )}
        </button>
      </div>

      {/* Main layout — adapts cleanly to iPhone landscape & 1440px desktop */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 py-4 flex flex-col justify-center gap-4 sm:gap-6">
        <div className="max-w-xl space-y-2.5 sm:space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono-tabular text-amber-400">
            <span>Shelter 04</span>
            <span aria-hidden="true">·</span>
            <span>Post-Blast Survival Platformer</span>
            {saveSummary.bestRescued > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400">
                  Best: {saveSummary.bestRescued}/10 Saved
                </span>
              </>
            )}
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-[#F3EFE6] leading-[0.95]">
            Ashfall Bunker
          </h1>

          <p className="text-xs sm:text-base text-[#D6CFC2] leading-relaxed max-w-lg">
            A nuclear blast left our town in ruins. Venture east across collapsed rooftops and radiation zones to rescue stranded survivors, scavenge food, water, and medical supplies, and bring everyone back to Shelter 04 before the fallout storm hits.
          </p>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {saveSummary.hasActiveRun && (
              <button
                type="button"
                onClick={onContinue}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-sm flex items-center gap-2 shadow-lg transition active:scale-[0.98] whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Continue Expedition
              </button>
            )}

            <button
              type="button"
              onClick={onNewGame}
              className={`min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition active:scale-[0.98] whitespace-nowrap ${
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
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[#E2DDD5] font-semibold text-sm flex items-center gap-2 transition active:scale-[0.98] whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Import Save
            </button>
          </div>

          {importError && (
            <p className="text-xs text-red-400 font-medium">{importError}</p>
          )}
        </div>

        {/* Compact 3-pillar briefing strip (fits in iPhone landscape without scrolling) */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4 max-w-3xl pt-1">
          <div className="bg-[#181B1E]/80 backdrop-blur-md border border-white/10 rounded-xl p-2.5 sm:p-3.5">
            <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-semibold mb-1">
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>Rescue 10 Locals</span>
            </div>
            <p className="text-[11px] sm:text-xs text-[#9CA3AF] leading-snug">
              Find stranded townsfolk and escort them west into your bunker hatch.
            </p>
          </div>

          <div className="bg-[#181B1E]/80 backdrop-blur-md border border-white/10 rounded-xl p-2.5 sm:p-3.5">
            <div className="flex items-center gap-1.5 text-amber-400 text-xs font-semibold mb-1">
              <HeartPulse className="w-3.5 h-3.5 shrink-0" />
              <span>Scavenge Needs</span>
            </div>
            <p className="text-[11px] sm:text-xs text-[#9CA3AF] leading-snug">
              Gather Food, Water, Medkits, Rad-Away, and Fuel to keep everyone alive.
            </p>
          </div>

          <div className="bg-[#181B1E]/80 backdrop-blur-md border border-white/10 rounded-xl p-2.5 sm:p-3.5">
            <div className="flex items-center gap-1.5 text-sky-400 text-xs font-semibold mb-1">
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Touch & Keyboard</span>
              <span className="sm:hidden">Controls</span>
            </div>
            <p className="text-[11px] sm:text-xs text-[#9CA3AF] leading-snug hidden sm:block">
              Move: A/D or Arrows · Jump: Space · Strike: F · Med: H · Bunker: E
            </p>
            <p className="text-[11px] text-[#9CA3AF] leading-snug sm:hidden">
              Slide left thumb to run. Right thumb jumps, swings, and enters bunker.
            </p>
          </div>
        </div>
      </div>

      {/* Subtle corner indicator for iPhone landscape */}
      <div className="hidden sm:flex items-center gap-1.5 absolute bottom-3 right-5 text-[11px] text-[#9CA3AF]">
        <Compass className="w-3.5 h-3.5 text-amber-400" />
        <span>Playable in iPhone Landscape & Desktop</span>
      </div>
    </div>
  );
}
