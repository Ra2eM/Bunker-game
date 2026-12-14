import {Coins, Package, X} from 'lucide-react';
import {OUTFITS, RARITY_META, WEAPONS} from '../game/items';
import {OutfitId, Rarity, ShopId, SupplyKind, WeaponId, WorldState} from '../game/types';
import {getBackpackCap, sumSupplies} from '../game/world';

export type ShopListing =
  | {
      kind: 'SUPPLY';
      supplyKind: SupplyKind;
      name: string;
      amount: number;
      buyPrice: number;
      rarity: Rarity;
    }
  | {
      kind: 'AMMO';
      name: string;
      amount: number;
      buyPrice: number;
      rarity: Rarity;
    }
  | {
      kind: 'SUIT_CELL';
      name: string;
      chargeAmount: number;
      buyPrice: number;
      rarity: Rarity;
    }
  | {
      kind: 'WEAPON';
      weaponId: WeaponId;
      buyPrice: number;
    }
  | {
      kind: 'OUTFIT';
      outfitId: OutfitId;
      buyPrice: number;
    };

interface ShopModalProps {
  world: WorldState;
  shopId: ShopId;
  onBuyListing: (listing: ShopListing) => void;
  onSell: (kind: SupplyKind, price: number) => void;
  onClose: () => void;
}

const SHOP_STOCK: Record<ShopId, ShopListing[]> = {
  GROCER: [
    {
      kind: 'SUPPLY',
      supplyKind: 'FOOD',
      name: 'Canned Rations (x2)',
      amount: 2,
      buyPrice: 8,
      rarity: 'COMMON',
    },
    {
      kind: 'SUPPLY',
      supplyKind: 'WATER',
      name: 'Filtered Water (x2)',
      amount: 2,
      buyPrice: 8,
      rarity: 'COMMON',
    },
    {
      kind: 'SUPPLY',
      supplyKind: 'FOOD',
      name: 'Bulk Ration Crate (x4)',
      amount: 4,
      buyPrice: 15,
      rarity: 'UNCOMMON',
    },
    {
      kind: 'SUPPLY',
      supplyKind: 'SCRAP',
      name: 'Salvage Scrap (x2)',
      amount: 2,
      buyPrice: 14,
      rarity: 'COMMON',
    },
  ],
  PHARMACY: [
    {
      kind: 'SUPPLY',
      supplyKind: 'MEDKIT',
      name: 'Trauma Medkit',
      amount: 1,
      buyPrice: 12,
      rarity: 'UNCOMMON',
    },
    {
      kind: 'SUPPLY',
      supplyKind: 'RAD_AWAY',
      name: 'Rad-Away Iodine',
      amount: 1,
      buyPrice: 10,
      rarity: 'UNCOMMON',
    },
    {
      kind: 'SUPPLY',
      supplyKind: 'RAD_PILLS',
      name: 'Iodine Rad-Pills (65s Shield)',
      amount: 1,
      buyPrice: 11,
      rarity: 'UNCOMMON',
    },
    {
      kind: 'SUPPLY',
      supplyKind: 'FILTER_MASK',
      name: 'Filter Respirator (45s Air Block)',
      amount: 1,
      buyPrice: 15,
      rarity: 'RARE',
    },
    {
      kind: 'SUIT_CELL',
      name: 'Suit Battery Cell (+55 Charge)',
      chargeAmount: 55,
      buyPrice: 14,
      rarity: 'RARE',
    },
    {
      kind: 'SUPPLY',
      supplyKind: 'MEDKIT',
      name: 'Clinic Med Bundle (x2)',
      amount: 2,
      buyPrice: 22,
      rarity: 'UNCOMMON',
    },
    {
      kind: 'OUTFIT',
      outfitId: 'RUNNER_PARKA',
      buyPrice: 45,
    },
  ],
  HARDWARE: [
    {kind: 'WEAPON', weaponId: 'BASEBALL_BAT', buyPrice: 20},
    {kind: 'WEAPON', weaponId: 'PISTOL', buyPrice: 30},
    {kind: 'AMMO', name: 'Ammo Box (+10 Rounds)', amount: 10, buyPrice: 12, rarity: 'UNCOMMON'},
    {
      kind: 'SUPPLY',
      supplyKind: 'ARMOR_PLATE',
      name: 'Ceramic Armor Plate (+45 Shield)',
      amount: 1,
      buyPrice: 15,
      rarity: 'UNCOMMON',
    },
    {kind: 'WEAPON', weaponId: 'MACHETE', buyPrice: 40},
    {kind: 'WEAPON', weaponId: 'SHOTGUN', buyPrice: 55},
    {kind: 'WEAPON', weaponId: 'RIFLE', buyPrice: 80},
    {kind: 'OUTFIT', outfitId: 'RIOT_ARMOR', buyPrice: 55},
    {kind: 'OUTFIT', outfitId: 'EXO_SUIT', buyPrice: 90},
    {
      kind: 'SUPPLY',
      supplyKind: 'SCRAP',
      name: 'Bunker Steel Bundle (x5)',
      amount: 5,
      buyPrice: 20,
      rarity: 'UNCOMMON',
    },
    {
      kind: 'SUPPLY',
      supplyKind: 'FUEL',
      name: 'Generator Fuel Drum (x4)',
      amount: 4,
      buyPrice: 18,
      rarity: 'UNCOMMON',
    },
    {
      kind: 'SUPPLY',
      supplyKind: 'CORE',
      name: 'Salvaged Villain Core (x2)',
      amount: 2,
      buyPrice: 22,
      rarity: 'RARE',
    },
  ],
};

