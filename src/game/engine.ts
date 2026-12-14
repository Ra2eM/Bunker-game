import {
  ALL_STATION_OUTFITS,
  drawHumanSprite,
  enterBunkerScene,
  enterShopScene,
  enterTentScene,
  getBunkerRoomTitle,
  renderInterior,
  stepInterior,
} from './interiors';
import {OUTFITS, RARITY_META, WEAPONS} from './items';
import {sound} from './sound';
import {
  ActiveChargingState,
  BunkerCrisis,
  DigSite,
  Hazard,
  HudSnapshot,
  InputState,
  Platform,
  ShopId,
  SupplyKind,
  Survivor,
  TownInteraction,
  Upgrades,
  WorldState,
} from './types';
import {
  addSupply,
  createDesertTravelerCandidate,
  createDigSites,
  createHazards,
  createSupplyNodes,
  DESERT_DAY_DURATION,
  DESERT_TENT_X,
  emptyDesertResources,
  getBackpackCap,
  getDesertCivilizationScore,
  getDesertToolName,
  getDesertTravelerSpawnChance,
  getDistrictName,
  getMaxEscort,
  getPowerBankMax,
  getSuitMaxCharge,
  GROUND_Y,
  SUBWAY_PORTALS,
  sumDesertResources,
  sumSupplies,
  TUNNEL_FLOOR_Y,
} from './world';

export const VIRTUAL_HEIGHT = 540;

const GRAVITY = 1480;
const MAX_FALL = 700;
const BASE_SPEED = 240;
const BASE_JUMP = 595;

export function getDesertSatchelCap(upgrades: Upgrades): number {
  return 24 + upgrades.packLevel * 10;
}

export function getDesertPhaseInfo(world: WorldState): {
  progress: number;
  isNight: boolean;
  dayPhaseLabel: string;
  nightFactor: number;
} {
  const dur = Math.max(1, world.dayDuration || DESERT_DAY_DURATION);
  const progress = 1 - Math.max(0, Math.min(1, world.dayTimeLeft / dur));
  const isNight = progress >= 0.78;
  const dayPhaseLabel =
    progress < 0.16
      ? 'Dawn'
      : progress < 0.62
      ? 'Daylight'
      : progress < 0.78
      ? 'Sunset'
      : 'Night';
  const nightFactor =
    progress < 0.62
      ? 0
      : progress < 0.86
      ? (progress - 0.62) / 0.24
      : 1;
  return {progress, isNight, dayPhaseLabel, nightFactor};
}

function aabb(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function spawnParticles(
  world: WorldState,
  x: number,
  y: number,
  count: number,
  color: string,
  speed = 90,
  gravity = 300
) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = (0.3 + Math.random() * 0.9) * speed;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 35,
      size: 2 + Math.random() * 3,
      life: 0.35 + Math.random() * 0.4,
      maxLife: 0.75,
      color,
      gravity,
    });
  }
}

export function addFloatingText(
  world: WorldState,
  x: number,
  y: number,
  text: string,
  color: string
) {
  world.floatingTexts.push({
    x,
    y,
    vy: -38,
    text,
    color,
    life: 1.4,
    maxLife: 1.4,
  });
}

export function setToast(world: WorldState, message: string, duration = 4.5) {
  world.lastMessage = message;
  world.lastMessageTimer = duration;
}

export function cycleWeapon(world: WorldState) {
  const list = world.player.ownedWeapons;
  if (list.length <= 1) return;
  const idx = list.indexOf(world.player.equippedWeapon);
  const next = list[(idx + 1) % list.length];
  world.player.equippedWeapon = next;
  sound.playPickup(false);
  setToast(world, `Equipped ${WEAPONS[next].name}`, 2.2);
}

export function toggleRadiationSuit(world: WorldState) {
  if (world.scene !== 'BUNKER_INTERIOR') {
    setToast(
      world,
      'Enter a Bunker to put on or change your Radiation Suit!',
      3.0
    );
    return;
  }

  const p = world.player;
  if (p.equippedOutfit !== 'SCAVENGER_COAT') {
    p.lastSuitOutfit = p.equippedOutfit;
    p.equippedOutfit = 'SCAVENGER_COAT';
    p.maxHp = 100;
    p.hp = Math.min(p.hp, p.maxHp);
    sound.playPickup(false);
    setToast(
      world,
      'Radiation Suit taken OFF — faster & saves stamina, fatal in radiation!',
      3.2
    );
  } else {
    const suit =
      p.lastSuitOutfit &&
      p.lastSuitOutfit !== 'SCAVENGER_COAT' &&
      p.ownedOutfits.includes(p.lastSuitOutfit)
        ? p.lastSuitOutfit
        : p.ownedOutfits.find((id) => id !== 'SCAVENGER_COAT');
    if (!suit) {
      setToast(world, 'You do not own a radiation suit yet!', 2.6);
      return;
    }
    p.equippedOutfit = suit;
    p.maxHp = 100 + OUTFITS[suit].maxHpBonus;
    sound.playPickup(true);
    setToast(world, `Put ${OUTFITS[suit].name} ON!`, 2.6);
  }
}

export function startTimedCharging(
  world: WorldState,
  session: ActiveChargingState
) {
  world.activeCharging = session;
  sound.playPickup(false);
}

export function togglePowerBankTransfer(world: WorldState): boolean {
  const p = world.player;
  const suitMax = getSuitMaxCharge(world.upgrades);
  const outfit = OUTFITS[p.equippedOutfit];

  if (world.activeCharging?.target === 'POWER_BANK_TRANSFER') {
    world.activeCharging = null;
    setToast(world, 'Power Bank unplugged from suit.', 2.0);
    return false;
  }

  if (p.powerBankInBunker) {
    setToast(world, 'Your Power Bank is left in Bunker storage!', 3.0);
    return false;
  }

  if (!outfit.usesCharge) {
    setToast(world, 'Put on a powered Radiation Suit in a Bunker first.', 2.8);
    return false;
  }
  const bank = p.powerBankCharge ?? 0;
  if (bank <= 0.5) {
    setToast(
      world,
      'Power Bank empty! Charge it at a Bunker Dock or Charge Station.',
      3.0
    );
    return false;
  }
  if (p.suitCharge >= suitMax - 0.5) {
    setToast(world, 'Suit battery is already at full capacity.', 2.2);
    return false;
  }

  world.activeCharging = {
    target: 'POWER_BANK_TRANSFER',
    label: 'Power Bank → Suit',
    progress: p.suitCharge / suitMax,
    ratePerSec: 10,
  };
  sound.playPickup(true);
  setToast(world, 'Power Bank connected! Transferring charge into Suit...', 2.6);
  return true;
}

export function stepActiveCharging(world: WorldState, dt: number) {
  const ch = world.activeCharging;
  if (!ch) return;

  const p = world.player;
  const suitMax = getSuitMaxCharge(world.upgrades);
  const bankMax = getPowerBankMax(world.upgrades);
  p.suitMaxCharge = suitMax;
  p.powerBankMax = bankMax;

  if (!p.suitCharges) {
    p.suitCharges = {
      SCAVENGER_COAT: 100,
      HAZMAT_SUIT: p.suitCharge,
      RIOT_ARMOR: 100,
      RUNNER_PARKA: 100,
      EXO_SUIT: 100,
    };
  }

  if (ch.target === 'POWER_BANK_TRANSFER') {
    if (p.powerBankInBunker) {
      world.activeCharging = null;
      setToast(world, 'Power Bank was stored in Bunker.', 2.4);
      return;
    }
    const bank = p.powerBankCharge ?? 0;
    const needed = suitMax - p.suitCharge;
    if (bank <= 0.1 || needed <= 0.1) {
      world.activeCharging = null;
      sound.playPickup(true);
      setToast(
        world,
        needed <= 0.1
          ? 'Suit fully charged from Power Bank!'
          : 'Power Bank depleted! Recharge it at a station.',
        2.8
      );
      return;
    }
    const transfer = Math.min(ch.ratePerSec * dt, bank, needed);
    p.powerBankCharge = Math.max(0, bank - transfer);
    p.suitCharge = Math.min(suitMax, p.suitCharge + transfer);
    p.suitCharges[p.equippedOutfit] = p.suitCharge;
    ch.progress = p.suitCharge / suitMax;
    if (Math.random() < 0.25) {
      spawnParticles(world, p.x + p.w / 2, p.y + 18, 1, '#38BDF8', 45, 40);
    }
    return;
  }

  if (ch.target === 'BUNKER_DOCK') {
    if (world.scene !== 'BUNKER_INTERIOR' || world.crisis?.kind === 'GENERATOR') {
      world.activeCharging = null;
      return;
    }
    const room = world.interior.bunkerRoom ?? 'HALL';
    const inRange =
      (room === 'HALL' && world.interior.playerX >= 115 && world.interior.playerX <= 505) ||
      (room === 'GENERATOR' && Math.abs(world.interior.playerX + 13 - 760) <= 95);
    if (!inRange) {
      world.activeCharging = null;
      setToast(world, 'Stepped away from Station—charging paused.', 2.2);
      return;
    }

    const isBankDock = ch.label.includes('Power Bank');
    if (isBankDock) {
      // Charges ONLY the power bank, really slowly (approx 2.0%/s)
      const bank = p.powerBankCharge ?? 0;
      if (bank >= bankMax - 0.1) {
        p.powerBankCharge = bankMax;
        world.activeCharging = null;
        sound.playPickup(true);
        setToast(world, `Power Bank (${Math.round(bankMax)}) fully charged!`, 3.0);
        return;
      }
      p.powerBankCharge = Math.min(bankMax, bank + 2.0 * dt);
      ch.progress = bankMax > 0 ? (p.powerBankCharge ?? 0) / bankMax : 1;
      return;
    } else {
      // Charges ONLY the currently docked suit, really slowly (approx 2.0%/s)
      if (p.suitCharge >= suitMax - 0.1) {
        p.suitCharge = suitMax;
        p.suitCharges[p.equippedOutfit] = suitMax;
        world.activeCharging = null;
        sound.playPickup(true);
        setToast(world, `${OUTFITS[p.equippedOutfit]?.name ?? 'Suit'} (${Math.round(suitMax)}) fully charged!`, 3.0);
        return;
      }
      p.suitCharge = Math.min(suitMax, p.suitCharge + 2.0 * dt);
      p.suitCharges[p.equippedOutfit] = p.suitCharge;
      ch.progress = suitMax > 0 ? p.suitCharge / suitMax : 1;
      return;
    }
  }

  if (ch.target === 'STATION' || ch.target === 'TRANSPORT') {
    const station = (world.chargeStations ?? []).find(
      (s) => s.id === ch.stationId
    );
    if (
      world.scene !== 'TOWN' ||
      !station ||
      !station.online ||
      Math.abs(p.x + p.w / 2 - station.x) > 105
    ) {
      world.activeCharging = null;
      setToast(world, 'Moved away from Charge Station—charging stopped.', 2.2);
      return;
    }

    const veh =
      (ch.vehicleId
        ? (world.vehicles ?? []).find((v) => v.id === ch.vehicleId)
        : (world.vehicles ?? []).find(
            (v) => Math.abs(v.x + v.w / 2 - station.x) < 115
          )) ?? null;

    const bank = p.powerBankCharge ?? 0;
    const suitDone = p.suitCharge >= suitMax - 0.1;
    const bankDone = bank >= bankMax - 0.1;
    const vehDone = !veh || veh.battery >= veh.maxBattery - 0.1;

    if (suitDone && bankDone && vehDone) {
      p.suitCharge = suitMax;
      p.powerBankCharge = bankMax;
      if (veh) veh.battery = veh.maxBattery;
      world.activeCharging = null;
      sound.playPickup(true);
      setToast(
        world,
        veh
          ? `${veh.name}, Suit & Power Bank fully charged!`
          : 'Suit & Power Bank fully charged at station!',
        3.0
      );
      return;
    }

    p.suitCharge = Math.min(suitMax, p.suitCharge + ch.ratePerSec * dt);
    p.powerBankCharge = Math.min(bankMax, bank + ch.ratePerSec * 0.78 * dt);
    if (veh) {
      veh.battery = Math.min(veh.maxBattery, veh.battery + ch.ratePerSec * 0.9 * dt);
    }

    const curSum = p.suitCharge + (p.powerBankCharge ?? 0) + (veh?.battery ?? 0);
    const maxSum = suitMax + bankMax + (veh?.maxBattery ?? 0);
    ch.progress = maxSum > 0 ? curSum / maxSum : 1;

    if (Math.random() < 0.35) {
      spawnParticles(world, station.x, station.y - 45, 1, '#38BDF8', 65, 90);
    }
    return;
  }

  if (ch.target === 'DECON') {
    const st = (world.structures ?? []).find((s) => s.id === ch.stationId);
    if (
      world.scene !== 'TOWN' ||
      !st ||
      Math.abs(p.x + p.w / 2 - st.x) > 85
    ) {
      world.activeCharging = null;
      return;
    }
    ch.progress = Math.min(1, ch.progress + dt / 2.4);
    p.radiation = Math.max(0, p.radiation - 18 * dt);
    p.hp = Math.min(p.maxHp, p.hp + 5 * dt);
    if (Math.random() < 0.45) {
      spawnParticles(world, st.x + (Math.random() - 0.5) * 24, st.y - 54, 1, '#5EEAD4', 35, 180);
    }
    if (ch.progress >= 1) {
      st.usedToday = true;
      world.activeCharging = null;
      sound.playPickup(true);
      addFloatingText(world, p.x + p.w / 2, p.y - 14, 'DECON COMPLETE', '#5EEAD4');
      setToast(world, 'Decontamination shower complete! Radiation scrubbed.', 2.8);
    }
  }
}

function applyPlayerDamage(
  world: WorldState,
  rawDmg: number,
  ignoreOutfit = false
): number {
  const p = world.player;
  const outfit = OUTFITS[p.equippedOutfit];
  const afterOutfit = ignoreOutfit
    ? rawDmg
    : Math.max(1, Math.round(rawDmg * (1 - outfit.damageReduction)));
  const shield = p.armorShield ?? 0;
  let finalDmg = afterOutfit;
  if (shield > 0) {
    const absorbed = Math.min(shield, Math.max(1, Math.round(afterOutfit * 0.65)));
    p.armorShield = Math.max(0, shield - absorbed);
    finalDmg = Math.max(1, afterOutfit - absorbed);
  }
  p.hp = Math.max(0, p.hp - finalDmg);
  return finalDmg;
}

export function updatePlayerStamina(
  world: WorldState,
  moveDir: number,
  wantsSprintInput: boolean,
  dt: number,
  recoverMult = 1
): {isSprinting: boolean; speedMultiplier: number} {
  const p = world.player;
  const outfit = OUTFITS[p.equippedOutfit];

  if (p.stamina <= 10) {
    if (!p.exhausted) {
      p.exhausted = true;
      setToast(world, 'Stamina low! Stand still to catch your breath.', 2.6);
    }
  } else if (p.exhausted && p.stamina >= 28) {
    p.exhausted = false;
  }

  const canRun = !p.exhausted && p.stamina > 15;
  const isSprinting = wantsSprintInput && canRun && moveDir !== 0;
  p.isSprinting = isSprinting;

  if (isSprinting) {
    p.stamina = Math.max(0, p.stamina - 7.8 * outfit.staminaCostMult * dt);
  } else if (moveDir !== 0) {
    const walkBaseDrain = outfit.usesCharge ? 1.65 : 1.05;
    p.stamina = Math.max(
      0,
      p.stamina - walkBaseDrain * outfit.staminaCostMult * dt
    );
  } else {
    p.stamina = Math.min(100, p.stamina + 18 * recoverMult * dt);
  }

  const speedMultiplier = isSprinting
    ? 1.46
    : p.exhausted || p.stamina < 20
    ? 0.62
    : 1.0;

  return {isSprinting, speedMultiplier};
}

export function useFieldMed(world: WorldState): boolean {
  const p = world.player;
  if (world.chapter === 2) {
    const res = world.desertResources ?? emptyDesertResources();
    world.desertResources = res;
    if (p.hunger < 75 && res.food > 0) {
      res.food -= 1;
      p.hunger = Math.min(100, p.hunger + 38);
      p.hp = Math.min(p.maxHp, p.hp + 15);
      sound.playPickup(false);
      addFloatingText(world, p.x + p.w / 2, p.y - 10, '+38 Food · +15 HP', '#E59838');
      return true;
    }
    if ((p.hp < p.maxHp || p.stamina < 80) && res.water > 0) {
      res.water -= 1;
      p.hp = Math.min(p.maxHp, p.hp + 18);
      p.stamina = Math.min(100, p.stamina + 35);
      sound.playPickup(false);
      addFloatingText(world, p.x + p.w / 2, p.y - 10, '+18 HP · +35 Stam', '#38BDF8');
      return true;
    }
    setToast(world, 'No Food or Water in satchel—check your Tent Chest!', 2.4);
    return false;
  }
  if (p.radiation >= 25 && world.backpack.radAway > 0) {
    world.backpack.radAway -= 1;
    p.radiation = Math.max(0, p.radiation - 45);
    sound.playPickup(true);
    addFloatingText(world, p.x + p.w / 2, p.y - 10, '-45 RAD', '#84CC16');
    return true;
  }
  if (p.hunger < 65 && world.backpack.food > 0) {
    world.backpack.food -= 1;
    p.hunger = Math.min(100, p.hunger + 35);
    p.hp = Math.min(p.maxHp, p.hp + 12);
    sound.playPickup(false);
    addFloatingText(world, p.x + p.w / 2, p.y - 10, '+35 Food · +12 HP', '#E59838');
    return true;
  }
  if (p.hp < p.maxHp && world.backpack.medkit > 0) {
    world.backpack.medkit -= 1;
    p.hp = Math.min(p.maxHp, p.hp + 45);
    sound.playPickup(true);
    addFloatingText(world, p.x + p.w / 2, p.y - 10, '+45 HP', '#34D399');
    return true;
  }
  if (p.hp < p.maxHp && world.backpack.food > 0) {
    world.backpack.food -= 1;
    p.hunger = Math.min(100, p.hunger + 30);
    p.hp = Math.min(p.maxHp, p.hp + 20);
    sound.playPickup(false);
    addFloatingText(world, p.x + p.w / 2, p.y - 10, '+20 HP (Food)', '#E59838');
    return true;
  }
  if (p.radiation >= 15 && world.backpack.radAway > 0) {
    world.backpack.radAway -= 1;
    p.radiation = Math.max(0, p.radiation - 45);
    sound.playPickup(true);
    addFloatingText(world, p.x + p.w / 2, p.y - 10, '-45 RAD', '#84CC16');
    return true;
  }
  setToast(world, 'No usable Food, Medkits, or Rad-Away in backpack!', 2.4);
  return false;
}

export function performDigAction(world: WorldState, site: DigSite): boolean {
  const p = world.player;
  const tier = world.desertToolTier ?? 1;
  if (tier < site.minToolTier) {
    setToast(
      world,
      `Need ${getDesertToolName(site.minToolTier)} (forge at Camp Anvil) to dig ${site.name}!`,
      3.4
    );
    return false;
  }
  if (site.chargesLeft <= 0) {
    setToast(
      world,
      `${site.name} is dug dry for today. Sleep in your Tent bedroll to reset dig sites!`,
      3.0
    );
    return false;
  }

  const satchel = world.desertResources ?? emptyDesertResources();
  world.desertResources = satchel;
  const cap = getDesertSatchelCap(world.upgrades);
  if (sumDesertResources(satchel) >= cap) {
    setToast(
      world,
      `Satchel full (${sumDesertResources(satchel)}/${cap})! Store materials inside your Tent Chest.`,
      3.0
    );
    return false;
  }

  const stepGain = 0.38 + tier * 0.14 + (world.upgrades.crowbarLevel ?? 0) * 0.08;
  site.digProgress += stepGain;
  const particleColor =
    site.kind === 'COAL_SEAM'
      ? '#334155'
      : site.kind === 'IRON_DEPOSIT' || site.kind === 'DEEP_VEIN'
      ? '#FB923C'
      : '#D97706';
  spawnParticles(world, site.x, GROUND_Y - 12, 7, particleColor, 95, 280);

  if (site.digProgress < 1) {
    const pct = Math.round(site.digProgress * 100);
    addFloatingText(world, site.x, GROUND_Y - 38, `Digging ${pct}%`, '#FDE68A');
    return true;
  }

  site.digProgress = 0;
  site.chargesLeft -= 1;
  site.depth = Math.min(site.maxDepth, site.depth + 1);

  const depthBonus = site.depth >= 2 ? 1 : 0;
  const tierBonus = tier >= 4 ? 1 : 0;
  const parts: string[] = [];

  if (site.kind === 'STONE_QUARRY') {
    const st = 2 + depthBonus + tierBonus;
    satchel.stone += st;
    parts.push(`+${st} Stone`);
    if (site.depth >= 2 || Math.random() < 0.35) {
      satchel.coal += 1;
      parts.push('+1 Coal');
    }
  } else if (site.kind === 'COAL_SEAM') {
    const co = 2 + depthBonus + tierBonus;
    satchel.coal += co;
    parts.push(`+${co} Coal`);
    if (Math.random() < 0.65) {
      satchel.stone += 1;
      parts.push('+1 Stone');
    }
  } else if (site.kind === 'IRON_DEPOSIT') {
    const ir = 2 + depthBonus + tierBonus;
    satchel.iron += ir;
    satchel.stone += 1;
    parts.push(`+${ir} Iron`, '+1 Stone');
  } else {
    // DEEP_VEIN
    const ir = 2 + depthBonus + tierBonus;
    const co = 1 + tierBonus;
    satchel.iron += ir;
    satchel.coal += co;
    satchel.stone += 1;
    parts.push(`+${ir} Iron`, `+${co} Coal`, '+1 Stone');
  }

  sound.playPickup(site.kind === 'IRON_DEPOSIT' || site.kind === 'DEEP_VEIN');
  spawnParticles(world, site.x, GROUND_Y - 18, 12, particleColor, 130, 260);
  addFloatingText(world, site.x, GROUND_Y - 46, parts.join(' '), '#FDE68A');
  setToast(
    world,
    `Dug ${site.name} (Depth ${site.depth}/${site.maxDepth}): ${parts.join(', ')}`,
    3.2
  );
  return true;
}

