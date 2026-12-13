import {
  ArrowLeft,
  ArrowRight,
  Backpack,
  Coins,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Radiation,
  Shield,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {HudSnapshot} from '../game/types';

interface HudOverlayProps {
  hud: HudSnapshot;
  muted: boolean;
  isFullscreen: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onOpenBackpack: () => void;
  onTriggerInteraction: () => void;
  onPause: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function HudOverlay({
  hud,
  muted,
  isFullscreen,
  onToggleMute,
  onToggleFullscreen,
  onOpenBackpack,
  onTriggerInteraction,
  onPause,
}: HudOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 safe-hud-padding flex flex-col gap-1.5">
      {/* Compact single-row top bar */}
      <div className="flex items-center justify-between gap-2 bg-[#111315]/85 backdrop-blur-md border border-white/10 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs">
        {/* Left: Health, Radiation, Caps */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <div className="w-12 sm:w-20 h-2 bg-white/10 rounded-sm overflow-hidden">
              <div
                className="h-full bg-red-500 transition-all duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))}%`,
                }}
              />
            </div>
            <span className="font-mono-tabular font-semibold text-[#E2DDD5]">
              {hud.hp}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <Radiation
              className={`w-3.5 h-3.5 shrink-0 ${
                hud.radiation >= 60 ? 'text-lime-400' : 'text-amber-400'
              }`}
            />
            <span className="font-mono-tabular font-semibold text-lime-300">
              {hud.radiation}%
            </span>
          </div>

          <div className="hidden xs:flex sm:flex items-center gap-1 font-mono-tabular text-amber-300 font-semibold">
            <Coins className="w-3.5 h-3.5" />
            <span>{hud.caps}</span>
          </div>
        </div>

        {/* Center: Scene / Day / Storm Timer / Saved */}
        <div className="hidden md:flex items-center gap-2.5 text-xs text-[#9CA3AF] truncate">
          <span className="font-semibold text-[#E2DDD5] truncate">
            {hud.activeLocationTitle}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            Day {hud.day}{' '}
            {hud.stormActive ? (
              <span className="text-amber-400 font-semibold">· STORM</span>
            ) : (
              <span>· {formatClock(hud.dayTimeLeft)}</span>
            )}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-emerald-400 font-semibold">
            Saved {hud.rescuedCount}/{hud.totalSurvivors}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-sky-300">
            Bunkers {hud.builtBunkersCount}/{hud.totalBunkersCount}
          </span>
        </div>

        {/* Mobile compact center */}
        <div className="flex md:hidden items-center gap-1.5 text-[11px] font-mono-tabular text-[#D6CFC2] truncate">
          <span>D{hud.day}</span>
          <span aria-hidden="true">·</span>
          <span className={hud.stormActive ? 'text-amber-400 font-semibold' : ''}>
            {hud.stormActive ? 'STORM' : formatClock(hud.dayTimeLeft)}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-emerald-400 font-semibold">
            {hud.rescuedCount}/{hud.totalSurvivors}
          </span>
        </div>

        {/* Right: Backpack button, Contextual Interact, Mute, Fullscreen, Pause */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {hud.interaction && (
            <button
              type="button"
              onClick={onTriggerInteraction}
              className="pointer-events-auto min-h-[34px] px-2.5 py-1 rounded-lg bg-amber-500 text-[#111315] font-bold text-xs hover:bg-amber-400 active:scale-95 transition whitespace-nowrap"
            >
              {hud.interaction.label}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenBackpack}
            aria-label="View Backpack"
            className="pointer-events-auto min-h-[34px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-[#F3EFE6] font-mono-tabular text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap"
          >
            <Backpack className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              {hud.backpackCount}/{hud.backpackCap}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="pointer-events-auto min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/15 text-[#E2DDD5] transition"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
            className="hidden sm:flex pointer-events-auto min-w-[34px] min-h-[34px] items-center justify-center rounded-lg bg-white/5 hover:bg-white/15 text-[#E2DDD5] transition"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="pointer-events-auto min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/15 text-[#E2DDD5] transition"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Lightweight field compass (shown outdoors in Town) */}
      {hud.scene === 'TOWN' && (
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 bg-[#111315]/75 backdrop-blur-sm border border-white/10 rounded-lg px-2.5 py-1 text-[11px] font-mono-tabular text-[#D6CFC2]">
            {hud.followingCount > 0 ? (
              <span className="flex items-center gap-1 text-emerald-300">
                <Users className="w-3 h-3" />
                <Shield className="w-3 h-3" />
                Escorting {hud.followingCount}/{hud.maxEscort} · Nearest Bunker{' '}
                {hud.distanceToBunker}m
              </span>
            ) : hud.nearestSurvivorDist !== null ? (
              <span className="flex items-center gap-1 text-amber-300">
                {hud.nearestSurvivorDir < 0 ? (
                  <ArrowLeft className="w-3 h-3" />
                ) : (
                  <ArrowRight className="w-3 h-3" />
                )}
                Nearest survivor {hud.nearestSurvivorDist}m{' '}
                {hud.nearestSurvivorDir < 0 ? 'west' : 'east'}
              </span>
            ) : (
              <span className="flex items-center gap-1 text-emerald-300">
                <ArrowLeft className="w-3 h-3" />
                All survivors located · Return to any Bunker
              </span>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-2.5 bg-[#111315]/75 backdrop-blur-sm border border-white/10 rounded-lg px-2.5 py-1 text-[11px] font-mono-tabular text-[#D6CFC2]">
            <span className="text-amber-300">Food {hud.backpack.food}</span>
            <span className="text-teal-300">Water {hud.backpack.water}</span>
            <span className="text-red-300">Med {hud.backpack.medkit}</span>
            <span className="text-lime-300">Rad {hud.backpack.radAway}</span>
            <span className="text-yellow-300">Fuel {hud.backpack.fuel}</span>
            <span className="text-slate-300">Scrap {hud.backpack.scrap}</span>
          </div>
        </div>
      )}

      {hud.lastMessage && (
        <div className="self-center max-w-xl bg-[#181B1E]/92 border border-amber-500/35 rounded-lg px-3.5 py-1.5 text-xs text-[#F3EFE6] text-center shadow-lg">
          {hud.lastMessage}
        </div>
      )}
    </div>
  );
}
