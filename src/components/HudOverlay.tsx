import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Backpack,
  BatteryCharging,
  Coins,
  Crosshair,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Radiation,
  Shield,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {OUTFITS, RARITY_META, WEAPONS} from '../game/items';
import {HudSnapshot} from '../game/types';

interface HudOverlayProps {
  hud: HudSnapshot;
  muted: boolean;
  isFullscreen: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onOpenBackpack: () => void;
  onCycleWeapon: () => void;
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
  onCycleWeapon,
  onTriggerInteraction,
  onPause,
}: HudOverlayProps) {
  const weapon = WEAPONS[hud.equippedWeapon];
  const outfit = OUTFITS[hud.equippedOutfit];
  const weaponRarity = RARITY_META[weapon.rarity];

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const hungerPct = Math.max(0, Math.min(100, hud.hunger));
  const stamPct = Math.max(0, Math.min(100, hud.stamina));
  const suitWarning = hud.scene === 'TOWN' && !hud.suitProtected;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 safe-hud-padding flex flex-col gap-1.5">
      {/* Main Top HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#111315]/88 backdrop-blur-md border border-white/10 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs shadow-lg">
        {/* Left: 3 Core Survival Bars (Health, Hunger, Stamina) + Suit/Rad */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {/* Health Bar */}
          <div className="flex items-center gap-1.5" title="Health">
            <Heart className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <div className="flex flex-col">
              <div className="flex items-center justify-between gap-1 text-[10px] leading-none text-[#D6CFC2] font-mono-tabular mb-0.5">
                <span className="hidden sm:inline">Health</span>
                <span className="sm:hidden">HP</span>
                <span className="font-semibold text-[#F3EFE6]">{hud.hp}</span>
              </div>
              <div className="w-14 sm:w-20 h-1.5 bg-white/10 rounded-sm overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    hpPct <= 30 ? 'bg-red-500' : 'bg-emerald-400'
                  }`}
                  style={{width: `${hpPct}%`}}
                />
              </div>
            </div>
          </div>

          {/* Hunger Bar */}
          <div className="flex items-center gap-1.5" title="Hunger">
            <Utensils className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <div className="flex flex-col">
              <div className="flex items-center justify-between gap-1 text-[10px] leading-none text-[#D6CFC2] font-mono-tabular mb-0.5">
                <span className="hidden sm:inline">Hunger</span>
                <span className="sm:hidden">Food</span>
                <span
                  className={`font-semibold ${
                    hungerPct <= 20 ? 'text-red-400' : 'text-amber-300'
                  }`}
                >
                  {hud.hunger}%
                </span>
              </div>
              <div className="w-12 sm:w-18 h-1.5 bg-white/10 rounded-sm overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    hungerPct <= 20 ? 'bg-red-500' : 'bg-amber-500'
                  }`}
                  style={{width: `${hungerPct}%`}}
                />
              </div>
            </div>
          </div>

          {/* Stamina Bar */}
          <div className="flex items-center gap-1.5" title="Stamina">
            <Zap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <div className="flex flex-col">
              <div className="flex items-center justify-between gap-1 text-[10px] leading-none text-[#D6CFC2] font-mono-tabular mb-0.5">
                <span className="hidden sm:inline">Stamina</span>
                <span className="sm:hidden">Stam</span>
                <span className="font-semibold text-sky-300">{hud.stamina}%</span>
              </div>
              <div className="w-12 sm:w-16 h-1.5 bg-white/10 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-100"
                  style={{width: `${stamPct}%`}}
                />
              </div>
            </div>
          </div>

          {/* Radiation & Suit Charge */}
          <div className="flex items-center gap-2 pl-1 border-l border-white/10 font-mono-tabular">
            <div className="flex items-center gap-1" title="Radiation Level">
              <Radiation
                className={`w-3.5 h-3.5 shrink-0 ${
                  hud.radiation >= 60 ? 'text-red-400' : 'text-lime-400'
                }`}
              />
              <span
                className={`text-[11px] font-semibold ${
                  hud.radiation >= 60 ? 'text-red-300' : 'text-lime-300'
                }`}
              >
                {hud.radiation}%
              </span>
            </div>

            <div
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[11px] font-semibold ${
                suitWarning
                  ? 'bg-red-600/30 border-red-400/60 text-red-200'
                  : hud.suitCharge <= 20 && outfit.usesCharge
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-sky-500/15 border-sky-400/30 text-sky-200'
              }`}
              title={`${outfit.name} Suit Charge`}
            >
              <BatteryCharging className="w-3.5 h-3.5 shrink-0" />
              <span>
                {!outfit.usesCharge
                  ? 'NO SUIT'
                  : suitWarning
                  ? '0% DRAIN'
                  : `${hud.suitCharge}%`}
              </span>
            </div>
          </div>
        </div>

        {/* Center: Location, Day, Survivors & Bunkers */}
        <div className="hidden lg:flex items-center gap-2 text-xs text-[#9CA3AF] truncate">
          <span className="font-semibold text-[#E2DDD5] truncate max-w-[170px]">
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

        {/* Right: Weapon Switcher, Caps, Backpack, Controls */}
        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          <button
            type="button"
            onClick={onCycleWeapon}
            title="Switch Weapon (Q)"
            className="pointer-events-auto min-h-[34px] px-2 py-1 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-mono-tabular flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap"
            style={{borderColor: `${weaponRarity.border}66`}}
          >
            <Crosshair className="w-3.5 h-3.5 shrink-0" style={{color: weaponRarity.color}} />
            <span className="hidden sm:inline font-semibold text-[#F3EFE6]">
              {weapon.name}
            </span>
            <span className="sm:hidden font-semibold text-[#F3EFE6]">
              {weapon.kind === 'RANGED' ? `${hud.ammo}` : weapon.name.split(' ')[0]}
            </span>
            {weapon.kind === 'RANGED' && (
              <span className="hidden sm:inline text-amber-300 font-bold">
                · {hud.ammo}
              </span>
            )}
          </button>

          <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 font-mono-tabular text-amber-300 font-semibold">
            <Coins className="w-3.5 h-3.5" />
            <span>{hud.caps}</span>
          </div>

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

      {/* Second strip: Field Compass / Danger Alerts / Crisis Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        {hud.scene === 'TOWN' ? (
          <div className="flex items-center gap-2 bg-[#111315]/78 backdrop-blur-sm border border-white/10 rounded-lg px-2.5 py-1 text-[11px] font-mono-tabular text-[#D6CFC2]">
            {hud.followingCount > 0 ? (
              <span className="flex items-center gap-1 text-emerald-300">
                <Users className="w-3 h-3" />
                <Shield className="w-3 h-3" />
                Escorting {hud.followingCount}/{hud.maxEscort} · Bunker {hud.distanceToBunker}m
              </span>
            ) : hud.nearestSurvivorDist !== null ? (
              <span className="flex items-center gap-1 text-amber-300">
                {hud.nearestSurvivorDir < 0 ? (
                  <ArrowLeft className="w-3 h-3" />
                ) : (
                  <ArrowRight className="w-3 h-3" />
                )}
                Survivor {hud.nearestSurvivorDist}m{' '}
                {hud.nearestSurvivorDir < 0 ? 'west' : 'east'} · {hud.districtName}
              </span>
            ) : (
              <span className="flex items-center gap-1 text-emerald-300">
                <ArrowLeft className="w-3 h-3" />
                All survivors found · Return to Bunker
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-[#111315]/78 backdrop-blur-sm border border-white/10 rounded-lg px-2.5 py-1 text-[11px] font-mono-tabular text-[#D6CFC2]">
            <span>{hud.activeLocationTitle}</span>
            <span>·</span>
            <span className="text-emerald-400">
              Saved {hud.rescuedCount}/{hud.totalSurvivors}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          {suitWarning && (
            <div className="flex items-center gap-1.5 bg-red-600/85 border border-red-300/60 rounded-lg px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                {!outfit.usesCharge
                  ? 'NO RAD SUIT! Equip Hazmat Suit or return to Bunker!'
                  : 'SUIT CHARGE EMPTY! Return to Bunker Suit Dock!'}
              </span>
            </div>
          )}

          {hud.crisis && (
            <div className="flex items-center gap-1.5 bg-red-900/90 border border-red-400/60 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-red-100 shadow-lg">
              <AlertTriangle className="w-3.5 h-3.5 text-red-300 shrink-0" />
              <span>
                CRITICAL: {hud.crisis.title} (Repair in Generator Room)
              </span>
            </div>
          )}
        </div>
      </div>

      {hud.lastMessage && (
        <div className="self-center max-w-xl bg-[#181B1E]/92 border border-amber-500/35 rounded-lg px-3.5 py-1.5 text-xs text-[#F3EFE6] text-center shadow-lg">
          {hud.lastMessage}
        </div>
      )}
    </div>
  );
}
