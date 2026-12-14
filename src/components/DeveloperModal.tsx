import {useState} from 'react';
import {Check, KeyRound, ShieldAlert, Sparkles, X, Zap} from 'lucide-react';
import {OutfitId, Upgrades, WorldState} from '../game/types';
import {getPowerBankMax, getSuitMaxCharge} from '../game/world';

interface DeveloperModalProps {
  world: WorldState;
  onUpdate: () => void;
  onClose: () => void;
  onTriggerVictory: () => void;
}

export function DeveloperModal({
  world,
  onUpdate,
  onClose,
  onTriggerVictory,
}: DeveloperModalProps) {
  // Encoded password '789123LOKI' -> btoa('789123LOKI') is 'Nzg5MTIzTE9LSQ=='
  const encodedPass = 'Nzg5MTIzTE9LSQ==';
  const [inputPass, setInputPass] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [targetDayInput, setTargetDayInput] = useState(String(world.day));

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const decoded = atob(encodedPass);
      if (inputPass.trim() === decoded) {
        setAuthenticated(true);
        setErrorMsg(null);
      } else {
        setErrorMsg('Incorrect developer password.');
      }
    } catch {
      setErrorMsg('Authentication error.');
    }
  };

  const handleMaxUpgrades = () => {
    const keys: (keyof Upgrades)[] = [
      'bootsLevel',
      'maskLevel',
      'packLevel',
      'crowbarLevel',
      'powerBankLevel',
      'suitCapLevel',
      'hullArmorLevel',
      'solarGridLevel',
      'hydroponicsLevel',
      'scavengerRadarLevel',
    ];
    for (const k of keys) {
      world.upgrades[k] = 75;
    }
    world.player.suitMaxCharge = getSuitMaxCharge(world.upgrades);
    world.player.powerBankMax = getPowerBankMax(world.upgrades);
    onUpdate();
  };

  const handleSetDay = (d: number) => {
    world.day = Math.max(1, Math.min(999, d));
    if (world.day >= 500) {
      world.hazards = [];
      world.player.radiation = 0;
    }
    if (world.day >= 501) {
      onTriggerVictory();
      return;
    }
    onUpdate();
  };

  const handleResources = () => {
    world.caps += 9999;
    world.bunkerSupplies.scrap += 999;
    world.bunkerSupplies.fuel += 99;
    world.bunkerSupplies.food += 99;
    world.bunkerSupplies.water += 99;
    world.bunkerSupplies.medkit += 50;
    world.bunkerSupplies.radAway += 50;
    world.bunkerSupplies.core = (world.bunkerSupplies.core ?? 0) + 50;
    onUpdate();
  };

  const handleFullRestore = () => {
    const sMax = getSuitMaxCharge(world.upgrades);
    const bMax = getPowerBankMax(world.upgrades);
    world.player.hp = world.player.maxHp;
    world.player.hunger = 100;
    world.player.stamina = 100;
    world.player.radiation = 0;
    world.player.suitCharge = sMax;
    world.player.powerBankCharge = bMax;
    if (world.player.suitCharges) {
      for (const k of Object.keys(world.player.suitCharges)) {
        (world.player.suitCharges as any)[k] = sMax;
      }
    }
    onUpdate();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-lg bg-[#181B1E] border border-amber-500/30 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#F3EFE6] leading-none">
                Developer Admin Console
              </h2>
              <p className="text-[11px] font-mono-tabular text-[#9CA3AF] mt-0.5">
                Restricted Sandbox & Cheat Menu
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close developer console"
            className="min-w-[36px] min-h-[36px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-4">
          {!authenticated ? (
            <form onSubmit={handleLogin} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#D6CFC2]">
                  Enter Developer Password:
                </label>
                <input
                  type="password"
                  value={inputPass}
                  onChange={(e) => setInputPass(e.target.value)}
                  placeholder="Enter secure password..."
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#111315] border border-white/15 text-[#F3EFE6] text-sm focus:outline-none focus:border-amber-400 font-mono"
                  autoFocus
                />
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-lg bg-red-500/15 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[42px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs transition"
              >
                Authenticate Developer Access
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Developer access verified. Full privileges unlocked.</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleMaxUpgrades}
                  className="min-h-[40px] px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Upgrade All to Max (75)
                </button>

                <button
                  type="button"
                  onClick={handleResources}
                  className="min-h-[40px] px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Zap className="w-4 h-4 text-sky-400" />
                  Max Caps, Scrap & Fuel
                </button>

                <button
                  type="button"
                  onClick={handleFullRestore}
                  className="min-h-[40px] px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Check className="w-4 h-4 text-emerald-400" />
                  Full Health & Battery
                </button>

                <button
                  type="button"
                  onClick={() => handleSetDay(500)}
                  className="min-h-[40px] px-3 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  Jump to Day 500 (Max City)
                </button>
              </div>

              <div className="bg-[#111315] border border-white/10 rounded-xl p-3 space-y-2">
                <p className="text-xs font-semibold text-[#D6CFC2]">
                  Set Custom Day / Test Ending
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="999"
                    value={targetDayInput}
                    onChange={(e) => setTargetDayInput(e.target.value)}
                    className="w-24 min-h-[36px] px-3 rounded-lg bg-black/40 border border-white/15 text-[#F3EFE6] text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => handleSetDay(parseInt(targetDayInput) || 1)}
                    className="flex-1 min-h-[36px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs transition"
                  >
                    Set Day & Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetDay(501)}
                    className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition whitespace-nowrap"
                  >
                    Day 501 Victory
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-white/10 bg-[#14171A] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
