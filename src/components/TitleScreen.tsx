import {useRef, useState} from 'react';
import {User} from 'firebase/auth';
import {
  Cloud,
  Compass,
  FileText,
  HeartPulse,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Smartphone,
  Upload,
} from 'lucide-react';
import {SaveSummary} from '../game/storage';
import {GAME_VERSION} from '../game/version';

interface TitleScreenProps {
  saveSummary: SaveSummary;
  user: User | null;
  isFullscreen: boolean;
  unlockedChapter2: boolean;
  onToggleFullscreen: () => void;
  onOpenCloudSaves: () => void;
  onNewGame: () => void;
  onContinue: () => void;
  onSwitchChapter: (chapter: 1 | 2) => void;
  onImportSave: (file: File) => Promise<{ok: boolean; error?: string}>;
}

const HERO_ART = '/src/assets/images/title_bunker_backdrop_1797172128540.jpg';

export function TitleScreen({
  saveSummary,
  user,
  isFullscreen,
  unlockedChapter2,
  onToggleFullscreen,
  onOpenCloudSaves,
  onNewGame,
  onContinue,
  onSwitchChapter,
  onImportSave,
}: TitleScreenProps) {
  const [imgError, setImgError] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [chapterModal, setChapterModal] = useState(false);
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
      <div className="fixed inset-0 bg-gradient-to-r from-[#111315]/95 via-[#111315]/80 to-[#111315]/50 pointer-events-none" />

      {/* Top Bar: Build Badge & Controls */}
      <div className="relative z-20 px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#181B1E]/60 backdrop-blur-md">
        <button
          type="button"
          onClick={() => setShowNotes(true)}
          className="text-left group cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-bold text-[#F3EFE6] group-hover:text-amber-400 transition">
              ASHFALL BUNKER
            </span>
            <span className="text-[10px] font-mono-tabular px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/35 text-amber-300">
              {GAME_VERSION.updateName} · {GAME_VERSION.version} ({GAME_VERSION.buildNumber})
            </span>
          </div>
          <p className="text-[10px] text-[#9CA3AF] group-hover:text-[#E2DDD5] transition mt-0.5">
            Released: {GAME_VERSION.buildDate} · Click for Release Notes
          </p>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="min-h-[36px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-[#E2DDD5] flex items-center gap-1.5 transition"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>

          <button
            type="button"
            onClick={onOpenCloudSaves}
            className="min-h-[36px] px-3 rounded-xl bg-[#181B1E]/90 hover:bg-[#22262A] border border-sky-400/35 text-xs font-semibold text-sky-200 flex items-center gap-1.5 transition"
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
            <span className="max-w-[110px] truncate">
              {user ? user.displayName || 'Cloud' : 'Cloud Saves'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="min-h-[36px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-[#E2DDD5] flex items-center gap-1.5 transition"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main menu content */}
      <div className="relative z-10 my-auto w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 flex flex-col justify-center gap-5">
        <div className="max-w-xl space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-amber-400">
            <span>Shelter 04 & Desert Oasis</span>
            <span>·</span>
            <span>Living World Survival & Settlement</span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-[#F3EFE6]">
            Ashfall Bunker
          </h1>

          <p className="text-sm sm:text-base text-[#D6CFC2] leading-relaxed max-w-lg">
            Scavenge ruined districts, rescue 12 survivors, enjoy recreation in Shelter 04, and build a thriving desert civilization in Chapter 2.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {saveSummary.hasActiveRun && (
              <button
                type="button"
                onClick={onContinue}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-sm flex items-center gap-2 shadow-lg transition active:scale-[0.98]"
              >
                <Play className="w-4 h-4 fill-current" />
                Continue Expedition
              </button>
            )}

            <button
              type="button"
              onClick={onNewGame}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[#F3EFE6] font-bold text-sm flex items-center gap-2 transition active:scale-[0.98]"
            >
              <RotateCcw className="w-4 h-4" />
              New Game (Ch.1)
            </button>

            <button
              type="button"
              onClick={() => setChapterModal(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-sm flex items-center gap-2 transition active:scale-[0.98]"
            >
              <Compass className="w-4 h-4" />
              Chapter Select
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
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[#E2DDD5] font-semibold text-sm flex items-center gap-2 transition"
            >
              <Upload className="w-4 h-4" />
              Import Save
            </button>
          </div>

          {importError && <p className="text-xs text-red-400 font-medium">{importError}</p>}
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl pt-2">
          <div className="bg-[#181B1E]/80 backdrop-blur-md border border-white/10 rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-semibold mb-1">
              <Shield className="w-4 h-4 shrink-0" />
              <span>Living Shelter 04</span>
            </div>
            <p className="text-xs text-[#9CA3AF] leading-snug">
              Relax in the recreation room, play arcade machines, read books, and check survivor schedules.
            </p>
          </div>

          <div className="bg-[#181B1E]/80 backdrop-blur-md border border-white/10 rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-amber-400 text-xs font-semibold mb-1">
              <HeartPulse className="w-4 h-4 shrink-0" />
              <span>Chapter 2 Oasis</span>
            </div>
            <p className="text-xs text-[#9CA3AF] leading-snug">
              Go fishing, plant desert gardens, build fountains, and trade at the oasis marketplace.
            </p>
          </div>

          <div className="bg-[#181B1E]/80 backdrop-blur-md border border-white/10 rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-sky-400 text-xs font-semibold mb-1">
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>Unified Inventory & UI</span>
            </div>
            <p className="text-xs text-[#9CA3AF] leading-snug">
              Centralized resource management automatically links crafting, building, and storage containers.
            </p>
          </div>
        </div>
      </div>

      {/* Release Notes Modal */}
      {showNotes && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#181B1E] border border-white/15 rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#F3EFE6] flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400" />
                Release Notes & Build Info
              </h2>
              <button
                type="button"
                onClick={() => setShowNotes(false)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/15 text-sm font-bold text-[#E2DDD5]"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2 text-xs font-mono-tabular text-[#9CA3AF] bg-[#111315] p-3 rounded-xl border border-white/10">
              <p>Update Name: <span className="text-amber-300">{GAME_VERSION.updateName}</span></p>
              <p>Version: <span className="text-sky-300">{GAME_VERSION.version}</span></p>
              <p>Build ID: <span className="text-emerald-300">{GAME_VERSION.buildNumber}</span></p>
              <p>Release Date: <span className="text-[#E2DDD5]">{GAME_VERSION.buildDate}</span></p>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#F3EFE6]">What's New in this Build:</p>
              <ul className="list-disc list-inside text-xs text-[#9CA3AF] space-y-1">
                {GAME_VERSION.releaseNotes.map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => setShowNotes(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#181B1E] border border-white/15 rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#F3EFE6] flex items-center gap-2">
                <Settings className="w-5 h-5 text-amber-400" />
                Game Settings & Build Verification
              </h2>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/15 text-sm font-bold text-[#E2DDD5]"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs text-[#9CA3AF]">
              <div className="bg-[#111315] p-3 rounded-xl border border-white/10 space-y-1 font-mono-tabular">
                <p className="text-amber-300 font-bold">Developer Build Verification</p>
                <p>Environment: Production Web</p>
                <p>Active Build: {GAME_VERSION.buildNumber} ({GAME_VERSION.version})</p>
                <p>Persistence: Independent Chapter 1 & Chapter 2 localStorage</p>
              </div>
              <p className="text-xs text-[#E2DDD5]">
                Audio, touch controls, and display scaling adapt automatically to your desktop or mobile device.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs"
            >
              Save & Close
            </button>
          </div>
        </div>
      )}

      {/* Chapter Selection Modal */}
      {chapterModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#181B1E] border border-white/15 rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#F3EFE6] flex items-center gap-2">
                <Compass className="w-5 h-5 text-emerald-400" />
                Select Game Chapter
              </h2>
              <button
                type="button"
                onClick={() => setChapterModal(false)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/15 text-sm font-bold text-[#E2DDD5]"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setChapterModal(false);
                  onSwitchChapter(1);
                }}
                className="w-full p-3.5 rounded-xl bg-[#111315] hover:bg-white/5 border border-white/15 text-left transition space-y-1"
              >
                <p className="font-display font-bold text-base text-[#F3EFE6]">
                  Chapter 1: Ashfall Bunker
                </p>
                <p className="text-xs text-[#9CA3AF]">
                  Survival wasteland, Shelter 04 recreation room, 12 survivors, and radioactive highway exploration.
                </p>
              </button>

              <button
                type="button"
                disabled={!saveSummary.hasCh2Save && !unlockedChapter2}
                onClick={() => {
                  setChapterModal(false);
                  onSwitchChapter(2);
                }}
                className="w-full p-3.5 rounded-xl bg-[#111315] hover:bg-white/5 disabled:opacity-40 border border-white/15 text-left transition space-y-1"
              >
                <p className="font-display font-bold text-base text-amber-300">
                  Chapter 2: Sunstone Desert Civilization
                </p>
                <p className="text-xs text-[#9CA3AF]">
                  {saveSummary.hasCh2Save || unlockedChapter2
                    ? 'Peaceful oasis city building, fishing, gardening, and marketplace.'
                    : 'Locked — Complete Chapter 1 or trigger finish sequence to unlock.'}
                </p>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setChapterModal(false)}
              className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