function maybeCreateCrisis(day: number): BunkerCrisis | null {
  if (day < 10 || day % 10 !== 0) return null;

  const pool: BunkerCrisis[] = [
    {
      kind: 'GENERATOR',
      title: 'Generator Fault',
      desc: 'Main turbine stalled! Suit Charger disabled until repaired.',
      scrapCost: 3,
      fuelCost: 2,
    },
    {
      kind: 'SCRUBBER',
      title: 'Air Scrubber Leak',
      desc: 'Filter seals ruptured! Radiation leaking inside bunker.',
      scrapCost: 4,
      fuelCost: 1,
    },
    {
      kind: 'PURIFIER',
      title: 'Water Pipe Burst',
      desc: 'Purifier pressure failing! Water reserves draining overnight.',
      scrapCost: 3,
      fuelCost: 1,
    },
  ];
  return pool[Math.floor(day / 10) % pool.length];
}

export function startNextDay(world: WorldState): {
  lostSurvivors: string[];
} {
  if (world.chapter === 2) {
    world.day += 1;
    world.dayDuration = DESERT_DAY_DURATION;
    world.dayTimeLeft = DESERT_DAY_DURATION;
    world.stormActive = false;
    world.hazards = [];
    world.crisis = null;
    world.activeCharging = null;
    world.transitionTimer = 0.28;

    const p = world.player;
    p.sleepCooldownTimer = 18;
    p.maxHp = 100 + (world.tentStorageLevel ?? 0) * 10;
    p.hp = p.maxHp;
    p.stamina = 100;
    p.exhausted = false;
    p.hunger = Math.min(100, p.hunger + 32);
    p.radiation = 0;

    if (!world.digSites || world.digSites.length === 0) {
      world.digSites = createDigSites();
    }
    for (const ds of world.digSites) {
      ds.chargesLeft = ds.maxCharges;
      ds.digProgress = 0;
      if (ds.depth >= ds.maxDepth) {
        ds.depth = Math.max(0, ds.depth - 1);
      }
    }

    const storage = world.tentStorage ?? emptyDesertResources();
    world.tentStorage = storage;

    // Advance active construction overnight (+45s build work) and harvest daily yields
    let finishedCount = 0;
    let yieldStone = 0;
    let yieldCoal = 0;
    let yieldIron = 0;
    let yieldFood = 0;
    let yieldWater = 0;

    for (const db of world.desertBuildings ?? []) {
      if (db.constructing) {
        db.buildTimeRemaining = Math.max(0, (db.buildTimeRemaining ?? 0) - 45);
        if (db.buildTimeRemaining <= 0) {
          db.constructing = false;
          db.buildTimeRemaining = 0;
          db.built = true;
          db.level = db.buildTargetLevel ?? Math.max(1, db.level + 1);
          finishedCount += 1;
        }
      }
      if (db.built) {
        const mult = Math.max(1, db.level);
        yieldStone += (db.dailyStone ?? 0) * mult;
        yieldCoal += (db.dailyCoal ?? 0) * mult;
        yieldIron += (db.dailyIron ?? 0) * mult;
        yieldFood += (db.dailyFood ?? 0) * mult;
        yieldWater += (db.dailyWater ?? 0) * mult;
      }
    }

    if (!world.desertTravelers) world.desertTravelers = [];
    world.desertTravelers = world.desertTravelers.filter((t) => t.status !== 'LEAVING');
    let residentCount = 0;
    let visitingCount = 0;
    for (const t of world.desertTravelers) {
      if (t.status === 'RESIDENT') {
        residentCount += 1;
      } else if (t.status === 'VISITING') {
        t.talkedToday = false;
        visitingCount += 1;
      }
    }

    // Settled town residents help forage food & quarry stone daily
    if (residentCount > 0) {
      yieldStone += residentCount;
      yieldFood += Math.ceil(residentCount / 2);
    }

    storage.stone += yieldStone;
    storage.coal += yieldCoal;
    storage.iron += yieldIron;
    storage.food += yieldFood;
    storage.water += yieldWater;
    world.desertPopulation = residentCount;

    // Chance for a new desert traveler to visit based on how civilized the desert is!
    const spawnChance = getDesertTravelerSpawnChance(world);
    let newVisitorMsg = '';
    if (visitingCount < 2 && (world.day === 2 || Math.random() < spawnChance)) {
      const visitor = createDesertTravelerCandidate(
        world.day * 7 + world.desertTravelers.length,
        false
      );
      world.desertTravelers.push(visitor);
      newVisitorMsg = ` · ${visitor.name} (${visitor.role}) arrived near camp!`;
    }

    const yieldParts: string[] = [];
    if (yieldStone > 0) yieldParts.push(`+${yieldStone} Stone`);
    if (yieldCoal > 0) yieldParts.push(`+${yieldCoal} Coal`);
    if (yieldIron > 0) yieldParts.push(`+${yieldIron} Iron`);
    if (yieldFood > 0) yieldParts.push(`+${yieldFood} Food`);
    if (yieldWater > 0) yieldParts.push(`+${yieldWater} Water`);

    const civScore = getDesertCivilizationScore(world);
    setToast(
      world,
      `Desert Day ${world.day} · Civ ${civScore}%${finishedCount > 0 ? ` · ${finishedCount} build finished!` : ''}${yieldParts.length > 0 ? ` · Stored ${yieldParts.join(', ')}` : ''}${newVisitorMsg}`,
      6.0
    );
    return {lostSurvivors: []};
  }

  world.day += 1;
  world.dayTimeLeft = world.dayDuration;
  world.stormActive = false;
  world.player.sleepCooldownTimer = 25;

  const inBunker = world.survivors.filter((s) => s.status === 'IN_BUNKER');
  const lostSurvivors: string[] = [];

  // Helpful NPC passive daily bonuses!
  const noraIn = inBunker.some((s) => s.id === 'surv_3');
  const priyaIn = inBunker.some((s) => s.id === 'surv_6');
  const hankIn = inBunker.some((s) => s.id === 'surv_5');
  const linIn = inBunker.some((s) => s.id === 'surv_4');
  const mayaIn = inBunker.some((s) => s.id === 'surv_10');
  const lenaIn = inBunker.some((s) => s.id === 'surv_11');
  const gabeIn = inBunker.some((s) => s.id === 'surv_12');

  if (noraIn) {
    world.bunkerSupplies.food += 2;
    world.bunkerSupplies.water += 1;
  }
  if (priyaIn) {
    world.bunkerSupplies.water += 2;
  }
  if (hankIn) {
    world.bunkerSupplies.scrap += 1;
  }
  if (mayaIn) {
    world.bunkerSupplies.fuel += 1;
  }
  if (lenaIn) {
    world.bunkerSupplies.radAway += 2;
  }
  if (gabeIn) {
    world.bunkerSupplies.core = (world.bunkerSupplies.core ?? 0) + 1;
    world.bunkerSupplies.scrap += 1;
  }

  const fuelNeeded = 1 + Math.floor(inBunker.length / 4);
  const hasPower =
    world.bunkerSupplies.fuel >= fuelNeeded &&
    world.crisis?.kind !== 'GENERATOR';
  if (world.bunkerSupplies.fuel >= fuelNeeded) {
    world.bunkerSupplies.fuel -= fuelNeeded;
  }

  if (world.crisis?.kind === 'PURIFIER') {
    world.bunkerSupplies.water = Math.max(0, world.bunkerSupplies.water - 2);
  }

  for (const s of inBunker) {
    s.helpedToday = false;
    if (world.bunkerSupplies.food > 0) {
      world.bunkerSupplies.food -= 1;
      s.hunger = Math.min(100, s.hunger + 30);
    } else {
      s.hunger = Math.max(0, s.hunger - 26);
    }

    if (world.bunkerSupplies.water > 0) {
      world.bunkerSupplies.water -= 1;
      s.thirst = Math.min(100, s.thirst + 32);
    } else {
      s.thirst = Math.max(0, s.thirst - 28);
    }

    if (!hasPower || world.crisis?.kind === 'SCRUBBER') {
      s.radiation = Math.min(100, s.radiation + 14);
    } else {
      s.radiation = Math.max(0, s.radiation - 6);
    }

    if (s.hunger <= 10 || s.thirst <= 10 || s.radiation >= 75) {
      s.health = Math.max(0, s.health - 22);
    } else if (s.hunger >= 45 && s.thirst >= 45 && s.radiation < 45) {
      s.health = Math.min(100, s.health + (linIn ? 22 : 12));
    }

    if (s.health <= 0) {
      lostSurvivors.push(s.name);
    }
  }

  const isCh2 = world.chapter === 2;
  const isCleanCity = !isCh2 && world.day >= 49;

  // Player rests at active bunker / desert outpost
  const outfit = OUTFITS[world.player.equippedOutfit];
  const suitMax = getSuitMaxCharge(world.upgrades);
  const bankMax = getPowerBankMax(world.upgrades);
  world.player.maxHp = 100 + outfit.maxHpBonus;
  world.player.suitMaxCharge = suitMax;
  world.player.powerBankMax = bankMax;
  world.player.hp = world.player.maxHp;
  world.player.hunger = Math.min(100, world.player.hunger + 25);
  world.player.stamina = 100;
  world.player.radiation = isCleanCity || isCh2 ? 0 : Math.max(0, world.player.radiation - 45);
  if (isCleanCity) {
    world.hazards = [];
    world.crisis = null;
    world.stormActive = false;
  }
  if (isCh2) {
    let yieldCaps = 0;
    let yieldFood = 0;
    let yieldWater = 0;
    let yieldScrap = 0;
    let pop = 0;
    for (const db of world.desertBuildings ?? []) {
      if (!db.built) continue;
      pop += db.settlersAdded;
      const mult = Math.max(1, db.level);
      yieldCaps += (db.dailyCaps ?? 0) * mult;
      yieldFood += (db.dailyFood ?? 0) * mult;
      yieldWater += (db.dailyWater ?? 0) * mult;
      yieldScrap += (db.dailyScrap ?? 0) * mult;
    }
    world.desertPopulation = pop;
    world.caps += yieldCaps;
    world.bunkerSupplies.food += yieldFood;
    world.bunkerSupplies.water += yieldWater;
    world.bunkerSupplies.scrap += yieldScrap;
    world.hazards = [];
    world.crisis = null;
  }
  world.activeCharging = null;
  if (hasPower) {
    world.player.powerBankCharge = bankMax;
    if (!world.player.suitCharges) {
      world.player.suitCharges = {
        SCAVENGER_COAT: 100,
        HAZMAT_SUIT: suitMax,
        RIOT_ARMOR: suitMax,
        RUNNER_PARKA: suitMax,
        EXO_SUIT: suitMax,
      };
    } else {
      for (const oid of ALL_STATION_OUTFITS) {
        if (world.player.ownedOutfits.includes(oid)) {
          world.player.suitCharges[oid] = suitMax;
        }
      }
    }
    world.player.suitCharge = world.player.suitCharges[world.player.equippedOutfit] ?? suitMax;
  }
  for (const st of world.structures ?? []) {
    if (
      st.kind === 'WATER_PUMP' ||
      st.kind === 'VENDING_MACHINE' ||
      st.kind === 'DECON_SHOWER'
    ) {
      st.usedToday = false;
    }
  }

  // Trigger potential critical bunker repair event (only in Ch.1 wasteland days < 49)
  if (!isCh2 && !isCleanCity && !world.crisis) {
    world.crisis = maybeCreateCrisis(world.day);
  }

  const currentBunker =
    world.bunkers.find((b) => b.id === world.activeBunkerId && b.built) ??
    world.bunkers[0];
  world.returnTownX = currentBunker.x + 55;
  world.returnTownY = GROUND_Y - world.player.h;
  if (world.scene === 'TOWN') {
    world.player.x = world.returnTownX;
    world.player.y = world.returnTownY;
    world.player.vx = 0;
    world.player.vy = 0;
  }

  // Refresh loose supplies, loot containers & enemies for the new day
  const freshSupplies = createSupplyNodes();
  world.supplies = world.supplies.filter(
    (s) => !s.collected || (!s.id.startsWith('drop_') && !s.id.startsWith('mdrop_'))
  );
  world.supplies.forEach((node, idx) => {
    if (node.collected && !node.id.startsWith('drop_') && !node.id.startsWith('mdrop_')) {
      node.collected = false;
      node.respawnTimer = 0;
      node.amount = freshSupplies[idx]?.amount ?? node.amount;
    }
  });
  world.containers.forEach((c) => {
    if (c.searched && !c.id.startsWith('airdrop_')) {
      c.searched = false;
      c.respawnTimer = 0;
    }
  });
  world.hazards = isCh2 || isCleanCity ? [] : createHazards(world.day);
  world.projectiles = [];
  world.transitionTimer = 0.28;
  world.platforms.forEach((pl) => {
    if (pl.kind === 'CRUMBLE') {
      pl.crumbled = false;
      pl.crumbleTimer = 0;
      pl.respawnTimer = 0;
    }
  });

  // Daily radio airdrop crate somewhere along the highway (Ch.1 only)!
  let dropX = 1250;
  if (!isCh2) {
    const dropZones = [1250, 2180, 3480, 4460, 5880, 6720, 8650, 10850, 12850];
    dropX = dropZones[(world.day + Math.floor(Math.random() * dropZones.length)) % dropZones.length];
    const airdropLootPool: SupplyKind[] = ['MEDKIT', 'RAD_AWAY', 'FOOD', 'FUEL', 'SCRAP'];
    const extraProtectionPool: SupplyKind[] = ['ARMOR_PLATE', 'RAD_PILLS', 'FILTER_MASK'];
    const dropSupply = airdropLootPool[world.day % airdropLootPool.length];
    world.containers.push({
      id: `airdrop_d${world.day}_${Math.floor(Math.random() * 999)}`,
      x: dropX,
      y: GROUND_Y,
      kind: 'SAFE',
      rarity: world.day >= 3 ? 'EPIC' : 'RARE',
      searched: false,
      rewardSupply: dropSupply,
      rewardAmount: 3,
      rewardCaps: 20 + world.day * 3,
      rewardAmmo: 6,
      rewardExtraSupply: extraProtectionPool[world.day % extraProtectionPool.length],
    });
  }

  if (isCh2) {
    setToast(
      world,
      `Desert Day ${world.day}: Civilization Pop ${world.desertPopulation ?? 5} · Settlers delivered daily yield!`,
      5.5
    );
  } else if (world.day === 49) {
    setToast(
      world,
      'Day 49: City 100% Repaired! Radiation & monsters vanished and civilians are returning!',
      6.0
    );
  } else if (world.day >= 50) {
    setToast(
      world,
      `Day ${world.day}: City restored! Meet all Chapter 1 goals in Bunker Command to launch Chapter 2.`,
      5.5
    );
  } else if (world.crisis) {
    setToast(
      world,
      `CRITICAL ALERT: ${world.crisis.title}! Enter the Generator Core door inside the Bunker to repair!`,
      6
    );
  } else if (lostSurvivors.length > 0) {
    setToast(
      world,
      `Day ${world.day}: ${lostSurvivors.join(', ')} succumbed due to lack of supplies.`,
      5.5
    );
  } else {
    setToast(
      world,
      `Day ${world.day}: Supply Airdrop flare spotted in ${getDistrictName(dropX)}!`,
      5
    );
  }

  return {lostSurvivors};
}

function handleEnemyDefeated(world: WorldState, h: Hazard, bonusAmmo = 0) {
  h.respawnTimer = 65;
  const capDrop =
    h.kind === 'RAIDER_BRUTE' ? 22 : h.kind === 'ASH_STALKER' ? 15 : 10;
  const coreDrop =
    h.kind === 'RAIDER_BRUTE' ? 5 : h.kind === 'ASH_STALKER' ? 3 : 2;

  world.caps += capDrop;
  if (bonusAmmo > 0) {
    world.player.ammo += bonusAmmo;
  }

  // Guaranteed Villain Core drop (required for Bunker Upgrades!)
  world.supplies.push({
    id: `drop_core_${Date.now()}_${Math.random()}`,
    x: h.x + h.w / 2 - 12,
    y: h.y + h.h - 14,
    kind: 'CORE',
    amount: coreDrop,
    rarity: h.kind === 'RAIDER_BRUTE' ? 'EPIC' : 'RARE',
    collected: false,
    bobOffset: Math.random() * 4,
  });

  // Bonus random wasteland resource drop
  const dropPool: SupplyKind[] = ['SCRAP', 'FUEL', 'FOOD', 'WATER', 'MEDKIT'];
  const dropKind = dropPool[Math.floor(Math.random() * dropPool.length)];
  world.supplies.push({
    id: `drop_${Date.now()}_${Math.random()}`,
    x: h.x + h.w / 2 + 16,
    y: h.y + h.h - 14,
    kind: dropKind,
    amount: 2,
    rarity: h.kind === 'RAIDER_BRUTE' ? 'RARE' : 'UNCOMMON',
    collected: false,
    bobOffset: Math.random() * 4,
  });

  addFloatingText(
    world,
    h.x + h.w / 2,
    h.y - 24,
    `+${coreDrop} Core · +${capDrop}c${bonusAmmo > 0 ? ` · +${bonusAmmo} Ammo` : ''}`,
    '#C084FC'
  );
}

function resolveEntityPlatforms(
  entity: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    w: number;
    h: number;
    onGround: boolean;
  },
  platforms: Platform[],
  dt: number,
  isPlayer: boolean,
  dropThrough = false
) {
  entity.x += entity.vx * dt;
  for (const pl of platforms) {
    if (pl.crumbled) continue;
    if (
      pl.kind === 'GROUND' ||
      pl.kind === 'CONCRETE' ||
      pl.kind === 'TUNNEL'
    ) {
      if (aabb(entity.x, entity.y, entity.w, entity.h, pl.x, pl.y, pl.w, pl.h)) {
        if (entity.vx > 0) {
          entity.x = pl.x - entity.w;
          entity.vx = 0;
        } else if (entity.vx < 0) {
          entity.x = pl.x + pl.w;
          entity.vx = 0;
        }
      }
    }
  }

  const prevBottom = entity.y + entity.h;
  entity.y += entity.vy * dt;
  entity.onGround = false;

  for (const pl of platforms) {
    if (pl.crumbled) continue;
    if (!aabb(entity.x, entity.y, entity.w, entity.h, pl.x, pl.y, pl.w, pl.h)) {
      continue;
    }

    const isSolidAll =
      pl.kind === 'GROUND' || pl.kind === 'CONCRETE' || pl.kind === 'TUNNEL';
    if (isSolidAll) {
      if (entity.vy >= 0 && prevBottom <= pl.y + 18) {
        entity.y = pl.y - entity.h;
        entity.vy = 0;
        entity.onGround = true;
      } else if (entity.vy < 0 && entity.y >= pl.y + pl.h - 18) {
        entity.y = pl.y + pl.h;
        entity.vy = 0;
      }
    } else if (!dropThrough && entity.vy >= 0 && prevBottom <= pl.y + 14) {
      entity.y = pl.y - entity.h;
      entity.vy = 0;
      entity.onGround = true;
      if (isPlayer && pl.kind === 'CRUMBLE' && !pl.crumbleTimer) {
        pl.crumbleTimer = 0.65;
      }
    }
  }
}

