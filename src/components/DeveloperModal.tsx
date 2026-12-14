import {useState} from 'react';
import {
  Check,
  Compass,
  KeyRound,
  Moon,
  Pickaxe,
  ShieldAlert,
  Shirt,
  Sparkles,
  Sun,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {OutfitId, Upgrades, WeaponId, WorldState} from '../game/types';
import {
  createDesertTravelerCandidate,
  emptyDesertResources,
  getPowerBankMax,
  getSuitMaxCharge,
} from '../game/world';

interface DeveloperModalProps {
  world: WorldState;
  onUpdate: () => void;
  onClose: () => void;
  onTriggerVictory: () => void;
  onSwitchChapter: (chapter: 1 | 2) => void;
}

const ALL_UPGRADE_KEYS: (keyof Upgrades)[] = [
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

const ALL_OUTFITS: OutfitId[] = [
  'SCAVENGER_COAT',
  'HAZMAT_SUIT',
  'RIOT_ARMOR',
  'RUNNER_PARKA',
  'EXO_SUIT',
];

const ALL_WEAPONS: WeaponId[] = [
  'CROWBAR',
  'BASEBALL_BAT',
  'MACHETE',
  'PISTOL',
  'SHOTGUN',
  'RIFLE',
];

export function DeveloperModal({
  world,
  onUpdate,
  onClose,
  onTriggerVictory,
  onSwitchChapter,
}: DeveloperModalProps) {
  // Encoded password '789123LOKI' -> btoa('789123LOKI') === 'Nzg5MTIzTE9LSQ=='
  const encodedPass = 'Nzg5MTIzTE9LSQ==';
  const [inputPass, setInputPass] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isCh2 = world.chapter === 2;
  const [targetDay, setTargetDay] = useState(String(world.day));
  const [targetFuel, setTargetFuel] = useState(
    String(isCh2 ? world.tentStorage?.coal ?? 0 : world.bunkerSupplies.fuel)
  );
  const [targetScrap, setTargetScrap] = useState(
    String(isCh2 ? world.tentStorage?.stone ?? 0 : world.bunkerSupplies.scrap)
  );
  const [targetCaps, setTargetCaps] = useState(
    String(isCh2 ? world.tentStorage?.iron ?? 0 : world.caps)
  );
  const [targetCores, setTargetCores] = useState(
    String(isCh2 ? world.tentStorage?.forgedTools ?? 0 : world.bunkerSupplies.core ?? 0)
  );

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2600);
  };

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

  const handleSetAllUpgrades = (level: number) => {
    for (const k of ALL_UPGRADE_KEYS) {
      world.upgrades[k] = level;
    }
    if (isCh2 && level === 0) {
      world.tentStorageLevel = 0;
    }
    world.player.suitMaxCharge = getSuitMaxCharge(world.upgrades);
    world.player.powerBankMax = isCh2 ? 0 : getPowerBankMax(world.upgrades);
    onUpdate();
    notify(`All upgrades set to Lv.${level}.`);
  };

  const handleUnlockAllGear = () => {
    const sMax = getSuitMaxCharge(world.upgrades);
    world.player.ownedOutfits = [...ALL_OUTFITS];
    world.player.ownedWeapons = [...ALL_WEAPONS];
    world.player.ammo = Math.max(world.player.ammo, 99);
    for (const k of ALL_OUTFITS) {
      world.player.suitCharges[k] = sMax;
    }
    onUpdate();
    notify('All 5 suits & 6 weapons unlocked!');
  };

  const handleCompleteBunkersAndSurvivors = () => {
    for (const b of world.bunkers) {
      b.built = true;
    }
    for (const s of world.survivors) {
      s.status = 'IN_BUNKER';
      s.homeBunkerId = world.bunkers[0]?.id ?? 'bunker_04';
      s.health = 100;
      s.hunger = 100;
      s.thirst = 100;
      s.radiation = 0;
    }
    world.totalRescuedAllTime = Math.max(world.totalRescuedAllTime, world.survivors.length);
    onUpdate();
    notify('All 12 survivors saved & all bunkers built!');
  };

  const handleSetDay = (d: number) => {
    world.day = Math.max(1, Math.min(999, d));
    setTargetDay(String(world.day));
    if (!isCh2 && world.day >= 49) {
      world.hazards = [];
      world.player.radiation = 0;
      world.stormActive = false;
      world.crisis = null;
    }
    onUpdate();
    notify(`Day set to ${world.day}.`);
  };

  const handleApplyResources = () => {
    if (isCh2) {
      const chest = world.tentStorage ?? emptyDesertResources();
      world.tentStorage = chest;
      chest.stone = Math.max(0, parseInt(targetScrap, 10) || 0);
      chest.coal = Math.max(0, parseInt(targetFuel, 10) || 0);
      chest.iron = Math.max(0, parseInt(targetCaps, 10) || 0);
      chest.forgedTools = Math.max(0, parseInt(targetCores, 10) || 0);
      onUpdate();
      notify('Tent Chest Stone, Coal, Iron & Toolkits updated!');
    } else {
      world.bunkerSupplies.fuel = Math.max(0, parseInt(targetFuel, 10) || 0);
      world.bunkerSupplies.scrap = Math.max(0, parseInt(targetScrap, 10) || 0);
      world.caps = Math.max(0, parseInt(targetCaps, 10) || 0);
      world.bunkerSupplies.core = Math.max(0, parseInt(targetCores, 10) || 0);
      onUpdate();
      notify('Fuel, Scrap, Caps & Cores updated!');
    }
  };

  const handleMaxResources = () => {
    world.caps = 9999;
    world.bunkerSupplies.scrap = 999;
    world.bunkerSupplies.fuel = 250;
    world.bunkerSupplies.food = 150;
    world.bunkerSupplies.water = 150;
    world.bunkerSupplies.medkit = 50;
    world.bunkerSupplies.radAway = 50;
    world.bunkerSupplies.core = 250;
    setTargetCaps('9999');
    setTargetScrap('999');
    setTargetFuel('250');
    setTargetCores('250');
    onUpdate();
    notify('All bunker supplies filled!');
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
    world.player.sleepCooldownTimer = 0;
    for (const k of ALL_OUTFITS) {
      world.player.suitCharges[k] = sMax;
    }
    onUpdate();
    notify('Health, battery & stamina restored!');
  };

  const handleDesertFillMaterials = () => {
    const chest = world.tentStorage ?? emptyDesertResources();
    world.tentStorage = chest;
    chest.stone += 120;
    chest.coal += 80;
    chest.iron += 60;
    chest.forgedTools += 15;
    chest.food += 30;
    chest.water += 30;
    setTargetScrap(String(chest.stone));
    setTargetFuel(String(chest.coal));
    setTargetCaps(String(chest.iron));
    setTargetCores(String(chest.forgedTools));
    onUpdate();
    notify('Added Stone, Coal, Iron, Toolkits & Rations to Tent!');
  };

  const handleDesertMaxShovel = () => {
    world.desertToolTier = 4;
    onUpdate();
    notify('Shovel forged to Tier 4 (Steel Master)!');
  };

  const handleDesertFinishBuilds = () => {
    let count = 0;
    for (const db of world.desertBuildings ?? []) {
      if (db.constructing) {
        db.constructing = false;
        db.buildTimeRemaining = 0;
        db.built = true;
        db.level = db.buildTargetLevel ?? Math.max(1, db.level + 1);
        count += 1;
      }
    }
    onUpdate();
    notify(count > 0 ? `Completed ${count} active builds!` : 'No active construction running.');
  };

  const handleDesertSpawnVisitor = () => {
    if (!world.desertTravelers) world.desertTravelers = [];
    const trav = createDesertTravelerCandidate(
      Math.floor(Math.random() * 1000),
      true
    );
    world.desertTravelers.push(trav);
    onUpdate();
    notify(`${trav.name} (${trav.role}) spawned near camp!`);
  };

  const handleDesertSetTime = (mode: 'DAWN' | 'NIGHT') => {
    const dur = Math.max(60, world.dayDuration || 180);
    world.dayTimeLeft = mode === 'DAWN' ? dur : Math.round(dur * 0.16);
    onUpdate();
    notify(mode === 'DAWN' ? 'Time set to Dawn.' : 'Time set to Night.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-1.5 sm:p-3 safe-hud-padding">
      <div className="w-full max-w-2xl max-h-[94dvh] bg-[#181B1E] border border-amber-500/35 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Compact Header (fits 19.5:9 landscape & portrait cleanly) */}
        <div className="px-3.5 py-2 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#F3EFE6] leading-none">
                Developer Console
              </h2>
              <p className="text-[10px] font-mono-tabular text-[#9CA3AF]">
                Ch.{world.chapter ?? 1} · Day {world.day}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {feedback && (
              <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-md px-2 py-0.5 max-w-[180px] truncate">
                {feedback}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close developer console"
              className="min-w-[32px] min-h-[32px] rounded-lg bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body designed for compact 19.5:9 screens */}
        <div className="flex-1 overflow-y-auto custom-scroll p-2.5 sm:p-3 space-y-2">
          {!authenticated ? (
            <form onSubmit={handleLogin} className="space-y-2.5 max-w-sm mx-auto py-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#D6CFC2]">
                  Developer Password Required
                </label>
                <input
                  type="password"
                  value={inputPass}
                  onChange={(e) => setInputPass(e.target.value)}
                  placeholder="Enter password..."
                  className="w-full min-h-[38px] px-3 rounded-xl bg-[#111315] border border-white/15 text-[#F3EFE6] text-xs focus:outline-none focus:border-amber-400 font-mono"
                  autoFocus
                />
              </div>

              {errorMsg && (
                <div className="p-2 rounded-lg bg-red-500/15 border border-red-500/30 text-[11px] text-red-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-red-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[38px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs transition"
              >
                Unlock Console
              </button>
            </form>
          ) : (
            <>
              {/* Quick Actions Grid */}
              {isCh2 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={handleDesertFillMaterials}
                    className="min-h-[32px] px-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">+Stone/Coal/Iron</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDesertMaxShovel}
                    className="min-h-[32px] px-2 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 border border-orange-400/40 text-orange-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <Pickaxe className="w-3.5 h-3.5 text-orange-300 shrink-0" />
                    <span className="truncate">Tier 4 Shovel</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDesertFinishBuilds}
                    className="min-h-[32px] px-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span className="truncate">Finish Builds</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDesertSpawnVisitor}
                    className="min-h-[32px] px-2 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <Users className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                    <span className="truncate">Spawn Traveler</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDesertSetTime('DAWN')}
                    className="min-h-[32px] px-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <Sun className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span className="truncate">Set Dawn</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDesertSetTime('NIGHT')}
                    className="min-h-[32px] px-2 rounded-lg bg-slate-500/20 hover:bg-slate-500/30 border border-slate-400/40 text-slate-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <Moon className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                    <span className="truncate">Set Night</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetAllUpgrades(0)}
                    className="col-span-2 sm:col-span-3 min-h-[30px] px-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-400/35 text-red-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <span>Reset All Upgrades to Lv.0</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSetAllUpgrades(75)}
                    className="min-h-[32px] px-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">Upgrades Max (75)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSetAllUpgrades(25)}
                    className="min-h-[32px] px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">Upgrades Lv.25</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleUnlockAllGear}
                    className="min-h-[32px] px-2 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <Shirt className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                    <span className="truncate">Unlock 5 Suits+Guns</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCompleteBunkersAndSurvivors}
                    className="min-h-[32px] px-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <Users className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span className="truncate">Save All & Bunkers</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleFullRestore}
                    className="min-h-[32px] px-2 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <Check className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                    <span className="truncate">Full HP & Battery</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleMaxResources}
                    className="min-h-[32px] px-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition"
                  >
                    <Zap className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span className="truncate">Max All Resources</span>
                  </button>
                </div>
              )}

              {/* Set Resources */}
              <div className="bg-[#111315] border border-white/10 rounded-xl p-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#D6CFC2]">
                    {isCh2 ? 'Set Tent Chest Materials' : 'Set Resource Amounts'}
                  </span>
                  <button
                    type="button"
                    onClick={handleApplyResources}
                    className="min-h-[26px] px-2.5 rounded-md bg-sky-500 hover:bg-sky-400 text-[#111315] font-bold text-[10px] transition"
                  >
                    Apply Values
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  <label className="text-[10px] text-[#9CA3AF]">
                    {isCh2 ? 'Stone' : 'Scrap'}
                    <input
                      type="number"
                      min="0"
                      value={targetScrap}
                      onChange={(e) => setTargetScrap(e.target.value)}
                      className="mt-0.5 w-full min-h-[28px] px-2 rounded-md bg-black/50 border border-white/15 text-[#F3EFE6] text-[11px] font-mono"
                    />
                  </label>
                  <label className="text-[10px] text-[#9CA3AF]">
                    {isCh2 ? 'Coal' : 'Fuel'}
                    <input
                      type="number"
                      min="0"
                      value={targetFuel}
                      onChange={(e) => setTargetFuel(e.target.value)}
                      className="mt-0.5 w-full min-h-[28px] px-2 rounded-md bg-black/50 border border-white/15 text-[#F3EFE6] text-[11px] font-mono"
                    />
                  </label>
                  <label className="text-[10px] text-[#9CA3AF]">
                    {isCh2 ? 'Iron' : 'Caps'}
                    <input
                      type="number"
                      min="0"
                      value={targetCaps}
                      onChange={(e) => setTargetCaps(e.target.value)}
                      className="mt-0.5 w-full min-h-[28px] px-2 rounded-md bg-black/50 border border-white/15 text-[#F3EFE6] text-[11px] font-mono"
                    />
                  </label>
                  <label className="text-[10px] text-[#9CA3AF]">
                    {isCh2 ? 'Tools' : 'Cores'}
                    <input
                      type="number"
                      min="0"
                      value={targetCores}
                      onChange={(e) => setTargetCores(e.target.value)}
                      className="mt-0.5 w-full min-h-[28px] px-2 rounded-md bg-black/50 border border-white/15 text-[#F3EFE6] text-[11px] font-mono"
                    />
                  </label>
                </div>
              </div>

              {/* Set Day + Chapter Switch */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="bg-[#111315] border border-white/10 rounded-xl p-2 space-y-1.5">
                  <span className="text-[11px] font-semibold text-[#D6CFC2] block">
                    {isCh2 ? 'Set Day' : 'Set Day & Cutscene'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="1"
                      max="999"
                      value={targetDay}
                      onChange={(e) => setTargetDay(e.target.value)}
                      className="w-16 min-h-[28px] px-2 rounded-md bg-black/50 border border-white/15 text-[#F3EFE6] text-[11px] font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => handleSetDay(parseInt(targetDay, 10) || 1)}
                      className="min-h-[28px] px-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-[10px] transition"
                    >
                      Set Day
                    </button>
                    {!isCh2 && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSetDay(49)}
                          className="min-h-[28px] px-2 rounded-md bg-purple-500/25 hover:bg-purple-500/35 border border-purple-400/40 text-purple-200 font-semibold text-[10px] transition"
                        >
                          Day 49
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleSetDay(50);
                            onTriggerVictory();
                          }}
                          className="min-h-[28px] px-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] transition"
                        >
                          Day 50 Anim
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="bg-[#111315] border border-white/10 rounded-xl p-2 space-y-1.5">
                  <span className="text-[11px] font-semibold text-[#D6CFC2] flex items-center gap-1">
                    <Compass className="w-3.5 h-3.5 text-amber-400" />
                    Switch Chapter
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSwitchChapter(1)}
                      className={`min-h-[28px] px-2 rounded-md border text-[11px] font-bold transition ${
                        !isCh2
                          ? 'bg-amber-500 text-[#111315] border-amber-400'
                          : 'bg-white/5 hover:bg-white/10 text-[#E2DDD5] border-white/15'
                      }`}
                    >
                      Ch.1 · Bunker
                    </button>
                    <button
                      type="button"
                      onClick={() => onSwitchChapter(2)}
                      className={`min-h-[28px] px-2 rounded-md border text-[11px] font-bold transition ${
                        isCh2
                          ? 'bg-amber-500 text-[#111315] border-amber-400'
                          : 'bg-white/5 hover:bg-white/10 text-[#E2DDD5] border-white/15'
                      }`}
                    >
                      Ch.2 · Desert
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Compact Footer */}
        <div className="px-3.5 py-1.5 border-t border-white/10 bg-[#14171A] flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[30px] px-4 rounded-lg bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
