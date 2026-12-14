import {
  Building2,
  Clock,
  Droplets,
  Flame,
  Hammer,
  Mountain,
  Sparkles,
  Sun,
  Users,
  Utensils,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {DesertBuilding, WorldState} from '../game/types';
import {
  emptyDesertResources,
  getDesertCivilizationScore,
} from '../game/world';

interface DesertCivModalProps {
  world: WorldState;
  focusBuildingId?: string | null;
  onBuildOrUpgrade: (buildingId: string) => void;
  onRushConstruction?: (buildingId: string) => void;
  onRestDesertDay: () => void;
  onClose: () => void;
}

export function getDesertBuildingUpgradeCost(b: DesertBuilding) {
  const factor = b.built ? 0.75 + b.level * 0.45 : 1;
  const stone = Math.max(4, Math.round((b.stoneCost ?? b.scrapCost) * factor));
  const coal = Math.max(1, Math.round((b.coalCost ?? b.fuelCost) * factor));
  const iron = b.ironCost > 0 || b.built ? Math.round((b.ironCost || 2) * factor) : 0;
  const toolkits =
    (b.toolCost ?? 0) > 0 || (b.built && b.level >= 2)
      ? Math.max(1, Math.round((b.toolCost ?? 1) * (b.built ? 1 + b.level * 0.25 : 1)))
      : 0;
  const buildSeconds = Math.max(
    10,
    Math.round((b.buildTimeTotal ?? 18) * (b.built ? 0.8 + b.level * 0.15 : 1))
  );
  return {stone, coal, iron, toolkits, buildSeconds};
}

export function DesertCivModal({
  world,
  focusBuildingId,
  onBuildOrUpgrade,
  onRushConstruction,
  onRestDesertDay,
  onClose,
}: DesertCivModalProps) {
  const buildings = world.desertBuildings ?? [];
  const satchel = world.desertResources ?? emptyDesertResources();
  const chest = world.tentStorage ?? emptyDesertResources();
  const totalStone = satchel.stone + chest.stone;
  const totalCoal = satchel.coal + chest.coal;
  const totalIron = satchel.iron + chest.iron;
  const totalTools = satchel.forgedTools + chest.forgedTools;

  const builtCount = buildings.filter((b) => b.built).length;
  const civScore = getDesertCivilizationScore(world);
  const residentCount = (world.desertTravelers ?? []).filter(
    (t) => t.status === 'RESIDENT'
  ).length;

  let dailyStone = 0;
  let dailyCoal = 0;
  let dailyIron = 0;
  let dailyFood = 0;
  let dailyWater = 0;
  for (const b of buildings) {
    if (!b.built) continue;
    const mult = Math.max(1, b.level);
    dailyStone += (b.dailyStone ?? 0) * mult;
    dailyCoal += (b.dailyCoal ?? 0) * mult;
    dailyIron += (b.dailyIron ?? 0) * mult;
    dailyFood += (b.dailyFood ?? 0) * mult;
    dailyWater += (b.dailyWater ?? 0) * mult;
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-4xl max-h-[94dvh] bg-[#181B1E] border border-amber-500/35 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-3.5 sm:px-4 py-2 short:py-1.5 border-b border-white/10 bg-gradient-to-r from-[#2A1C10] via-[#1B1714] to-[#14171A] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
              <Sun className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono-tabular text-amber-400 truncate">
                Chapter 2 · Day {world.day} · Sunstone Town
              </p>
              <h2 className="font-display text-xl short:text-lg font-bold text-[#F3EFE6] leading-none truncate">
                Town Construction & Civilization
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Town Builder"
            className="min-w-[34px] min-h-[34px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Strip */}
        <div className="px-3.5 sm:px-4 py-1.5 short:py-1 bg-[#111315] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-mono-tabular shrink-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="flex items-center gap-1 text-amber-300 font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> Civ {civScore}%
            </span>
            <span className="flex items-center gap-1 text-emerald-300 font-semibold">
              <Users className="w-3.5 h-3.5" /> Residents {residentCount}
            </span>
            <span className="flex items-center gap-1 text-sky-300 font-semibold">
              <Building2 className="w-3.5 h-3.5" /> {builtCount}/{buildings.length}
            </span>
            <span className="text-white/20">|</span>
            <span className="flex items-center gap-1 text-amber-200">
              <Mountain className="w-3.5 h-3.5 text-amber-400" /> {totalStone}
            </span>
            <span className="flex items-center gap-1 text-slate-300">
              <Flame className="w-3.5 h-3.5 text-orange-400" /> {totalCoal}
            </span>
            <span className="flex items-center gap-1 text-orange-300">
              <Hammer className="w-3.5 h-3.5" /> {totalIron}
            </span>
            <span className="flex items-center gap-1 text-sky-300">
              <Wrench className="w-3.5 h-3.5" /> {totalTools}
            </span>
          </div>

          <div className="hidden sm:flex short:hidden lg:flex flex-wrap items-center gap-2 text-[11px] text-[#D6CFC2]">
            <span className="text-amber-400 font-semibold">Daily Yield:</span>
            {dailyStone > 0 && <span>+{dailyStone} St</span>}
            {dailyCoal > 0 && <span>+{dailyCoal} C</span>}
            {dailyIron > 0 && <span>+{dailyIron} Ir</span>}
            {dailyFood > 0 && (
              <span className="flex items-center gap-0.5 text-emerald-300">
                <Utensils className="w-3 h-3" />+{dailyFood}
              </span>
            )}
            {dailyWater > 0 && (
              <span className="flex items-center gap-0.5 text-cyan-300">
                <Droplets className="w-3 h-3" />+{dailyWater}
              </span>
            )}
          </div>
        </div>

        {/* Buildings Grid */}
        <div className="flex-1 overflow-y-auto custom-scroll p-2.5 sm:p-4 short:p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {buildings.map((b) => {
            const cost = getDesertBuildingUpgradeCost(b);
            const maxed = b.built && b.level >= 10;
            const constructing = Boolean(b.constructing);
            const totalBuild = Math.max(1, b.buildTimeTotal ?? cost.buildSeconds);
            const remBuild = Math.max(0, b.buildTimeRemaining ?? 0);
            const buildPct = Math.max(0, Math.min(100, (1 - remBuild / totalBuild) * 100));
            const canAfford =
              !maxed &&
              !constructing &&
              totalStone >= cost.stone &&
              totalCoal >= cost.coal &&
              totalIron >= cost.iron &&
              totalTools >= cost.toolkits;
            const focused = focusBuildingId === b.id;

            return (
              <div
                key={b.id}
                className={`rounded-xl p-3 border flex flex-col justify-between gap-2 transition ${
                  focused
                    ? 'bg-amber-500/10 border-amber-400/70'
                    : constructing
                    ? 'bg-amber-950/30 border-amber-400/50'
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
                        constructing
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                          : b.built
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-white/10 text-[#D6CFC2] border border-white/10'
                      }`}
                    >
                      {constructing
                        ? `Building (${Math.ceil(remBuild)}s)`
                        : b.built
                        ? `Built · Lv.${b.level}/10`
                        : 'Unbuilt Plot'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9CA3AF] mt-1 leading-snug">
                    {b.desc}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px] font-mono-tabular text-sky-300">
                    <span>+{b.civValue ?? 8}% Civ</span>
                    {b.dailyStone ? <span>+{b.dailyStone * Math.max(1, b.level)} Stone/d</span> : null}
                    {b.dailyCoal ? <span>+{b.dailyCoal * Math.max(1, b.level)} Coal/d</span> : null}
                    {b.dailyIron ? <span>+{b.dailyIron * Math.max(1, b.level)} Iron/d</span> : null}
                    {b.dailyFood ? <span>+{b.dailyFood * Math.max(1, b.level)} Food/d</span> : null}
                    {b.dailyWater ? <span>+{b.dailyWater * Math.max(1, b.level)} Water/d</span> : null}
                  </div>
                </div>

                {constructing ? (
                  <div className="space-y-1.5 pt-1 border-t border-white/10">
                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all duration-150"
                        style={{width: `${buildPct}%`}}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono-tabular text-amber-300 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {Math.ceil(remBuild)}s left (sleep or rush)
                      </span>
                      {onRushConstruction && (
                        <button
                          type="button"
                          disabled={totalTools < 1}
                          onClick={() => onRushConstruction(b.id)}
                          className="min-h-[28px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315] font-bold text-[10px] flex items-center gap-1 transition whitespace-nowrap"
                        >
                          <Zap className="w-3 h-3" />
                          Rush -15s (1 Tool)
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/5">
                    <span className="text-[10px] font-mono-tabular text-[#D6CFC2]">
                      {maxed
                        ? 'Max Level Reached'
                        : `${cost.stone}St · ${cost.coal}C${cost.iron > 0 ? ` · ${cost.iron}Ir` : ''}${cost.toolkits > 0 ? ` · ${cost.toolkits}T` : ''} · ${cost.buildSeconds}s`}
                    </span>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuildOrUpgrade(b.id)}
                      className="min-h-[32px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315] font-bold text-xs flex items-center gap-1 transition whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {maxed ? 'Maxed' : b.built ? 'Upgrade' : 'Construct'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-3.5 sm:px-4 py-2 short:py-1.5 border-t border-white/10 bg-[#14171A] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="hidden sm:inline short:hidden lg:inline text-[11px] text-[#9CA3AF]">
            Higher Civilization attracts more wandering desert travelers and increases their odds to stay.
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onRestDesertDay}
              disabled={(world.player.sleepCooldownTimer ?? 0) > 0}
              className="min-h-[34px] short:min-h-[30px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-[#111315] font-bold text-xs transition whitespace-nowrap"
            >
              {(world.player.sleepCooldownTimer ?? 0) > 0
                ? `Rest (${Math.ceil(world.player.sleepCooldownTimer!)}s)`
                : `Sleep Until Day ${world.day + 1}`}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[34px] short:min-h-[30px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
