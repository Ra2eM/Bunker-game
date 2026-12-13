import {BatteryCharging, Check, Lock, ShieldAlert, Shirt, X} from 'lucide-react';
import {OUTFITS, RARITY_META} from '../game/items';
import {OutfitId, WorldState} from '../game/types';
import {getPowerBankMax, getSuitMaxCharge} from '../game/world';

interface WardrobeModalProps {
  world: WorldState;
  onEquipOutfit: (outfitId: OutfitId) => void;
  onRechargeSuit: () => void;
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
  onRechargeSuit,
  onClose,
}: WardrobeModalProps) {
  const p = world.player;
  const generatorBroken = world.crisis?.kind === 'GENERATOR';
  const suitMax = getSuitMaxCharge(world.upgrades);
  const bankMax = getPowerBankMax(world.upgrades);
  const bankCharge = p.powerBankCharge ?? 0;
  const fullyCharged = p.suitCharge >= suitMax && bankCharge >= bankMax;

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-3xl max-h-full bg-[#181B1E] border border-white/15 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/35 flex items-center justify-center text-sky-400">
              <Shirt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-[#F3EFE6] leading-none">
                Bunker Outfits & Rad-Suits
              </h2>
              <p className="text-xs font-mono-tabular text-[#9CA3AF] mt-0.5">
                Suit Battery: {Math.round(p.suitCharge)}/{suitMax} · Power Bank: {Math.round(bankCharge)}/{bankMax} · Radiation: {Math.round(p.radiation)}%
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {world.scene === 'BUNKER_INTERIOR' && (
              <button
                type="button"
                disabled={generatorBroken || fullyCharged}
                onClick={() => {
                  onRechargeSuit();
                  onClose();
                }}
                className="min-h-[38px] px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-40 border border-sky-400/40 text-sky-200 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
              >
                <BatteryCharging className="w-4 h-4" />
                {generatorBroken
                  ? 'Generator Fault'
                  : fullyCharged
                  ? 'Suit & Bank Full'
                  : 'Charge Suit & Bank'}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close wardrobe"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Outfit Cards */}
        <div className="flex-1 custom-scroll p-3 sm:p-5 space-y-3">
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Leaving the bunker without a charged Radiation Suit drains HP fast in the fallout. Recharge your suit at the Airlock Suit Dock or buy Fuel/Battery Cells.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ALL_OUTFIT_IDS.map((id) => {
              const o = OUTFITS[id];
              const rarity = RARITY_META[o.rarity];
              const owned = p.ownedOutfits.includes(id);
              const equipped = p.equippedOutfit === id;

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
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-4 h-8 rounded-sm border border-white/20 shrink-0"
                          style={{backgroundColor: o.jacketColor}}
                        />
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-sm font-bold text-[#F3EFE6]">
                              {o.name}
                            </h3>
                            <span
                              className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase"
                              style={{
                                color: rarity.color,
                                backgroundColor: rarity.bg,
                              }}
                            >
                              {rarity.label}
                            </span>
                          </div>
                          <p className="text-xs text-[#9CA3AF] mt-0.5">{o.desc}</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] font-mono-tabular text-[#D6CFC2]">
                      <span>
                        Rad Shield:{' '}
                        <strong
                          className={
                            o.radShield === 0 ? 'text-red-400' : 'text-emerald-300'
                          }
                        >
                          {Math.round(o.radShield * 100)}%
                        </strong>
                      </span>
                      <span>
                        Max HP: <strong>+{o.maxHpBonus}</strong>
                      </span>
                      <span>
                        Speed:{' '}
                        <strong>
                          {o.speedBonus >= 0 ? `+${o.speedBonus}` : o.speedBonus}
                        </strong>
                      </span>
                      <span>
                        Armor: <strong>{Math.round(o.damageReduction * 100)}%</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end">
                    {!owned ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 text-[#9CA3AF] text-xs font-semibold">
                        <Lock className="w-3.5 h-3.5" />
                        Find in Safes or Shops
                      </span>
                    ) : equipped ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 text-xs font-bold">
                        <Check className="w-3.5 h-3.5" />
                        Equipped
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onEquipOutfit(id)}
                        className="min-h-[36px] px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#111315] text-xs font-bold transition whitespace-nowrap"
                      >
                        Wear Outfit
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-white/10 bg-[#14171A] flex items-center justify-between gap-2 text-xs text-[#9CA3AF]">
          <span>Unlock rare outfits in Hardware/Pharmacy shops or high-rarity containers.</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
