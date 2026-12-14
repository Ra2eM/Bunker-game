import {Building2, Coins, Droplets, Flame, Sparkles, Sun, Users, Utensils, Wrench, X} from 'lucide-react';
import {DesertBuilding, WorldState} from '../game/types';

interface DesertCivModalProps {
  world: WorldState;
  focusBuildingId?: string | null;
  onBuildOrUpgrade: (buildingId: string) => void;
  onRestDesertDay: () => void;
  onClose: () => void;
}

export function getDesertBuildingUpgradeCost(b: DesertBuilding) {
  const factor = b.built ? 0.65 + b.level * 0.45 : 1;
  return {
    scrap: Math.max(2, Math.round(b.scrapCost * factor)),
    fuel: Math.max(1, Math.round(b.fuelCost * factor)),
    caps: Math.max(10, Math.round(b.capsCost * factor)),
  };
}

export function DesertCivModal({
  world,
  focusBuildingId,
  onBuildOrUpgrade,
  onRestDesertDay,
  onClose,
}: DesertCivModalProps) {
  const buildings = world.desertBuildings ?? [];
  const totalScrap = world.bunkerSupplies.scrap + world.backpack.scrap;
  const totalFuel = world.bunkerSupplies.fuel + world.backpack.fuel;
  const builtCount = buildings.filter((b) => b.built).length;

  let dailyCaps = 0;
  let dailyFood = 0;
  let dailyWater = 0;
  let dailyScrap = 0;
  for (const b of buildings) {
    if (!b.built) continue;
    const mult = Math.max(1, b.level);
    dailyCaps += (b.dailyCaps ?? 0) * mult;
    dailyFood += (b.dailyFood ?? 0) * mult;
    dailyWater += (b.dailyWater ?? 0) * mult;
    dailyScrap += (b.dailyScrap ?? 0) * mult;
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-4xl max-h-[92dvh] bg-[#181B1E] border border-amber-500/35 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 bg-gradient-to-r from-[#2A1C10] via-[#1B1714] to-[#14171A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
              <Sun className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-mono-tabular text-amber-400">
                Chapter 2 · Day {world.day} · Sunstone Desert
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F3EFE6] leading-none">
                Desert Civilization Builder
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Desert Builder"
            className="min-w-[36px] min-h-[36px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Strip */}
        <div className="px-4 py-2.5 bg-[#111315] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1 text-amber-300 font-semibold">
              <Users className="w-3.5 h-3.5" /> Pop {world.desertPopulation ?? 5}
            </span>
            <span className="flex items-center gap-1 text-emerald-300 font-semibold">
              <Building2 className="w-3.5 h-3.5" /> Built {builtCount}/{buildings.length}
            </span>
            <span className="text-white/20">|</span>
            <span className="flex items-center gap-1 text-amber-300">
              <Coins className="w-3.5 h-3.5" /> {world.caps}c
            </span>
            <span className="flex items-center gap-1 text-slate-300">
              <Wrench className="w-3.5 h-3.5" /> {totalScrap} Scrap
            </span>
            <span className="flex items-center gap-1 text-yellow-300">
              <Flame className="w-3.5 h-3.5" /> {totalFuel} Fuel
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#D6CFC2]">
            <span className="text-amber-400 font-semibold">Daily Yield:</span>
            {dailyCaps > 0 && <span>+{dailyCaps}c</span>}
            {dailyFood > 0 && (
              <span className="flex items-center gap-0.5 text-amber-300">
                <Utensils className="w-3 h-3" />+{dailyFood}
              </span>
            )}
            {dailyWater > 0 && (
              <span className="flex items-center gap-0.5 text-teal-300">
                <Droplets className="w-3 h-3" />+{dailyWater}
              </span>
            )}
            {dailyScrap > 0 && <span className="text-slate-300">+{dailyScrap}S</span>}
          </div>
        </div>

        {/* Buildings List */}
        <div className="flex-1 overflow-y-auto custom-scroll p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {buildings.map((b) => {
            const cost = getDesertBuildingUpgradeCost(b);
            const maxed = b.built && b.level >= 10;
            const canAfford =
              !maxed &&
              totalScrap >= cost.scrap &&
              totalFuel >= cost.fuel &&
              world.caps >= cost.caps;
            const focused = focusBuildingId === b.id;

            return (
              <div
                key={b.id}
                className={`rounded-xl p-3 border flex flex-col justify-between gap-2.5 transition ${
                  focused
                    ? 'bg-amber-500/10 border-amber-400/70'
                    : b.built
                    ? 'bg-[#14171A] border-emerald-500/30'
                    : 'bg-[#111315] border-white/10'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#F3EFE6] truncate">
                      {b.name}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono-tabular font-bold shrink-0 ${
                        b.built
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {b.built ? `Built · Lv.${b.level}/10` : 'Unbuilt Plot'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9CA3AF] mt-1 leading-snug">
                    {b.desc}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px] font-mono-tabular text-sky-300">
                    <span>+{b.settlersAdded} Settlers</span>
                    {b.dailyCaps ? <span>+{b.dailyCaps * Math.max(1, b.level)}c/day</span> : null}
                    {b.dailyFood ? <span>+{b.dailyFood * Math.max(1, b.level)} Food/day</span> : null}
                    {b.dailyWater ? <span>+{b.dailyWater * Math.max(1, b.level)} Water/day</span> : null}
                    {b.dailyScrap ? <span>+{b.dailyScrap * Math.max(1, b.level)} Scrap/day</span> : null}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5">
                  <span className="text-[11px] font-mono-tabular text-[#D6CFC2]">
                    {maxed
                      ? 'Max Level Reached'
                      : `${cost.scrap}S · ${cost.fuel}F · ${cost.caps}c`}
                  </span>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuildOrUpgrade(b.id)}
                    className="min-h-[34px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315] font-bold text-xs flex items-center gap-1 transition whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {maxed ? 'Maxed' : b.built ? 'Upgrade' : 'Construct'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-white/10 bg-[#14171A] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[#9CA3AF]">
            Walk across the desert to collect salvage or advance days to harvest settlement yields.
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onRestDesertDay}
              disabled={(world.player.sleepCooldownTimer ?? 0) > 0}
              className="min-h-[38px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-[#111315] font-bold text-xs transition"
            >
              {(world.player.sleepCooldownTimer ?? 0) > 0
                ? `Cooldown (${Math.ceil(world.player.sleepCooldownTimer!)}s)`
                : `Advance to Day ${world.day + 1}`}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
