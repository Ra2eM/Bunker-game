import {
  Anvil,
  Check,
  Clock,
  Flame,
  Hammer,
  Mountain,
  Pickaxe,
  Utensils,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {WorldState} from '../game/types';
import {emptyDesertResources, getDesertToolName} from '../game/world';

interface SmithingModalProps {
  world: WorldState;
  onForgeToolTier: (nextTier: number) => void;
  onCraftToolkit: () => void;
  onCookRations: () => void;
  onRushConstruction: (buildingId: string) => void;
  onClose: () => void;
}

const TOOL_TIERS = [
  {
    tier: 2,
    name: 'Stone Pick-Shovel',
    desc: 'Unlocks Iron Deposits and digs quarries faster.',
    stone: 4,
    coal: 2,
    iron: 0,
  },
  {
    tier: 3,
    name: 'Iron Shovel & Pickaxe',
    desc: 'Unlocks Deep Ore Veins and speeds up every excavation.',
    stone: 4,
    coal: 4,
    iron: 4,
  },
  {
    tier: 4,
    name: 'Steel Master Shovel-Pick',
    desc: 'Finest desert digging gear—grants +1 bonus ore per dig!',
    stone: 6,
    coal: 6,
    iron: 8,
  },
];

export function SmithingModal({
  world,
  onForgeToolTier,
  onCraftToolkit,
  onCookRations,
  onRushConstruction,
  onClose,
}: SmithingModalProps) {
  const satchel = world.desertResources ?? emptyDesertResources();
  const chest = world.tentStorage ?? emptyDesertResources();
  const totalStone = satchel.stone + chest.stone;
  const totalCoal = satchel.coal + chest.coal;
  const totalIron = satchel.iron + chest.iron;
  const totalToolkits = satchel.forgedTools + chest.forgedTools;
  const currentTier = world.desertToolTier ?? 1;
  const activeBuilds = (world.desertBuildings ?? []).filter((b) => b.constructing);

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-3xl max-h-[94dvh] bg-[#181B1E] border border-orange-500/40 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-3.5 sm:px-4 py-2 short:py-1.5 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-orange-500/20 border border-orange-400/40 flex items-center justify-center text-orange-400 shrink-0">
              <Anvil className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono-tabular text-orange-300 truncate">
                Equipped: {getDesertToolName(currentTier)} (Tier {currentTier}/4)
              </p>
              <h2 className="font-display text-xl short:text-lg font-bold text-[#F3EFE6] leading-none truncate">
                Camp Forge & Smithing Anvil
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Smithing Forge"
            className="min-w-[34px] min-h-[34px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Material Pool Summary */}
        <div className="px-3.5 sm:px-4 py-1.5 short:py-1 bg-[#111315] border-b border-white/10 flex flex-wrap items-center gap-2.5 sm:gap-3 text-[11px] sm:text-xs font-mono-tabular shrink-0">
          <span className="flex items-center gap-1 text-amber-300 font-semibold">
            <Mountain className="w-3.5 h-3.5" /> {totalStone} Stone
          </span>
          <span className="flex items-center gap-1 text-slate-300 font-semibold">
            <Flame className="w-3.5 h-3.5 text-orange-400" /> {totalCoal} Coal
          </span>
          <span className="flex items-center gap-1 text-orange-300 font-semibold">
            <Hammer className="w-3.5 h-3.5" /> {totalIron} Iron
          </span>
          <span className="flex items-center gap-1 text-sky-300 font-semibold">
            <Wrench className="w-3.5 h-3.5" /> {totalToolkits} Toolkits
          </span>
          <span className="hidden sm:inline short:hidden lg:inline text-[11px] text-[#9CA3AF] ml-auto">
            Draws from Satchel & Tent Chest
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scroll p-2.5 sm:p-4 short:p-2.5 space-y-3">
          {/* Shovel-Pick Forging Tiers */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-amber-300">
              Forge Digging Tools
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {TOOL_TIERS.map((tool) => {
                const owned = currentTier >= tool.tier;
                const isNext = currentTier === tool.tier - 1;
                const canAfford =
                  isNext &&
                  totalStone >= tool.stone &&
                  totalCoal >= tool.coal &&
                  totalIron >= tool.iron;

                return (
                  <div
                    key={tool.tier}
                    className={`rounded-xl p-2.5 border flex flex-col justify-between gap-2 ${
                      owned
                        ? 'bg-emerald-500/10 border-emerald-500/35'
                        : isNext
                        ? 'bg-[#14171A] border-orange-400/45'
                        : 'bg-[#111315] border-white/10 opacity-65'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-[#F3EFE6] flex items-center gap-1">
                          <Pickaxe className="w-3.5 h-3.5 text-orange-300 shrink-0" />
                          {tool.name}
                        </span>
                        <span className="text-[10px] font-mono-tabular text-amber-300">
                          T{tool.tier}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9CA3AF] mt-1">
                        {tool.desc}
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-1 border-t border-white/10">
                      <p className="text-[10px] font-mono-tabular text-[#D6CFC2]">
                        {tool.stone} Stone · {tool.coal} Coal
                        {tool.iron > 0 ? ` · ${tool.iron} Iron` : ''}
                      </p>
                      <button
                        type="button"
                        disabled={!canAfford || owned}
                        onClick={() => onForgeToolTier(tool.tier)}
                        className={`w-full min-h-[30px] rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                          owned
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-orange-500 hover:bg-orange-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315]'
                        }`}
                      >
                        {owned ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Forged
                          </>
                        ) : isNext ? (
                          'Forge Tool'
                        ) : (
                          `Need Tier ${tool.tier - 1}`
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Craft Toolkits & Cook Rations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="bg-[#14171A] border border-sky-400/30 rounded-xl p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#F3EFE6] flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-sky-400" />
                  Forge Construction Toolkit
                </p>
                <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                  Needed for larger buildings or rushing active builds (-15s).
                </p>
                <p className="text-[10px] font-mono-tabular text-sky-300 mt-1">
                  Cost: 2 Stone · 2 Coal · 2 Iron
                </p>
              </div>
              <button
                type="button"
                disabled={totalStone < 2 || totalCoal < 2 || totalIron < 2}
                onClick={onCraftToolkit}
                className="min-h-[34px] px-3 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315] font-bold text-xs transition whitespace-nowrap"
              >
                Craft +1
              </button>
            </div>

            <div className="bg-[#14171A] border border-emerald-400/30 rounded-xl p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#F3EFE6] flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-emerald-400" />
                  Hearth Meal & Boiled Water
                </p>
                <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                  Uses coal fire to prepare +2 Desert Rations & +2 Clean Water.
                </p>
                <p className="text-[10px] font-mono-tabular text-emerald-300 mt-1">
                  Cost: 1 Coal · 1 Stone
                </p>
              </div>
              <button
                type="button"
                disabled={totalCoal < 1 || totalStone < 1}
                onClick={onCookRations}
                className="min-h-[34px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315] font-bold text-xs transition whitespace-nowrap"
              >
                Cook +2/+2
              </button>
            </div>
          </div>

          {/* Active Timed Construction Rush */}
          {activeBuilds.length > 0 && (
            <div className="bg-[#111315] border border-amber-400/35 rounded-xl p-3 space-y-2">
              <p className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Active Town Construction ({activeBuilds.length})
              </p>
              <div className="space-y-1.5">
                {activeBuilds.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 bg-[#181B1E] border border-white/10 rounded-lg px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F3EFE6] truncate">
                        {b.name}
                      </p>
                      <p className="text-[10px] font-mono-tabular text-amber-300">
                        {Math.ceil(b.buildTimeRemaining ?? 0)}s remaining
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={totalToolkits < 1}
                      onClick={() => onRushConstruction(b.id)}
                      className="min-h-[30px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315] font-bold text-[11px] flex items-center gap-1 transition whitespace-nowrap"
                    >
                      <Zap className="w-3 h-3" />
                      Rush -15s (1 Toolkit)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-3.5 sm:px-4 py-2 short:py-1.5 border-t border-white/10 bg-[#14171A] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] short:min-h-[30px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition"
          >
            Back to Camp
          </button>
        </div>
      </div>
    </div>
  );
}