export function stepWorld(
  world: WorldState,
  input: InputState,
  dt: number,
  viewportWidth: number,
  callbacks: {
    onOpenBunkerModal: () => void;
    onOpenShopModal: (shopId: ShopId) => void;
    onOpenBuildBunkerModal: (bunkerId: string) => void;
    onOpenWardrobeModal: () => void;
    onTriggerSurvivorPerk: (survivorId: string) => void;
    onRepairCrisis: () => void;
    onUseCafeteria: () => void;
    onUseMedbay: () => void;
    onRechargeSuit: () => void;
    onSleepBunk: () => void;
    onOpenStoryLog: (storyId?: string) => void;
    onOpenDesertCiv?: (buildingId?: string) => void;
    onOpenTentStorage?: () => void;
    onSleepTent?: () => void;
    onOpenSmithing?: () => void;
    onOpenTraveler?: (travelerId: string) => void;
    onGameOver: (reason: string) => void;
    onVictory: () => void;
  }
) {
  const clampedDt = Math.min(dt, 0.04);

  if (world.lastMessageTimer > 0) {
    world.lastMessageTimer -= clampedDt;
    if (world.lastMessageTimer <= 0) world.lastMessage = null;
  }

  if (world.transitionTimer && world.transitionTimer > 0) {
    world.transitionTimer = Math.max(0, world.transitionTimer - clampedDt);
  }

  if (world.scene !== 'TOWN') {
    stepInterior(world, input, clampedDt, viewportWidth, {
      onOpenBunkerTerminal: callbacks.onOpenBunkerModal,
      onOpenShopCounter: callbacks.onOpenShopModal,
      onOpenWardrobe: callbacks.onOpenWardrobeModal,
      onTriggerSurvivorPerk: callbacks.onTriggerSurvivorPerk,
      onRepairCrisis: callbacks.onRepairCrisis,
      onUseCafeteria: callbacks.onUseCafeteria,
      onUseMedbay: callbacks.onUseMedbay,
      onRechargeSuit: callbacks.onRechargeSuit,
      onSleepBunk: callbacks.onSleepBunk,
      onOpenTentStorage: callbacks.onOpenTentStorage,
      onSleepTent: callbacks.onSleepTent,
    });
    return;
  }

  const p = world.player;
  const nowMs = performance.now();
  const isCh2 = world.chapter === 2;
  const outfit = OUTFITS[p.equippedOutfit];
  p.maxHp = isCh2
    ? 100 + (world.tentStorageLevel ?? 0) * 10
    : 100 + outfit.maxHpBonus;
  p.suitMaxCharge = getSuitMaxCharge(world.upgrades);
  p.powerBankMax = getPowerBankMax(world.upgrades);

  const isCleanCity = !isCh2 && world.day >= 49;

  if (isCleanCity || isCh2) {
    world.stormActive = false;
    if (world.hazards.length > 0) world.hazards = [];
    if (world.crisis) world.crisis = null;
  }

  if ((p.sleepCooldownTimer ?? 0) > 0) {
    p.sleepCooldownTimer = Math.max(0, (p.sleepCooldownTimer ?? 0) - clampedDt);
  }

  // Ambient particles (clean breeze / golden dust in Ch2, ash in Ch1 < 49)
  const phaseInfo = isCh2 ? getDesertPhaseInfo(world) : null;
  if (
    Math.random() <
    (isCleanCity
      ? 0.08
      : isCh2
      ? phaseInfo?.isNight
        ? 0.05
        : 0.14
      : world.stormActive
      ? 0.65
      : 0.28)
  ) {
    world.particles.push({
      x: world.cameraX + Math.random() * (viewportWidth + 160),
      y: world.cameraY - 10,
      vx: -25 - Math.random() * (world.stormActive ? 75 : 25),
      vy: 28 + Math.random() * 45,
      size: 1.5 + Math.random() * 2.5,
      life: 6,
      maxLife: 6,
      color: isCh2
        ? phaseInfo?.isNight
          ? 'rgba(148, 163, 184, 0.2)'
          : 'rgba(251, 191, 36, 0.28)'
        : isCleanCity
        ? 'rgba(167, 243, 208, 0.35)'
        : world.stormActive
        ? 'rgba(217, 119, 6, 0.55)'
        : 'rgba(226, 221, 213, 0.35)',
      gravity: 0,
    });
  }

  if (world.shakeTimer > 0) {
    world.shakeTimer = Math.max(0, world.shakeTimer - clampedDt);
  }

  // Day timer: Chapter 2 Day/Night cycle OR Chapter 1 fallout storm
  if (world.dayTimeLeft > 0) {
    const prevLeft = world.dayTimeLeft;
    world.dayTimeLeft = Math.max(0, world.dayTimeLeft - clampedDt);
    if (isCh2) {
      const sunsetMark = world.dayDuration * 0.38;
      const nightMark = world.dayDuration * 0.22;
      if (prevLeft > sunsetMark && world.dayTimeLeft <= sunsetMark) {
        setToast(world, 'Sunset across the dunes — evening is settling in.', 3.4);
      } else if (prevLeft > nightMark && world.dayTimeLeft <= nightMark) {
        setToast(
          world,
          'Nightfall! Head back to your Tent before exhaustion sets in.',
          4.2
        );
      } else if (prevLeft > 0 && world.dayTimeLeft === 0) {
        setToast(
          world,
          'Deep Night & Chill! Enter your Tent and sleep on your bedroll for morning.',
          5.0
        );
      }
    } else if (world.dayTimeLeft === 0 && !world.stormActive && !isCleanCity) {
      world.stormActive = true;
      if (!world.crisis && Math.random() < 0.7) {
        world.crisis = {
          kind: 'SCRUBBER',
          title: 'Storm Damaged Scrubber',
          desc: 'Heavy fallout clogged bunker air filters! Return & repair.',
          scrapCost: 3,
          fuelCost: 1,
        };
      }
      setToast(
        world,
        'Fallout storm rolling in! Suit charge drains faster—reach any Bunker!',
        5.5
      );
    }
  } else if (isCh2) {
    // Late-night exhaustion & desert night chill pushes player to sleep in Tent
    p.stamina = Math.min(p.stamina, 24);
    p.hunger = Math.max(0, p.hunger - 0.5 * clampedDt);
    if (p.hp > 14) {
      p.hp = Math.max(14, p.hp - 1.1 * clampedDt);
    }
  }

  // Crumbling platforms
  for (const pl of world.platforms) {
    if (pl.kind !== 'CRUMBLE') continue;
    if (pl.crumbleTimer && pl.crumbleTimer > 0) {
      pl.crumbleTimer -= clampedDt;
      if (pl.crumbleTimer <= 0) {
        pl.crumbled = true;
        pl.respawnTimer = 3.2;
        spawnParticles(world, pl.x + pl.w / 2, pl.y + 6, 8, '#78716C', 80, 380);
      }
    } else if (pl.crumbled && pl.respawnTimer) {
      pl.respawnTimer -= clampedDt;
      if (pl.respawnTimer <= 0) {
        pl.crumbled = false;
        pl.crumbleTimer = 0;
      }
    }
  }

  // Player & Protection Item Timers
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - clampedDt);
  if (p.attackTimer > 0) p.attackTimer = Math.max(0, p.attackTimer - clampedDt);
  if (p.attackCooldown > 0)
    p.attackCooldown = Math.max(0, p.attackCooldown - clampedDt);
  if ((p.dropThroughTimer ?? 0) > 0) {
    p.dropThroughTimer = Math.max(0, (p.dropThroughTimer ?? 0) - clampedDt);
  }
  if ((p.radPillsTimer ?? 0) > 0) {
    p.radPillsTimer = Math.max(0, (p.radPillsTimer ?? 0) - clampedDt);
  }
  if ((p.filterMaskTimer ?? 0) > 0) {
    p.filterMaskTimer = Math.max(0, (p.filterMaskTimer ?? 0) - clampedDt);
  }

  // Timed charging engine (Power Bank, Stations, Transports, Decon)
  stepActiveCharging(world, clampedDt);

  const prevPlayerX = p.x;
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const activeVehicle = p.ridingVehicleId
    ? (world.vehicles ?? []).find((v) => v.id === p.ridingVehicleId) ?? null
    : null;

  let isSprinting = false;
  if (activeVehicle) {
    // Riding Electric Transport!
    p.isSprinting = false;
    p.exhausted = false;
    p.stamina = Math.min(100, p.stamina + 14 * clampedDt);
    p.hunger = Math.max(0, p.hunger - 0.22 * clampedDt);

    const hasBattery = activeVehicle.battery > 0;
    const driveMax = hasBattery
      ? BASE_SPEED * activeVehicle.speedMult + world.upgrades.bootsLevel * 10
      : 65;

    if (moveDir !== 0) {
      activeVehicle.facing = moveDir > 0 ? 1 : -1;
      activeVehicle.vx += moveDir * 1900 * clampedDt;
      if (Math.abs(activeVehicle.vx) > driveMax) {
        activeVehicle.vx = Math.sign(activeVehicle.vx) * driveMax;
      }
      if (hasBattery) {
        activeVehicle.battery = Math.max(0, activeVehicle.battery - 1.55 * clampedDt);
        if (activeVehicle.battery === 0) {
          setToast(
            world,
            `${activeVehicle.name} battery depleted! Exit [E] or charge at a Charge Station.`,
            4.2
          );
        }
      }
    } else {
      const decel = 1800 * clampedDt;
      if (Math.abs(activeVehicle.vx) <= decel) activeVehicle.vx = 0;
      else activeVehicle.vx -= Math.sign(activeVehicle.vx) * decel;
    }

    if (input.jumpJustPressed && activeVehicle.onGround && hasBattery) {
      activeVehicle.vy = -450;
      activeVehicle.onGround = false;
      sound.playJump(false);
    }

    activeVehicle.vy = Math.min(MAX_FALL, activeVehicle.vy + GRAVITY * clampedDt);
    resolveEntityPlatforms(activeVehicle, world.platforms, clampedDt, false);

    p.x = activeVehicle.x + activeVehicle.w / 2 - p.w / 2;
    p.y = activeVehicle.y + activeVehicle.h - p.h - 4;
    p.vx = activeVehicle.vx;
    p.vy = activeVehicle.vy;
    p.facing = activeVehicle.facing;
    p.onGround = activeVehicle.onGround;
  } else {
    // On-foot Stamina, Sprint, Low-Stamina Slowdown & Hunger!
    const stamRes = updatePlayerStamina(
      world,
      moveDir,
      input.sprint,
      clampedDt,
      1
    );
    isSprinting = stamRes.isSprinting;

    p.hunger = Math.max(
      0,
      p.hunger - (isSprinting ? 0.65 : 0.36) * clampedDt
    );
    if (p.hunger <= 0) {
      p.hp = Math.max(0, p.hp - 2.0 * clampedDt);
    }

    const baseMoveSpeed = Math.max(
      130,
      BASE_SPEED + (isCh2 ? 10 : outfit.speedBonus) + world.upgrades.bootsLevel * 14
    );
    const maxSpeed = baseMoveSpeed * stamRes.speedMultiplier;

    if ((p.dodgeTimer ?? 0) > 0) {
      p.dodgeTimer = Math.max(0, (p.dodgeTimer ?? 0) - clampedDt);
      p.vx = p.facing * 520;
      p.invulnTimer = 0.1;
    } else if (input.sprint && input.jumpJustPressed && p.onGround) {
      p.dodgeTimer = 0.32;
      p.invulnTimer = 0.35;
      p.facing = (moveDir !== 0 ? Math.sign(moveDir) : p.facing) as 1 | -1;
      p.vx = p.facing * 520;
      sound.playJump(false);
      spawnParticles(world, p.x + p.w / 2, p.y + p.h, 8, '#38BDF8', 90, 100);
    } else if (moveDir !== 0) {
      p.facing = moveDir > 0 ? 1 : -1;
      p.vx += moveDir * 2200 * clampedDt;
      if (Math.abs(p.vx) > maxSpeed) p.vx = Math.sign(p.vx) * maxSpeed;
      p.animTime += clampedDt * (Math.abs(p.vx) / 135);
    } else {
      const decel = 2400 * clampedDt;
      if (Math.abs(p.vx) <= decel) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * decel;
    }

    // Drop through ONE_WAY grates & catwalks with S / Down Arrow
    if ((input.downJustPressed || input.down) && p.onGround) {
      const onOneWay = world.platforms.some(
        (pl) =>
          pl.kind === 'ONE_WAY' &&
          !pl.crumbled &&
          Math.abs(p.y + p.h - pl.y) <= 6 &&
          p.x + p.w > pl.x &&
          p.x < pl.x + pl.w
      );
      if (onOneWay) {
        p.dropThroughTimer = 0.28;
        p.y += 4;
        p.onGround = false;
      }
    }

    // Jump buffering & coyote time
    if (input.jumpJustPressed) {
      p.jumpBufferTimer = 0.13;
    } else if (p.jumpBufferTimer > 0) {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - clampedDt);
    }

    if (p.onGround) {
      p.coyoteTimer = 0.11;
      p.jumpsLeft = world.upgrades.bootsLevel >= 1 ? 2 : 1;
    } else if (p.coyoteTimer > 0) {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - clampedDt);
    }

    const jumpPower = BASE_JUMP + world.upgrades.bootsLevel * 28;
    if (p.jumpBufferTimer > 0) {
      if (p.coyoteTimer > 0) {
        p.vy = -jumpPower;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.jumpsLeft = Math.max(0, p.jumpsLeft - 1);
        sound.playJump(false);
        spawnParticles(world, p.x + p.w / 2, p.y + p.h, 5, '#9CA3AF', 60, 220);
      } else if (p.jumpsLeft > 0 && world.upgrades.bootsLevel >= 1) {
        p.vy = -jumpPower * 0.92;
        p.jumpsLeft -= 1;
        p.jumpBufferTimer = 0;
        sound.playJump(true);
        spawnParticles(world, p.x + p.w / 2, p.y + p.h, 7, '#E59838', 85, 120);
      }
    }

    if (!input.jump && p.vy < -210) {
      p.vy *= 0.9;
    }

    const wasOnGround = p.onGround;
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * clampedDt);
    resolveEntityPlatforms(
      p,
      world.platforms,
      clampedDt,
      true,
      (p.dropThroughTimer ?? 0) > 0
    );

    if (!wasOnGround && p.onGround) {
      sound.playLand();
    }
  }

  world.distanceTraveled =
    (world.distanceTraveled ?? 0) + Math.abs(p.x - prevPlayerX);

  // Pit fall recovery below tunnels
  if (p.y > TUNNEL_FLOOR_Y + 130) {
    p.ridingVehicleId = null;
    const lost = applyPlayerDamage(world, 22, true);
    p.invulnTimer = 1.1;
    world.shakeTimer = 0.25;
    sound.playHurt();
    p.x = Math.max(180, p.x - 140);
    p.y = GROUND_Y - 100;
    p.vx = 0;
    p.vy = 0;
    setToast(world, `Fell into a deep collapse! Climbed out (-${lost} HP).`, 3);
    if (p.hp <= 0) {
      callbacks.onGameOver('Fell into a collapsed cavern.');
      return;
    }
  }

  // Nearby built bunker check
  const nearBuiltBunker = world.bunkers.find(
    (b) => b.built && Math.abs(p.x - b.x) < 105 && p.y <= GROUND_Y + 20 && p.y >= GROUND_Y - 120
  );
  p.nearBunker = Boolean(nearBuiltBunker);

  // --- Radiation Costume, Power Bank & Protection Items System ---
  const maskResist = 1 - Math.min(0.65, world.upgrades.maskLevel * 0.2);
  const radPillsMult = (p.radPillsTimer ?? 0) > 0 ? 0.35 : 1.0;
  const filterMaskMult = (p.filterMaskTimer ?? 0) > 0 ? 0.12 : 1.0;
  const vehRadShield = activeVehicle ? activeVehicle.radShieldBonus : 0;
  let suitProtecting = false;

  if (isCleanCity || isCh2) {
    suitProtecting = true;
    p.radiation = Math.max(0, p.radiation - 8 * clampedDt);
  } else if (!p.nearBunker) {
    if (outfit.usesCharge && p.suitCharge > 0) {
      const stormMult = world.stormActive ? 1.55 : 1.0;
      const vehSave = 1 - vehRadShield * 0.5;
      p.suitCharge = Math.max(
        0,
        p.suitCharge - outfit.chargeDrainPerSec * stormMult * vehSave * clampedDt
      );
      suitProtecting = true;
      const leak = 1 - outfit.radShield;
      if (leak > 0) {
        p.radiation = Math.min(
          100,
          p.radiation +
            5.5 * leak * maskResist * radPillsMult * filterMaskMult * (1 - vehRadShield) * clampedDt
        );
      }
      if (p.suitCharge === 0) {
        setToast(
          world,
          (p.powerBankCharge ?? 0) > 0
            ? 'SUIT BATTERY EMPTY! Press R or tap Power Bank to recharge on the move!'
            : 'SUIT BATTERY DEPLETED! Reach a Charge Station or Bunker Dock!',
          5.5
        );
      }
    } else if ((p.filterMaskTimer ?? 0) > 0 || vehRadShield >= 0.5) {
      // Respirator Filter Mask or Armored Rover cabin protects against airborne fallout!
      suitProtecting = true;
      p.radiation = Math.min(
        100,
        p.radiation + 2.4 * maskResist * radPillsMult * filterMaskMult * clampedDt
      );
    } else {
      // Unprotected outside (no radiation costume OR suit charge empty!) -> slowly die!
      p.radiation = Math.min(
        100,
        p.radiation + 8.5 * maskResist * radPillsMult * (1 - vehRadShield) * clampedDt
      );
      p.hp = Math.max(0, p.hp - 3.6 * (1 - vehRadShield) * clampedDt);
    }
  }

  // --- Weapon Attack (Ch.1) OR Shovel Digging (Ch.2) ---
  const weapon = WEAPONS[p.equippedWeapon];
  let meleeActive = false;
  if (isCh2) {
    if (input.attackJustPressed && p.attackCooldown <= 0) {
      p.attackTimer = 0.24;
      p.attackCooldown = 0.32;
      sound.playAttack();
      const pCenterDig = p.x + p.w / 2;
      const nearSite = (world.digSites ?? []).find(
        (ds) =>
          Math.abs(pCenterDig - ds.x) < 62 && Math.abs(p.y + p.h - ds.y) < 42
      );
      if (nearSite) {
        performDigAction(world, nearSite);
      } else {
        spawnParticles(
          world,
          p.x + (p.facing === 1 ? p.w + 8 : -8),
          GROUND_Y - 4,
          4,
          '#D97706',
          50,
          190
        );
      }
    }
  } else if (input.attackJustPressed && p.attackCooldown <= 0) {
    if (weapon.kind === 'RANGED' && p.ammo >= weapon.ammoCost) {
      p.ammo -= weapon.ammoCost;
      p.attackTimer = 0.16;
      p.attackCooldown = weapon.cooldown;
      sound.playAttack();
      const pellets = weapon.pellets ?? 1;
      for (let i = 0; i < pellets; i++) {
        const spreadY =
          pellets > 1 ? (i - 1) * 55 + (Math.random() - 0.5) * 20 : 0;
        world.projectiles.push({
          x: p.x + (p.facing === 1 ? p.w + 2 : -6),
          y: p.y + 18,
          vx: p.facing * 590,
          vy: spreadY,
          damage: weapon.damage,
          life: weapon.reach / 590,
          fromPlayer: true,
          color: weapon.color,
          radius: weapon.pierce ? 4 : 3.2,
          pierce: weapon.pierce,
        });
      }
      spawnParticles(
        world,
        p.x + (p.facing === 1 ? p.w + 4 : -4),
        p.y + 18,
        4,
        weapon.color,
        120,
        40
      );
    } else {
      // Melee swing (or pistol whip if out of ammo)
      if (weapon.kind === 'RANGED' && p.ammo < weapon.ammoCost) {
        setToast(world, 'Out of Ammo! Swinging melee backup.', 2);
      }
      p.attackTimer = 0.2;
      p.attackCooldown = weapon.kind === 'MELEE' ? weapon.cooldown : 0.4;
      sound.playAttack();
      meleeActive = true;
    }
  }

  const meleeReach =
    (weapon.kind === 'MELEE' ? weapon.reach : 42) +
    world.upgrades.crowbarLevel * 8;
  const meleeDmg =
    (weapon.kind === 'MELEE' ? weapon.damage : 1) +
    world.upgrades.crowbarLevel;
  const meleeKnockback = weapon.kind === 'MELEE' ? weapon.knockback : 22;
  const atkX = p.facing === 1 ? p.x + p.w - 4 : p.x - meleeReach + 4;
  const atkY = p.y + 2;

  let highestRadIntensity = !suitProtecting
    ? 0.65
    : world.stormActive
    ? 0.35
    : 0;

  // Update projectiles (Player bullets & Spitter Mutant acid)
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const pr = world.projectiles[i];
    pr.x += pr.vx * clampedDt;
    pr.y += pr.vy * clampedDt;
    pr.life -= clampedDt;
    if (pr.life <= 0) {
      world.projectiles.splice(i, 1);
      continue;
    }

    if (pr.fromPlayer) {
      let consumed = false;
      for (const h of world.hazards) {
        if ((h.hp ?? 0) <= 0) continue;
        if (
          aabb(
            pr.x - pr.radius,
            pr.y - pr.radius,
            pr.radius * 2,
            pr.radius * 2,
            h.x,
            h.y,
            h.w,
            h.h
          )
        ) {
          h.hp = (h.hp ?? 1) - pr.damage;
          h.stunTimer = 0.3;
          h.x += Math.sign(pr.vx) * 14;
          sound.playHitEnemy();
          spawnParticles(world, pr.x, pr.y, 6, pr.color, 110, 220);
          addFloatingText(
            world,
            h.x + h.w / 2,
            h.y - 10,
            (h.hp ?? 0) <= 0 ? 'KO!' : `-${pr.damage}`,
            pr.color
          );
          if ((h.hp ?? 0) <= 0) {
            handleEnemyDefeated(world, h, 1);
          }
          if (!pr.pierce) {
            consumed = true;
            break;
          }
        }
      }
      if (consumed) {
        world.projectiles.splice(i, 1);
      }
    } else {
      // Enemy acid projectile vs Player
      if (
        p.invulnTimer <= 0 &&
        aabb(
          pr.x - pr.radius,
          pr.y - pr.radius,
          pr.radius * 2,
          pr.radius * 2,
          p.x + 2,
          p.y + 4,
          p.w - 4,
          p.h - 4
        )
      ) {
        const dmg = applyPlayerDamage(world, 14);
        p.radiation = Math.min(
          100,
          p.radiation + (suitProtecting ? 4 : 12) * radPillsMult
        );
        p.invulnTimer = 0.7;
        sound.playHurt();
        addFloatingText(world, p.x + p.w / 2, p.y - 10, `-${dmg} HP`, '#84CC16');
        world.projectiles.splice(i, 1);
      }
    }
  }

  // Hazards & Enemies update
  for (const h of world.hazards) {
    if (h.kind === 'RAD_POOL') {
      const dist = Math.hypot(
        p.x + p.w / 2 - (h.x + h.w / 2),
        p.y + p.h - h.y
      );
      if (dist < 180) {
        highestRadIntensity = Math.max(highestRadIntensity, 1 - dist / 180);
      }
      if (aabb(p.x + 4, p.y + 6, p.w - 8, p.h - 6, h.x, h.y, h.w, h.h)) {
        const poolRad = suitProtecting ? 5 : 22;
        p.radiation = Math.min(
          100,
          p.radiation + poolRad * maskResist * radPillsMult * clampedDt
        );
        if (suitProtecting) {
          p.suitCharge = Math.max(0, p.suitCharge - 4 * clampedDt);
        }
        if (p.invulnTimer <= 0 && !activeVehicle) {
          const dmg = applyPlayerDamage(world, suitProtecting ? 6 : 14);
          p.invulnTimer = 0.75;
          p.vy = -260;
          sound.playHurt();
          addFloatingText(world, p.x + p.w / 2, p.y - 8, `RAD POOL (-${dmg})`, '#84CC16');
        }
      }
    } else if (h.kind === 'STEAM_VENT') {
      const cycle = (nowMs / 1000 + (h.cycleOffset ?? 0)) % 3.2;
      h.active = cycle < 1.35;
      if (h.active) {
        if (Math.random() < 0.35) {
          world.particles.push({
            x: h.x + h.w / 2 + (Math.random() - 0.5) * 14,
            y: h.y + h.h - 6,
            vx: (Math.random() - 0.5) * 20,
            vy: -135 - Math.random() * 60,
            size: 5 + Math.random() * 6,
            life: 0.45,
            maxLife: 0.45,
            color: 'rgba(203, 213, 225, 0.45)',
            gravity: -40,
          });
        }
        if (
          p.invulnTimer <= 0 &&
          aabb(p.x + 4, p.y + 4, p.w - 8, p.h - 4, h.x + 4, h.y, h.w - 8, h.h)
        ) {
          const dmg = applyPlayerDamage(world, 15);
          p.invulnTimer = 0.85;
          p.vy = -340;
          world.shakeTimer = 0.18;
          sound.playHurt();
          addFloatingText(world, p.x + p.w / 2, p.y - 8, `-${dmg} HP`, '#F87171');
        }
      }
    } else {
      // Mobile enemies
      if ((h.hp ?? 0) <= 0) {
        h.respawnTimer = (h.respawnTimer ?? 65) - clampedDt;
        const patrolMid = ((h.minX ?? h.x) + (h.maxX ?? h.x)) / 2;
        if (h.respawnTimer <= 0 && Math.abs(p.x - patrolMid) > 450) {
          h.hp = h.maxHp ?? 3;
          h.x = patrolMid;
          h.stunTimer = 0;
          h.respawnTimer = 0;
        }
        continue;
      }

      if (h.stunTimer && h.stunTimer > 0) {
        h.stunTimer = Math.max(0, h.stunTimer - clampedDt);
      } else {
        h.x += (h.vx ?? 60) * clampedDt;
        if (h.minX !== undefined && h.x <= h.minX) {
          h.x = h.minX;
          h.vx = Math.abs(h.vx ?? 60);
        }
        if (h.maxX !== undefined && h.x + h.w >= h.maxX) {
          h.x = h.maxX - h.w;
          h.vx = -Math.abs(h.vx ?? 60);
        }
        h.facing = (h.vx ?? 1) >= 0 ? 1 : -1;

        // Spitter Mutant shoots toxic projectile
        if (h.kind === 'SPITTER_MUTANT') {
          h.shootCooldown = (h.shootCooldown ?? 1.5) - clampedDt;
          const dx = p.x - h.x;
          const dy = Math.abs(p.y - h.y);
          if (h.shootCooldown <= 0 && Math.abs(dx) < 360 && dy < 95) {
            h.shootCooldown = 2.1;
            const dirToP = dx >= 0 ? 1 : -1;
            h.facing = dirToP;
            world.projectiles.push({
              x: h.x + h.w / 2,
              y: h.y + 12,
              vx: dirToP * 270,
              vy: -15,
              damage: 14,
              life: 1.4,
              fromPlayer: false,
              color: '#84CC16',
              radius: 5,
            });
          }
        }
      }

      // Check player melee strike (with Sprint Critical Hit!)
      if (
        (meleeActive || p.attackTimer > 0.1) &&
        weapon.kind === 'MELEE' &&
        (!h.stunTimer || h.stunTimer <= 0.15) &&
        aabb(atkX, atkY, meleeReach, p.h, h.x, h.y, h.w, h.h)
      ) {
        const isCrit = p.isSprinting || Math.random() < 0.22;
        const finalDmg = isCrit ? meleeDmg * 2 : meleeDmg;
        h.hp = (h.hp ?? 1) - finalDmg;
        h.stunTimer = 0.45;
        h.x += p.facing * (isCrit ? meleeKnockback * 1.35 : meleeKnockback);
        if (isCrit) world.shakeTimer = 0.12;
        sound.playHitEnemy();
        spawnParticles(
          world,
          h.x + h.w / 2,
          h.y + h.h / 2,
          isCrit ? 14 : 9,
          isCrit ? '#FDE047' : weapon.color,
          140,
          300
        );
        addFloatingText(
          world,
          h.x + h.w / 2,
          h.y - 10,
          (h.hp ?? 0) <= 0
            ? 'KO!'
            : isCrit
            ? `CRIT -${finalDmg}!`
            : `-${finalDmg}`,
          isCrit ? '#FDE047' : '#FBBF24'
        );
        if ((h.hp ?? 0) <= 0) {
          handleEnemyDefeated(world, h, 0);
          continue;
        }
      }

      // Enemy touching player (or rammed by fast electric transport!)
      if (
        (!h.stunTimer || h.stunTimer <= 0) &&
        aabb(p.x + 3, p.y + 4, p.w - 6, p.h - 4, h.x + 2, h.y + 2, h.w - 4, h.h - 2)
      ) {
        if (activeVehicle && Math.abs(activeVehicle.vx) > 220) {
          h.hp = (h.hp ?? 1) - 3;
          h.stunTimer = 0.5;
          h.x += activeVehicle.facing * 26;
          sound.playHitEnemy();
          world.shakeTimer = 0.1;
          addFloatingText(
            world,
            h.x + h.w / 2,
            h.y - 12,
            (h.hp ?? 0) <= 0 ? 'RAM KO!' : 'RAM -3!',
            '#38BDF8'
          );
          if ((h.hp ?? 0) <= 0) {
            handleEnemyDefeated(world, h, 0);
          }
        } else if (p.invulnTimer <= 0) {
          const baseDmg =
            h.kind === 'RAIDER_BRUTE'
              ? 24
              : h.kind === 'ASH_STALKER'
              ? 19
              : 14;
          const dmg = applyPlayerDamage(world, baseDmg);
          p.invulnTimer = 0.95;
          if (!activeVehicle) {
            p.vy = -290;
            p.vx = Math.sign(p.x - h.x || 1) * 240;
          }
          world.shakeTimer = 0.22;
          sound.playHurt();
          if (h.kind === 'ASH_STALKER' && !suitProtecting) {
            p.radiation = Math.min(100, p.radiation + 12 * maskResist * radPillsMult);
          }
          addFloatingText(world, p.x + p.w / 2, p.y - 10, `-${dmg} HP`, '#EF4444');
        }
      }
    }
  }

  // Boss Encounter AI & Combat System
  if (world.boss && !world.boss.defeated) {
    const boss = world.boss;
    const distToBoss = Math.abs((p.x + p.w / 2) - (boss.x + boss.w / 2));
    if (distToBoss < 450) {
      boss.active = true;
      boss.facing = p.x >= boss.x ? 1 : -1;
      boss.attackCooldown -= clampedDt;
      if (boss.attackCooldown <= 0) {
        boss.attackCooldown = 2.0;
        world.projectiles.push({
          x: boss.x + boss.w / 2,
          y: boss.y + boss.h - 15,
          vx: boss.facing * 360,
          vy: -20,
          damage: 24,
          life: 1.5,
          fromPlayer: false,
          color: '#EF4444',
          radius: 7,
        });
        sound.playAttack();
      }

      if (
        (meleeActive || p.attackTimer > 0.1) &&
        aabb(atkX, atkY, meleeReach, p.h, boss.x, boss.y, boss.w, boss.h)
      ) {
        const bossDmg = meleeDmg * 1.5;
        boss.hp -= bossDmg;
        sound.playHitEnemy();
        spawnParticles(world, boss.x + boss.w / 2, boss.y + boss.h / 2, 12, '#EF4444', 130, 220);
        addFloatingText(world, boss.x + boss.w / 2, boss.y - 14, `BOSS -${Math.round(bossDmg)}`, '#EF4444');
        if (boss.hp <= 0) {
          boss.defeated = true;
          boss.active = false;
          world.caps += 85;
          world.bunkerSupplies.core = (world.bunkerSupplies.core ?? 0) + 6;
          sound.playBunkerDoor();
          setToast(world, `VICTORY! Defeated ${boss.name}! Rewards: +85 Caps & +6 Villain Cores!`, 6.0);
        }
      }

      if (p.invulnTimer <= 0 && aabb(p.x, p.y, p.w, p.h, boss.x, boss.y, boss.w, boss.h)) {
        const dmg = applyPlayerDamage(world, 28);
        p.invulnTimer = 1.1;
        p.vy = -320;
        world.shakeTimer = 0.3;
        sound.playHurt();
        addFloatingText(world, p.x + p.w / 2, p.y - 12, `BOSS HIT -${dmg}`, '#EF4444');
      }
    }
  }

  if (p.radiation >= 80) {
    p.hp = Math.max(0, p.hp - 3.5 * clampedDt);
  }

  sound.tickGeiger(highestRadIntensity, nowMs);

  if (p.hp <= 0) {
    callbacks.onGameOver(
      isCh2
        ? p.hunger <= 0
          ? 'Collapsed from hunger in the Sunstone Desert.'
          : 'Succumbed to exhaustion in the desert night.'
        : !suitProtecting
        ? 'Succumbed to lethal outside radiation without a charged Radiation Suit.'
        : p.hunger <= 0
        ? 'Collapsed from starvation in the ruined town.'
        : 'Overwhelmed by hazards in the dying town.'
    );
    return;
  }

  // Real-time Resource & Container Respawns!
  for (const s of world.supplies) {
    if (!s.collected) continue;
    if (s.id.startsWith('drop_') || s.id.startsWith('mdrop_')) continue;
    s.respawnTimer = (s.respawnTimer ?? 42) - clampedDt;
    if (s.respawnTimer <= 0) {
      s.collected = false;
      s.respawnTimer = 0;
      if (Math.abs(s.x - p.x) < viewportWidth) {
        spawnParticles(world, s.x, s.y, 6, RARITY_META[s.rarity].color, 55, 80);
      }
    }
  }
  for (const c of world.containers) {
    if (!c.searched || c.id.startsWith('airdrop_')) continue;
    c.respawnTimer = (c.respawnTimer ?? 95) - clampedDt;
    if (c.respawnTimer <= 0) {
      c.searched = false;
      c.respawnTimer = 0;
      if (Math.abs(c.x - p.x) < viewportWidth) {
        spawnParticles(world, c.x, c.y - 16, 8, RARITY_META[c.rarity].color, 65, 110);
      }
    }
  }

  // Loose Supply collection
  const packCap = getBackpackCap(world.upgrades);
  for (const s of world.supplies) {
    if (s.collected) continue;
    if (aabb(p.x - 4, p.y - 4, p.w + 8, p.h + 8, s.x - 14, s.y - 14, 28, 28)) {
      const currentLoad = sumSupplies(world.backpack);
      if (currentLoad >= packCap) {
        setToast(
          world,
          `Backpack full (${currentLoad}/${packCap})! Open Backpack to use/drop or return to a Bunker.`,
          2.8
        );
        continue;
      }
      const space = packCap - currentLoad;
      const take = Math.min(s.amount, space);
      s.collected = true;
      if (!s.id.startsWith('drop_') && !s.id.startsWith('mdrop_')) {
        s.respawnTimer = 42;
      }
      addSupply(world.backpack, s.kind, take);
      const bonusCaps = s.kind === 'CORE' ? 0 : 3 + Math.floor(Math.random() * 4);
      world.caps += bonusCaps;
      sound.playPickup(s.kind === 'MEDKIT' || s.kind === 'RAD_AWAY' || s.kind === 'CORE');

      const rarityCol = s.kind === 'CORE' ? '#C084FC' : RARITY_META[s.rarity].color;
      addFloatingText(
        world,
        s.x,
        s.y - 16,
        s.kind === 'CORE'
          ? `+${take} VILLAIN CORE`
          : `+${take} ${s.kind} · +${bonusCaps}c`,
        rarityCol
      );
      spawnParticles(world, s.x, s.y, 7, rarityCol, 85, 160);
    }
  }

  // Survivor discovery & follow AI
  const following = world.survivors.filter((s) => s.status === 'FOLLOWING');
  const maxEscort = getMaxEscort(world.upgrades);

  for (const s of world.survivors) {
    if (s.status === 'STRANDED') {
      if (aabb(p.x - 8, p.y - 8, p.w + 16, p.h + 16, s.x, s.y, s.w, s.h)) {
        if (following.length >= maxEscort) {
          setToast(
            world,
            `Escort full (${following.length}/${maxEscort})! Lead current survivors to any Bunker.`,
            3
          );
        } else {
          s.status = 'FOLLOWING';
          following.push(s);
          sound.playSurvivorFound();
          addFloatingText(
            world,
            s.x + s.w / 2,
            s.y - 16,
            `${s.name} rescued!`,
            '#34D399'
          );
          setToast(world, `${s.name} (${s.role}): "${s.dialogue}"`, 4.5);
          spawnParticles(world, s.x + s.w / 2, s.y + 12, 12, '#34D399', 100, 120);
        }
      }
    }
  }

  // Move following survivors smoothly
  let followIdx = 0;
  for (const s of world.survivors) {
    if (s.status !== 'FOLLOWING') continue;
    followIdx += 1;
    const offset = (34 + followIdx * 24) * p.facing;
    const targetX = p.x - offset;
    const dx = targetX - s.x;

    if (Math.abs(p.x - s.x) > 420 || Math.abs(p.y - s.y) > 220) {
      s.x = p.x - p.facing * 30;
      s.y = p.y - 10;
      s.vx = 0;
      s.vy = 0;
    } else {
      if (Math.abs(dx) > 12) {
        s.vx = Math.sign(dx) * Math.min(265, Math.abs(dx) * 4.2);
        s.facing = dx >= 0 ? 1 : -1;
      } else {
        s.vx *= 0.7;
      }
      if (s.onGround && (p.y + 20 < s.y || (!p.onGround && Math.abs(dx) > 40))) {
        s.vy = -575;
        s.onGround = false;
      }
    }

    s.vy = Math.min(MAX_FALL, s.vy + GRAVITY * clampedDt);
    resolveEntityPlatforms(s, world.platforms, clampedDt, false);
  }

  // Auto-bank survivors & supplies at any built bunker
  if (nearBuiltBunker) {
    const newlyBanked: Survivor[] = [];
    for (const s of world.survivors) {
      if (s.status === 'FOLLOWING') {
        s.status = 'IN_BUNKER';
        s.homeBunkerId = nearBuiltBunker.id;
        s.interiorX = 430 + Math.random() * 1100;
        s.interiorTargetX = 450 + Math.random() * 1200;
        s.interiorPauseTimer = 0.6;
        newlyBanked.push(s);
      }
    }
    if (newlyBanked.length > 0) {
      world.totalRescuedAllTime += newlyBanked.length;
      world.caps += newlyBanked.length * 14;
      sound.playBunkerDoor();
      const names = newlyBanked.map((n) => n.name).join(' & ');
      addFloatingText(
        world,
        nearBuiltBunker.x + 20,
        GROUND_Y - 90,
        `Saved: ${names} (+${newlyBanked.length * 14}c)`,
        '#34D399'
      );
      setToast(world, `${names} safely entered ${nearBuiltBunker.name}!`, 4);
    }

    const packDepositCount =
      world.backpack.food +
      world.backpack.water +
      world.backpack.medkit +
      world.backpack.radAway +
      world.backpack.fuel +
      world.backpack.scrap +
      (world.backpack.core ?? 0);
    if (packDepositCount > 0) {
      world.bunkerSupplies.food += world.backpack.food;
      world.bunkerSupplies.water += world.backpack.water;
      world.bunkerSupplies.medkit += world.backpack.medkit;
      world.bunkerSupplies.radAway += world.backpack.radAway;
      world.bunkerSupplies.fuel += world.backpack.fuel;
      world.bunkerSupplies.scrap += world.backpack.scrap;
      world.bunkerSupplies.core =
        (world.bunkerSupplies.core ?? 0) + (world.backpack.core ?? 0);
      world.backpack = {
        ...world.backpack,
        food: 0,
        water: 0,
        medkit: 0,
        radAway: 0,
        fuel: 0,
        scrap: 0,
        core: 0,
      };
      sound.playPickup(false);
      addFloatingText(
        world,
        nearBuiltBunker.x + 30,
        GROUND_Y - 62,
        `Deposited ${packDepositCount} supplies`,
        '#E59838'
      );
    }

    const totalSaved = world.survivors.filter((s) => s.status === 'IN_BUNKER').length;
    if (totalSaved === world.survivors.length && (world.chapter ?? 1) === 1) {
      const ch8 = (world.storyLogs ?? []).find((l) => l.id === 'log_8');
      if (ch8 && !ch8.discovered) {
        ch8.discovered = true;
        setToast(
          world,
          'All 12 survivors rescued! Finish 2+ bunkers, 5 suits, Lv.25 upgrades & Day 50 to launch Chapter 2!',
          5.5
        );
      }
    }
  }

  // Chapter 2: Timed Building Construction & Traveling Settlers AI
  if (isCh2) {
    for (const db of world.desertBuildings ?? []) {
      if (!db.constructing) continue;
      db.buildTimeRemaining = Math.max(0, (db.buildTimeRemaining ?? 0) - clampedDt);
      if (Math.random() < 0.28 && Math.abs(db.x - p.x) < viewportWidth) {
        spawnParticles(
          world,
          db.x + (Math.random() - 0.5) * 64,
          GROUND_Y - 28,
          1,
          '#FBBF24',
          65,
          150
        );
      }
      if (db.buildTimeRemaining <= 0) {
        db.constructing = false;
        db.buildTimeRemaining = 0;
        db.built = true;
        db.level = db.buildTargetLevel ?? Math.max(1, db.level + 1);
        sound.playBunkerDoor();
        spawnParticles(world, db.x, GROUND_Y - 50, 16, '#34D399', 135, 180);
        addFloatingText(world, db.x, GROUND_Y - 82, `${db.name} Built!`, '#34D399');
        setToast(
          world,
          `${db.name} finished! Town Civilization: ${getDesertCivilizationScore(world)}%`,
          4.2
        );
      }
    }

    if (!world.desertTravelers) world.desertTravelers = [];
    const tentX = world.tentX ?? DESERT_TENT_X;
    let residentCount = 0;
    let visitingCount = 0;

    for (let i = world.desertTravelers.length - 1; i >= 0; i--) {
      const tr = world.desertTravelers[i];
      if (tr.status === 'RESIDENT') residentCount += 1;
      else if (tr.status === 'VISITING') visitingCount += 1;

      if ((tr.pauseTimer ?? 0) > 0) {
        tr.pauseTimer = Math.max(0, (tr.pauseTimer ?? 0) - clampedDt);
        tr.vx = 0;
      } else {
        const dest =
          tr.targetX ??
          (tr.status === 'LEAVING'
            ? tr.x < tentX
              ? 80
              : world.worldWidth - 80
            : tentX + (Math.random() - 0.5) * 440);
        const dx = dest - tr.x;
        if (Math.abs(dx) < 12) {
          if (tr.status === 'LEAVING') {
            world.desertTravelers.splice(i, 1);
            continue;
          }
          tr.vx = 0;
          tr.pauseTimer = 1.6 + Math.random() * 2.4;
          const builtSites = (world.desertBuildings ?? []).filter((b) => b.built);
          if (tr.status === 'RESIDENT' && builtSites.length > 0 && Math.random() < 0.65) {
            const pick = builtSites[Math.floor(Math.random() * builtSites.length)];
            tr.targetX = pick.x + (Math.random() - 0.5) * 140;
          } else {
            tr.targetX = tentX + (Math.random() - 0.5) * 520;
          }
        } else {
          const spd = tr.status === 'LEAVING' ? 115 : 68;
          tr.vx = Math.sign(dx) * spd;
          tr.facing = tr.vx >= 0 ? 1 : -1;
          tr.x = Math.max(60, Math.min(world.worldWidth - 60, tr.x + tr.vx * clampedDt));
        }
      }
    }
    world.desertPopulation = residentCount;

    if (
      !phaseInfo?.isNight &&
      visitingCount < 2 &&
      Math.random() < getDesertTravelerSpawnChance(world) * 0.032 * clampedDt
    ) {
      const candidate = createDesertTravelerCandidate(
        Math.floor(nowMs / 1000) + world.desertTravelers.length,
        true
      );
      world.desertTravelers.push(candidate);
      setToast(
        world,
        `${candidate.name} (${candidate.role}) wandered near camp! Talk to them [E].`,
        4.2
      );
    }
  }

  // Interactive detections in Town!
  const pCenter = p.x + p.w / 2;
  const isUnderground = p.y + p.h > GROUND_Y + 45;
  const nearSubwayPortal =
    !isCh2 && !activeVehicle
      ? SUBWAY_PORTALS.find(
          (sp) =>
            Math.abs(pCenter - sp.x) < 52 &&
            (isUnderground
              ? Math.abs(p.y + p.h - TUNNEL_FLOOR_Y) < 75
              : Math.abs(p.y + p.h - GROUND_Y) < 42)
        ) ?? null
      : null;
  const nearStation = !isCh2
    ? (world.chargeStations ?? []).find(
        (st) => Math.abs(pCenter - st.x) < 76 && Math.abs(p.y + p.h - st.y) < 55
      )
    : null;
  const nearVehicle =
    !isCh2 && !activeVehicle
      ? (world.vehicles ?? []).find(
          (v) =>
            Math.abs(pCenter - (v.x + v.w / 2)) < 64 &&
            Math.abs(p.y + p.h - (v.y + v.h)) < 50
        )
      : null;
  const nearStructure = !isCh2
    ? (world.structures ?? []).find(
        (st) => Math.abs(pCenter - st.x) < 62 && Math.abs(p.y + p.h - st.y) < 55
      )
    : null;

  let interaction: TownInteraction | null = null;
  if (isCh2) {
    const tentX = world.tentX ?? DESERT_TENT_X;
    const nearTent =
      Math.abs(pCenter - tentX) < 62 && Math.abs(p.y + p.h - GROUND_Y) < 48;
    const nearAnvil =
      Math.abs(pCenter - (tentX + 118)) < 46 && Math.abs(p.y + p.h - GROUND_Y) < 45;
    const nearVisitor = (world.desertTravelers ?? []).find(
      (tr) =>
        tr.status === 'VISITING' &&
        Math.abs(pCenter - tr.x) < 48 &&
        Math.abs(p.y + p.h - GROUND_Y) < 48
    );
    const nearDigSite = (world.digSites ?? []).find(
      (ds) =>
        Math.abs(pCenter - ds.x) < 58 && Math.abs(p.y + p.h - ds.y) < 46
    );
    const nearDesertPlot = (world.desertBuildings ?? []).find(
      (db) =>
        Math.abs(pCenter - db.x) < 76 &&
        p.y <= GROUND_Y + 20 &&
        p.y >= GROUND_Y - 110
    );

    if (nearTent) {
      interaction = {
        kind: 'ENTER_TENT',
        label: 'Enter Tent',
      };
    } else if (nearAnvil) {
      interaction = {
        kind: 'OPEN_SMITHING',
        label: 'Forge & Anvil',
      };
    } else if (nearVisitor) {
      interaction = {
        kind: 'TALK_TRAVELER',
        travelerId: nearVisitor.id,
        label: `Talk to ${nearVisitor.name}`,
      };
    } else if (nearDigSite) {
      interaction = {
        kind: 'DIG_SITE',
        digSiteId: nearDigSite.id,
        label: `Dig ${nearDigSite.name}`,
      };
    } else if (nearDesertPlot) {
      interaction = {
        kind: 'OPEN_DESERT_CIV',
        buildingId: nearDesertPlot.id,
        label: nearDesertPlot.constructing
          ? `${nearDesertPlot.name} (${Math.ceil(nearDesertPlot.buildTimeRemaining ?? 0)}s)`
          : nearDesertPlot.built
          ? `Manage ${nearDesertPlot.name}`
          : `Build ${nearDesertPlot.name}`,
      };
    }
  } else if (activeVehicle) {
    if (nearStation) {
      interaction = nearStation.online
        ? {
            kind: 'CHARGE_VEHICLE',
            stationId: nearStation.id,
            vehicleId: activeVehicle.id,
            label: `Charge ${activeVehicle.name} & Suit`,
          }
        : {
            kind: 'USE_CHARGE_STATION',
            stationId: nearStation.id,
            label: `Repair ${nearStation.name} (${nearStation.repairScrapCost ?? 2} Scrap)`,
          };
    } else if (nearBuiltBunker) {
      interaction = {
        kind: 'ENTER_BUNKER',
        bunkerId: nearBuiltBunker.id,
        label: `Enter ${nearBuiltBunker.name}`,
      };
    } else {
      interaction = {
        kind: 'EXIT_VEHICLE',
        vehicleId: activeVehicle.id,
        label: `Exit ${activeVehicle.name}`,
      };
    }
  } else if (nearBuiltBunker) {
    interaction = {
      kind: 'ENTER_BUNKER',
      bunkerId: nearBuiltBunker.id,
      label: `Enter ${nearBuiltBunker.name}`,
    };
  } else {
    const nearContainer = world.containers.find(
      (c) =>
        !c.searched &&
        Math.abs(pCenter - c.x) < 42 &&
        Math.abs(p.y + p.h - c.y) < 45
    );
    if (nearContainer) {
      interaction = {
        kind: 'SEARCH_CONTAINER',
        containerId: nearContainer.id,
        label: `Search ${RARITY_META[nearContainer.rarity].label}`,
      };
    } else if (nearSubwayPortal) {
      interaction = isUnderground
        ? {
            kind: 'EXIT_SUBWAY',
            targetX: nearSubwayPortal.x - p.w / 2,
            targetY: GROUND_Y - p.h - 2,
            label: nearSubwayPortal.tunnelLabel,
          }
        : {
            kind: 'ENTER_SUBWAY',
            targetX: nearSubwayPortal.x - p.w / 2,
            targetY: TUNNEL_FLOOR_Y - p.h - 2,
            label: nearSubwayPortal.surfaceLabel,
          };
    } else if (nearStation) {
      interaction = nearStation.online
        ? {
            kind: 'USE_CHARGE_STATION',
            stationId: nearStation.id,
            label: `Charge Suit & Bank`,
          }
        : {
            kind: 'USE_CHARGE_STATION',
            stationId: nearStation.id,
            label: `Repair ${nearStation.name} (${nearStation.repairScrapCost ?? 2} Scrap)`,
          };
    } else if (nearStructure) {
      const label =
        nearStructure.kind === 'STORY_TERMINAL'
          ? `Read ${nearStructure.name}`
          : nearStructure.kind === 'RADIO_TOWER'
          ? `Scan ${nearStructure.name}`
          : nearStructure.kind === 'DECON_SHOWER'
          ? nearStructure.usedToday
            ? 'Decon Empty Today'
            : 'Use Decon Shower'
          : nearStructure.kind === 'WATER_PUMP'
          ? nearStructure.usedToday
            ? 'Pump Dry Today'
            : 'Pump Clean Water'
          : nearStructure.usedToday
          ? 'Dispenser Empty Today'
          : 'Buy Ration (4c)';
      interaction = {
        kind: 'USE_STRUCTURE',
        structureId: nearStructure.id,
        label,
      };
    } else if (nearVehicle) {
      interaction = {
        kind: 'BOARD_VEHICLE',
        vehicleId: nearVehicle.id,
        label: `Drive ${nearVehicle.name}`,
      };
    } else {
      const nearBuildSite = world.bunkers.find(
        (b) =>
          !b.built &&
          Math.abs(p.x - b.x) < 95 &&
          p.y <= GROUND_Y + 20 &&
          p.y >= GROUND_Y - 120
      );
      if (nearBuildSite) {
        interaction = {
          kind: 'BUILD_BUNKER',
          bunkerId: nearBuildSite.id,
          label: `Build ${nearBuildSite.name}`,
        };
      } else {
        const nearShop = world.shops.find(
          (sh) =>
            Math.abs(p.x - sh.townX) < 75 &&
            p.y <= GROUND_Y + 20 &&
            p.y >= GROUND_Y - 110
        );
        if (nearShop) {
          interaction = {
            kind: 'ENTER_SHOP',
            shopId: nearShop.id,
            label: `Enter ${nearShop.name}`,
          };
        } else if (isCh2) {
          const nearDesertPlot = (world.desertBuildings ?? []).find(
            (db) =>
              Math.abs(p.x - db.x) < 72 &&
              p.y <= GROUND_Y + 20 &&
              p.y >= GROUND_Y - 110
          );
          if (nearDesertPlot) {
            interaction = {
              kind: 'OPEN_DESERT_CIV',
              buildingId: nearDesertPlot.id,
              label: nearDesertPlot.built
                ? `Manage ${nearDesertPlot.name}`
                : `Build ${nearDesertPlot.name}`,
            };
          }
        }
      }
    }
  }

  world.activeInteraction = interaction;

  if (input.interactJustPressed && interaction) {
    if (interaction.kind === 'ENTER_SUBWAY' || interaction.kind === 'EXIT_SUBWAY') {
      world.activeCharging = null;
      p.x = interaction.targetX;
      p.y = interaction.targetY;
      p.vx = 0;
      p.vy = 0;
      p.onGround = false;
      world.transitionTimer = 0.22;
      let idx = 0;
      for (const s of world.survivors) {
        if (s.status === 'FOLLOWING') {
          idx += 1;
          s.x = p.x - p.facing * (24 + idx * 18);
          s.y = p.y;
          s.vx = 0;
          s.vy = 0;
        }
      }
      sound.playBunkerDoor();
      setToast(
        world,
        interaction.kind === 'ENTER_SUBWAY'
          ? `Entered ${getDistrictName(p.x, p.y)}.`
          : `Climbed out to ${getDistrictName(p.x, GROUND_Y)}.`,
        2.8
      );
      return;
    }
    if (interaction.kind === 'ENTER_BUNKER') {
      p.ridingVehicleId = null;
      world.activeCharging = null;
      enterBunkerScene(world, interaction.bunkerId);
      return;
    }
    if (interaction.kind === 'BUILD_BUNKER') {
      callbacks.onOpenBuildBunkerModal(interaction.bunkerId);
      return;
    }
    if (interaction.kind === 'ENTER_TENT') {
      const tentX = world.tentX ?? DESERT_TENT_X;
      enterTentScene(world, pCenter < tentX ? 'LEFT' : 'RIGHT');
      return;
    }
    if (interaction.kind === 'OPEN_SMITHING') {
      callbacks.onOpenSmithing?.();
      return;
    }
    if (interaction.kind === 'TALK_TRAVELER') {
      callbacks.onOpenTraveler?.(interaction.travelerId);
      return;
    }
    if (interaction.kind === 'DIG_SITE') {
      const ds = (world.digSites ?? []).find((x) => x.id === interaction.digSiteId);
      if (ds && p.attackCooldown <= 0) {
        p.attackTimer = 0.24;
        p.attackCooldown = 0.32;
        sound.playAttack();
        performDigAction(world, ds);
      }
      return;
    }
    if (interaction.kind === 'OPEN_DESERT_CIV') {
      callbacks.onOpenDesertCiv?.(interaction.buildingId);
      return;
    }
    if (interaction.kind === 'ENTER_SHOP') {
      world.activeCharging = null;
      enterShopScene(world, interaction.shopId);
      return;
    }
    if (interaction.kind === 'BOARD_VEHICLE') {
      const v = (world.vehicles ?? []).find((x) => x.id === interaction.vehicleId);
      if (v) {
        world.activeCharging = null;
        p.ridingVehicleId = v.id;
        sound.playPickup(false);
        setToast(
          world,
          `Boarded ${v.name} (Battery ${Math.round(v.battery)}%). Move fast with zero stamina loss!`,
          3.4
        );
      }
      return;
    }
    if (interaction.kind === 'EXIT_VEHICLE') {
      p.ridingVehicleId = null;
      p.y -= 6;
      sound.playPickup(false);
      return;
    }
    if (interaction.kind === 'CHARGE_VEHICLE') {
      const station = (world.chargeStations ?? []).find(
        (s) => s.id === interaction.stationId
      );
      if (station && station.online) {
        startTimedCharging(world, {
          target: 'TRANSPORT',
          stationId: station.id,
          vehicleId: interaction.vehicleId,
          label: `Charging ${activeVehicle?.name ?? 'Transport'} & Suit`,
          progress: 0,
          ratePerSec: 22,
        });
        setToast(world, `Charging at ${station.name}... stay parked until full!`, 3.0);
      }
      return;
    }
    if (interaction.kind === 'USE_CHARGE_STATION') {
      const station = (world.chargeStations ?? []).find(
        (s) => s.id === interaction.stationId
      );
      if (!station) return;
      if (!station.online) {
        const need = station.repairScrapCost ?? 2;
        if (world.backpack.scrap + world.bunkerSupplies.scrap < need) {
          setToast(world, `Need ${need} Scrap to repair ${station.name}!`, 3.0);
          return;
        }
        const fromPack = Math.min(world.backpack.scrap, need);
        world.backpack.scrap -= fromPack;
        world.bunkerSupplies.scrap = Math.max(
          0,
          world.bunkerSupplies.scrap - (need - fromPack)
        );
        station.online = true;
        sound.playBunkerDoor();
        spawnParticles(world, station.x, station.y - 40, 14, '#38BDF8', 110, 180);
        setToast(
          world,
          `${station.name} repaired & online! Press E again to start charging.`,
          3.6
        );
        return;
      }
      startTimedCharging(world, {
        target: 'STATION',
        stationId: station.id,
        label: `Charging at ${station.name}`,
        progress: 0,
        ratePerSec: 23,
      });
      setToast(world, `Charging Suit & Power Bank at ${station.name}...`, 2.8);
      return;
    }
    if (interaction.kind === 'USE_STRUCTURE') {
      const st = (world.structures ?? []).find(
        (x) => x.id === interaction.structureId
      );
      if (!st) return;
      if (st.kind === 'STORY_TERMINAL' || st.kind === 'RADIO_TOWER') {
        const log = (world.storyLogs ?? []).find((l) => l.id === st.storyId);
        if (log && !log.discovered) {
          log.discovered = true;
          sound.playSurvivorFound();
          spawnParticles(world, st.x, st.y - 36, 14, '#FBBF24', 100, 160);
          if (log.id === 'log_2') {
            world.caps += 6;
          } else if (log.id === 'log_3') {
            world.caps += 8;
            addSupply(world.backpack, 'RAD_PILLS', 1);
          } else if (log.id === 'log_4') {
            world.caps += 10;
            p.ammo += 2;
          } else if (log.id === 'log_5') {
            addSupply(world.backpack, 'MEDKIT', 1);
            addSupply(world.backpack, 'FILTER_MASK', 1);
          } else if (log.id === 'log_6') {
            world.caps += 12;
            addSupply(world.backpack, 'SCRAP', 2);
          } else if (log.id === 'log_7') {
            world.caps += 15;
            addSupply(world.backpack, 'ARMOR_PLATE', 1);
          } else if (log.id === 'log_9') {
            world.caps += 16;
            addSupply(world.backpack, 'FUEL', 1);
          } else if (log.id === 'log_10') {
            world.caps += 20;
            addSupply(world.backpack, 'CORE', 2);
          }
          setToast(world, `Story Unlocked · Ch.${log.chapter}: ${log.title}`, 4.5);
        }
        callbacks.onOpenStoryLog(st.storyId);
        return;
      }
      if (st.usedToday) {
        setToast(world, `${st.name} already used today. Returns tomorrow.`, 2.4);
        return;
      }
      if (st.kind === 'WATER_PUMP') {
        st.usedToday = true;
        if (sumSupplies(world.backpack) < packCap) {
          addSupply(world.backpack, 'WATER', 1);
          addFloatingText(world, st.x, st.y - 40, '+1 WATER', '#5EEAD4');
          setToast(world, 'Pumped +1 Clean Water into backpack!', 2.6);
        } else {
          p.hp = Math.min(p.maxHp, p.hp + 15);
          p.radiation = Math.max(0, p.radiation - 15);
          addFloatingText(world, st.x, st.y - 40, '+15 HP · -15 Rad', '#5EEAD4');
          setToast(world, 'Drank fresh water (+15 HP · -15 Rad)!', 2.6);
        }
        sound.playPickup(false);
        return;
      }
      if (st.kind === 'VENDING_MACHINE') {
        st.usedToday = true;
        if (world.caps >= 4) {
          world.caps -= 4;
          addSupply(world.backpack, 'FOOD', 1);
          addSupply(world.backpack, 'WATER', 1);
          addFloatingText(world, st.x, st.y - 40, '+1 Food · +1 Water', '#E59838');
          setToast(world, 'Bought emergency rations (-4 Caps -> +1 Food, +1 Water)!', 3.0);
        } else {
          addSupply(world.backpack, 'FOOD', 1);
          addFloatingText(world, st.x, st.y - 40, '+1 Emergency Ration', '#E59838');
          setToast(world, 'Dispenser coin return jammed—grabbed +1 free Ration!', 3.0);
        }
        sound.playPickup(false);
        return;
      }
      if (st.kind === 'DECON_SHOWER') {
        startTimedCharging(world, {
          target: 'DECON',
          stationId: st.id,
          label: 'Decon Shower Active',
          progress: 0,
          ratePerSec: 40,
        });
        setToast(world, 'Stepping under Decon Mist—hold steady...', 2.6);
        return;
      }
    }
    if (interaction.kind === 'SEARCH_CONTAINER') {
      const c = world.containers.find((x) => x.id === interaction.containerId);
      if (c && !c.searched) {
        c.searched = true;
        if (!c.id.startsWith('airdrop_')) {
          c.respawnTimer = 95;
        }
        const space = packCap - sumSupplies(world.backpack);
        const take = Math.min(c.rewardAmount, Math.max(0, space));
        if (take > 0) addSupply(world.backpack, c.rewardSupply, take);
        if (c.rewardExtraSupply && space - take > 0) {
          addSupply(world.backpack, c.rewardExtraSupply, 1);
        }
        const bonusCores =
          c.kind === 'SAFE' || c.kind === 'TOOL_CHEST'
            ? c.rarity === 'EPIC'
              ? 2
              : 1
            : 0;
        if (bonusCores > 0) {
          world.bunkerSupplies.core = (world.bunkerSupplies.core ?? 0) + bonusCores;
        }
        world.caps += c.rewardCaps;
        if (c.rewardAmmo) p.ammo += c.rewardAmmo;

        const unlockedParts: string[] = [];
        if (take > 0) unlockedParts.push(`+${take} ${c.rewardSupply}`);
        if (c.rewardExtraSupply && space - take > 0) {
          unlockedParts.push(`+1 ${c.rewardExtraSupply}`);
        }
        if (bonusCores > 0) unlockedParts.push(`+${bonusCores} Core${bonusCores > 1 ? 's' : ''}`);
        if (c.rewardAmmo) unlockedParts.push(`+${c.rewardAmmo} Ammo`);
        unlockedParts.push(`+${c.rewardCaps} Caps`);

        if (c.rewardWeapon && !p.ownedWeapons.includes(c.rewardWeapon)) {
          p.ownedWeapons.push(c.rewardWeapon);
          p.equippedWeapon = c.rewardWeapon;
          unlockedParts.push(`Found ${WEAPONS[c.rewardWeapon].name}!`);
        }
        if (c.rewardOutfit && !p.ownedOutfits.includes(c.rewardOutfit)) {
          p.ownedOutfits.push(c.rewardOutfit);
          unlockedParts.push(`Found ${OUTFITS[c.rewardOutfit].name}!`);
        }

        const rMeta = RARITY_META[c.rarity];
        sound.playPickup(c.rarity === 'RARE' || c.rarity === 'EPIC');
        spawnParticles(world, c.x, c.y - 16, 12, rMeta.color, 110, 180);
        addFloatingText(
          world,
          c.x,
          c.y - 36,
          `${rMeta.label}: ${unlockedParts[0]}`,
          rMeta.color
        );
        setToast(
          world,
          `Searched ${rMeta.label} ${c.kind.replace('_', ' ')}: ${unlockedParts.join(' · ')}`,
          4.5
        );
      }
    }
  }

  // Particles & Floating Texts
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.x += pt.vx * clampedDt;
    pt.y += pt.vy * clampedDt;
    if (pt.gravity) pt.vy += pt.gravity * clampedDt;
    pt.life -= clampedDt;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }

  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.y += ft.vy * clampedDt;
    ft.life -= clampedDt;
    if (ft.life <= 0) world.floatingTexts.splice(i, 1);
  }

  // Smooth horizontal + vertical camera (tracks high rooftops AND underground subways!)
  const targetCamX = Math.max(
    -40,
    Math.min(
      world.worldWidth - viewportWidth + 40,
      p.x + p.w / 2 - viewportWidth * 0.42 + p.facing * 55
    )
  );
  const targetCamY = Math.max(
    -95,
    Math.min(200, p.y - VIRTUAL_HEIGHT * 0.56)
  );
  world.cameraX += (targetCamX - world.cameraX) * Math.min(1, clampedDt * 6.5);
  world.cameraY += (targetCamY - world.cameraY) * Math.min(1, clampedDt * 5.5);
}

