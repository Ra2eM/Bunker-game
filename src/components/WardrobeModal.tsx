import {BatteryCharging, Check, Cpu, Download, Lock, ShieldAlert, Shirt, Zap, X} from 'lucide-react';
import {OUTFITS, RARITY_META} from '../game/items';
import {OutfitId, WorldState} from '../game/types';
import {getPowerBankMax, getSuitMaxCharge, sumSupplies} from '../game/world';

interface WardrobeModalProps {
  world: WorldState;
  onEquipOutfit: (outfitId: OutfitId) => void;
  onChargeOutfit: (outfitId: OutfitId) => void;
  onChargePowerBank: () => void;
  onTogglePowerBankStorage: () => void;
  onStoreAllBackpack: () => void;
  onClose: () => void;
}

const ALL_OUTFIT_IDS: OutfitId[] = [
  'SCAVENGER_COAT',
  'HAZMAT_SUIT',
  'RIOT_ARMOR',
  'RUNNER_PARKA',
  'EXO_SUIT',
];

export function WardrobeModal({
  world,
  onEquipOutfit,
  onChargeOutfit,
  onChargePowerBank,
  onTogglePowerBankStorage,
  onStoreAllBackpack,
  onClose,
}: WardrobeModalProps) {
  const p = world.player;
  const generatorBroken = world.crisis?.kind === 'GENERATOR';
  const suitMax = getSuitMaxCharge(world.upgrades);
  const bankMax = getPowerBankMax(world.upgrades);
  const bankCharge = p.powerBankCharge ?? 0;
  const backpackLoad = sumSupplies(world.backpack);

  if (!p.suitCharges) {
    p.suitCharges = {
      SCAVENGER_COAT: 100,
      HAZMAT_SUIT: p.suitCharge,
      RIOT_ARMOR: 100,
      RUNNER_PARKA: 100,
      EXO_SUIT: 100,
    };
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-4xl max-h-[94dvh] bg-[#181B1E] border border-white/15 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-3 sm:px-4 py-2 sm:py-3 short:py-1.5 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-sky-500/15 border border-sky-500/35 flex items-center justify-center text-sky-400 shrink-0">
              <Shirt className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl short:text-lg font-bold text-[#F3EFE6] leading-none truncate">
                5 Suit Charging Stations & Storage Garage
              </h2>
              <p className="text-[11px] sm:text-xs font-mono-tabular text-[#9CA3AF] mt-0.5 truncate">
                Suit: {Math.round(p.suitCharge)}/{suitMax} · Bank: {Math.round(bankCharge)}/{bankMax} ({p.powerBankInBunker ? 'In Bunker' : 'Carrying'})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close wardrobe garage"
              className="min-w-[34px] min-h-[34px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 custom-scroll p-2.5 sm:p-5 short:p-2.5 space-y-3 sm:space-y-4 overflow-y-auto">
          {/* Quick Storage Actions Bar */}
          <div className="bg-[#111315] border border-white/10 rounded-xl p-2.5 sm:p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <Download className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#F3EFE6]">
                  Backpack Storage ({backpackLoad} items)
                </p>
                <p className="text-[11px] text-[#9CA3AF] truncate">
                  Transfer all backpack loot into bunker storage.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                disabled={backpackLoad === 0}
                onClick={onStoreAllBackpack}
                className="flex-1 sm:flex-initial min-h-[36px] px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-[#111315] text-xs font-bold transition whitespace-nowrap"
              >
                Store All in Bunker
              </button>

              <button
                type="button"
                onClick={onTogglePowerBankStorage}
                className={`flex-1 sm:flex-initial min-h-[36px] px-3 rounded-lg border text-xs font-bold transition whitespace-nowrap ${
                  p.powerBankInBunker
                    ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                    : 'bg-white/10 border-white/20 text-[#E2DDD5]'
                }`}
              >
                <Zap className="w-3.5 h-3.5 inline mr-1" />
                {p.powerBankInBunker ? 'Bank in Bunker' : 'Carry Bank'}
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-[11px] sm:text-xs">
              Suits maintain independent charge levels. There is no quick toggle button; swap or charge each suit at its dedicated station. Suits and Power Bank charge slowly (mutually exclusive).
            </span>
          </div>

          {/* 5 Suit Charging Stations / Bays */}
          <div>
            <p className="text-xs font-semibold text-[#9CA3AF] mb-2">
              5 Dedicated Suit Charging Stations & Bays
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ALL_OUTFIT_IDS.map((id, index) => {
                const o = OUTFITS[id];
                const rarity = RARITY_META[o.rarity];
                const owned = p.ownedOutfits.includes(id);
                const equipped = p.equippedOutfit === id;
                const suitChg = Math.round(p.suitCharges?.[id] ?? (id === 'SCAVENGER_COAT' ? 100 : suitMax));

                return (
                  <div
                    key={id}
                    className="bg-[#14171A] rounded-xl p-3.5 border flex flex-col justify-between gap-3"
                    style={{
                      borderColor: equipped
                        ? '#38BDF8'
                        : owned
                        ? `${rarity.border}66`
                        : 'rgba(255,255,255,0.08)',
                    }}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3.5 h-7 rounded-sm border border-white/20 shrink-0"
                            style={{backgroundColor: o.jacketColor}}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className="text-xs font-bold text-[#F3EFE6] truncate">
                                #{index + 1}: {o.name}
                              </h3>
                            </div>
                            <p className="text-[11px] text-[#9CA3AF] truncate">
                              Rad: {Math.round(o.radShield * 100)}% · HP +{o.maxHpBonus}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-[#111315] rounded-lg p-2 border border-white/10 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                          <span className="text-[#9CA3AF]">Station Charge:</span>
                          <span className={suitChg <= 20 ? 'text-red-400 font-bold' : 'text-sky-300 font-bold'}>
                            {o.usesCharge ? `${suitChg}/${suitMax}` : 'Street Wear'}
                          </span>
                        </div>
                        {o.usesCharge && (
                          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-sky-400 transition-all duration-200"
                              style={{width: `${Math.max(0, Math.min(100, (suitChg / suitMax) * 100))}%`}}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                      {!owned ? (
                        <span className="w-full text-center py-2 rounded-lg bg-white/5 text-[#9CA3AF] text-xs font-semibold">
                          <Lock className="w-3.5 h-3.5 inline mr-1" /> Locked in Shop / Safe
                        </span>
                      ) : equipped ? (
                        id === 'SCAVENGER_COAT' ? (
                          <span className="w-full text-center py-2 rounded-lg bg-white/10 text-[#E2DDD5] text-xs font-semibold flex items-center justify-center gap-1">
                            <Check className="w-3.5 h-3.5 text-emerald-400" /> Wearing Bunker Clothes
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onEquipOutfit('SCAVENGER_COAT')}
                            className="w-full min-h-[36px] rounded-lg bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 text-xs font-bold transition flex items-center justify-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" /> Put in Station #{index + 1} (Dock & Charge)
                          </button>
                        )
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onEquipOutfit(id)}
                            className="flex-1 min-h-[36px] rounded-lg bg-amber-500 hover:bg-amber-400 text-[#111315] text-xs font-bold transition whitespace-nowrap"
                          >
                            Take & Wear Suit
                          </button>
                          <span className="text-[11px] font-semibold text-emerald-400/90 whitespace-nowrap px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/20">
                            {suitChg >= suitMax ? 'Full' : '⚡ Docked'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-3 sm:px-4 py-2 short:py-1.5 border-t border-white/10 bg-[#14171A] flex items-center justify-between gap-2 text-xs text-[#9CA3AF] shrink-0">
          <span className="truncate">Manage your 5 suit charging stations and backup gear in bunker storage.</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] short:min-h-[32px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
