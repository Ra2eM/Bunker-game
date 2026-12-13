import {Coins, Package, X} from 'lucide-react';
import {ShopId, SupplyKind, WorldState} from '../game/types';
import {getBackpackCap, sumSupplies} from '../game/world';

interface ShopModalProps {
  world: WorldState;
  shopId: ShopId;
  onBuy: (kind: SupplyKind, price: number, amount: number) => void;
  onSell: (kind: SupplyKind, price: number) => void;
  onClose: () => void;
}

interface StockListing {
  kind: SupplyKind;
  name: string;
  amount: number;
  buyPrice: number;
  sellPrice: number;
}

const SHOP_STOCK: Record<ShopId, StockListing[]> = {
  GROCER: [
    {kind: 'FOOD', name: 'Canned Rations (x2)', amount: 2, buyPrice: 8, sellPrice: 3},
    {kind: 'WATER', name: 'Filtered Water (x2)', amount: 2, buyPrice: 8, sellPrice: 3},
    {kind: 'FOOD', name: 'Bulk Ration Crate (x4)', amount: 4, buyPrice: 15, sellPrice: 3},
    {kind: 'SCRAP', name: 'Salvage Scrap', amount: 1, buyPrice: 10, sellPrice: 4},
  ],
  PHARMACY: [
    {kind: 'MEDKIT', name: 'Trauma Medkit', amount: 1, buyPrice: 12, sellPrice: 5},
    {kind: 'RAD_AWAY', name: 'Rad-Away Iodine', amount: 1, buyPrice: 10, sellPrice: 4},
    {kind: 'MEDKIT', name: 'Clinic Med Bundle (x2)', amount: 2, buyPrice: 22, sellPrice: 5},
    {kind: 'WATER', name: 'Distilled Saline (x2)', amount: 2, buyPrice: 9, sellPrice: 3},
  ],
  HARDWARE: [
    {kind: 'SCRAP', name: 'Reinforced Scrap (x2)', amount: 2, buyPrice: 14, sellPrice: 4},
    {kind: 'FUEL', name: 'Generator Fuel (x2)', amount: 2, buyPrice: 16, sellPrice: 5},
    {kind: 'SCRAP', name: 'Bunker Steel Bundle (x5)', amount: 5, buyPrice: 32, sellPrice: 4},
    {kind: 'FUEL', name: 'Heavy Fuel Drum (x4)', amount: 4, buyPrice: 30, sellPrice: 5},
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
  }
}

export function ShopModal({
  world,
  shopId,
  onBuy,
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
  ];

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-3xl max-h-full bg-[#181B1E] border border-white/15 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-3">
          <div>
            <p
              className="text-xs font-mono-tabular font-semibold"
              style={{color: shop?.accentColor ?? '#E59838'}}
            >
              {shop?.keeperName} · {shop?.keeperRole}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F3EFE6] leading-none">
              {shop?.name ?? 'Town Trader'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right font-mono-tabular text-xs">
              <p className="text-amber-300 font-semibold flex items-center justify-end gap-1">
                <Coins className="w-3.5 h-3.5" /> {world.caps} Caps
              </p>
              <p className="text-[#9CA3AF] flex items-center justify-end gap-1">
                <Package className="w-3.5 h-3.5" /> Pack {load}/{cap}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shop counter"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 custom-scroll p-3 sm:p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#9CA3AF] mb-2">
              Buy Supplies (Delivered to Backpack)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {stock.map((item, idx) => {
                const enoughCaps = world.caps >= item.buyPrice;
                const enoughSpace = load + item.amount <= cap;
                return (
                  <div
                    key={`${item.kind}_${idx}`}
                    className="bg-[#14171A] border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F3EFE6] truncate">
                        {item.name}
                      </p>
                      <p className="text-xs font-mono-tabular text-amber-300">
                        {item.buyPrice} Caps
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!enoughCaps || !enoughSpace}
                      onClick={() =>
                        onBuy(item.kind, item.buyPrice, item.amount)
                      }
                      className="min-h-[38px] px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315] text-xs font-bold transition whitespace-nowrap"
                    >
                      {!enoughSpace ? 'Pack Full' : 'Buy'}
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
        <div className="px-4 py-2.5 border-t border-white/10 bg-[#14171A] flex items-center justify-between gap-2">
          <span className="text-xs text-[#9CA3AF]">
            Walk left to the door to step back out onto the street.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition"
          >
            Done Trading
          </button>
        </div>
      </div>
    </div>
  );
}
