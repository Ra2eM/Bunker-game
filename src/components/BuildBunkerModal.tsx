import {Droplets, Flame, Hammer, Utensils, Wrench, X} from 'lucide-react';
import {BunkerSite, WorldState} from '../game/types';

interface BuildBunkerModalProps {
  world: WorldState;
  bunkerSite: BunkerSite;
  onBuild: (bunkerId: string) => void;
  onClose: () => void;
}

export function BuildBunkerModal({
  world,
  bunkerSite,
  onBuild,
  onClose,
}: BuildBunkerModalProps) {
  // Combine Backpack + Bunker Network supplies so players can build cleanly on site
  const totalScrap = world.bunkerSupplies.scrap + world.backpack.scrap;
  const totalFuel = world.bunkerSupplies.fuel + world.backpack.fuel;
  const totalFood = world.bunkerSupplies.food + world.backpack.food;
  const totalWater = world.bunkerSupplies.water + world.backpack.water;

  const hasScrap = totalScrap >= bunkerSite.cost.scrap;
  const hasFuel = totalFuel >= bunkerSite.cost.fuel;
  const hasFood = totalFood >= bunkerSite.cost.food;
  const hasWater = totalWater >= bunkerSite.cost.water;
  const canBuild = hasScrap && hasFuel && hasFood && hasWater;

  const reqs = [
    {
      label: 'Scrap Metal',
      have: totalScrap,
      need: bunkerSite.cost.scrap,
      ok: hasScrap,
      icon: <Wrench className="w-4 h-4 text-slate-300" />,
    },
    {
      label: 'Generator Fuel',
      have: totalFuel,
      need: bunkerSite.cost.fuel,
      ok: hasFuel,
      icon: <Flame className="w-4 h-4 text-yellow-400" />,
    },
    {
      label: 'Canned Food',
      have: totalFood,
      need: bunkerSite.cost.food,
      ok: hasFood,
      icon: <Utensils className="w-4 h-4 text-amber-400" />,
    },
    {
      label: 'Clean Water',
      have: totalWater,
      need: bunkerSite.cost.water,
      ok: hasWater,
      icon: <Droplets className="w-4 h-4 text-teal-400" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-lg max-h-[94dvh] bg-[#181B1E] border border-white/15 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        <div className="px-4 py-2.5 short:py-2 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-mono-tabular text-sky-400 truncate">
              Construction Blueprint · {bunkerSite.district}
            </p>
            <h2 className="font-display text-xl sm:text-3xl short:text-xl font-bold text-[#F3EFE6] leading-none truncate">
              Build {bunkerSite.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close construction panel"
            className="min-w-[36px] min-h-[36px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 custom-scroll p-3.5 sm:p-4 short:p-3 space-y-3 sm:space-y-4">
          <p className="text-xs sm:text-sm text-[#D6CFC2] leading-relaxed">
            Constructing a forward concrete bunker requires heavy materials pulled from your Backpack and existing Shelter reserves. Once built, you can enter its interior, bank survivors locally, and shelter from fallout storms.
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            {reqs.map((r) => (
              <div
                key={r.label}
                className="bg-[#111315] border border-white/10 rounded-xl p-2.5 sm:p-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {r.icon}
                  <span className="text-xs font-semibold text-[#E2DDD5] truncate">
                    {r.label}
                  </span>
                </div>
                <span
                  className={`font-mono-tabular text-xs font-bold ${
                    r.ok ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {r.have}/{r.need}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] short:min-h-[36px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] text-xs font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canBuild}
              onClick={() => onBuild(bunkerSite.id)}
              className="min-h-[40px] short:min-h-[36px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315] text-xs font-bold flex items-center gap-2 transition"
            >
              <Hammer className="w-4 h-4" />
              {canBuild ? 'Construct Bunker' : 'Need More Materials'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