function getPackQty(world: WorldState, kind: SupplyKind): number {
  switch (kind) {
    case 'FOOD':
      return world.backpack.food;
    case 'WATER':
      return world.backpack.water;
    case 'MEDKIT':
      return world.backpack.medkit;
    case 'RAD_AWAY':
      return world.backpack.radAway;
    case 'FUEL':
      return world.backpack.fuel;
    case 'SCRAP':
      return world.backpack.scrap;
    case 'ARMOR_PLATE':
      return world.backpack.armorPlate ?? 0;
    case 'RAD_PILLS':
      return world.backpack.radPills ?? 0;
    case 'FILTER_MASK':
      return world.backpack.filterMask ?? 0;
    case 'CORE':
      return world.backpack.core ?? 0;
  }
}

export function ShopModal({
  world,
  shopId,
  onBuyListing,
  onSell,
  onClose,
}: ShopModalProps) {
  const shop = world.shops.find((s) => s.id === shopId);
  const stock = SHOP_STOCK[shopId];
  const load = sumSupplies(world.backpack);
  const cap = getBackpackCap(world.upgrades);

  const sellCatalog: Array<{kind: SupplyKind; name: string; price: number}> = [
    {kind: 'FOOD', name: 'Food', price: 3},
    {kind: 'WATER', name: 'Water', price: 3},
    {kind: 'MEDKIT', name: 'Medkit', price: 5},
    {kind: 'RAD_AWAY', name: 'Rad-Away', price: 4},
    {kind: 'FUEL', name: 'Fuel', price: 5},
    {kind: 'SCRAP', name: 'Scrap', price: 4},
    {kind: 'ARMOR_PLATE', name: 'Armor Plate', price: 6},
    {kind: 'RAD_PILLS', name: 'Rad-Pills', price: 4},
    {kind: 'FILTER_MASK', name: 'Filter Mask', price: 5},
  ];

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-3xl max-h-[94dvh] bg-[#181B1E] border border-white/15 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-3.5 sm:px-4 py-2.5 short:py-1.5 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <p
              className="text-[11px] sm:text-xs font-mono-tabular font-semibold truncate"
              style={{color: shop?.accentColor ?? '#E59838'}}
            >
              {shop?.keeperName} · {shop?.keeperRole}
            </p>
            <h2 className="font-display text-xl sm:text-3xl short:text-xl font-bold text-[#F3EFE6] leading-none truncate">
              {shop?.name ?? 'Town Trader'}
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="text-right font-mono-tabular text-[11px] sm:text-xs">
              <p className="text-amber-300 font-semibold flex items-center justify-end gap-1">
                <Coins className="w-3.5 h-3.5" /> {world.caps} Caps
              </p>
              <p className="text-[#9CA3AF] flex items-center justify-end gap-1">
                <Package className="w-3.5 h-3.5" /> Pack {load}/{cap} · Ammo {world.player.ammo}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shop counter"
              className="min-w-[36px] min-h-[36px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 custom-scroll p-3 sm:p-5 short:p-2.5 space-y-3 sm:space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-xs font-semibold text-[#9CA3AF]">
                Shop Inventory
              </p>
              <span className="text-[10px] font-mono-tabular px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                Fresh Stock · Always Restocked
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {stock.map((item, idx) => {
                let title = '';
                let sub = '';
                let rarity: Rarity = 'COMMON';
                let alreadyOwned = false;
                let enoughSpace = true;

                if (item.kind === 'SUPPLY') {
                  title = item.name;
                  rarity = item.rarity;
                  enoughSpace = load + item.amount <= cap;
                } else if (item.kind === 'AMMO') {
                  title = item.name;
                  rarity = item.rarity;
                  sub = 'Stored directly in Ammo belt';
                } else if (item.kind === 'SUIT_CELL') {
                  title = item.name;
                  rarity = item.rarity;
                  sub = `Current charge: ${Math.round(world.player.suitCharge)}%`;
                } else if (item.kind === 'WEAPON') {
                  const w = WEAPONS[item.weaponId];
                  title = w.name;
                  sub = w.desc;
                  rarity = w.rarity;
                  alreadyOwned = world.player.ownedWeapons.includes(item.weaponId);
                } else {
                  const o = OUTFITS[item.outfitId];
                  title = o.name;
                  sub = o.desc;
                  rarity = o.rarity;
                  alreadyOwned = world.player.ownedOutfits.includes(item.outfitId);
                }

                const rMeta = RARITY_META[rarity];
                const enoughCaps = world.caps >= item.buyPrice;

                return (
                  <div
                    key={idx}
                    className="bg-[#14171A] rounded-xl p-3 border flex items-center justify-between gap-2"
                    style={{borderColor: `${rMeta.border}55`}}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-semibold text-[#F3EFE6] truncate">
                          {title}
                        </p>
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase"
                          style={{color: rMeta.color, backgroundColor: rMeta.bg}}
                        >
                          {rMeta.label}
                        </span>
                      </div>
                      {sub && <p className="text-[11px] text-[#9CA3AF] truncate">{sub}</p>}
                      <p className="text-xs font-mono-tabular text-amber-300 mt-0.5">
                        {item.buyPrice} Caps
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={alreadyOwned || !enoughCaps || !enoughSpace}
                      onClick={() => onBuyListing(item)}
                      className="min-h-[38px] px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315] text-xs font-bold transition whitespace-nowrap shrink-0"
                    >
                      {alreadyOwned ? 'Owned' : !enoughSpace ? 'Pack Full' : 'Buy'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#9CA3AF] mb-2">
              Sell from Backpack for Caps
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {sellCatalog.map((s) => {
                const qty = getPackQty(world, s.kind);
                return (
                  <button
                    key={s.kind}
                    type="button"
                    disabled={qty <= 0}
                    onClick={() => onSell(s.kind, s.price)}
                    className="min-h-[44px] bg-[#111315] hover:bg-white/5 disabled:opacity-35 border border-white/10 rounded-xl px-3 py-2 text-left flex items-center justify-between gap-2 transition"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#E2DDD5]">
                        {s.name} ({qty})
                      </p>
                      <p className="text-[11px] font-mono-tabular text-amber-300">
                        +{s.price} Caps
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-400">
                      Sell 1
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-3.5 sm:px-4 py-2 short:py-1.5 border-t border-white/10 bg-[#14171A] flex items-center justify-between gap-2 shrink-0">
          <span className="text-xs text-[#9CA3AF] truncate">
            Walk left to the door to step back out onto the street.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] short:min-h-[32px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition shrink-0"
          >
            Done Trading
          </button>
        </div>
      </div>
    </div>
  );
}
