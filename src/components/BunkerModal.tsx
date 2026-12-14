import {useState} from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  BookOpen,
  Compass,
  Cpu,
  Download,
  Droplets,
  Flame,
  HeartPulse,
  Radiation,
  ShieldCheck,
  Shirt,
  Sparkles,
  Utensils,
  Wrench,
} from 'lucide-react';
import {Survivor, Upgrades, WorldState} from '../game/types';
import {
  getChapter1Status,
  getPowerBankMax,
  getSuitMaxCharge,
  getUpgradeCost,
} from '../game/world';

interface BunkerModalProps {
  world: WorldState;
  onFeed: (id: string) => void;
  onHydrate: (id: string) => void;
  onHeal: (id: string) => void;
  onDetox: (id: string) => void;
  onAutoCare: () => void;
  onTriggerPerk: (id: string) => void;
  onRepairCrisis: () => void;
  onRechargeSuit: () => void;
  onUseCafeteria: () => void;
  onUseMedbay: () => void;
  onOpenWardrobe: () => void;
  onOpenStory: () => void;
  onUpgrade: (key: keyof Upgrades) => void;
  onTravelToBunker: (bunkerId: string) => void;
  onStoreAllBackpack: () => void;
  onStartNextDay: () => void;
  onFinishChapter1?: () => void;
  onExitBunker: () => void;
}

const BUNKER_ART = '/src/assets/images/bunker_interior_panel_1797172128248.jpg';

