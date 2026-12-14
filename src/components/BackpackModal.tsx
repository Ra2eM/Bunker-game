import {useState} from 'react';
import {
  Backpack,
  BatteryCharging,
  Check,
  Coins,
  Cpu,
  Crosshair,
  Droplets,
  Flame,
  Hammer,
  HeartPulse,
  Lock,
  Mountain,
  Pickaxe,
  Pill,
  PlugZap,
  Radiation,
  Shield,
  Shirt,
  Trash2,
  Users,
  Utensils,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import {getDesertSatchelCap} from '../game/engine';
import {OUTFITS, RARITY_META, WEAPONS} from '../game/items';
import {OutfitId, SupplyKind, WeaponId, WorldState} from '../game/types';
import {
  emptyDesertResources,
  getBackpackCap,
  getDesertToolName,
  getMaxEscort,
  getPowerBankMax,
  getSuitMaxCharge,
  sumDesertResources,
  sumSupplies,
} from '../game/world';

export type BackpackUseKind =
  | 'FOOD'
  | 'WATER'
  | 'MEDKIT'
  | 'RAD_AWAY'
  | 'FUEL_CHARGE'
  | 'ARMOR_PLATE'
  | 'RAD_PILLS'
  | 'FILTER_MASK';

interface BackpackModalProps {
  world: WorldState;
  onUseItem: (kind: BackpackUseKind) => void;
  onTogglePowerBank: () => void;
  onDropItem: (kind: SupplyKind) => void;
  onEquipWeapon: (weaponId: WeaponId) => void;
  onEquipOutfit: (outfitId: OutfitId) => void;
  onClose: () => void;
}

export function BackpackModal({
  world,
  onUseItem,
  onTogglePowerBank,
  onDropItem,
  onEquipWeapon,
  onEquipOutfit,
  onClose,
}: BackpackModalProps) {
  const [tab, setTab] = useState<'SUPPLIES' | 'WEAPONS' | 'OUTFITS'>('SUPPLIES');
  const p = world.player;

  if (world.chapter === 2) {
    const satchel = world.desertResources ?? emptyDesertResources();
    const chest = world.tentStorage ?? emptyDesertResources();
    const load = sumDesertResources(satchel);
    const cap = getDesertSatchelCap(world.upgrades);
    const toolTier = world.desertToolTier ?? 1;
    const desertRows: Array<{
      key: keyof typeof satchel;
      useKey?: BackpackUseKind;
      name: string;
      count: number;
      chestCount: number;
      effect: string | null;
      usable: boolean;
      color: string;
      icon: React.ReactNode;
    }> = [
      {
        key: 'stone',
        name: 'Sandstone & Stone',
        count: satchel.stone,
        chestCount: chest.stone,
        effect: 'Building & Forging',
        usable: false,
        color: 'text-amber-300',
        icon: <Mountain className="w-4 h-4 text-amber-400" />,
      },
      {
        key: 'coal',
        name: 'Coal',
        count: satchel.coal,
        chestCount: chest.coal,
        effect: 'Forge Fuel & Cooking',
        usable: false,
        color: 'text-slate-300',
        icon: <Flame className="w-4 h-4 text-orange-400" />,
      },
      {
        key: 'iron',
        name: 'Iron Ore',
        count: satchel.iron,
        chestCount: chest.iron,
        effect: 'Tier 3+ Tools & Town',
        usable: false,
        color: 'text-orange-300',
        icon: <Hammer className="w-4 h-4 text-orange-300" />,
      },
      {
        key: 'forgedTools',
        name: 'Forged Toolkits',
        count: satchel.forgedTools,
        chestCount: chest.forgedTools,
        effect: 'Major Builds & Rush -15s',
        usable: false,
        color: 'text-sky-300',
        icon: <Wrench className="w-4 h-4 text-sky-400" />,
      },
      {
        key: 'food',
        useKey: 'FOOD',
        name: 'Desert Rations',
        count: satchel.food,
        chestCount: chest.food,
        effect: 'Eat (+38 Food · +15 HP)',
        usable: satchel.food > 0 && (p.hunger < 100 || p.hp < p.maxHp),
        color: 'text-emerald-300',
        icon: <Utensils className="w-4 h-4 text-emerald-400" />,
      },
      {
        key: 'water',
        useKey: 'WATER',
        name: 'Clean Water',
        count: satchel.water,
        chestCount: chest.water,
        effect: 'Drink (+18 HP · +35 Stam)',
        usable: satchel.water > 0 && (p.hp < p.maxHp || p.stamina < 100),
        color: 'text-cyan-300',
        icon: <Droplets className="w-4 h-4 text-cyan-400" />,
      },
    ];

    return (
      <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-4 safe-hud-padding">
        <div className="w-full max-w-2xl max-h-[94dvh] bg-[#181B1E] border border-amber-500/35 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
          <div className="px-3.5 sm:px-4 py-2 sm:py-2.5 short:py-1.5 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
                <Backpack className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl short:text-lg font-bold text-[#F3EFE6] leading-none truncate">
                  Desert Satchel & Digging Tool
                </h2>
                <p className="text-[11px] sm:text-xs font-mono-tabular text-[#9CA3AF] mt-0.5 truncate">
                  Carry {load}/{cap} · HP {Math.ceil(p.hp)}/{p.maxHp} · Hunger {Math.round(p.hunger)}%
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close satchel"
              className="min-w-[34px] min-h-[34px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition shrink-0"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          <div className="flex-1 custom-scroll p-2.5 sm:p-4 short:p-2.5 space-y-3">
            <div className="bg-[#14171A] border border-orange-400/35 rounded-xl p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-orange-500/15 border border-orange-400/35 flex items-center justify-center text-orange-300">
                  <Pickaxe className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#F3EFE6]">
                    {getDesertToolName(toolTier)} (Tier {toolTier}/4)
                  </p>
                  <p className="text-xs text-[#9CA3AF]">
                    Press F / Dig at mineral pits to gather Stone, Coal, and Iron. Forge upgrades at the Camp Anvil.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {desertRows.map((item) => (
                <div
                  key={item.key}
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
                        Pack {item.count} · Tent {item.chestCount}
                      </p>
                      {item.effect && (
                        <p className="text-[10px] text-[#9CA3AF] truncate">{item.effect}</p>
                      )}
                    </div>
                  </div>
                  {item.useKey && (
                    <button
                      type="button"
                      disabled={!item.usable}
                      onClick={() => onUseItem(item.useKey!)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-30 text-emerald-300 text-xs font-semibold transition whitespace-nowrap"
                    >
                      Use
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="bg-[#111315] border border-white/10 rounded-xl p-3">
              <p className="text-xs font-semibold text-amber-400 mb-1.5">
                Camp Upgrades (Manage inside Tent)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs font-mono-tabular text-[#D6CFC2]">
                <span>Satchel Lv {world.upgrades.packLevel ?? 0}/8</span>
                <span>Boots Lv {world.upgrades.bootsLevel ?? 0}/6</span>
                <span>Digging Lv {world.upgrades.crowbarLevel ?? 0}/6</span>
                <span>Tent Lv {world.tentStorageLevel ?? 0}/8</span>
              </div>
            </div>
          </div>

          <div className="px-3.5 sm:px-4 py-2 short:py-1.5 border-t border-white/10 bg-[#14171A] flex items-center justify-between gap-2 text-xs text-[#9CA3AF] shrink-0">
            <span className="truncate">Store extra materials inside your Tent Chest to free carrying space.</span>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[34px] short:min-h-[30px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs transition whitespace-nowrap shrink-0"
            >
              Back to Desert
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pack = world.backpack;
  const load = sumSupplies(pack);
  const cap = getBackpackCap(world.upgrades);
  const suitMax = getSuitMaxCharge(world.upgrades);
  const bankMax = getPowerBankMax(world.upgrades);
  const bankCharge = Math.round(p.powerBankCharge ?? 0);
  const following = world.survivors.filter((s) => s.status === 'FOLLOWING');
  const maxEscort = getMaxEscort(world.upgrades);

  const items: Array<{
    kind: SupplyKind;
    useKey?: BackpackUseKind;
    name: string;
    count: number;
    effect: string | null;
    usable: boolean;
    color: string;
    icon: React.ReactNode;
  }> = [
    {
      kind: 'FOOD',
      useKey: 'FOOD',
      name: 'Canned Food',
      count: pack.food,
      effect: 'Eat (+35 Hunger · +15 HP)',
      usable: pack.food > 0 && (p.hunger < 100 || p.hp < p.maxHp),
      color: 'text-amber-300',
      icon: <Utensils className="w-4 h-4 text-amber-400" />,
    },
    {
      kind: 'WATER',
      useKey: 'WATER',
      name: 'Clean Water',
      count: pack.water,
      effect: 'Drink (+15 HP · -10 Rad)',
      usable: pack.water > 0 && (p.hp < p.maxHp || p.radiation > 0),
      color: 'text-teal-300',
      icon: <Droplets className="w-4 h-4 text-teal-400" />,
    },
    {
      kind: 'MEDKIT',
      useKey: 'MEDKIT',
      name: 'Medkit',
      count: pack.medkit,
      effect: 'Heal (+45 HP)',
      usable: pack.medkit > 0 && p.hp < p.maxHp,
      color: 'text-red-300',
      icon: <HeartPulse className="w-4 h-4 text-red-400" />,
    },
    {
      kind: 'RAD_AWAY',
      useKey: 'RAD_AWAY',
      name: 'Rad-Away',
      count: pack.radAway,
      effect: 'Detox (-45 Rad)',
      usable: pack.radAway > 0 && p.radiation > 0,
      color: 'text-lime-300',
      icon: <Radiation className="w-4 h-4 text-lime-400" />,
    },
    {
      kind: 'ARMOR_PLATE',
      useKey: 'ARMOR_PLATE',
      name: 'Armor Plate',
      count: pack.armorPlate ?? 0,
      effect: '+45 Armor Shield',
      usable: (pack.armorPlate ?? 0) > 0 && (p.armorShield ?? 0) < 100,
      color: 'text-sky-300',
      icon: <Shield className="w-4 h-4 text-sky-400" />,
    },
    {
      kind: 'RAD_PILLS',
      useKey: 'RAD_PILLS',
      name: 'Iodine Rad-Pills',
      count: pack.radPills ?? 0,
      effect: '65s -65% Rad Gain',
      usable: (pack.radPills ?? 0) > 0,
      color: 'text-emerald-300',
      icon: <Pill className="w-4 h-4 text-emerald-400" />,
    },
    {
      kind: 'FILTER_MASK',
      useKey: 'FILTER_MASK',
      name: 'Filter Respirator',
      count: pack.filterMask ?? 0,
      effect: '45s Fallout Air Block',
      usable: (pack.filterMask ?? 0) > 0,
      color: 'text-cyan-300',
      icon: <Wind className="w-4 h-4 text-cyan-400" />,
    },
    {
      kind: 'FUEL',
      useKey: 'FUEL_CHARGE',
      name: 'Fuel Cell',
      count: pack.fuel,
      effect: 'Emergency Suit +40',
      usable: pack.fuel > 0 && p.suitCharge < suitMax,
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
    {
      kind: 'CORE',
      name: 'Villain Core',
      count: pack.core ?? 0,
      effect: 'Workshop Upgrades',
      usable: false,
      color: 'text-purple-300',
      icon: <Cpu className="w-4 h-4 text-purple-400" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-2xl max-h-[94dvh] bg-[#181B1E] border border-white/15 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-3.5 sm:px-4 py-2 sm:py-2.5 short:py-1.5 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
              <Backpack className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl short:text-lg font-bold text-[#F3EFE6] leading-none truncate">
                Field Backpack & Loadout
              </h2>
              <p className="text-[11px] sm:text-xs font-mono-tabular text-[#9CA3AF] mt-0.5 truncate">
                Pack {load}/{cap} · HP {Math.ceil(p.hp)}/{p.maxHp} · Suit {Math.round(p.suitCharge)}/{suitMax} · Bank {bankCharge}/{bankMax}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="font-mono-tabular text-xs font-semibold text-amber-300 flex items-center gap-1">
              <Coins className="w-4 h-4" /> {world.caps}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close backpack"
              className="min-w-[34px] min-h-[34px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="px-3.5 sm:px-4 py-1.5 short:py-1 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#111315] rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => setTab('SUPPLIES')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition whitespace-nowrap ${
                tab === 'SUPPLIES'
                  ? 'bg-amber-500 text-[#111315]'
                  : 'text-[#9CA3AF] hover:text-[#E2DDD5]'
              }`}
            >
              Supplies ({load})
            </button>
            <button
              type="button"
              onClick={() => setTab('WEAPONS')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition whitespace-nowrap ${
                tab === 'WEAPONS'
                  ? 'bg-amber-500 text-[#111315]'
                  : 'text-[#9CA3AF] hover:text-[#E2DDD5]'
              }`}
            >
              Weapons ({p.ownedWeapons.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('OUTFITS')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition whitespace-nowrap ${
                tab === 'OUTFITS'
                  ? 'bg-amber-500 text-[#111315]'
                  : 'text-[#9CA3AF] hover:text-[#E2DDD5]'
              }`}
            >
              Outfits ({p.ownedOutfits.length})
            </button>
          </div>

          <span className="font-mono-tabular text-xs text-sky-300 font-semibold">
            Ammo: {p.ammo}
          </span>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 custom-scroll p-2.5 sm:p-4 short:p-2.5 space-y-3 sm:space-y-4">
          {tab === 'SUPPLIES' && (
            <>
              {/* Portable Power Bank Card */}
              <div className="bg-[#14171A] border border-sky-400/35 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-300 shrink-0">
                    <PlugZap className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#F3EFE6]">
                      Portable Power Bank ({bankCharge}/{bankMax})
                    </p>
                    <p className="text-xs text-[#9CA3AF]">
                      Streams charge into your Suit gradually along the way. Recharge at Bunkers or Map Stations.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={bankCharge <= 0 || p.suitCharge >= suitMax}
                  onClick={() => {
                    onTogglePowerBank();
                    onClose();
                  }}
                  className="min-h-[38px] px-3.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315] text-xs font-bold transition whitespace-nowrap"
                >
                  {world.activeCharging?.target === 'POWER_BANK_TRANSFER'
                    ? 'Unplug Bank'
                    : 'Charge Suit'}
                </button>
              </div>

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
                          {item.effect ? ` · ${item.effect}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.useKey && (
                        <button
                          type="button"
                          disabled={!item.usable}
                          onClick={() => onUseItem(item.useKey!)}
                          className="min-h-[36px] px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-30 text-emerald-300 text-xs font-semibold transition whitespace-nowrap flex items-center gap-1"
                        >
                          {item.useKey === 'FUEL_CHARGE' && (
                            <BatteryCharging className="w-3.5 h-3.5" />
                          )}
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
                    Upgrades & Active Suit
                  </p>
                  <div className="grid grid-cols-2 gap-1 text-xs font-mono-tabular text-[#D6CFC2]">
                    <span>Boots Lv {world.upgrades.bootsLevel}/3</span>
                    <span>Mask Lv {world.upgrades.maskLevel}/3</span>
                    <span>Pack Lv {world.upgrades.packLevel}/3</span>
                    <span>Melee Lv {world.upgrades.crowbarLevel}/3</span>
                    <span>Power Bank Lv {world.upgrades.powerBankLevel ?? 0}/3</span>
                    <span>Suit Battery Lv {world.upgrades.suitCapLevel ?? 0}/3</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'WEAPONS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {p.ownedWeapons.map((wId) => {
                const w = WEAPONS[wId];
                const rarity = RARITY_META[w.rarity];
                const equipped = p.equippedWeapon === wId;
                return (
                  <div
                    key={wId}
                    className="bg-[#14171A] rounded-xl p-3 border flex flex-col justify-between gap-2.5"
                    style={{
                      borderColor: equipped ? '#E59838' : `${rarity.border}66`,
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Crosshair
                            className="w-4 h-4 shrink-0"
                            style={{color: rarity.color}}
                          />
                          <span className="text-sm font-bold text-[#F3EFE6]">
                            {w.name}
                          </span>
                        </div>
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase"
                          style={{color: rarity.color, backgroundColor: rarity.bg}}
                        >
                          {rarity.label}
                        </span>
                      </div>
                      <p className="text-xs text-[#9CA3AF] mt-1">{w.desc}</p>
                      <p className="text-[11px] font-mono-tabular text-[#D6CFC2] mt-1.5">
                        DMG {w.damage} · {w.kind} · Reach {w.reach}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => onEquipWeapon(wId)}
                      className={`min-h-[36px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                        equipped
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-amber-500 hover:bg-amber-400 text-[#111315]'
                      }`}
                    >
                      {equipped && <Check className="w-3.5 h-3.5" />}
                      {equipped ? 'Equipped' : 'Equip Weapon'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'OUTFITS' && (
            <div className="space-y-3">
              {world.scene !== 'BUNKER_INTERIOR' && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-200 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Radiation Suits & Outfits can only be put on or changed inside a Bunker.
                  </span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {p.ownedOutfits.map((oId) => {
                  const o = OUTFITS[oId];
                  const rarity = RARITY_META[o.rarity];
                  const equipped = p.equippedOutfit === oId;
                  const canChange = world.scene === 'BUNKER_INTERIOR';
                  return (
                    <div
                      key={oId}
                      className="bg-[#14171A] rounded-xl p-3 border flex flex-col justify-between gap-2.5"
                      style={{
                        borderColor: equipped ? '#38BDF8' : `${rarity.border}66`,
                      }}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Shirt
                              className="w-4 h-4 shrink-0"
                              style={{color: o.jacketColor}}
                            />
                            <span className="text-sm font-bold text-[#F3EFE6]">
                              {o.name}
                            </span>
                          </div>
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase"
                            style={{color: rarity.color, backgroundColor: rarity.bg}}
                          >
                            {rarity.label}
                          </span>
                        </div>
                        <p className="text-xs text-[#9CA3AF] mt-1">{o.desc}</p>
                        <p className="text-[11px] font-mono-tabular text-[#D6CFC2] mt-1.5">
                          Rad Shield {Math.round(o.radShield * 100)}% · Armor{' '}
                          {Math.round(o.damageReduction * 100)}%
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={equipped || !canChange}
                        onClick={() => onEquipOutfit(oId)}
                        className={`min-h-[36px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                          equipped
                            ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                            : !canChange
                            ? 'bg-white/5 text-[#9CA3AF] border border-white/10 cursor-not-allowed'
                            : 'bg-amber-500 hover:bg-amber-400 text-[#111315]'
                        }`}
                      >
                        {equipped ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Wearing
                          </>
                        ) : !canChange ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            Bunker Only
                          </>
                        ) : (
                          'Wear Outfit'
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-3.5 sm:px-4 py-2 short:py-1.5 border-t border-white/10 bg-[#14171A] flex items-center justify-between gap-2 text-xs text-[#9CA3AF] shrink-0">
          <span className="truncate">Find higher-rarity Weapons & Outfits in locked safes or Hardware/Pharmacy shops.</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] short:min-h-[32px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs transition whitespace-nowrap shrink-0"
          >
            Back to Game
          </button>
        </div>
      </div>
    </div>
  );
}
