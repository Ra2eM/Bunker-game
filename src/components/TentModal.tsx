import {useState} from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BedDouble,
  Droplets,
  Flame,
  Hammer,
  Mountain,
  Package,
  Sparkles,
  Tent,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import {getDesertSatchelCap} from '../game/engine';
import {DesertResources, WorldState} from '../game/types';
import {emptyDesertResources, sumDesertResources} from '../game/world';

export type DesertResourceKey = keyof DesertResources;

export type TentUpgradeKey =
  | 'bootsLevel'
  | 'packLevel'
  | 'crowbarLevel'
  | 'tentStorageLevel';

export function getTentUpgradeCost(level: number) {
  return {
    stone: 3 + level * 2,
    coal: 1 + level,
    iron: level >= 2 ? level - 1 : 0,
  };
}

interface TentModalProps {
  world: WorldState;
  onTransfer: (key: DesertResourceKey, direction: 'TO_TENT' | 'TO_SATCHEL') => void;
  onStoreAll: () => void;
  onUpgrade: (key: TentUpgradeKey) => void;
  onEatDrink: (kind: 'FOOD' | 'WATER') => void;
  onSleep: () => void;
  onClose: () => void;
}

const RESOURCE_ROWS: Array<{
  key: DesertResourceKey;
  label: string;
  color: string;
  icon: React.ReactNode;
}> = [
  {
    key: 'stone',
    label: 'Sandstone & Stone',
    color: 'text-amber-300',
    icon: <Mountain className="w-4 h-4 text-amber-400" />,
  },
  {
    key: 'coal',
    label: 'Charcoal & Coal',
    color: 'text-slate-300',
    icon: <Flame className="w-4 h-4 text-orange-400" />,
  },
  {
    key: 'iron',
    label: 'Raw Iron Ore',
    color: 'text-orange-300',
    icon: <Hammer className="w-4 h-4 text-orange-300" />,
  },
  {
    key: 'forgedTools',
    label: 'Forged Toolkits',
    color: 'text-sky-300',
    icon: <Wrench className="w-4 h-4 text-sky-400" />,
  },
  {
    key: 'food',
    label: 'Desert Rations',
    color: 'text-emerald-300',
    icon: <Utensils className="w-4 h-4 text-emerald-400" />,
  },
  {
    key: 'water',
    label: 'Clean Water',
    color: 'text-cyan-300',
    icon: <Droplets className="w-4 h-4 text-cyan-400" />,
  },
];

