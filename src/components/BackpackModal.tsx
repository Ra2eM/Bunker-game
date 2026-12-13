import {
  Backpack,
  Coins,
  Droplets,
  Flame,
  HeartPulse,
  Radiation,
  Trash2,
  Users,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import {SupplyKind, WorldState} from '../game/types';
import {getBackpackCap, getMaxEscort, sumSupplies} from '../game/world';

interface BackpackModalProps {
  world: WorldState;
  onUseItem: (kind: 'FOOD' | 'WATER' | 'MEDKIT' | 'RAD_AWAY') => void;
  onDropItem: (kind: SupplyKind) => void;
  onClose: () => void;
}

export function BackpackModal({
  world,
  onUseItem,
  onDropItem,
  onClose,
}: BackpackModalProps) {
  const pack = world.backpack;
  const load = sumSupplies(pack);
  const cap = getBackpackCap(world.upgrades);
  const following = world.survivors.filter((s) => s.status === 'FOLLOWING');
  const maxEscort = getMaxEscort(world.upgrades);

  const items: Array<{
    kind: SupplyKind;
    name: string;
    count: number;
    effect: string | null;
    usable: boolean;
    color: string;
    icon: React.ReactNode;
  }> = [
    {
      kind: 'FOOD',
      name: 'Canned Food',
      count: pack.food,
      effect: 'Eat (+20 HP)',
      usable: pack.food > 0 && world.player.hp < world.player.maxHp,
      color: 'text-amber-300',
      icon: <Utensils className="w-4 h-4 text-amber-400" />,
    },
    {
      kind: 'WATER',
      name: 'Clean Water',
      count: pack.water,
      effect: 'Drink (+15 HP · -10 Rad)',
      usable:
        pack.water > 0 &&
        (world.player.hp < world.player.maxHp || world.player.radiation > 0),
      color: 'text-teal-300',
      icon: <Droplets className="w-4 h-4 text-teal-400" />,
    },
    {
      kind: 'MEDKIT',
      name: 'Medkit',
      count: pack.medkit,
      effect: 'Heal (+45 HP)',
      usable: pack.medkit > 0 && world.player.hp < world.player.maxHp,
      color: 'text-red-300',
      icon: <HeartPulse className="w-4 h-4 text-red-400" />,
    },
    {
      kind: 'RAD_AWAY',
      name: 'Rad-Away',
      count: pack.radAway,
      effect: 'Detox (-45 Rad)',
      usable: pack.radAway > 0 && world.player.radiation > 0,
      color: 'text-lime-300',
      icon: <Radiation className="w-4 h-4 text-lime-400" />,
    },
    {
      kind: 'FUEL',
      name: 'Fuel Cell',
      count: pack.fuel,
      effect: null,
      usable: false,
      color: 'text-yellow-300',
      icon: <Flame className="w-4 h-4 text-yellow-400" />,
    },
    {
      kind: 'SCRAP',
      name: 'Scrap Metal',
      count: pack.scrap,
      effect: null,
      usable: false,
      color: 'text-slate-300',
      icon: <Wrench className="w-4 h-4 text-slate-400" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-2xl max-h-full bg-[#181B1E] border border-white/15 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400">
              <Backpack className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-[#F3EFE6] leading-none">
                Field Backpack
              </h2>
              <p className="text-xs font-mono-tabular text-[#9CA3AF] mt-0.5">
                Capacity {load}/{cap} · Health {Math.ceil(world.player.hp)}/{world.player.maxHp} · Rad {Math.round(world.player.radiation)}%
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-tabular text-xs font-semibold text-amber-300 flex items-center gap-1">
              <Coins className="w-4 h-4" /> {world.caps} Caps
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close backpack"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 custom-scroll p-3 sm:p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {items.map((item) => (
              <div
                key={item.kind}
                className="bg-[#14171A] border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F3EFE6] truncate">
                      {item.name}
                    </p>
                    <p className={`text-xs font-mono-tabular ${item.color}`}>
                      Qty: {item.count}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.effect && (
                    <button
                      type="button"
                      disabled={!item.usable}
                      onClick={() =>
                        onUseItem(
                          item.kind as 'FOOD' | 'WATER' | 'MEDKIT' | 'RAD_AWAY'
                        )
                      }
                      className="min-h-[36px] px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-30 text-emerald-300 text-xs font-semibold transition whitespace-nowrap"
                    >
                      Use
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={item.count <= 0}
                    onClick={() => onDropItem(item.kind)}
                    aria-label={`Drop 1 ${item.name}`}
                    className="min-w-[36px] min-h-[36px] rounded-lg bg-white/5 hover:bg-red-500/20 disabled:opacity-25 text-[#9CA3AF] hover:text-red-300 flex items-center justify-center transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Escorting & Gear Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="bg-[#111315] border border-white/10 rounded-xl p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 mb-1.5">
                <Users className="w-4 h-4" />
                <span>
                  Following You ({following.length}/{maxEscort})
                </span>
              </div>
              {following.length === 0 ? (
                <p className="text-xs text-[#9CA3AF]">
                  No survivors currently following you.
                </p>
              ) : (
                <p className="text-xs text-[#E2DDD5]">
                  {following.map((s) => `${s.name} (${s.role})`).join(' · ')}
                </p>
              )}
            </div>

            <div className="bg-[#111315] border border-white/10 rounded-xl p-3">
              <p className="text-xs font-semibold text-amber-400 mb-1.5">
                Equipped Field Gear
              </p>
              <div className="grid grid-cols-2 gap-1 text-xs font-mono-tabular text-[#D6CFC2]">
                <span>Boots Lv {world.upgrades.bootsLevel}/3</span>
                <span>Mask Lv {world.upgrades.maskLevel}/3</span>
                <span>Pack Lv {world.upgrades.packLevel}/3</span>
                <span>Crowbar Lv {world.upgrades.crowbarLevel}/3</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-white/10 bg-[#14171A] flex items-center justify-between gap-2 text-xs text-[#9CA3AF]">
          <span>Walk into any built Bunker to safely bank supplies & survivors.</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs transition whitespace-nowrap"
          >
            Back to Game
          </button>
        </div>
      </div>
    </div>
  );
}
