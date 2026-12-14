import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Backpack,
  BatteryCharging,
  BookOpen,
  Building2,
  Car,
  Coins,
  Crosshair,
  Flame,
  Hammer,
  Heart,
  Maximize2,
  Minimize2,
  Moon,
  Mountain,
  Pause,
  Pickaxe,
  PlugZap,
  Radiation,
  Shield,
  Sun,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import {OUTFITS, RARITY_META, WEAPONS} from '../game/items';
import {HudSnapshot} from '../game/types';

interface HudOverlayProps {
  hud: HudSnapshot;
  muted: boolean;
  isFullscreen: boolean;
  showTouchControls: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onOpenBackpack: () => void;
  onOpenStory: () => void;
  onOpenDesertCiv?: () => void;
  onCycleWeapon: () => void;
  onTogglePowerBank: () => void;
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
  showTouchControls,
  onToggleMute,
  onToggleFullscreen,
  onOpenBackpack,
  onOpenStory,
  onOpenDesertCiv,
  onCycleWeapon,
  onTogglePowerBank,
  onTriggerInteraction,
  onPause,
}: HudOverlayProps) {
  const weapon = WEAPONS[hud.equippedWeapon];
  const outfit = OUTFITS[hud.equippedOutfit];
  const weaponRarity = RARITY_META[weapon.rarity];

  const isCh2 = hud.chapter === 2;
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const hungerPct = Math.max(0, Math.min(100, hud.hunger));
  const stamPct = Math.max(0, Math.min(100, hud.stamina));
  const suitWarning = !isCh2 && hud.scene === 'TOWN' && !hud.suitProtected;

  return (
    <>
      {/* TOP HUD: Balanced 2-row corners so left and right clusters never collide */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 safe-hud-padding flex flex-col gap-1 short:gap-0.5">
        <div className="flex items-start justify-between gap-1.5 sm:gap-2">
          {/* Top-Left: 3 Separate Survival Bars (Row 1) + Rad/Suit/Bank Row (Row 2) */}
          <div className="flex flex-col gap-1 short:gap-0.5 min-w-0 shrink">
            <div className="flex items-center gap-1 sm:gap-1.5">
              {/* Separate Health Bar */}
              <div
                className="bg-[#111315]/88 backdrop-blur-md border border-red-400/25 rounded-xl px-1.5 sm:px-2.5 py-1 short:py-0.5 shadow-lg"
                title="Health"
              >
                <div className="flex items-center justify-between gap-1 sm:gap-2 text-[9px] sm:text-[10px] leading-none font-mono-tabular mb-0.5 sm:mb-1 whitespace-nowrap">
                  <span className="flex items-center gap-0.5 sm:gap-1 font-semibold text-red-300">
                    <Heart className="w-2.5 h-2.5 text-red-400 shrink-0" />
                    <span className="hidden lg:inline">Health</span>
                    <span className="lg:hidden">HP</span>
                  </span>
                  <span className="font-bold text-[#F3EFE6]">
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      hpPct <= 30 ? 'bg-red-500' : 'bg-emerald-400'
                    }`}
                    style={{width: `${hpPct}%`}}
                  />
                </div>
              </div>

              {/* Separate Hunger Bar */}
              <div
                className="bg-[#111315]/88 backdrop-blur-md border border-amber-400/25 rounded-xl px-1.5 sm:px-2.5 py-1 short:py-0.5 shadow-lg"
                title="Hunger"
              >
                <div className="flex items-center justify-between gap-1 sm:gap-2 text-[9px] sm:text-[10px] leading-none font-mono-tabular mb-0.5 sm:mb-1 whitespace-nowrap">
                  <span className="flex items-center gap-0.5 sm:gap-1 font-semibold text-amber-300">
                    <Utensils className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                    <span className="hidden lg:inline">Hunger</span>
                    <span className="lg:hidden">Food</span>
                  </span>
                  <span
                    className={`font-bold ${
                      hungerPct <= 20 ? 'text-red-400' : 'text-[#F3EFE6]'
                    }`}
                  >
                    {hud.hunger}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      hungerPct <= 20 ? 'bg-red-500' : 'bg-amber-500'
                    }`}
                    style={{width: `${hungerPct}%`}}
                  />
                </div>
              </div>

              {/* Separate Stamina Bar */}
              <div
                className={`bg-[#111315]/88 backdrop-blur-md border rounded-xl px-1.5 sm:px-2.5 py-1 short:py-0.5 shadow-lg ${
                  hud.isExhausted ? 'border-orange-400/65' : 'border-sky-400/25'
                }`}
                title={
                  hud.isExhausted
                    ? 'Low Stamina: cannot run and walking is slower'
                    : 'Stamina'
                }
              >
                <div className="flex items-center justify-between gap-1 sm:gap-2 text-[9px] sm:text-[10px] leading-none font-mono-tabular mb-0.5 sm:mb-1 whitespace-nowrap">
                  <span
                    className={`flex items-center gap-0.5 sm:gap-1 font-semibold ${
                      hud.isExhausted ? 'text-orange-300' : 'text-sky-300'
                    }`}
                  >
                    <Zap className="w-2.5 h-2.5 shrink-0" />
                    <span className="hidden lg:inline">
                      {hud.isExhausted ? 'Low Stam' : 'Stamina'}
                    </span>
                    <span className="lg:hidden">
                      {hud.isExhausted ? 'Low' : 'Stam'}
                    </span>
                  </span>
                  <span className="font-bold text-[#F3EFE6]">{hud.stamina}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-100 ${
                      hud.isExhausted ? 'bg-orange-400' : 'bg-sky-400'
                    }`}
                    style={{width: `${stamPct}%`}}
                  />
                </div>
              </div>
            </div>

            {/* Row 2: Desert Materials (Ch.2) OR Rad/Suit/Bank (Ch.1) */}
            {isCh2 ? (
              <div className="flex items-center gap-1 sm:gap-1.5 whitespace-nowrap">
                <div className="flex items-center gap-1.5 sm:gap-2 bg-[#111315]/85 backdrop-blur-sm border border-amber-500/25 rounded-lg px-1.5 sm:px-2 py-0.5 min-h-[26px] short:min-h-[24px] text-[10px] sm:text-[11px] font-mono-tabular">
                  <span className="flex items-center gap-0.5 sm:gap-1 text-amber-300 font-semibold" title="Stone (Satchel + Tent)">
                    <Mountain className="w-3 h-3 shrink-0" />
                    {hud.desertResources.stone + hud.tentStorage.stone}
                  </span>
                  <span className="flex items-center gap-0.5 sm:gap-1 text-slate-300 font-semibold" title="Coal (Satchel + Tent)">
                    <Flame className="w-3 h-3 text-orange-400 shrink-0" />
                    {hud.desertResources.coal + hud.tentStorage.coal}
                  </span>
                  <span className="flex items-center gap-0.5 sm:gap-1 text-orange-300 font-semibold" title="Iron Ore (Satchel + Tent)">
                    <Hammer className="w-3 h-3 shrink-0" />
                    {hud.desertResources.iron + hud.tentStorage.iron}
                  </span>
                  <span className="flex items-center gap-0.5 sm:gap-1 text-sky-300 font-semibold" title="Forged Toolkits">
                    <Wrench className="w-3 h-3 shrink-0" />
                    {hud.desertResources.forgedTools + hud.tentStorage.forgedTools}
                  </span>
                </div>

                <div
                  title={`Equipped Tool: ${hud.desertToolName}`}
                  className="hidden sm:flex items-center gap-1 bg-[#111315]/85 border border-orange-400/30 rounded-lg px-2 py-0.5 min-h-[26px] short:min-h-[24px] text-[10px] sm:text-[11px] font-mono-tabular text-orange-200 font-semibold"
                >
                  <Pickaxe className="w-3 h-3 text-orange-400 shrink-0" />
                  <span>T{hud.desertToolTier} Shovel</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1 sm:gap-1.5 whitespace-nowrap">
                <div className="flex items-center gap-1 sm:gap-1.5 bg-[#111315]/82 backdrop-blur-sm border border-white/10 rounded-lg px-1.5 sm:px-2 py-0.5 min-h-[26px] short:min-h-[24px] text-[10px] sm:text-[11px] font-mono-tabular">
                  <span
                    className={`flex items-center gap-0.5 sm:gap-1 font-semibold ${
                      hud.radiation >= 60 ? 'text-red-300' : 'text-lime-300'
                    }`}
                  >
                    <Radiation className="w-3 h-3 shrink-0" />
                    {hud.radiation}%
                  </span>
                  <span className="text-white/20">|</span>
                  <span
                    className={`flex items-center gap-0.5 sm:gap-1 font-semibold ${
                      suitWarning
                        ? 'text-red-300'
                        : hud.suitCharge <= 25 && outfit.usesCharge
                        ? 'text-amber-300'
                        : 'text-sky-300'
                    }`}
                  >
                    <BatteryCharging className="w-3 h-3 shrink-0" />
                    {!outfit.usesCharge
                      ? 'NO SUIT'
                      : suitWarning
                      ? '0%'
                      : `${hud.suitCharge}/${hud.suitMaxCharge}`}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onTogglePowerBank}
                  title="Stream Power Bank into Suit (R)"
                  className={`pointer-events-auto min-h-[26px] short:min-h-[24px] px-1.5 sm:px-2 py-0.5 rounded-lg border text-[10px] sm:text-[11px] font-bold font-mono-tabular flex items-center gap-1 active:scale-95 transition shadow ${
                    hud.activeCharging?.target === 'POWER_BANK_TRANSFER'
                      ? 'bg-sky-500/30 border-sky-300 text-sky-100'
                      : hud.powerBankCharge > 0
                      ? 'bg-[#111315]/85 border-sky-400/35 text-sky-300 hover:bg-sky-500/20'
                      : 'bg-[#111315]/75 border-white/10 text-[#9CA3AF]'
                  }`}
                >
                  <PlugZap className="w-3 h-3 shrink-0" />
                  <span>
                    {hud.powerBankCharge}/{hud.powerBankMax}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Center Compact Day/Saved Chip (Large screens only) */}
          <div className="hidden lg:flex items-center gap-2 bg-[#111315]/82 backdrop-blur-md border border-white/10 rounded-xl px-3 py-1.5 text-xs text-[#9CA3AF] shadow-lg shrink-0">
            <span className="font-mono-tabular font-bold text-amber-300">
              Ch.{hud.chapter}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular font-semibold text-[#E2DDD5]">
              Day {hud.day}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular flex items-center gap-1">
              {isCh2 ? (
                <>
                  {hud.isNight ? (
                    <Moon className="w-3.5 h-3.5 text-sky-300" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  <span className={hud.isNight ? 'text-sky-300 font-semibold' : 'text-amber-300 font-semibold'}>
                    {hud.dayPhaseLabel} {formatClock(hud.dayTimeLeft)}
                  </span>
                </>
              ) : hud.stormActive ? (
                <span className="text-amber-400 font-bold">STORM</span>
              ) : (
                formatClock(hud.dayTimeLeft)
              )}
            </span>
            <span aria-hidden="true">·</span>
            {isCh2 ? (
              <>
                <span className="font-mono-tabular text-emerald-400 font-semibold">
                  Pop {hud.desertPopulation}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-amber-300 font-semibold">
                  Civ {hud.civilizationScore}%
                </span>
              </>
            ) : (
              <>
                <span className="font-mono-tabular text-emerald-400 font-semibold">
                  Saved {hud.rescuedCount}/{hud.totalSurvivors}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-sky-300">
                  Bunkers {hud.builtBunkersCount}/{hud.totalBunkersCount}
                </span>
              </>
            )}
          </div>

          {/* Top-Right: Logs/Build + Bag + System */}
          <div className="flex flex-col items-end gap-1 short:gap-0.5 shrink-0">
            <div className="flex items-center gap-1 sm:gap-1.5">
              {isCh2 && onOpenDesertCiv && (
                <button
                  type="button"
                  onClick={onOpenDesertCiv}
                  title="Build Desert Town"
                  className="pointer-events-auto min-h-[30px] sm:min-h-[34px] short:min-h-[28px] px-2 sm:px-2.5 py-0.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-mono-tabular text-[10px] sm:text-xs font-bold flex items-center gap-1 active:scale-95 transition whitespace-nowrap shadow-lg"
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Town ({hud.desertBuiltCount}/{hud.desertTotalCount})</span>
                  <span className="sm:hidden">{hud.desertBuiltCount}/{hud.desertTotalCount}</span>
                </button>
              )}
              {!isCh2 && (
                <button
                  type="button"
                  onClick={onOpenStory}
                  aria-label="Open Story Archive"
                  title="Story Archive (L)"
                  className="pointer-events-auto min-h-[30px] sm:min-h-[34px] short:min-h-[28px] px-2 sm:px-2.5 py-0.5 rounded-xl bg-[#111315]/88 backdrop-blur-md hover:bg-[#1E2328] border border-white/15 text-[#F3EFE6] font-mono-tabular text-[10px] sm:text-xs font-semibold flex items-center gap-1 active:scale-95 transition whitespace-nowrap shadow-lg"
                >
                  <BookOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>
                    {hud.discoveredStoryCount}/{hud.totalStoryCount}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenBackpack}
                aria-label={isCh2 ? 'View Satchel' : 'View Backpack'}
                className="pointer-events-auto min-h-[30px] sm:min-h-[34px] short:min-h-[28px] px-2 sm:px-2.5 py-0.5 rounded-xl bg-[#111315]/88 backdrop-blur-md hover:bg-[#1E2328] border border-white/15 text-[#F3EFE6] font-mono-tabular text-[10px] sm:text-xs font-semibold flex items-center gap-1 active:scale-95 transition whitespace-nowrap shadow-lg"
              >
                <Backpack className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  {hud.backpackCount}/{hud.backpackCap}
                </span>
              </button>

              <div className="flex items-center gap-0.5 bg-[#111315]/88 backdrop-blur-md border border-white/10 rounded-xl p-0.5 shadow-lg">
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  className="pointer-events-auto min-w-[26px] min-h-[26px] sm:min-w-[28px] sm:min-h-[28px] flex items-center justify-center rounded-lg hover:bg-white/10 text-[#E2DDD5] transition"
                >
                  {muted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
                  className="hidden sm:flex pointer-events-auto min-w-[28px] min-h-[28px] items-center justify-center rounded-lg hover:bg-white/10 text-[#E2DDD5] transition"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onPause}
                  aria-label="Pause menu"
                  className="pointer-events-auto min-h-[26px] sm:min-h-[28px] px-1.5 sm:px-2 flex items-center justify-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#F3EFE6] text-[10px] sm:text-[11px] font-semibold transition"
                >
                  <Pause className="w-3 h-3" />
                  <span className="hidden md:inline">Pause</span>
                </button>
              </div>
            </div>

            {isCh2 ? (
              <div className="flex lg:hidden items-center gap-1 sm:gap-1.5 min-h-[26px] short:min-h-[24px] bg-[#111315]/85 border border-white/10 rounded-lg px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-mono-tabular text-[#D6CFC2] whitespace-nowrap">
                <span>D{hud.day}</span>
                <span>·</span>
                <span className={hud.isNight ? 'text-sky-300 font-bold' : 'text-amber-300 font-semibold'}>
                  {hud.dayPhaseLabel} {formatClock(hud.dayTimeLeft)}
                </span>
                <span>·</span>
                <span className="text-emerald-400 font-semibold">
                  Civ {hud.civilizationScore}%
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1 sm:gap-1.5">
                <button
                  type="button"
                  onClick={onCycleWeapon}
                  title="Switch Weapon (Q)"
                  className="pointer-events-auto min-h-[26px] short:min-h-[24px] px-1.5 sm:px-2 py-0.5 rounded-lg bg-[#111315]/88 backdrop-blur-md hover:bg-[#1E2328] border border-white/15 text-[10px] sm:text-[11px] font-mono-tabular flex items-center gap-1 active:scale-95 transition whitespace-nowrap shadow"
                  style={{borderColor: `${weaponRarity.border}66`}}
                >
                  <Crosshair
                    className="w-3 h-3 shrink-0"
                    style={{color: weaponRarity.color}}
                  />
                  <span className="font-semibold text-[#F3EFE6] max-w-[74px] sm:max-w-none truncate">
                    {weapon.name}
                  </span>
                  {weapon.kind === 'RANGED' && (
                    <span className="text-amber-300 font-bold">· {hud.ammo}</span>
                  )}
                </button>

                <div className="flex items-center gap-1 min-h-[26px] short:min-h-[24px] px-1.5 sm:px-2 py-0.5 rounded-lg bg-[#111315]/88 backdrop-blur-md border border-white/10 font-mono-tabular text-[10px] sm:text-[11px] text-amber-300 font-semibold shadow">
                  <Coins className="w-3 h-3 shrink-0" />
                  <span>{hud.caps}</span>
                </div>

                <div className="flex lg:hidden items-center gap-1 sm:gap-1.5 min-h-[26px] short:min-h-[24px] bg-[#111315]/82 border border-white/10 rounded-lg px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-mono-tabular text-[#D6CFC2] whitespace-nowrap">
                  <span>D{hud.day}</span>
                  <span>·</span>
                  <span className={hud.stormActive ? 'text-amber-400 font-bold' : ''}>
                    {hud.stormActive ? 'STORM' : formatClock(hud.dayTimeLeft)}
                  </span>
                  <span>·</span>
                  <span className="text-emerald-400 font-semibold">
                    {hud.rescuedCount}/{hud.totalSurvivors}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center Alerts, Active Charging & Field Toasts */}
        <div className="flex flex-col items-center gap-1 short:gap-0.5">
          {suitWarning && (
            <div className="max-w-[min(28rem,calc(100vw-24px))] flex items-center gap-1.5 bg-red-600/90 border border-red-300/60 rounded-xl px-2.5 sm:px-3 py-1 short:py-0.5 text-[10px] sm:text-[11px] font-bold text-white shadow-lg">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                {!outfit.usesCharge
                  ? 'NO RAD SUIT! Return to a Bunker to put on your Suit!'
                  : 'SUIT CHARGE EMPTY! Recharge with Power Bank (R), Station, or Bunker!'}
              </span>
            </div>
          )}

          {hud.crisis && (
            <div className="max-w-[min(28rem,calc(100vw-24px))] flex items-center gap-1.5 bg-red-900/90 border border-red-400/60 rounded-xl px-2.5 sm:px-3 py-1 short:py-0.5 text-[10px] sm:text-[11px] font-semibold text-red-100 shadow-lg">
              <AlertTriangle className="w-3.5 h-3.5 text-red-300 shrink-0" />
              <span>
                CRITICAL: {hud.crisis.title} (Enter Generator Core Door in Bunker)
              </span>
            </div>
          )}

          {hud.activeCharging && (
            <div className="w-56 sm:w-60 bg-[#111315]/94 border border-sky-400/50 rounded-xl px-3 py-1.5 short:py-1 shadow-lg">
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-sky-200 mb-1">
                <span className="font-semibold truncate">
                  {hud.activeCharging.label}
                </span>
                <span>{Math.round(hud.activeCharging.progress * 100)}%</span>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-100"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, hud.activeCharging.progress * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.lastMessage && (
            <div className="max-w-[min(28rem,calc(100vw-24px))] bg-[#181B1E]/92 border border-amber-500/35 rounded-xl px-2.5 sm:px-3 py-1 short:py-0.5 text-[10px] sm:text-[11px] text-[#F3EFE6] text-center shadow-lg">
              {hud.lastMessage}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM-CENTER ZONE: Clears touch buttons in narrow portrait and sits between D-pad & Jump in 19.5:9 landscape */}
      <div className="pointer-events-none fixed bottom-[118px] sm:bottom-2.5 short:bottom-2 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 max-w-[calc(100vw-24px)] sm:max-w-[min(440px,calc(100vw-310px))] short:max-w-[min(420px,calc(100vw-290px))]">
        {/* Desktop clickable interact prompt (Touch devices already get the large amber button on bottom-right) */}
        {!showTouchControls && hud.interaction && (
          <button
            type="button"
            onClick={onTriggerInteraction}
            className="pointer-events-auto min-h-[34px] px-3.5 py-1 rounded-xl bg-amber-500 text-[#111315] font-bold text-xs hover:bg-amber-400 active:scale-95 transition whitespace-nowrap shadow-lg"
          >
            {hud.interaction.label}
          </button>
        )}

        {/* Active Protection Gear & Riding Vehicle Status (Ch.1 only) */}
        {!isCh2 &&
          (hud.armorShield > 0 ||
            hud.radPillsTimer > 0 ||
            hud.filterMaskTimer > 0 ||
            hud.ridingVehicle) && (
          <div className="flex flex-wrap items-center justify-center gap-1">
            {(hud.armorShield > 0 ||
              hud.radPillsTimer > 0 ||
              hud.filterMaskTimer > 0) && (
              <div className="flex items-center gap-2 bg-[#111315]/88 border border-emerald-400/30 rounded-lg px-2 py-0.5 text-[10px] sm:text-[11px] font-mono-tabular text-emerald-300 shadow">
                {hud.armorShield > 0 && <span>Armor {hud.armorShield}</span>}
                {hud.radPillsTimer > 0 && <span>Pills {hud.radPillsTimer}s</span>}
                {hud.filterMaskTimer > 0 && (
                  <span>Mask {hud.filterMaskTimer}s</span>
                )}
              </div>
            )}

            {hud.ridingVehicle && (
              <div className="flex items-center gap-1.5 bg-sky-950/90 border border-sky-400/45 rounded-lg px-2 py-0.5 text-[10px] sm:text-[11px] font-mono-tabular text-sky-200 shadow">
                <Car className="w-3 h-3 text-sky-300 shrink-0" />
                <span>
                  {hud.ridingVehicle.name} · {hud.ridingVehicle.battery}%
                </span>
              </div>
            )}
          </div>
        )}

        {/* Compass / Location */}
        {hud.scene === 'TOWN' ? (
          <div className="flex items-center gap-1.5 bg-[#111315]/82 backdrop-blur-sm border border-white/10 rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-mono-tabular text-[#D6CFC2] shadow truncate max-w-full">
            {isCh2 ? (
              <span className="flex items-center gap-1 text-amber-300 truncate">
                {hud.isNight ? (
                  <Moon className="w-3 h-3 text-sky-300 shrink-0" />
                ) : (
                  <Sun className="w-3 h-3 shrink-0" />
                )}
                <span className="truncate">
                  {hud.districtName} · Pop {hud.desertPopulation} · Civ {hud.civilizationScore}%
                  {hud.visitingTravelerCount > 0
                    ? ` · ${hud.visitingTravelerCount} Visitor`
                    : ''}
                  {hud.activeConstructionCount > 0
                    ? ` · Building (${hud.activeConstructionCount})`
                    : ''}
                </span>
              </span>
            ) : hud.followingCount > 0 ? (
              <span className="flex items-center gap-1 text-emerald-300 truncate">
                <Users className="w-3 h-3 shrink-0" />
                <Shield className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  Escorting {hud.followingCount}/{hud.maxEscort} · Bunker{' '}
                  {hud.distanceToBunker}m
                </span>
              </span>
            ) : hud.nearestSurvivorDist !== null ? (
              <span className="flex items-center gap-1 text-amber-300 truncate">
                {hud.nearestSurvivorDir < 0 ? (
                  <ArrowLeft className="w-3 h-3 shrink-0" />
                ) : (
                  <ArrowRight className="w-3 h-3 shrink-0" />
                )}
                <span className="truncate">
                  Survivor {hud.nearestSurvivorDist}m{' '}
                  {hud.nearestSurvivorDir < 0 ? 'W' : 'E'} · {hud.districtName}
                </span>
              </span>
            ) : (
              <span className="flex items-center gap-1 text-emerald-300 truncate">
                <ArrowLeft className="w-3 h-3 shrink-0" />
                <span>All survivors rescued · {hud.districtName}</span>
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 bg-[#111315]/82 backdrop-blur-sm border border-white/10 rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-mono-tabular text-[#D6CFC2] shadow truncate max-w-full">
            <span className="truncate">{hud.activeLocationTitle}</span>
          </div>
        )}
      </div>
    </>
  );
}