export function TentModal({
  world,
  onTransfer,
  onStoreAll,
  onUpgrade,
  onEatDrink,
  onSleep,
  onClose,
}: TentModalProps) {
  const [tab, setTab] = useState<'STORAGE' | 'UPGRADES'>('STORAGE');
  const satchel = world.desertResources ?? emptyDesertResources();
  const chest = world.tentStorage ?? emptyDesertResources();
  const satchelLoad = sumDesertResources(satchel);
  const satchelCap = getDesertSatchelCap(world.upgrades);
  const cooldown = Math.ceil(world.player.sleepCooldownTimer ?? 0);

  const upgradesList: Array<{
    key: TentUpgradeKey;
    title: string;
    desc: string;
    level: number;
    max: number;
  }> = [
    {
      key: 'packLevel',
      title: 'Canvas Satchel Straps',
      desc: '+10 material carry capacity per level so you dig longer before returning.',
      level: world.upgrades.packLevel ?? 0,
      max: 8,
    },
    {
      key: 'bootsLevel',
      title: 'Dune Strider Boots',
      desc: 'Faster desert sprint speed and unlocks double-jump agility.',
      level: world.upgrades.bootsLevel ?? 0,
      max: 6,
    },
    {
      key: 'crowbarLevel',
      title: 'Excavation Technique',
      desc: 'Digs Stone, Coal & Iron veins noticeably faster per shovel swing.',
      level: world.upgrades.crowbarLevel ?? 0,
      max: 6,
    },
    {
      key: 'tentStorageLevel',
      title: 'Reinforced Tent Canopy',
      desc: '+10 Max Health and sturdier rest comfort on your bedroll.',
      level: world.tentStorageLevel ?? 0,
      max: 8,
    },
  ];

  const totalPool = (k: DesertResourceKey) => satchel[k] + chest[k];

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-3xl max-h-[94dvh] bg-[#181B1E] border border-amber-500/35 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-3.5 sm:px-4 py-2 short:py-1.5 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
              <Tent className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono-tabular text-amber-400 truncate">
                Camp Tent · Day {world.day} · Satchel {satchelLoad}/{satchelCap}
              </p>
              <h2 className="font-display text-xl short:text-lg font-bold text-[#F3EFE6] leading-none truncate">
                Tent Storage & Upgrade Ledger
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Tent menu"
            className="min-w-[34px] min-h-[34px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Strip & Quick Camp Meal */}
        <div className="px-3.5 sm:px-4 py-1.5 short:py-1 border-b border-white/10 bg-[#111315] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#181B1E] rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => setTab('STORAGE')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition ${
                tab === 'STORAGE'
                  ? 'bg-amber-500 text-[#111315]'
                  : 'text-[#9CA3AF] hover:text-[#E2DDD5]'
              }`}
            >
              Chest & Pantry
            </button>
            <button
              type="button"
              onClick={() => setTab('UPGRADES')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition ${
                tab === 'UPGRADES'
                  ? 'bg-amber-500 text-[#111315]'
                  : 'text-[#9CA3AF] hover:text-[#E2DDD5]'
              }`}
            >
              Camp Upgrades
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onEatDrink('FOOD')}
              disabled={chest.food + satchel.food <= 0}
              className="min-h-[30px] px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-35 text-emerald-200 text-[11px] font-semibold flex items-center gap-1 transition"
            >
              <Utensils className="w-3 h-3" />
              Eat ({chest.food + satchel.food})
            </button>
            <button
              type="button"
              onClick={() => onEatDrink('WATER')}
              disabled={chest.water + satchel.water <= 0}
              className="min-h-[30px] px-2.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-35 text-cyan-200 text-[11px] font-semibold flex items-center gap-1 transition"
            >
              <Droplets className="w-3 h-3" />
              Drink ({chest.water + satchel.water})
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scroll p-2.5 sm:p-4 short:p-2.5">
          {tab === 'STORAGE' ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 bg-[#14171A] border border-white/10 rounded-xl px-3 py-2">
                <span className="text-xs text-[#D6CFC2] flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-amber-400 shrink-0" />
                  Store gathered Stone, Coal, and Iron safely inside your Tent Chest.
                </span>
                <button
                  type="button"
                  disabled={satchelLoad <= 0}
                  onClick={onStoreAll}
                  className="min-h-[32px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-35 text-[#111315] font-bold text-xs transition whitespace-nowrap"
                >
                  Store All Satchel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {RESOURCE_ROWS.map((row) => (
                  <div
                    key={row.key}
                    className="bg-[#14171A] border border-white/10 rounded-xl p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                        {row.icon}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#F3EFE6] truncate">
                          {row.label}
                        </p>
                        <p className={`text-[11px] font-mono-tabular ${row.color}`}>
                          Satchel {satchel[row.key]} · Tent {chest[row.key]}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={satchel[row.key] <= 0}
                        onClick={() => onTransfer(row.key, 'TO_TENT')}
                        title="Move 1 to Tent Chest"
                        className="min-w-[32px] min-h-[32px] rounded-lg bg-amber-500/20 hover:bg-amber-500/35 disabled:opacity-25 text-amber-200 flex items-center justify-center transition"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={chest[row.key] <= 0 || satchelLoad >= satchelCap}
                        onClick={() => onTransfer(row.key, 'TO_SATCHEL')}
                        title="Take 1 into Satchel"
                        className="min-w-[32px] min-h-[32px] rounded-lg bg-sky-500/20 hover:bg-sky-500/35 disabled:opacity-25 text-sky-200 flex items-center justify-center transition"
                      >
                        <ArrowUpFromLine className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {upgradesList.map((u) => {
                const maxed = u.level >= u.max;
                const cost = getTentUpgradeCost(u.level);
                const canAfford =
                  !maxed &&
                  totalPool('stone') >= cost.stone &&
                  totalPool('coal') >= cost.coal &&
                  totalPool('iron') >= cost.iron;

                return (
                  <div
                    key={u.key}
                    className="bg-[#14171A] border border-white/10 rounded-xl p-3 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#F3EFE6]">
                          {u.title}
                        </h3>
                        <span className="text-[11px] font-mono-tabular font-bold text-amber-300">
                          Lv.{u.level}/{u.max}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9CA3AF] mt-1">{u.desc}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                      <span className="text-[11px] font-mono-tabular text-[#D6CFC2]">
                        {maxed
                          ? 'Max Level'
                          : `${cost.stone} Stone · ${cost.coal} Coal${cost.iron > 0 ? ` · ${cost.iron} Iron` : ''}`}
                      </span>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgrade(u.key)}
                        className="min-h-[32px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315] font-bold text-xs flex items-center gap-1 transition whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {maxed ? 'Maxed' : 'Upgrade'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-3.5 sm:px-4 py-2 short:py-1.5 border-t border-white/10 bg-[#14171A] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="hidden sm:inline short:hidden lg:inline text-[11px] text-[#9CA3AF]">
            Sleeping heals you, refreshes Dig Sites, and advances active Town construction.
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onSleep}
              disabled={cooldown > 0}
              className="min-h-[34px] short:min-h-[30px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-[#111315] font-bold text-xs flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <BedDouble className="w-4 h-4" />
              {cooldown > 0
                ? `Rest Ready in ${cooldown}s`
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