export function BunkerModal({
  world,
  onFeed,
  onHydrate,
  onHeal,
  onDetox,
  onAutoCare,
  onTriggerPerk,
  onRepairCrisis,
  onRechargeSuit,
  onUseCafeteria,
  onUseMedbay,
  onOpenWardrobe,
  onOpenStory,
  onUpgrade,
  onTravelToBunker,
  onStoreAllBackpack,
  onStartNextDay,
  onFinishChapter1,
  onExitBunker,
}: BunkerModalProps) {
  const [tab, setTab] = useState<'SURVIVORS' | 'GEAR'>('SURVIVORS');
  const [imgError, setImgError] = useState(false);

  const inBunker = world.survivors.filter((s) => s.status === 'IN_BUNKER');
  const missing = world.survivors.filter((s) => s.status !== 'IN_BUNKER');
  const sup = world.bunkerSupplies;
  const pack = world.backpack;
  const totalCores = (sup.core ?? 0) + (pack.core ?? 0);
  const builtBunkers = world.bunkers.filter((b) => b.built);
  const suitMax = getSuitMaxCharge(world.upgrades);
  const bankMax = getPowerBankMax(world.upgrades);
  const ch1 = getChapter1Status(world);

  const activeBunker = world.bunkers.find((b) => b.id === world.activeBunkerId);
  const fuelNeeded = 1 + Math.floor(inBunker.length / 4);

  const mechanicDiscount = inBunker.some(
    (s) => s.id === 'surv_5' || s.id === 'surv_10'
  )
    ? 1
    : 0;
  const crisisScrapCost = world.crisis
    ? Math.max(1, world.crisis.scrapCost - mechanicDiscount)
    : 0;
  const crisisFuelCost = world.crisis ? world.crisis.fuelCost : 0;
  const canRepairCrisis =
    Boolean(world.crisis) &&
    sup.scrap + pack.scrap >= crisisScrapCost &&
    sup.fuel + pack.fuel >= crisisFuelCost;

  const upgradeItems: Array<{
    key: keyof Upgrades;
    name: string;
    desc: string;
    level: number;
  }> = [
    {
      key: 'powerBankLevel',
      name: 'Power Bank Storage',
      desc: `High-capacity secondary cell (+40 per level · max ${bankMax + 40})`,
      level: world.upgrades.powerBankLevel ?? 0,
    },
    {
      key: 'suitCapLevel',
      name: 'Suit Battery Cell',
      desc: `High-density radioactive shield capacitor (+40 per level · max ${suitMax + 40})`,
      level: world.upgrades.suitCapLevel ?? 0,
    },
    {
      key: 'bootsLevel',
      name: 'Exo-Pneumatic Boots',
      desc:
        world.upgrades.bootsLevel === 0
          ? 'Unlocks Double Jump and boosts movement speed'
          : 'Higher jump arc, faster sprint speed, reduced fall damage',
      level: world.upgrades.bootsLevel,
    },
    {
      key: 'maskLevel',
      name: 'Lead-Lined Mask',
      desc: 'Enhanced micro-filters reduce fallout and puddle radiation absorption',
      level: world.upgrades.maskLevel,
    },
    {
      key: 'packLevel',
      name: 'Expedition Tactical Pack',
      desc: '+6 backpack slots & +1 survivor escort capacity per level',
      level: world.upgrades.packLevel,
    },
    {
      key: 'crowbarLevel',
      name: 'Reinforced Melee Weaponry',
      desc: 'Significantly increases melee impact damage and villain core drop rates',
      level: world.upgrades.crowbarLevel,
    },
    {
      key: 'hullArmorLevel',
      name: 'Bunker Hull Reinforced Plating',
      desc: 'Hardened lead-tungsten shielding with automated passive HP restoration',
      level: world.upgrades.hullArmorLevel ?? 0,
    },
    {
      key: 'solarGridLevel',
      name: 'Solar Grid & Vehicle Dynamos',
      desc: 'Charges exploration rovers faster and accelerates bunker station output',
      level: world.upgrades.solarGridLevel ?? 0,
    },
    {
      key: 'hydroponicsLevel',
      name: 'Sub-Terra Hydroponics Bay',
      desc: 'Generates fresh rations and purified drinking water automatically every day',
      level: world.upgrades.hydroponicsLevel ?? 0,
    },
    {
      key: 'scavengerRadarLevel',
      name: 'Long-Range Scavenger Sonar',
      desc: 'Expands radar coverage to detect buried scrap, lost survivors, and villain cores',
      level: world.upgrades.scavengerRadarLevel ?? 0,
    },
  ];

  const renderConditionLabel = (s: Survivor) => {
    if (s.health < 45) return 'Critical';
    if (s.radiation >= 50) return 'Irradiated';
    if (s.hunger < 35 || s.thirst < 35) return 'Needs Rations';
    return 'Stable';
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-5xl max-h-[94dvh] bg-[#181B1E] border border-white/15 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Top scenic bunker header */}
        <div className="relative h-24 sm:h-32 short:h-14 shrink-0 bg-[#22262A] overflow-hidden">
          {!imgError ? (
            <img
              src={BUNKER_ART}
              alt="Underground Bunker Interior"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center opacity-75"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-r from-[#22262A] via-[#2D3238] to-[#181B1E]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#181B1E] via-[#181B1E]/55 to-black/30" />

          <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-4 short:px-3 short:py-1.5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] sm:text-xs font-mono-tabular text-amber-400 leading-none">
                {activeBunker?.name ?? 'Shelter 04'} · Day {world.day}
              </p>
              <h2 className="font-display text-xl sm:text-3xl short:text-lg font-bold text-[#F3EFE6] leading-none mt-0.5">
                Bunker Command & Rooms
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[10px] sm:text-xs font-mono-tabular text-[#E2DDD5] bg-[#111315]/85 border border-white/10 rounded-xl px-2.5 sm:px-3 py-1 short:py-0.5">
              <span className="flex items-center gap-1 text-amber-300">
                <Utensils className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {sup.food}
              </span>
              <span className="flex items-center gap-1 text-teal-300">
                <Droplets className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {sup.water}
              </span>
              <span className="flex items-center gap-1 text-red-300">
                <HeartPulse className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {sup.medkit}
              </span>
              <span className="flex items-center gap-1 text-lime-300">
                <Radiation className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {sup.radAway}
              </span>
              <span className="flex items-center gap-1 text-yellow-300">
                <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {sup.fuel}
              </span>
              <span className="flex items-center gap-1 text-slate-300">
                <Wrench className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {sup.scrap}
              </span>
              <span className="flex items-center gap-1 text-purple-300">
                <Cpu className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {totalCores}
              </span>
            </div>
          </div>
        </div>

        {/* Bunker Rooms Quick Strip */}
        <div className="px-3 sm:px-5 py-1.5 short:py-1 border-b border-white/10 bg-[#111315] flex items-center gap-1.5 sm:gap-2 overflow-x-auto lg:flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => {
              onRechargeSuit();
              onExitBunker();
            }}
            disabled={world.crisis?.kind === 'GENERATOR'}
            className="min-h-[34px] px-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-40 border border-sky-400/35 text-sky-200 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <BatteryCharging className="w-3.5 h-3.5" />
            Charge Dock ({Math.round(world.player.suitCharge)}/{suitMax} · Bank {Math.round(world.player.powerBankCharge ?? 0)}/{bankMax})
          </button>

          <button
            type="button"
            onClick={onUseCafeteria}
            className="min-h-[34px] px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Utensils className="w-3.5 h-3.5" />
            Cafeteria ({Math.round(world.player.hunger)}%)
          </button>

          <button
            type="button"
            onClick={onUseMedbay}
            className="min-h-[34px] px-2.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-400/35 text-red-200 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <HeartPulse className="w-3.5 h-3.5" />
            Medical Bay ({Math.ceil(world.player.hp)}/{world.player.maxHp})
          </button>

          <button
            type="button"
            onClick={onOpenWardrobe}
            className="min-h-[34px] px-2.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[#E2DDD5] text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Shirt className="w-3.5 h-3.5" />
            5 Suit Stations ({world.player.ownedOutfits.length})
          </button>

          <button
            type="button"
            onClick={onStoreAllBackpack}
            className="min-h-[34px] px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Store All Backpack
          </button>

          <button
            type="button"
            onClick={onOpenStory}
            className="min-h-[34px] px-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Story Logs
          </button>
        </div>

        {builtBunkers.length > 1 && (
          <div className="px-3 sm:px-5 py-1.5 short:py-1 border-b border-white/10 bg-[#131619] flex items-center gap-1.5 overflow-x-auto lg:flex-wrap shrink-0">
            <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1 mr-1 whitespace-nowrap">
              <Compass className="w-3.5 h-3.5" />
              Bunker Express:
            </span>
            {builtBunkers.map((b) => {
              const isCurrent = b.id === world.activeBunkerId;
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={isCurrent}
                  onClick={() => onTravelToBunker(b.id)}
                  className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-semibold border transition whitespace-nowrap ${
                    isCurrent
                      ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                      : 'bg-white/5 hover:bg-emerald-500/15 border-white/15 text-[#E2DDD5]'
                  }`}
                >
                  {b.name} {isCurrent ? '(Here)' : ''}
                </button>
              );
            })}
          </div>
        )}

        {/* Navigation tabs + quick actions */}
        <div className="px-3 sm:px-5 py-2 short:py-1.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#14171A] shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#111315] rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => setTab('SURVIVORS')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition whitespace-nowrap ${
                tab === 'SURVIVORS'
                  ? 'bg-amber-500 text-[#111315]'
                  : 'text-[#9CA3AF] hover:text-[#E2DDD5]'
              }`}
            >
              Survivors ({inBunker.length}/{world.survivors.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('GEAR')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition whitespace-nowrap ${
                tab === 'GEAR'
                  ? 'bg-amber-500 text-[#111315]'
                  : 'text-[#9CA3AF] hover:text-[#E2DDD5]'
              }`}
            >
              Workshop & Gear
            </button>
          </div>

          <div className="flex items-center gap-2">
            {tab === 'SURVIVORS' && inBunker.length > 0 && (
              <button
                type="button"
                onClick={onAutoCare}
                className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 text-xs font-semibold transition whitespace-nowrap"
              >
                Auto-Care Survivors
              </button>
            )}
            <span className="hidden sm:inline text-xs font-mono-tabular text-[#9CA3AF]">
              Overnight: {inBunker.length} Food · {inBunker.length} Water ·{' '}
              {fuelNeeded} Fuel
            </span>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 custom-scroll p-3 sm:p-5 short:p-2.5 space-y-3 sm:space-y-4">
          {(world.chapter ?? 1) === 1 && (
            <div className="bg-[#111315] border border-amber-500/30 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="space-y-1">
                <p className="text-xs font-bold text-amber-300">
                  Chapter 1 Finale Requirements (Day 50 → Chapter 2 Desert)
                </p>
                <div className="flex flex-wrap gap-2 text-[11px] font-mono-tabular">
                  <span className={ch1.dayOk ? 'text-emerald-400' : 'text-[#9CA3AF]'}>
                    {ch1.dayOk ? '✓' : '○'} Day {ch1.day}/50
                  </span>
                  <span className={ch1.bunkersOk ? 'text-emerald-400' : 'text-[#9CA3AF]'}>
                    {ch1.bunkersOk ? '✓' : '○'} Bunkers {ch1.builtBunkers}/2
                  </span>
                  <span className={ch1.survivorsOk ? 'text-emerald-400' : 'text-[#9CA3AF]'}>
                    {ch1.survivorsOk ? '✓' : '○'} Survivors {ch1.survivorsSaved}/{ch1.totalSurvivors}
                  </span>
                  <span className={ch1.suitsOk ? 'text-emerald-400' : 'text-[#9CA3AF]'}>
                    {ch1.suitsOk ? '✓' : '○'} Suits {ch1.suitsUnlocked}/5
                  </span>
                  <span className={ch1.upgradesOk ? 'text-emerald-400' : 'text-[#9CA3AF]'}>
                    {ch1.upgradesOk ? '✓' : '○'} Min Upgrade Lv.{ch1.minUpgradeLevel}/25
                  </span>
                </div>
              </div>
              {ch1.canFinish && onFinishChapter1 && (
                <button
                  type="button"
                  onClick={onFinishChapter1}
                  className="min-h-[36px] px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#111315] font-bold text-xs transition whitespace-nowrap"
                >
                  Launch Day 50 Finale →
                </button>
              )}
            </div>
          )}

          {world.crisis && (
            <div className="bg-red-950/60 border border-red-500/50 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-red-200">
                    CRITICAL FAILURE: {world.crisis.title}
                  </h3>
                  <p className="text-xs text-red-100/80 mt-0.5">
                    {world.crisis.desc}
                  </p>
                  <p className="text-[11px] font-mono-tabular text-amber-300 mt-1">
                    Repair Cost: {crisisScrapCost} Scrap · {crisisFuelCost} Fuel
                    {mechanicDiscount > 0 ? ' (Mechanic discount applied)' : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={!canRepairCrisis}
                onClick={onRepairCrisis}
                className="min-h-[38px] px-4 rounded-lg bg-red-500 hover:bg-red-400 disabled:bg-white/10 disabled:text-white/35 text-white text-xs font-bold transition whitespace-nowrap"
              >
                Repair System
              </button>
            </div>
          )}

          {tab === 'SURVIVORS' ? (
            <>
              {inBunker.length === 0 ? (
                <div className="border border-white/10 rounded-xl p-5 text-center bg-[#14171A]">
                  <p className="text-sm font-semibold text-[#E2DDD5]">
                    No survivors inside bunkers yet
                  </p>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    Search high rooftops and underground subway tunnels across the town, then guide survivors back inside.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {inBunker.map((s) => (
                    <div
                      key={s.id}
                      className="bg-[#14171A] border border-white/10 rounded-xl p-3 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3 h-7 rounded-sm shrink-0"
                            style={{backgroundColor: s.coatColor}}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#F3EFE6] truncate">
                              {s.name}
                            </p>
                            <p className="text-xs text-[#9CA3AF] truncate">
                              {s.role} · {renderConditionLabel(s)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(s.helpedToday)}
                          onClick={() => onTriggerPerk(s.id)}
                          className="min-h-[30px] px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 border border-emerald-400/35 text-emerald-300 text-[11px] font-semibold flex items-center gap-1 transition whitespace-nowrap shrink-0"
                        >
                          <Sparkles className="w-3 h-3" />
                          {s.helpedToday ? 'Helped Today' : 'Ask Help'}
                        </button>
                      </div>

                      <p className="text-[11px] text-sky-300/90 bg-sky-500/10 border border-sky-400/20 rounded-md px-2 py-1">
                        {s.perkDesc}
                      </p>

                      <div className="grid grid-cols-3 gap-2 text-[11px] font-mono-tabular text-[#D6CFC2]">
                        <div>
                          <div className="flex justify-between mb-0.5">
                            <span>Food</span>
                            <span>{s.hunger}%</span>
                          </div>
                          <div className="h-1.5 bg-white/10 rounded-sm overflow-hidden">
                            <div
                              className="h-full bg-amber-500"
                              style={{width: `${s.hunger}%`}}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between mb-0.5">
                            <span>Water</span>
                            <span>{s.thirst}%</span>
                          </div>
                          <div className="h-1.5 bg-white/10 rounded-sm overflow-hidden">
                            <div
                              className="h-full bg-teal-400"
                              style={{width: `${s.thirst}%`}}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between mb-0.5">
                            <span>Rad</span>
                            <span>{s.radiation}%</span>
                          </div>
                          <div className="h-1.5 bg-white/10 rounded-sm overflow-hidden">
                            <div
                              className="h-full bg-lime-500"
                              style={{width: `${s.radiation}%`}}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5">
                        <button
                          type="button"
                          disabled={sup.food <= 0 || s.hunger >= 100}
                          onClick={() => onFeed(s.id)}
                          className="min-h-[34px] rounded-lg bg-white/5 hover:bg-amber-500/20 disabled:opacity-35 text-[11px] font-semibold text-amber-300 transition"
                        >
                          Feed
                        </button>
                        <button
                          type="button"
                          disabled={sup.water <= 0 || s.thirst >= 100}
                          onClick={() => onHydrate(s.id)}
                          className="min-h-[34px] rounded-lg bg-white/5 hover:bg-teal-500/20 disabled:opacity-35 text-[11px] font-semibold text-teal-300 transition"
                        >
                          Water
                        </button>
                        <button
                          type="button"
                          disabled={sup.medkit <= 0 || s.health >= 100}
                          onClick={() => onHeal(s.id)}
                          className="min-h-[34px] rounded-lg bg-white/5 hover:bg-red-500/20 disabled:opacity-35 text-[11px] font-semibold text-red-300 transition"
                        >
                          Treat
                        </button>
                        <button
                          type="button"
                          disabled={sup.radAway <= 0 || s.radiation <= 0}
                          onClick={() => onDetox(s.id)}
                          className="min-h-[34px] rounded-lg bg-white/5 hover:bg-lime-500/20 disabled:opacity-35 text-[11px] font-semibold text-lime-300 transition"
                        >
                          Detox
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {missing.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-semibold text-[#9CA3AF] mb-2">
                    Still Missing in Town ({missing.length})
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {missing.map((m) => (
                      <div
                        key={m.id}
                        className="bg-[#111315] border border-white/10 rounded-lg px-2.5 py-2 text-xs"
                      >
                        <p className="font-semibold text-[#D6CFC2] truncate">{m.name}</p>
                        <p className="text-[11px] text-[#9CA3AF] truncate">{m.district}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-purple-500/10 border border-purple-400/30 px-3 py-2 text-xs text-purple-200 flex items-center justify-between gap-2">
                <span>
                  Defeat wasteland hounds, stalkers, spitters, raiders, and tunnel crawlers to harvest Villain Cores for upgrades.
                </span>
                <span className="font-mono-tabular font-bold text-purple-300 shrink-0">
                  {totalCores} Cores
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {upgradeItems.map((u) => {
                  const maxed = u.level >= 75;
                  const cost = getUpgradeCost(u.level);
                  const canAfford =
                    !maxed &&
                    sup.scrap >= cost.scrap &&
                    sup.fuel >= cost.fuel &&
                    totalCores >= cost.core;
                  return (
                    <div
                      key={u.key}
                      className="bg-[#14171A] border border-white/10 rounded-xl p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#F3EFE6]">
                            {u.name}
                          </h3>
                          <span className="font-mono-tabular text-xs text-amber-400">
                            Lv {u.level}/75
                          </span>
                        </div>
                        <p className="text-xs text-[#9CA3AF] mt-1">{u.desc}</p>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-xs text-[#D6CFC2]">
                          {maxed
                            ? 'Maximum Level'
                            : `Cost: ${cost.scrap} Scrap · ${cost.fuel} Fuel · ${cost.core} Core${cost.core > 1 ? 's' : ''}`}
                        </span>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onUpgrade(u.key)}
                          className="min-h-[38px] px-3.5 rounded-lg bg-amber-500 text-[#111315] hover:bg-amber-400 disabled:bg-white/10 disabled:text-white/35 text-xs font-semibold transition whitespace-nowrap"
                        >
                          {maxed ? 'Maxed' : 'Upgrade'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-3 sm:px-5 py-2.5 short:py-1.5 border-t border-white/10 bg-[#14171A] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="hidden sm:flex short:hidden lg:flex items-center gap-2 text-xs text-[#9CA3AF]">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              HP {Math.ceil(world.player.hp)}/{world.player.maxHp}. Next Day refreshes loot & heals at bunker.
            </span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onExitBunker}
              className="min-h-[38px] short:min-h-[34px] px-3.5 sm:px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] text-xs font-semibold transition whitespace-nowrap"
            >
              {world.scene === 'BUNKER_INTERIOR' ? 'Back Inside Bunker' : 'Return to Town'}
            </button>
            <button
              type="button"
              disabled={(world.player.sleepCooldownTimer ?? 0) > 0}
              onClick={onStartNextDay}
              className="min-h-[38px] short:min-h-[34px] px-3.5 sm:px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:hover:bg-amber-500 text-[#111315] text-xs font-bold transition whitespace-nowrap"
            >
              {(world.player.sleepCooldownTimer ?? 0) > 0
                ? `Awake Cooldown (${Math.ceil(world.player.sleepCooldownTimer!)}s)`
                : `Rest & Start Day ${world.day + 1}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