export function buildHudSnapshot(world: WorldState): HudSnapshot {
  const p = world.player;
  const outfit = OUTFITS[p.equippedOutfit];
  const suitProtected =
    p.nearBunker ||
    world.scene !== 'TOWN' ||
    (outfit.radShield > 0 && (!outfit.usesCharge || p.suitCharge > 0));

  const following = world.survivors.filter((s) => s.status === 'FOLLOWING');
  const rescued = world.survivors.filter((s) => s.status === 'IN_BUNKER');
  const stranded = world.survivors.filter((s) => s.status === 'STRANDED');

  let nearestDist: number | null = null;
  let nearestDir: -1 | 0 | 1 = 0;
  for (const s of stranded) {
    const d = Math.abs(s.x - p.x);
    if (nearestDist === null || d < nearestDist) {
      nearestDist = Math.round(d / 12);
      nearestDir = s.x > p.x ? 1 : -1;
    }
  }

  const builtBunkers = world.bunkers.filter((b) => b.built);
  let nearestBunkerDist = 0;
  if (builtBunkers.length > 0) {
    nearestBunkerDist = Math.round(
      Math.min(...builtBunkers.map((b) => Math.abs(p.x - b.x))) / 14
    );
  }

  let activeLocationTitle = getDistrictName(p.x, p.y);
  if (world.scene === 'TENT_INTERIOR') {
    activeLocationTitle = 'Desert Camp Tent · Storage & Bedroll';
  } else if (world.scene === 'BUNKER_INTERIOR') {
    const b = world.bunkers.find((x) => x.id === world.activeBunkerId);
    const rTitle = getBunkerRoomTitle(world.interior.bunkerRoom ?? 'HALL');
    activeLocationTitle = `${b?.name ?? 'Shelter'} · ${rTitle}`;
  } else if (world.scene === 'SHOP_INTERIOR') {
    const sh = world.shops.find((x) => x.id === world.activeShopId);
    activeLocationTitle = `${sh?.name ?? 'Shop'} · Inside`;
  }

  const suitMaxCharge = getSuitMaxCharge(world.upgrades);
  const powerBankMax = getPowerBankMax(world.upgrades);
  const activeVeh = p.ridingVehicleId
    ? (world.vehicles ?? []).find((v) => v.id === p.ridingVehicleId) ?? null
    : null;
  const storyLogs = world.storyLogs ?? [];
  const discoveredStoryCount = storyLogs.filter((l) => l.discovered).length;

  const isCh2 = world.chapter === 2;
  const isCleanCity = !isCh2 && world.day >= 49;
  const extraProtected =
    isCleanCity ||
    isCh2 ||
    (p.filterMaskTimer ?? 0) > 0 ||
    (activeVeh?.radShieldBonus ?? 0) >= 0.5;
  const desertBuildings = world.desertBuildings ?? [];
  const desertBuiltCount = desertBuildings.filter((b) => b.built).length;
  const phaseInfo = getDesertPhaseInfo(world);
  const desertRes = world.desertResources ?? emptyDesertResources();
  const tentRes = world.tentStorage ?? emptyDesertResources();
  const desertToolTier = world.desertToolTier ?? 1;
  const desertToolName = getDesertToolName(desertToolTier);
  const activeConstructionCount = desertBuildings.filter((b) => b.constructing).length;
  const visitingTravelerCount = (world.desertTravelers ?? []).filter(
    (t) => t.status === 'VISITING'
  ).length;
  const desertResidentCount = (world.desertTravelers ?? []).filter(
    (t) => t.status === 'RESIDENT'
  ).length;

  return {
    scene: world.scene,
    chapter: world.chapter ?? 1,
    activeLocationTitle:
      isCh2 && world.scene === 'TOWN'
        ? p.x < (world.tentX ?? DESERT_TENT_X) - 240
          ? 'West Sunstone Dunes'
          : p.x > (world.tentX ?? DESERT_TENT_X) + 240
          ? 'East Sunstone Dunes'
          : 'Sunstone Camp & Tent'
        : activeLocationTitle,
    day: world.day,
    dayTimeLeft: world.dayTimeLeft,
    dayDuration: world.dayDuration,
    isNight: isCh2 ? phaseInfo.isNight : false,
    dayPhaseLabel: isCh2
      ? phaseInfo.dayPhaseLabel
      : world.stormActive
      ? 'Storm'
      : 'Daylight',
    stormActive: world.stormActive,
    hp: Math.ceil(p.hp),
    maxHp: p.maxHp,
    hunger: Math.round(p.hunger),
    stamina: Math.round(p.stamina),
    isExhausted: Boolean(p.exhausted || p.stamina < 20),
    radiation: Math.round(p.radiation),
    suitCharge: Math.round(p.suitCharge),
    suitMaxCharge,
    powerBankCharge: Math.round(p.powerBankCharge ?? 0),
    powerBankMax,
    armorShield: Math.round(p.armorShield ?? 0),
    radPillsTimer: Math.ceil(p.radPillsTimer ?? 0),
    filterMaskTimer: Math.ceil(p.filterMaskTimer ?? 0),
    activeCharging: world.activeCharging ? {...world.activeCharging} : null,
    ridingVehicle: activeVeh
      ? {
          id: activeVeh.id,
          name: activeVeh.name,
          battery: Math.round(activeVeh.battery),
          maxBattery: activeVeh.maxBattery,
        }
      : null,
    discoveredStoryCount,
    totalStoryCount: storyLogs.length,
    suitProtected: suitProtected || extraProtected,
    wearingSuit: isCh2 ? false : p.equippedOutfit !== 'SCAVENGER_COAT',
    equippedWeapon: p.equippedWeapon,
    ownedWeapons: [...p.ownedWeapons],
    equippedOutfit: p.equippedOutfit,
    ammo: p.ammo,
    caps: world.caps,
    nearBunker: p.nearBunker,
    builtBunkersCount: builtBunkers.length,
    totalBunkersCount: world.bunkers.length,
    followingCount: following.length,
    maxEscort: getMaxEscort(world.upgrades),
    rescuedCount: rescued.length,
    totalSurvivors: world.survivors.length,
    desertPopulation: isCh2 ? desertResidentCount : world.desertPopulation ?? 0,
    desertBuiltCount,
    desertTotalCount: desertBuildings.length,
    civilizationScore: isCh2 ? getDesertCivilizationScore(world) : 0,
    desertResources: {...desertRes},
    tentStorage: {...tentRes},
    desertToolTier,
    desertToolName,
    activeConstructionCount,
    visitingTravelerCount,
    backpack: {...world.backpack},
    bunkerSupplies: {...world.bunkerSupplies},
    backpackCount: isCh2 ? sumDesertResources(desertRes) : sumSupplies(world.backpack),
    backpackCap: isCh2 ? getDesertSatchelCap(world.upgrades) : getBackpackCap(world.upgrades),
    districtName: isCh2
      ? p.x < (world.tentX ?? DESERT_TENT_X) - 240
        ? 'West Dunes'
        : p.x > (world.tentX ?? DESERT_TENT_X) + 240
        ? 'East Dunes'
        : 'Central Camp'
      : getDistrictName(p.x, p.y),
    distanceToBunker: nearestBunkerDist,
    travelMeters: Math.round((world.distanceTraveled ?? 0) / 14),
    lastMessage: world.lastMessage,
    nearestSurvivorDist: isCh2 ? null : nearestDist,
    nearestSurvivorDir: isCh2 ? 0 : nearestDir,
    crisis: world.crisis,
    interaction: world.activeInteraction,
  };
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  viewW: number,
  viewH: number
) {
  if (world.scene !== 'TOWN') {
    renderInterior(ctx, world, viewW, viewH);
    return;
  }

  const now = performance.now() / 1000;
  const camX =
    world.cameraX + (world.shakeTimer > 0 ? (Math.random() - 0.5) * 8 : 0);
  const camY =
    world.cameraY + (world.shakeTimer > 0 ? (Math.random() - 0.5) * 6 : 0);

  const isCh2 = world.chapter === 2;
  const phaseInfo = isCh2 ? getDesertPhaseInfo(world) : null;
  const cityRepair = isCh2 ? 1.0 : Math.min(1.0, Math.max(0, (world.day - 1) / 48));

  // 1. Sky gradient (Desert Day/Night cycle OR Clean Day 49 Blue Sky OR Wasteland Dusk)
  const stormFactor =
    isCh2 || cityRepair >= 0.99
      ? 0
      : world.stormActive
      ? 1
      : Math.max(0, 1 - world.dayTimeLeft / 45);
  const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
  if (isCh2 && phaseInfo) {
    if (phaseInfo.progress < 0.16) {
      skyGrad.addColorStop(0, '#1E3A5F');
      skyGrad.addColorStop(0.55, '#EA580C');
      skyGrad.addColorStop(1, '#FDE68A');
    } else if (phaseInfo.progress < 0.62) {
      skyGrad.addColorStop(0, '#0284C7');
      skyGrad.addColorStop(0.55, '#F59E0B');
      skyGrad.addColorStop(1, '#FDE68A');
    } else if (phaseInfo.progress < 0.78) {
      skyGrad.addColorStop(0, '#312E81');
      skyGrad.addColorStop(0.55, '#EA580C');
      skyGrad.addColorStop(1, '#FDBA74');
    } else {
      skyGrad.addColorStop(0, '#040711');
      skyGrad.addColorStop(0.6, '#0F172A');
      skyGrad.addColorStop(1, '#1E293B');
    }
  } else if (cityRepair >= 0.99) {
    skyGrad.addColorStop(0, '#0284C7');
    skyGrad.addColorStop(0.6, '#7DD3FC');
    skyGrad.addColorStop(1, '#FEF3C7');
  } else {
    skyGrad.addColorStop(0, stormFactor > 0.5 ? '#1B1612' : '#14171B');
    skyGrad.addColorStop(0.55, stormFactor > 0.5 ? '#3B2616' : '#262422');
    skyGrad.addColorStop(1, stormFactor > 0.5 ? '#6B3F19' : '#4A3828');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Stars & Crescent Moon at night, or Sun arc during Desert/Repaired day
  if (isCh2 && phaseInfo && phaseInfo.nightFactor > 0.2) {
    ctx.fillStyle = `rgba(248, 250, 252, ${Math.min(0.9, phaseInfo.nightFactor)})`;
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 197 + 43) % Math.max(400, Math.floor(viewW)));
      const sy = ((i * 89 + 19) % 210);
      const twinkle = 0.65 + 0.35 * Math.sin(now * 2.5 + i);
      ctx.globalAlpha = phaseInfo.nightFactor * twinkle;
      ctx.fillRect(sx, sy, i % 4 === 0 ? 2.5 : 1.5, i % 4 === 0 ? 2.5 : 1.5);
    }
    ctx.globalAlpha = 1;
    if (phaseInfo.nightFactor > 0.4) {
      const moonX = viewW * 0.78;
      const moonY = viewH * 0.2;
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0B1221';
      ctx.beginPath();
      ctx.arc(moonX + 6, moonY - 3, 15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isCh2 && phaseInfo) {
    const dayRatio = Math.min(1, phaseInfo.progress / 0.78);
    const sunX = viewW * (0.15 + dayRatio * 0.7);
    const sunY = viewH * (0.36 - Math.sin(dayRatio * Math.PI) * 0.22);
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 95);
    sunGrad.addColorStop(0, '#FEF08A');
    sunGrad.addColorStop(0.35, 'rgba(251, 191, 36, 0.48)');
    sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(sunX - 100, sunY - 100, 200, 200);
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 24, 0, Math.PI * 2);
    ctx.fill();
  } else if (cityRepair >= 0.99) {
    const sunX = viewW * 0.78;
    const sunY = viewH * 0.22;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 95);
    sunGrad.addColorStop(0, '#FEF08A');
    sunGrad.addColorStop(0.35, 'rgba(251, 191, 36, 0.5)');
    sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(sunX - 100, sunY - 100, 200, 200);
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Underground earth dark background below GROUND_Y
  const groundScreenY = GROUND_Y - camY;
  if (groundScreenY < viewH) {
    ctx.fillStyle = isCh2
      ? phaseInfo?.isNight
        ? '#451A03'
        : '#92400E'
      : '#0D0E10';
    ctx.fillRect(0, Math.max(0, groundScreenY), viewW, viewH - groundScreenY);
  }

  // Far parallax: Desert mesas & dunes OR City skyline
  if (isCh2) {
    ctx.fillStyle = phaseInfo?.isNight ? '#29170B' : '#B45309';
    for (let i = 0; i < 16; i++) {
      const dx = i * 240 - ((camX * 0.14) % 240);
      const dh = 75 + ((i * 41) % 65);
      ctx.beginPath();
      ctx.moveTo(dx - 40, GROUND_Y - camY * 0.35 + 20);
      ctx.quadraticCurveTo(
        dx + 90,
        GROUND_Y - camY * 0.35 - dh,
        dx + 220,
        GROUND_Y - camY * 0.35 + 20
      );
      ctx.fill();
    }
    ctx.fillStyle = phaseInfo?.isNight ? '#3F220E' : '#D97706';
    for (let i = 0; i < 18; i++) {
      const dx = i * 190 - ((camX * 0.28) % 190);
      const dh = 40 + ((i * 29) % 45);
      ctx.beginPath();
      ctx.moveTo(dx - 30, GROUND_Y - camY * 0.25 + 30);
      ctx.quadraticCurveTo(
        dx + 80,
        GROUND_Y - camY * 0.25 - dh,
        dx + 190,
        GROUND_Y - camY * 0.25 + 30
      );
      ctx.fill();
    }
  } else {
    ctx.fillStyle = cityRepair >= 0.99 ? '#334155' : '#181A1D';
    for (let i = 0; i < 28; i++) {
      const bx = i * 165 - ((camX * 0.18) % 165);
      const bh = 110 + ((i * 53) % 130);
      const bw = 90 + ((i * 29) % 55);
      ctx.fillRect(bx, GROUND_Y - camY * 0.5 - bh, bw, bh + 80);
    }
  }

  ctx.save();
  ctx.translate(-camX, -camY);

  if (!isCh2) {
    // Underground Subway / Culvert Chambers Backdrop
    const tunnels = [
      {x: 660, w: 780, label: 'OUTSKIRTS CULVERT'},
      {x: 1780, w: 1060, label: 'MAIN ST. SUBWAY'},
      {x: 4040, w: 1920, label: 'DEEP METRO TUNNEL'},
      {x: 8360, w: 1640, label: 'TOLLWAY TRANSIT TUBE'},
      {x: 11110, w: 1700, label: 'DAM SERVICE TUNNEL'},
    ];
    for (const t of tunnels) {
      if (t.x + t.w < camX - 60 || t.x > camX + viewW + 60) continue;
      ctx.fillStyle = '#14171B';
      ctx.fillRect(t.x, GROUND_Y + 26, t.w, TUNNEL_FLOOR_Y - GROUND_Y - 26);
      ctx.strokeStyle = '#262B33';
      ctx.lineWidth = 3;
      ctx.strokeRect(t.x, GROUND_Y + 26, t.w, TUNNEL_FLOOR_Y - GROUND_Y - 26);
      for (let px = t.x + 80; px < t.x + t.w - 40; px += 180) {
        ctx.fillStyle = '#20242A';
        ctx.fillRect(px, GROUND_Y + 26, 12, TUNNEL_FLOOR_Y - GROUND_Y - 26);
        ctx.fillStyle = '#FBBF24';
        ctx.fillRect(px + 2, GROUND_Y + 34, 8, 5);
        const tg = ctx.createRadialGradient(px + 6, GROUND_Y + 38, 4, px + 6, GROUND_Y + 80, 95);
        tg.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
        tg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = tg;
        ctx.fillRect(px - 80, GROUND_Y + 26, 170, 170);
      }
      ctx.fillStyle = '#64748B';
      ctx.font = '700 10px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(t.label, t.x + 24, GROUND_Y + 46);
    }

    // Glowing Subway Ladder Access Portals (Surface <-> Tunnel)
    for (const sp of SUBWAY_PORTALS) {
      if (sp.x < camX - 80 || sp.x > camX + viewW + 80) continue;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sp.x - 9, GROUND_Y + 4);
      ctx.lineTo(sp.x - 9, TUNNEL_FLOOR_Y);
      ctx.moveTo(sp.x + 9, GROUND_Y + 4);
      ctx.lineTo(sp.x + 9, TUNNEL_FLOOR_Y);
      ctx.stroke();
      for (let ry = GROUND_Y + 18; ry < TUNNEL_FLOOR_Y; ry += 18) {
        ctx.beginPath();
        ctx.moveTo(sp.x - 9, ry);
        ctx.lineTo(sp.x + 9, ry);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.fillRect(sp.x - 18, GROUND_Y - 4, 36, 6);
    }
  }

  // Town Props
  for (const prop of world.props) {
    if (prop.x + prop.w < camX - 80 || prop.x > camX + viewW + 80) continue;

    if (prop.kind === 'BUILDING') {
      ctx.fillStyle = '#25282D';
      ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
      ctx.strokeStyle = '#16181B';
      ctx.lineWidth = 2;
      ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
      if (prop.title) {
        ctx.fillStyle = '#1A1C20';
        ctx.fillRect(prop.x + 18, prop.y + prop.h - 68, prop.w - 36, 22);
        ctx.fillStyle = '#D6CFC2';
        ctx.font = '700 12px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(prop.title, prop.x + 26, prop.y + prop.h - 53);
      }
      if (prop.windows) {
        const cols = Math.floor((prop.w - 40) / 56);
        const rows = Math.floor((prop.h - 90) / 58);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const wx = prop.x + 26 + c * 56;
            const wy = prop.y + 22 + r * 58;
            const lit = cityRepair > 0.1 && (r * 3 + c * 7) % 5 < Math.floor(cityRepair * 5);
            ctx.fillStyle = lit ? '#FBBF24' : '#131518';
            ctx.fillRect(wx, wy, 28, 36);
            ctx.strokeStyle = lit ? '#F59E0B' : '#333840';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(wx, wy, 28, 36);
          }
        }
      }
    } else if (prop.kind === 'SUBWAY_SIGN') {
      ctx.fillStyle = '#111315';
      ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
      ctx.fillStyle = '#7DD3FC';
      ctx.font = '700 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(prop.title ?? '↓ SUBWAY', prop.x + prop.w / 2, prop.y + 20);
    } else if (prop.kind === 'CAR_WRECK') {
      ctx.fillStyle = '#4B3A33';
      ctx.fillRect(prop.x + 12, prop.y + 20, prop.w - 24, 30);
      ctx.fillStyle = '#3C2D27';
      ctx.fillRect(prop.x + 28, prop.y + 4, prop.w - 64, 18);
      ctx.fillStyle = '#16181B';
      ctx.beginPath();
      ctx.arc(prop.x + 32, prop.y + prop.h - 6, 11, 0, Math.PI * 2);
      ctx.arc(prop.x + prop.w - 32, prop.y + prop.h - 6, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'BUS_WRECK') {
      ctx.fillStyle = '#5B492D';
      ctx.fillRect(prop.x, prop.y + 8, prop.w, prop.h - 14);
      ctx.fillStyle = '#1D2024';
      for (let w = 0; w < 5; w++) {
        ctx.fillRect(prop.x + 16 + w * 40, prop.y + 18, 28, 24);
      }
      ctx.fillStyle = '#141619';
      ctx.beginPath();
      ctx.arc(prop.x + 42, prop.y + prop.h - 4, 13, 0, Math.PI * 2);
      ctx.arc(prop.x + prop.w - 42, prop.y + prop.h - 4, 13, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'SIGN') {
      ctx.fillStyle = '#4B5563';
      ctx.fillRect(prop.x + prop.w / 2 - 3, prop.y + 30, 6, prop.h - 30);
      ctx.fillStyle = '#2B3E36';
      ctx.fillRect(prop.x, prop.y + 14, prop.w, 26);
      ctx.strokeStyle = '#9CA3AF';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(prop.x, prop.y + 14, prop.w, 26);
      ctx.fillStyle = '#E2DDD5';
      ctx.font = '700 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(prop.title ?? '', prop.x + prop.w / 2, prop.y + 31);
    } else if (prop.kind === 'LAMP') {
      ctx.fillStyle = '#3B4048';
      ctx.fillRect(prop.x + 10, prop.y, 5, prop.h);
      ctx.fillRect(prop.x + 10, prop.y, 26, 4);
    } else if (prop.kind === 'TOWER' || prop.kind === 'CRANE') {
      ctx.strokeStyle = '#474D57';
      ctx.lineWidth = 4;
      ctx.strokeRect(prop.x + 12, prop.y, prop.w - 24, prop.h);
    }
  }

  // Built Bunkers & Unbuilt Sites
  for (const b of world.bunkers) {
    const bx = b.x - 95;
    const by = GROUND_Y - 125;
    if (bx + 210 < camX - 80 || bx > camX + viewW + 80) continue;

    if (b.built) {
      ctx.fillStyle = '#2D3238';
      ctx.fillRect(bx, by + 18, 190, 107);
      ctx.beginPath();
      ctx.moveTo(bx - 16, GROUND_Y);
      ctx.lineTo(bx + 18, by + 10);
      ctx.lineTo(bx + 172, by + 10);
      ctx.lineTo(bx + 206, GROUND_Y);
      ctx.closePath();
      ctx.fillStyle = '#373D45';
      ctx.fill();
      ctx.strokeStyle = '#1F2429';
      ctx.lineWidth = 3;
      ctx.stroke();

      const doorX = bx + 58;
      const doorY = by + 38;
      ctx.fillStyle = '#4B5563';
      ctx.fillRect(doorX, doorY, 74, 87);
      ctx.strokeStyle = '#E59838';
      ctx.lineWidth = 2;
      ctx.strokeRect(doorX + 3, doorY + 3, 68, 81);

      ctx.fillStyle = '#181B1E';
      ctx.fillRect(doorX - 10, doorY - 22, 94, 16);
      ctx.fillStyle = '#E59838';
      ctx.font = '700 10px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.name.toUpperCase(), doorX + 37, doorY - 10);
    } else {
      ctx.fillStyle = '#292D33';
      ctx.fillRect(bx + 20, GROUND_Y - 14, 150, 14);
      ctx.fillStyle = '#E59838';
      ctx.fillRect(bx + 26, GROUND_Y - 58, 5, 44);
      ctx.fillRect(bx + 158, GROUND_Y - 58, 5, 44);
      ctx.fillStyle = '#1E3A5F';
      ctx.fillRect(bx + 42, GROUND_Y - 76, 106, 36);
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 42, GROUND_Y - 76, 106, 36);
      ctx.fillStyle = '#E2DDD5';
      ctx.font = '700 10px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BUNKER SITE', bx + 95, GROUND_Y - 61);
      ctx.fillStyle = '#93C5FD';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillText(`${b.cost.scrap}S · ${b.cost.fuel}F`, bx + 95, GROUND_Y - 47);
    }
  }

  // Shop Storefronts
  for (const sh of world.shops) {
    const dx = sh.townX - 24;
    const dy = GROUND_Y - 82;
    if (dx + 60 < camX - 60 || dx > camX + viewW + 60) continue;
    ctx.fillStyle = '#14171A';
    ctx.fillRect(dx, dy, 48, 82);
    ctx.strokeStyle = sh.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(dx, dy, 48, 82);
    ctx.fillStyle = '#111315';
    ctx.fillRect(dx - 4, dy - 20, 56, 16);
    ctx.strokeStyle = sh.accentColor;
    ctx.strokeRect(dx - 4, dy - 20, 56, 16);
    ctx.fillStyle = sh.accentColor;
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOP OPEN', sh.townX, dy - 9);
  }

  // Charge Stations on the map
  for (const st of world.chargeStations ?? []) {
    if (st.x < camX - 80 || st.x > camX + viewW + 80) continue;
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(st.x - 18, st.y - 78, 36, 78);
    ctx.strokeStyle = st.online ? '#38BDF8' : '#F59E0B';
    ctx.lineWidth = 2;
    ctx.strokeRect(st.x - 18, st.y - 78, 36, 78);
    // Solar panel roof
    ctx.fillStyle = st.online ? '#0284C7' : '#451A03';
    ctx.beginPath();
    ctx.moveTo(st.x - 28, st.y - 78);
    ctx.lineTo(st.x + 28, st.y - 90);
    ctx.lineTo(st.x + 28, st.y - 82);
    ctx.lineTo(st.x - 28, st.y - 72);
    ctx.closePath();
    ctx.fill();
    // Bolt / status core
    ctx.fillStyle = st.online ? '#38BDF8' : Math.sin(now * 6) > 0 ? '#EF4444' : '#78350F';
    ctx.fillRect(st.x - 8, st.y - 54, 16, 22);
    ctx.fillStyle = '#111315';
    ctx.fillRect(st.x - 36, st.y - 108, 72, 16);
    ctx.fillStyle = st.online ? '#7DD3FC' : '#FCD34D';
    ctx.font = '700 9px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(st.online ? 'CHARGE STATION' : 'OFFLINE STATION', st.x, st.y - 97);

    if (
      world.activeCharging &&
      world.activeCharging.stationId === st.id &&
      (world.activeCharging.target === 'STATION' ||
        world.activeCharging.target === 'TRANSPORT')
    ) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y - 46);
      ctx.lineTo(world.player.x + world.player.w / 2, world.player.y + 18);
      ctx.stroke();
    }
  }

  // Interactive Map Structures (Terminals, Radio Dish, Decon, Water Pump, Vending)
  for (const ms of world.structures ?? []) {
    if (ms.x < camX - 80 || ms.x > camX + viewW + 80) continue;
    if (ms.kind === 'STORY_TERMINAL') {
      const log = (world.storyLogs ?? []).find((l) => l.id === ms.storyId);
      const read = Boolean(log?.discovered);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(ms.x - 14, ms.y - 56, 28, 56);
      ctx.fillStyle = read ? '#34D399' : '#FBBF24';
      ctx.fillRect(ms.x - 9, ms.y - 48, 18, 14);
      ctx.fillStyle = read ? '#A7F3D0' : '#FDE68A';
      ctx.font = '700 9px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(read ? 'LOG READ' : 'STORY LOG', ms.x, ms.y - 62);
    } else if (ms.kind === 'RADIO_TOWER') {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ms.x - 14, ms.y);
      ctx.lineTo(ms.x, ms.y - 82);
      ctx.lineTo(ms.x + 14, ms.y);
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(ms.x, ms.y - 84, 9, Math.PI * 0.8, Math.PI * 1.9);
      ctx.fill();
      ctx.fillStyle = '#7DD3FC';
      ctx.font = '700 9px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BEACON DISH', ms.x, ms.y - 98);
    } else if (ms.kind === 'DECON_SHOWER') {
      ctx.fillStyle = '#0F766E';
      ctx.fillRect(ms.x - 22, ms.y - 68, 8, 68);
      ctx.fillRect(ms.x + 14, ms.y - 68, 8, 68);
      ctx.fillRect(ms.x - 24, ms.y - 74, 48, 10);
      ctx.fillStyle = ms.usedToday ? '#64748B' : '#5EEAD4';
      ctx.font = '700 9px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ms.usedToday ? 'DECON USED' : 'DECON BOOTH', ms.x, ms.y - 80);
    } else if (ms.kind === 'WATER_PUMP') {
      ctx.fillStyle = '#0369A1';
      ctx.fillRect(ms.x - 8, ms.y - 42, 16, 42);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(ms.x - 14, ms.y - 34, 24, 6);
      ctx.fillStyle = ms.usedToday ? '#64748B' : '#7DD3FC';
      ctx.font = '700 9px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ms.usedToday ? 'PUMP DRY' : 'WATER PUMP', ms.x, ms.y - 50);
    } else if (ms.kind === 'VENDING_MACHINE') {
      ctx.fillStyle = '#7C2D12';
      ctx.fillRect(ms.x - 16, ms.y - 60, 32, 60);
      ctx.fillStyle = ms.usedToday ? '#1E293B' : '#F59E0B';
      ctx.fillRect(ms.x - 10, ms.y - 50, 20, 22);
      ctx.fillStyle = ms.usedToday ? '#64748B' : '#FDE68A';
      ctx.font = '700 9px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ms.usedToday ? 'EMPTY' : 'RATIONS 4c', ms.x, ms.y - 66);
    }
  }

  // Desert Cacti, Central Tent, Anvil Forge, Dig Sites, Town Buildings & Travelers (Chapter 2)
  if (isCh2) {
    const tentX = world.tentX ?? DESERT_TENT_X;

    // Sparse desert cacti
    for (let cx = 140; cx < world.worldWidth - 150; cx += 310) {
      if (Math.abs(cx - tentX) < 180) continue;
      if (cx < camX - 80 || cx > camX + viewW + 80) continue;
      ctx.fillStyle = '#15803D';
      ctx.fillRect(cx - 5, GROUND_Y - 42, 10, 42);
      ctx.fillRect(cx - 15, GROUND_Y - 30, 10, 6);
      ctx.fillRect(cx - 15, GROUND_Y - 38, 6, 12);
      ctx.fillRect(cx + 5, GROUND_Y - 24, 10, 6);
      ctx.fillRect(cx + 9, GROUND_Y - 34, 6, 14);
    }

    // West & East Trail Signposts around the Central Tent
    if (tentX > camX - 240 && tentX < camX + viewW + 240) {
      // Campfire west of Tent
      const fireX = tentX - 96;
      const fireGlow = ctx.createRadialGradient(fireX, GROUND_Y - 12, 4, fireX, GROUND_Y - 12, 85);
      fireGlow.addColorStop(0, 'rgba(251, 146, 60, 0.38)');
      fireGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fireGlow;
      ctx.fillRect(fireX - 90, GROUND_Y - 100, 180, 105);
      ctx.fillStyle = '#57534E';
      ctx.fillRect(fireX - 16, GROUND_Y - 6, 32, 6);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(fireX - 11, GROUND_Y - 9, 22, 5);
      const flameH = 14 + Math.sin(now * 14) * 4;
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.moveTo(fireX - 8, GROUND_Y - 8);
      ctx.lineTo(fireX, GROUND_Y - 8 - flameH);
      ctx.lineTo(fireX + 8, GROUND_Y - 8);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(fireX - 4, GROUND_Y - 8);
      ctx.lineTo(fireX, GROUND_Y - 8 - flameH * 0.65);
      ctx.lineTo(fireX + 4, GROUND_Y - 8);
      ctx.fill();

      // Central A-Frame Starter Tent (walk left OR right outside!)
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.moveTo(tentX - 60, GROUND_Y);
      ctx.lineTo(tentX, GROUND_Y - 84);
      ctx.lineTo(tentX + 60, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.moveTo(tentX - 50, GROUND_Y);
      ctx.lineTo(tentX, GROUND_Y - 76);
      ctx.lineTo(tentX + 50, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Tent front flap & warm lantern glow
      ctx.fillStyle = '#1E140B';
      ctx.beginPath();
      ctx.moveTo(tentX - 16, GROUND_Y);
      ctx.lineTo(tentX, GROUND_Y - 46);
      ctx.lineTo(tentX + 16, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      const tentGlow = ctx.createRadialGradient(tentX, GROUND_Y - 24, 3, tentX, GROUND_Y - 24, 48);
      tentGlow.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
      tentGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = tentGlow;
      ctx.fillRect(tentX - 50, GROUND_Y - 70, 100, 70);

      // Tent Sign & West/East arrows
      ctx.fillStyle = '#111315';
      ctx.fillRect(tentX - 46, GROUND_Y - 104, 92, 16);
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 10px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CAMP TENT [E]', tentX, GROUND_Y - 93);

      // Directional signs
      ctx.fillStyle = '#451A03';
      ctx.fillRect(tentX - 148, GROUND_Y - 38, 4, 38);
      ctx.fillRect(tentX - 172, GROUND_Y - 36, 52, 14);
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 8px "Barlow Condensed", sans-serif';
      ctx.fillText('← WEST DIG', tentX - 146, GROUND_Y - 26);

      ctx.fillStyle = '#451A03';
      ctx.fillRect(tentX + 178, GROUND_Y - 38, 4, 38);
      ctx.fillRect(tentX + 154, GROUND_Y - 36, 52, 14);
      ctx.fillStyle = '#FDE68A';
      ctx.fillText('EAST DIG →', tentX + 180, GROUND_Y - 26);

      // Smithing Anvil & Stone Forge (tentX + 118)
      const fx = tentX + 118;
      ctx.fillStyle = '#44403C';
      ctx.fillRect(fx - 22, GROUND_Y - 34, 24, 34);
      ctx.fillRect(fx - 16, GROUND_Y - 50, 12, 16);
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(fx - 17, GROUND_Y - 18, 14, 10);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(fx - 14, GROUND_Y - 15, 8, 5);
      // Anvil on stump
      ctx.fillStyle = '#78350F';
      ctx.fillRect(fx + 6, GROUND_Y - 16, 14, 16);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(fx + 2, GROUND_Y - 24, 24, 8);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(fx + 4, GROUND_Y - 27, 20, 4);
      ctx.fillStyle = '#111315';
      ctx.fillRect(fx - 34, GROUND_Y - 68, 68, 14);
      ctx.fillStyle = '#FDBA74';
      ctx.font = '700 9px "Barlow Condensed", sans-serif';
      ctx.fillText('ANVIL & FORGE', fx, GROUND_Y - 58);
    }

    // Dig Sites (Stone, Coal, Iron, Deep Vein)
    for (const ds of world.digSites ?? []) {
      if (ds.x < camX - 90 || ds.x > camX + viewW + 90) continue;
      const veinColor =
        ds.kind === 'COAL_SEAM'
          ? '#334155'
          : ds.kind === 'IRON_DEPOSIT'
          ? '#EA580C'
          : ds.kind === 'DEEP_VEIN'
          ? '#0EA5E9'
          : '#A8A29E';
      const pitDepth = 6 + ds.depth * 5;
      // Timber mining frame
      ctx.fillStyle = '#78350F';
      ctx.fillRect(ds.x - 28, GROUND_Y - 46, 5, 46);
      ctx.fillRect(ds.x + 23, GROUND_Y - 46, 5, 46);
      ctx.fillRect(ds.x - 32, GROUND_Y - 48, 64, 6);
      // Excavated pit & ore chunk markers
      ctx.fillStyle = '#29170B';
      ctx.fillRect(ds.x - 24, GROUND_Y - 4, 48, pitDepth);
      ctx.fillStyle = veinColor;
      ctx.fillRect(ds.x - 18, GROUND_Y - 9, 12, 9);
      ctx.fillRect(ds.x + 4, GROUND_Y - 11, 14, 11);
      if (ds.chargesLeft > 0) {
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(ds.x - 2, GROUND_Y - 14, 6, 6);
      }
      // Label + Tool tier badge
      ctx.fillStyle = '#111315';
      ctx.fillRect(ds.x - 46, GROUND_Y - 68, 92, 16);
      ctx.fillStyle = ds.chargesLeft <= 0 ? '#9CA3AF' : '#FDE68A';
      ctx.font = '700 9px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        ds.chargesLeft <= 0
          ? `${ds.name.toUpperCase()} (DRY)`
          : `${ds.name.toUpperCase()}`,
        ds.x,
        GROUND_Y - 57
      );
      if (ds.minToolTier > (world.desertToolTier ?? 1)) {
        ctx.fillStyle = '#FCA5A5';
        ctx.font = '600 8px "JetBrains Mono", monospace';
        ctx.fillText(`Need Tier ${ds.minToolTier} Shovel`, ds.x, GROUND_Y - 34);
      } else if (ds.digProgress > 0) {
        ctx.fillStyle = '#111315';
        ctx.fillRect(ds.x - 24, GROUND_Y - 26, 48, 5);
        ctx.fillStyle = '#FBBF24';
        ctx.fillRect(ds.x - 24, GROUND_Y - 26, 48 * Math.min(1, ds.digProgress), 5);
      }
    }

    // Desert Town Buildings (Unbuilt Plots, Constructing Scaffolding, Built Town Structures)
    for (const db of world.desertBuildings ?? []) {
      if (db.x < camX - 180 || db.x > camX + viewW + 180) continue;
      if (db.built) {
        const bw = db.kind === 'CITADEL_HALL' ? 190 : 124;
        const bh = db.kind === 'CITADEL_HALL' ? 155 : db.kind === 'WATCHTOWER' ? 140 : 95;
        const bx = db.x - bw / 2;
        const by = GROUND_Y - bh;

        ctx.fillStyle =
          db.kind === 'SOLAR_ARRAY'
            ? '#7C2D12'
            : db.kind === 'DESERT_FARM'
            ? '#065F46'
            : db.kind === 'BAZAAR'
            ? '#9A3412'
            : '#D97706';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);

        if (db.kind === 'WATER_CONDENSER') {
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.arc(db.x, by, 26, Math.PI, 0);
          ctx.fill();
        } else if (db.kind === 'DESERT_FARM') {
          ctx.fillStyle = '#34D399';
          ctx.beginPath();
          ctx.arc(db.x, by + 18, 42, Math.PI, 0);
          ctx.fill();
        } else if (db.kind === 'CITADEL_HALL') {
          ctx.fillStyle = '#FBBF24';
          ctx.beginPath();
          ctx.arc(db.x, by, 44, Math.PI, 0);
          ctx.fill();
        }

        // Warm lit windows at night
        ctx.fillStyle = phaseInfo?.isNight ? '#FDE047' : '#FEF3C7';
        ctx.fillRect(bx + 16, by + 24, 16, 18);
        ctx.fillRect(bx + bw - 32, by + 24, 16, 18);

        ctx.fillStyle = '#451A03';
        ctx.fillRect(db.x - 16, GROUND_Y - 46, 32, 46);
        ctx.fillStyle = '#111315';
        ctx.fillRect(db.x - 68, by - 24, 136, 18);
        ctx.fillStyle = '#FDE68A';
        ctx.font = '700 10px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${db.name.toUpperCase()} LV.${db.level}`, db.x, by - 11);
      } else if (db.constructing) {
        // Active construction scaffolding & countdown bar
        const total = Math.max(1, db.buildTimeTotal ?? 20);
        const rem = Math.max(0, db.buildTimeRemaining ?? 0);
        const pct = Math.max(0, Math.min(1, 1 - rem / total));
        ctx.fillStyle = '#78350F';
        ctx.fillRect(db.x - 52, GROUND_Y - 76, 6, 76);
        ctx.fillRect(db.x + 46, GROUND_Y - 76, 6, 76);
        ctx.fillRect(db.x - 54, GROUND_Y - 78, 108, 6);
        ctx.fillStyle = '#D97706';
        ctx.fillRect(db.x - 42, GROUND_Y - Math.max(14, 62 * pct), 84, Math.max(14, 62 * pct));
        ctx.fillStyle = '#111315';
        ctx.fillRect(db.x - 54, GROUND_Y - 98, 108, 16);
        ctx.fillStyle = '#FBBF24';
        ctx.font = '700 9px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`BUILDING · ${Math.ceil(rem)}s`, db.x, GROUND_Y - 87);
        ctx.fillStyle = '#111315';
        ctx.fillRect(db.x - 44, GROUND_Y - 80, 88, 5);
        ctx.fillStyle = '#34D399';
        ctx.fillRect(db.x - 44, GROUND_Y - 80, 88 * pct, 5);
      } else {
        ctx.fillStyle = 'rgba(217, 119, 6, 0.25)';
        ctx.fillRect(db.x - 54, GROUND_Y - 12, 108, 12);
        ctx.strokeStyle = '#FBBF24';
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(db.x - 48, GROUND_Y - 64, 96, 52);
        ctx.setLineDash([]);
        ctx.fillStyle = '#FEF3C7';
        ctx.font = '700 10px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(db.name.toUpperCase(), db.x, GROUND_Y - 42);
        ctx.fillStyle = '#FDE68A';
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.fillText(
          `${db.stoneCost}St · ${db.coalCost}C · ${db.ironCost}Ir`,
          db.x,
          GROUND_Y - 24
        );
      }
    }

    // Desert Visitors & Permanent Town Residents (Normal Humans!)
    for (const tr of world.desertTravelers ?? []) {
      if (tr.x < camX - 60 || tr.x > camX + viewW + 60) continue;
      drawHumanSprite(ctx, tr.x, GROUND_Y - 21, tr.facing, {
        vx: tr.vx,
        onGround: true,
        animTime: now * 2.2,
        shirtColor: tr.coatColor,
        pantsColor: '#1E293B',
        hairColor: '#292524',
        showTool: false,
      });

      ctx.textAlign = 'center';
      if (tr.status === 'VISITING') {
        const bob = Math.sin(now * 4) * 2.5;
        ctx.fillStyle = 'rgba(17, 19, 21, 0.9)';
        ctx.fillRect(tr.x - 42, GROUND_Y - 66 + bob, 84, 18);
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(tr.x - 42, GROUND_Y - 66 + bob, 84, 18);
        ctx.fillStyle = '#FDE68A';
        ctx.font = '700 9px "Barlow Condensed", sans-serif';
        ctx.fillText(`${tr.name} · TALK [E]`, tr.x, GROUND_Y - 54 + bob);
      } else if (tr.status === 'RESIDENT') {
        ctx.fillStyle = '#A7F3D0';
        ctx.font = '600 9px "Barlow Condensed", sans-serif';
        ctx.fillText(`${tr.name}`, tr.x, GROUND_Y - 48);
      }
    }
  }

  // Platforms
  for (const pl of world.platforms) {
    if (pl.crumbled) continue;
    if (pl.x + pl.w < camX - 40 || pl.x > camX + viewW + 40) continue;

    if (pl.kind === 'GROUND' || pl.kind === 'TUNNEL') {
      if (isCh2) {
        ctx.fillStyle = '#B45309';
        ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(pl.x, pl.y, pl.w, 10);
      } else {
        ctx.fillStyle = pl.kind === 'TUNNEL' ? '#1A1E24' : '#1D2024';
        ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
        ctx.fillStyle = cityRepair >= 0.99 && pl.kind === 'GROUND' ? '#16A34A' : '#333840';
        ctx.fillRect(pl.x, pl.y, pl.w, 8);
      }
    } else if (pl.kind === 'CONCRETE') {
      ctx.fillStyle = isCh2 ? '#92400E' : '#373D45';
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = isCh2 ? '#D97706' : '#525A65';
      ctx.fillRect(pl.x, pl.y, pl.w, 4);
    } else if (pl.kind === 'CRUMBLE') {
      const shakeX = pl.crumbleTimer ? (Math.random() - 0.5) * 4 : 0;
      ctx.fillStyle = pl.crumbleTimer ? '#92400E' : '#57534E';
      ctx.fillRect(pl.x + shakeX, pl.y, pl.w, pl.h);
    } else if (pl.kind === 'VEHICLE') {
      ctx.fillStyle = '#6B7280';
      ctx.fillRect(pl.x, pl.y, pl.w, 6);
    } else {
      ctx.fillStyle = isCh2 ? '#D97706' : '#4B5563';
      ctx.fillRect(pl.x, pl.y, pl.w, 6);
      ctx.fillStyle = isCh2 ? '#78350F' : '#2D3238';
      ctx.fillRect(pl.x, pl.y + 6, pl.w, 6);
    }
  }

  // Searchable Loot Containers (Rarity colored + Epic/Airdrop flare beam!)
  for (const c of world.containers) {
    if (c.x < camX - 60 || c.x > camX + viewW + 60) continue;
    const rMeta = RARITY_META[c.rarity];
    const cw = 32;
    const ch = 36;
    const cx = c.x - cw / 2;
    const cy = c.y - ch;

    if (!c.searched && (c.rarity === 'EPIC' || c.id.startsWith('airdrop_'))) {
      const beamGrad = ctx.createLinearGradient(c.x, cy - 160, c.x, cy);
      beamGrad.addColorStop(0, 'rgba(192, 132, 252, 0)');
      beamGrad.addColorStop(1, `${rMeta.color}44`);
      ctx.fillStyle = beamGrad;
      ctx.fillRect(c.x - 10, cy - 160, 20, 160);
    }

    ctx.fillStyle = c.searched ? '#27272A' : '#1E293B';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = c.searched ? '#52525B' : rMeta.border;
    ctx.lineWidth = c.searched ? 1.5 : 2.5;
    ctx.strokeRect(cx, cy, cw, ch);

    if (!c.searched) {
      ctx.fillStyle = rMeta.color;
      ctx.font = '700 9px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        c.id.startsWith('airdrop_') ? 'AIRDROP' : rMeta.label.toUpperCase(),
        c.x,
        cy - 6
      );
    }
  }

  // Loose Supply Nodes (with Rarity border + glowing Villain Cores!)
  for (const s of world.supplies) {
    if (s.collected) continue;
    if (s.x < camX - 40 || s.x > camX + viewW + 40) continue;
    const bob = Math.sin(now * 3.2 + s.bobOffset) * 3.5;
    const isCore = s.kind === 'CORE';
    const rMeta = RARITY_META[s.rarity];

    if (isCore) {
      ctx.fillStyle = '#3B0764';
      ctx.fillRect(s.x - 13, s.y - 12 + bob, 26, 22);
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(s.x - 13, s.y - 12 + bob, 26, 22);
      ctx.fillStyle = '#F0ABFC';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CORE', s.x, s.y + 2 + bob);
    } else {
      ctx.fillStyle = '#181B1E';
      ctx.fillRect(s.x - 13, s.y - 12 + bob, 26, 22);
      ctx.strokeStyle = rMeta.border;
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x - 13, s.y - 12 + bob, 26, 22);

      ctx.fillStyle = rMeta.color;
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(s.kind.slice(0, 4), s.x, s.y + 2 + bob);
    }
  }

  // Hazards & Enemies
  for (const h of world.hazards) {
    if (h.x + h.w < camX - 60 || h.x > camX + viewW + 60) continue;

    if (h.kind === 'RAD_POOL') {
      ctx.fillStyle = '#65A30D';
      ctx.fillRect(h.x, h.y + 2, h.w, h.h - 2);
      ctx.fillStyle = '#BEF264';
      for (let b = 0; b < 4; b++) {
        const bx = h.x + ((b * 37 + now * 22) % (h.w - 10));
        ctx.fillRect(bx, h.y + 4, 5, 3);
      }
    } else if (h.kind === 'STEAM_VENT') {
      ctx.fillStyle = '#475569';
      ctx.fillRect(h.x + 4, GROUND_Y - 10, h.w - 8, 10);
      ctx.fillStyle = h.active ? '#EF4444' : '#64748B';
      ctx.fillRect(h.x + 12, GROUND_Y - 12, 12, 4);
    } else if ((h.hp ?? 0) > 0) {
      const stunned = (h.stunTimer ?? 0) > 0;
      ctx.save();
      ctx.translate(h.x + h.w / 2, h.y + h.h / 2);
      ctx.scale(h.facing ?? 1, 1);

      if (h.kind === 'FERAL_HOUND' || h.kind === 'TUNNEL_CRAWLER') {
        ctx.fillStyle = stunned
          ? '#9CA3AF'
          : h.kind === 'TUNNEL_CRAWLER'
          ? '#4C1D95'
          : '#7F1D1D';
        ctx.fillRect(-17, -8, 30, 16);
        ctx.fillRect(8, -13, 12, 11);
        ctx.fillStyle = h.kind === 'TUNNEL_CRAWLER' ? '#38BDF8' : '#FBBF24';
        ctx.fillRect(15, -10, 3, 3);
      } else if (h.kind === 'SPITTER_MUTANT') {
        ctx.fillStyle = stunned ? '#9CA3AF' : '#365314';
        ctx.fillRect(-10, -14, 20, 28);
        ctx.fillStyle = '#A3E635';
        ctx.fillRect(-8, -21, 16, 10);
      } else if (h.kind === 'RAIDER_BRUTE') {
        ctx.fillStyle = stunned ? '#9CA3AF' : '#1E3A8A';
        ctx.fillRect(-13, -16, 26, 32);
        ctx.fillStyle = '#991B1B';
        ctx.fillRect(-10, -24, 20, 10);
        ctx.fillStyle = '#F87171';
        ctx.fillRect(4, -20, 5, 3);
      } else {
        // ASH_STALKER
        ctx.fillStyle = stunned ? '#9CA3AF' : '#3F3F46';
        ctx.fillRect(-11, -14, 22, 30);
        ctx.fillStyle = '#84CC16';
        ctx.fillRect(3, -19, 4, 4);
      }
      ctx.restore();

      if ((h.hp ?? 0) < (h.maxHp ?? 1)) {
        ctx.fillStyle = '#111315';
        ctx.fillRect(h.x, h.y - 8, h.w, 4);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(h.x, h.y - 8, h.w * ((h.hp ?? 0) / (h.maxHp ?? 1)), 4);
      }
    }
  }

  // Projectiles
  for (const pr of world.projectiles) {
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Peaceful Civilians strolling in Repaired City (Day 49+)
  if (!isCh2 && cityRepair >= 0.99) {
    const civColors = ['#38BDF8', '#34D399', '#F472B6', '#FBBF24', '#A78BFA', '#FB923C'];
    for (let cx = 260; cx < 13600; cx += 340) {
      const walkX = cx + Math.sin(now * 1.1 + cx * 0.01) * 75;
      if (walkX < camX - 40 || walkX > camX + viewW + 40) continue;
      const col = civColors[Math.floor(cx / 340) % civColors.length];
      ctx.fillStyle = col;
      ctx.fillRect(walkX - 7, GROUND_Y - 26, 14, 18);
      ctx.fillStyle = '#F3D2B3';
      ctx.fillRect(walkX - 5, GROUND_Y - 37, 10, 11);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(walkX - 5, GROUND_Y - 8, 4, 8);
      ctx.fillRect(walkX + 1, GROUND_Y - 8, 4, 8);
      if (Math.sin(now * 2.2 + cx) > 0.85) {
        ctx.fillStyle = '#A7F3D0';
        ctx.font = '700 9px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CLEAR SKIES!', walkX, GROUND_Y - 44);
      }
    }
  }

  // Survivors
  for (const s of world.survivors) {
    if (s.status === 'IN_BUNKER') continue;
    if (s.x < camX - 60 || s.x > camX + viewW + 60) continue;
    if (s.status === 'STRANDED') {
      const pulse = 0.5 + 0.5 * Math.sin(now * 4);
      ctx.fillStyle = `rgba(52, 211, 153, ${0.22 + pulse * 0.25})`;
      ctx.beginPath();
      ctx.arc(s.x + s.w / 2, s.y - 14, 11 + pulse * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#34D399';
      ctx.font = '700 10px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HELP!', s.x + s.w / 2, s.y - 11);
    }
    ctx.fillStyle = s.coatColor;
    ctx.fillRect(s.x + 3, s.y + 12, s.w - 6, 18);
    ctx.fillStyle = '#E7C6A5';
    ctx.fillRect(s.x + 5, s.y + 1, s.w - 10, 11);
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(s.x + 5, s.y + 30, 5, 8);
    ctx.fillRect(s.x + 14, s.y + 30, 5, 8);
  }

  // Electric Transports (Vehicles)
  for (const v of world.vehicles ?? []) {
    if (v.x + v.w < camX - 60 || v.x > camX + viewW + 60) continue;
    ctx.fillStyle = v.color;
    ctx.fillRect(v.x + 2, v.y + 8, v.w - 4, v.h - 14);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(v.x + 12, v.y, v.w - 24, 12);
    // Windshield
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(
      v.facing === 1 ? v.x + v.w - 20 : v.x + 12,
      v.y + 2,
      8,
      7
    );
    // Wheels
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(v.x + 13, v.y + v.h - 4, 8, 0, Math.PI * 2);
    ctx.arc(v.x + v.w - 13, v.y + v.h - 4, 8, 0, Math.PI * 2);
    ctx.fill();
    // Battery bar above vehicle
    ctx.fillStyle = '#111315';
    ctx.fillRect(v.x + 6, v.y - 11, v.w - 12, 5);
    ctx.fillStyle = v.battery > 20 ? '#38BDF8' : '#EF4444';
    ctx.fillRect(
      v.x + 6,
      v.y - 11,
      (v.w - 12) * Math.max(0, Math.min(1, v.battery / v.maxBattery)),
      5
    );
  }

  // Player (Normal Human with Shovel in Ch.2, Radiation Suit in Ch.1)
  const p = world.player;
  const outfit = OUTFITS[p.equippedOutfit];
  const weapon = WEAPONS[p.equippedWeapon];
  const flashInvuln = p.invulnTimer > 0 && Math.floor(now * 16) % 2 === 0;
  if (!flashInvuln) {
    if (isCh2) {
      drawHumanSprite(ctx, p.x + p.w / 2, p.y + p.h / 2, p.facing, {
        vx: p.vx,
        onGround: p.onGround,
        animTime: p.animTime,
        shirtColor: '#D97706',
        pantsColor: '#1E293B',
        hairColor: '#3E2723',
        toolTier: world.desertToolTier ?? 1,
        swingTimer: p.attackTimer,
        showTool: true,
      });
    } else {
      ctx.save();
      ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
      ctx.scale(p.facing, 1);

    // 1. Dual High-Pressure Oxygen Cylinders (Backpack)
    ctx.fillStyle = '#334155';
    ctx.fillRect(-17, -12, 5, 20);
    ctx.fillRect(-12, -12, 5, 20);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(-16, -10, 1.5, 16);
    ctx.fillRect(-11, -10, 1.5, 16);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(-17, -15, 10, 3);
    ctx.fillRect(-14, -17, 4, 2);
    // Corrugated flexible breathing hose to mask
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-12, -14);
    ctx.bezierCurveTo(-15, -4, -10, -2, 2, -7);
    ctx.stroke();

    // 2. Heavy Segmented Armored Chest Carapace (Suit)
    ctx.fillStyle = outfit.jacketColor;
    ctx.fillRect(-9, -8, 18, 19);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-10, -9, 5, 6);
    ctx.fillRect(5, -9, 5, 6);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-9, -8, 18, 19);

    // Glowing Tactical Battery Gauge on Chest
    const chargeRatio = Math.max(0, Math.min(1, p.suitCharge / (p.suitMaxCharge || 100)));
    const gaugeColor = chargeRatio > 0.5 ? '#10B981' : chargeRatio > 0.2 ? '#F59E0B' : '#EF4444';
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-5, -4, 10, 3.5);
    ctx.fillStyle = gaugeColor;
    ctx.fillRect(-4, -3, 8 * chargeRatio, 1.5);

    // 3. Tactical Belt with Holsters & Utility Pouches
    ctx.fillStyle = '#111827';
    ctx.fillRect(-9, 7, 18, 4);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-2, 7, 4, 4);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-8, 8, 3, 4);

    // 4. Pressurized Domed Helmet with Specular Impact Visor
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, -17, 8, Math.PI, 0, false);
    ctx.lineTo(8, -12);
    ctx.lineTo(-8, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillRect(-7, -11, 14, 3);
    // Faceplate Visor (Curved tinted glass)
    ctx.fillStyle = outfit.visorColor;
    ctx.beginPath();
    ctx.ellipse(3, -16, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Diagonal Visor Specular Glass Glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.ellipse(4, -17, 2, 1, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    // Lower Respirator Filter cartridge on chin
    ctx.fillStyle = '#64748B';
    ctx.fillRect(1, -12, 5, 4);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(2, -11, 3, 2);

    // 5. Armored Gauntlet & Forearm with Wrist Display
    ctx.fillStyle = outfit.jacketColor;
    ctx.fillRect(4, -2, 6, 9);
    ctx.fillStyle = '#06B6D4';
    ctx.fillRect(7, 0, 2.5, 3);

    // 6. Articulated Legs & Heavy Treaded Boots
    const legSwing =
      !p.ridingVehicleId && Math.abs(p.vx) > 20 && p.onGround
        ? Math.sin(p.animTime * 6) * 6
        : 0;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-7 + legSwing, 11, 5, 9);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-8 + legSwing, 19, 7, 4);
    ctx.fillStyle = '#334155';
    ctx.fillRect(2 - legSwing, 11, 5, 9);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(2 - legSwing, 13, 5, 3);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(1 - legSwing, 19, 8, 4);
    ctx.fillStyle = '#475569';
    ctx.fillRect(6 - legSwing, 21, 3, 2);

    // Weapon swing/aim flash
    if (p.attackTimer > 0 && weapon.kind === 'MELEE') {
      const reach = weapon.reach - 8;
      ctx.strokeStyle = weapon.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(8, 0, reach, -0.7, 0.85);
      ctx.stroke();
      ctx.fillStyle = weapon.color;
      ctx.fillRect(8, -4, reach, 4);
    } else if (weapon.kind === 'RANGED') {
      ctx.fillStyle = '#475569';
      ctx.fillRect(6, -3, 14, 5);
    }

      ctx.restore();
    }
  }

  // Particles & Floating Texts
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  for (const ft of world.floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = ft.color;
    ctx.font = '700 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  if (world.activeCharging) {
    const cx = p.x + p.w / 2;
    const cy = p.y - 42;
    ctx.fillStyle = 'rgba(17, 19, 21, 0.94)';
    ctx.fillRect(cx - 70, cy - 16, 140, 22);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 70, cy - 16, 140, 22);
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(
      cx - 66,
      cy - 2,
      132 * Math.max(0, Math.min(1, world.activeCharging.progress)),
      4
    );
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${world.activeCharging.label} ${Math.round(world.activeCharging.progress * 100)}%`,
      cx,
      cy - 5
    );
  }

  if (world.activeInteraction) {
    const ix = p.x + p.w / 2;
    const iy = p.y - 24;
    ctx.fillStyle = 'rgba(17, 19, 21, 0.9)';
    ctx.fillRect(ix - 86, iy - 18, 172, 22);
    ctx.strokeStyle = '#E59838';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ix - 86, iy - 18, 172, 22);
    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 11px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${world.activeInteraction.label} [E]`, ix, iy - 3);
  }

  ctx.restore();

  if (isCh2 && phaseInfo && phaseInfo.nightFactor > 0.05) {
    ctx.fillStyle = `rgba(6, 10, 24, ${0.46 * phaseInfo.nightFactor})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  if (world.stormActive) {
    ctx.fillStyle = `rgba(180, 83, 9, ${0.14 + Math.sin(now * 2) * 0.04})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  if (world.transitionTimer && world.transitionTimer > 0) {
    ctx.fillStyle = `rgba(9, 11, 13, ${Math.min(1, world.transitionTimer * 4)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  if (p.hp <= 30) {
    const pulse = 0.14 + 0.1 * Math.sin(now * 6);
    const vig = ctx.createRadialGradient(
      viewW / 2,
      viewH / 2,
      viewH * 0.25,
      viewW / 2,
      viewH / 2,
      viewW * 0.65
    );
    vig.addColorStop(0, 'rgba(220, 38, 38, 0)');
    vig.addColorStop(1, `rgba(220, 38, 38, ${pulse})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}
