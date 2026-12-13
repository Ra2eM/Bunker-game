import {
  enterBunkerScene,
  enterShopScene,
  getBunkerRoomTitle,
  renderInterior,
  stepInterior,
} from './interiors';
import {OUTFITS, RARITY_META, WEAPONS} from './items';
import {sound} from './sound';
import {
  BunkerCrisis,
  HudSnapshot,
  InputState,
  Platform,
  ShopId,
  SupplyKind,
  Survivor,
  TownInteraction,
  WorldState,
} from './types';
import {
  addSupply,
  createHazards,
  createSupplyNodes,
  emptySupplies,
  getBackpackCap,
  getDistrictName,
  getMaxEscort,
  GROUND_Y,
  sumSupplies,
  TUNNEL_FLOOR_Y,
} from './world';

export const VIRTUAL_HEIGHT = 540;

const GRAVITY = 1480;
const MAX_FALL = 700;
const BASE_SPEED = 240;
const BASE_JUMP = 595;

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

function maybeCreateCrisis(day: number): BunkerCrisis | null {
  if (day < 2) return null;
  if (day % 2 !== 0 && Math.random() > 0.55) return null;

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
  return pool[(day + Math.floor(Math.random() * 3)) % pool.length];
}

export function startNextDay(world: WorldState): {
  lostSurvivors: string[];
} {
  world.day += 1;
  world.dayTimeLeft = world.dayDuration;
  world.stormActive = false;

  const inBunker = world.survivors.filter((s) => s.status === 'IN_BUNKER');
  const lostSurvivors: string[] = [];

  // Helpful NPC passive daily bonuses!
  const noraIn = inBunker.some((s) => s.id === 'surv_3');
  const priyaIn = inBunker.some((s) => s.id === 'surv_6');
  const hankIn = inBunker.some((s) => s.id === 'surv_5');
  const linIn = inBunker.some((s) => s.id === 'surv_4');
  const mayaIn = inBunker.some((s) => s.id === 'surv_10');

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

  // Player rests at active bunker
  const outfit = OUTFITS[world.player.equippedOutfit];
  world.player.maxHp = 100 + outfit.maxHpBonus;
  world.player.hp = world.player.maxHp;
  world.player.hunger = Math.min(100, world.player.hunger + 25);
  world.player.stamina = 100;
  world.player.radiation = Math.max(0, world.player.radiation - 45);
  if (hasPower) {
    world.player.suitCharge = 100;
  }

  // Trigger potential critical bunker repair event!
  if (!world.crisis) {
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

  // Refresh loose supplies & enemies
  const freshSupplies = createSupplyNodes();
  world.supplies.forEach((node, idx) => {
    if (node.collected && Math.random() < 0.78) {
      node.collected = false;
      node.amount = freshSupplies[idx]?.amount ?? node.amount;
    }
  });
  world.hazards = createHazards(world.day);
  world.projectiles = [];
  world.transitionTimer = 0.28;
  world.platforms.forEach((pl) => {
    if (pl.kind === 'CRUMBLE') {
      pl.crumbled = false;
      pl.crumbleTimer = 0;
      pl.respawnTimer = 0;
    }
  });

  // Daily radio airdrop crate somewhere in town!
  const dropZones = [1250, 2180, 3480, 4460, 5880, 6720];
  const dropX = dropZones[(world.day + Math.floor(Math.random() * dropZones.length)) % dropZones.length];
  const airdropLootPool: SupplyKind[] = ['MEDKIT', 'RAD_AWAY', 'FOOD', 'FUEL', 'SCRAP'];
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
    rewardCaps: 15 + world.day * 3,
    rewardAmmo: 5,
  });

  if (world.crisis) {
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
  isPlayer: boolean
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
    } else if (entity.vy >= 0 && prevBottom <= pl.y + 14) {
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
    });
    return;
  }

  const p = world.player;
  const nowMs = performance.now();
  const outfit = OUTFITS[p.equippedOutfit];
  p.maxHp = 100 + outfit.maxHpBonus;

  // Ambient ash particles
  if (Math.random() < (world.stormActive ? 0.65 : 0.28)) {
    world.particles.push({
      x: world.cameraX + Math.random() * (viewportWidth + 160),
      y: world.cameraY - 10,
      vx: -25 - Math.random() * (world.stormActive ? 75 : 25),
      vy: 28 + Math.random() * 45,
      size: 1.5 + Math.random() * 2.5,
      life: 6,
      maxLife: 6,
      color: world.stormActive
        ? 'rgba(217, 119, 6, 0.55)'
        : 'rgba(226, 221, 213, 0.35)',
      gravity: 0,
    });
  }

  if (world.shakeTimer > 0) {
    world.shakeTimer = Math.max(0, world.shakeTimer - clampedDt);
  }

  // Day timer & fallout storm (storm can also trigger a critical bunker failure!)
  if (world.dayTimeLeft > 0) {
    world.dayTimeLeft = Math.max(0, world.dayTimeLeft - clampedDt);
    if (world.dayTimeLeft === 0 && !world.stormActive) {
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

  // Player timers
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - clampedDt);
  if (p.attackTimer > 0) p.attackTimer = Math.max(0, p.attackTimer - clampedDt);
  if (p.attackCooldown > 0)
    p.attackCooldown = Math.max(0, p.attackCooldown - clampedDt);

  // Stamina, Sprint, Low-Stamina Slowdown & Hunger!
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const {isSprinting, speedMultiplier} = updatePlayerStamina(
    world,
    moveDir,
    input.sprint,
    clampedDt,
    1
  );

  // Hunger slowly drains outdoors
  p.hunger = Math.max(
    0,
    p.hunger - (isSprinting ? 0.65 : 0.36) * clampedDt
  );
  if (p.hunger <= 0) {
    p.hp = Math.max(0, p.hp - 2.0 * clampedDt);
  }

  const baseMoveSpeed = Math.max(
    130,
    BASE_SPEED + outfit.speedBonus + world.upgrades.bootsLevel * 14
  );
  const maxSpeed = baseMoveSpeed * speedMultiplier;

  if (moveDir !== 0) {
    p.facing = moveDir > 0 ? 1 : -1;
    p.vx += moveDir * 2200 * clampedDt;
    if (Math.abs(p.vx) > maxSpeed) p.vx = Math.sign(p.vx) * maxSpeed;
    p.animTime += clampedDt * (Math.abs(p.vx) / 135);
  } else {
    const decel = 2400 * clampedDt;
    if (Math.abs(p.vx) <= decel) p.vx = 0;
    else p.vx -= Math.sign(p.vx) * decel;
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
  resolveEntityPlatforms(p, world.platforms, clampedDt, true);

  if (!wasOnGround && p.onGround) {
    sound.playLand();
  }

  // Pit fall recovery below tunnels
  if (p.y > TUNNEL_FLOOR_Y + 130) {
    p.hp = Math.max(0, p.hp - 22);
    p.invulnTimer = 1.1;
    world.shakeTimer = 0.25;
    sound.playHurt();
    p.x = Math.max(180, p.x - 140);
    p.y = GROUND_Y - 100;
    p.vx = 0;
    p.vy = 0;
    setToast(world, 'Fell into a deep collapse! Climbed out (-22 HP).', 3);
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

  // --- Radiation Costume & Charge System! ---
  const maskResist = 1 - Math.min(0.65, world.upgrades.maskLevel * 0.2);
  let suitProtecting = false;

  if (!p.nearBunker) {
    if (outfit.usesCharge && p.suitCharge > 0) {
      const stormMult = world.stormActive ? 1.55 : 1.0;
      p.suitCharge = Math.max(
        0,
        p.suitCharge - outfit.chargeDrainPerSec * stormMult * clampedDt
      );
      suitProtecting = true;
      // Partial filter leakage if outfit < 1.0 radShield
      const leak = 1 - outfit.radShield;
      if (leak > 0) {
        p.radiation = Math.min(
          100,
          p.radiation + 5.5 * leak * maskResist * clampedDt
        );
      }
      if (p.suitCharge === 0) {
        setToast(
          world,
          'SUIT BATTERY DEPLETED! Return to a Bunker Suit Dock before radiation kills you!',
          5.5
        );
      }
    } else {
      // Unprotected outside (no radiation costume OR suit charge empty!) -> slowly die!
      p.radiation = Math.min(100, p.radiation + 8.5 * maskResist * clampedDt);
      p.hp = Math.max(0, p.hp - 3.6 * clampedDt);
    }
  }

  // --- Weapon Attack (Melee or Ranged Gun) ---
  const weapon = WEAPONS[p.equippedWeapon];
  let meleeActive = false;
  if (input.attackJustPressed && p.attackCooldown <= 0) {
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
            const capDrop =
              h.kind === 'RAIDER_BRUTE' ? 14 : h.kind === 'ASH_STALKER' ? 9 : 6;
            world.caps += capDrop;
            p.ammo += 1;
            const dropPool: SupplyKind[] = ['FOOD', 'WATER', 'SCRAP', 'MEDKIT'];
            const dropKind =
              dropPool[Math.floor(Math.random() * dropPool.length)];
            world.supplies.push({
              id: `drop_${Date.now()}_${Math.random()}`,
              x: h.x + h.w / 2,
              y: h.y + h.h - 14,
              kind: dropKind,
              amount: 1,
              rarity: h.kind === 'RAIDER_BRUTE' ? 'RARE' : 'UNCOMMON',
              collected: false,
              bobOffset: Math.random() * 4,
            });
            addFloatingText(
              world,
              h.x + h.w / 2,
              h.y - 24,
              `+${capDrop}c · +1 Ammo`,
              '#FBBF24'
            );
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
        const dmg = Math.round(14 * (1 - outfit.damageReduction));
        p.hp = Math.max(0, p.hp - dmg);
        p.radiation = Math.min(100, p.radiation + (suitProtecting ? 4 : 12));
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
        p.radiation = Math.min(100, p.radiation + poolRad * maskResist * clampedDt);
        if (suitProtecting) {
          p.suitCharge = Math.max(0, p.suitCharge - 4 * clampedDt);
        }
        if (p.invulnTimer <= 0) {
          p.hp = Math.max(0, p.hp - (suitProtecting ? 6 : 14));
          p.invulnTimer = 0.75;
          p.vy = -260;
          sound.playHurt();
          addFloatingText(world, p.x + p.w / 2, p.y - 8, 'RAD POOL!', '#84CC16');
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
          p.hp = Math.max(0, p.hp - 15);
          p.invulnTimer = 0.85;
          p.vy = -340;
          world.shakeTimer = 0.18;
          sound.playHurt();
          addFloatingText(world, p.x + p.w / 2, p.y - 8, '-15 HP', '#F87171');
        }
      }
    } else {
      // Mobile enemies
      if ((h.hp ?? 0) <= 0) continue;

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
          const capDrop =
            h.kind === 'RAIDER_BRUTE' ? 14 : h.kind === 'ASH_STALKER' ? 9 : 6;
          world.caps += capDrop;
          const dropPool: SupplyKind[] = ['FOOD', 'SCRAP', 'MEDKIT', 'FUEL'];
          const dropKind = dropPool[Math.floor(Math.random() * dropPool.length)];
          world.supplies.push({
            id: `mdrop_${Date.now()}_${Math.random()}`,
            x: h.x + h.w / 2,
            y: h.y + h.h - 14,
            kind: dropKind,
            amount: 1,
            rarity: h.kind === 'RAIDER_BRUTE' ? 'RARE' : 'UNCOMMON',
            collected: false,
            bobOffset: Math.random() * 4,
          });
          addFloatingText(
            world,
            h.x + h.w / 2,
            h.y - 24,
            `+${capDrop} Caps`,
            '#FBBF24'
          );
          continue;
        }
      }

      // Enemy touching player
      if (
        (!h.stunTimer || h.stunTimer <= 0) &&
        p.invulnTimer <= 0 &&
        aabb(p.x + 3, p.y + 4, p.w - 6, p.h - 4, h.x + 2, h.y + 2, h.w - 4, h.h - 2)
      ) {
        const baseDmg =
          h.kind === 'RAIDER_BRUTE'
            ? 24
            : h.kind === 'ASH_STALKER'
            ? 19
            : 14;
        const dmg = Math.max(4, Math.round(baseDmg * (1 - outfit.damageReduction)));
        p.hp = Math.max(0, p.hp - dmg);
        p.invulnTimer = 0.95;
        p.vy = -290;
        p.vx = Math.sign(p.x - h.x || 1) * 240;
        world.shakeTimer = 0.22;
        sound.playHurt();
        if (h.kind === 'ASH_STALKER' && !suitProtecting) {
          p.radiation = Math.min(100, p.radiation + 12 * maskResist);
        }
        addFloatingText(world, p.x + p.w / 2, p.y - 10, `-${dmg} HP`, '#EF4444');
      }
    }
  }

  if (p.radiation >= 80) {
    p.hp = Math.max(0, p.hp - 3.5 * clampedDt);
  }

  sound.tickGeiger(highestRadIntensity, nowMs);

  if (p.hp <= 0) {
    callbacks.onGameOver(
      !suitProtecting
        ? 'Succumbed to lethal outside radiation without a charged Radiation Suit.'
        : p.hunger <= 0
        ? 'Collapsed from starvation in the ruined town.'
        : 'Overwhelmed by hazards in the dying town.'
    );
    return;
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
      addSupply(world.backpack, s.kind, take);
      const bonusCaps = 3 + Math.floor(Math.random() * 4);
      world.caps += bonusCaps;
      sound.playPickup(s.kind === 'MEDKIT' || s.kind === 'RAD_AWAY');

      const rarityCol = RARITY_META[s.rarity].color;
      addFloatingText(
        world,
        s.x,
        s.y - 16,
        `+${take} ${s.kind} · +${bonusCaps}c`,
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

    const packTotal = sumSupplies(world.backpack);
    if (packTotal > 0) {
      world.bunkerSupplies.food += world.backpack.food;
      world.bunkerSupplies.water += world.backpack.water;
      world.bunkerSupplies.medkit += world.backpack.medkit;
      world.bunkerSupplies.radAway += world.backpack.radAway;
      world.bunkerSupplies.fuel += world.backpack.fuel;
      world.bunkerSupplies.scrap += world.backpack.scrap;
      world.backpack = emptySupplies();
      sound.playPickup(false);
      addFloatingText(
        world,
        nearBuiltBunker.x + 30,
        GROUND_Y - 62,
        `Deposited ${packTotal} supplies`,
        '#E59838'
      );
    }

    const totalSaved = world.survivors.filter((s) => s.status === 'IN_BUNKER').length;
    if (totalSaved === world.survivors.length) {
      callbacks.onVictory();
      return;
    }
  }

  // Interactive detections in Town: Built Bunker, Build Site, Shop, Searchable Loot Container!
  let interaction: TownInteraction | null = null;
  if (nearBuiltBunker) {
    interaction = {
      kind: 'ENTER_BUNKER',
      bunkerId: nearBuiltBunker.id,
      label: `Enter ${nearBuiltBunker.name}`,
    };
  } else {
    const nearContainer = world.containers.find(
      (c) =>
        !c.searched &&
        Math.abs(p.x + p.w / 2 - c.x) < 42 &&
        Math.abs(p.y + p.h - c.y) < 45
    );
    if (nearContainer) {
      interaction = {
        kind: 'SEARCH_CONTAINER',
        containerId: nearContainer.id,
        label: `Search ${RARITY_META[nearContainer.rarity].label}`,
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
        }
      }
    }
  }

  world.activeInteraction = interaction;

  if (input.interactJustPressed && interaction) {
    if (interaction.kind === 'ENTER_BUNKER') {
      enterBunkerScene(world, interaction.bunkerId);
      return;
    }
    if (interaction.kind === 'BUILD_BUNKER') {
      callbacks.onOpenBuildBunkerModal(interaction.bunkerId);
      return;
    }
    if (interaction.kind === 'ENTER_SHOP') {
      enterShopScene(world, interaction.shopId);
      return;
    }
    if (interaction.kind === 'SEARCH_CONTAINER') {
      const c = world.containers.find((x) => x.id === interaction.containerId);
      if (c && !c.searched) {
        c.searched = true;
        const space = packCap - sumSupplies(world.backpack);
        const take = Math.min(c.rewardAmount, Math.max(0, space));
        if (take > 0) addSupply(world.backpack, c.rewardSupply, take);
        world.caps += c.rewardCaps;
        if (c.rewardAmmo) p.ammo += c.rewardAmmo;

        const unlockedParts: string[] = [];
        if (take > 0) unlockedParts.push(`+${take} ${c.rewardSupply}`);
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
  if (world.scene === 'BUNKER_INTERIOR') {
    const b = world.bunkers.find((x) => x.id === world.activeBunkerId);
    const rTitle = getBunkerRoomTitle(world.interior.bunkerRoom ?? 'HALL');
    activeLocationTitle = `${b?.name ?? 'Shelter'} · ${rTitle}`;
  } else if (world.scene === 'SHOP_INTERIOR') {
    const sh = world.shops.find((x) => x.id === world.activeShopId);
    activeLocationTitle = `${sh?.name ?? 'Shop'} · Inside`;
  }

  return {
    scene: world.scene,
    activeLocationTitle,
    day: world.day,
    dayTimeLeft: world.dayTimeLeft,
    dayDuration: world.dayDuration,
    stormActive: world.stormActive,
    hp: Math.ceil(p.hp),
    maxHp: p.maxHp,
    hunger: Math.round(p.hunger),
    stamina: Math.round(p.stamina),
    isExhausted: Boolean(p.exhausted || p.stamina < 20),
    radiation: Math.round(p.radiation),
    suitCharge: Math.round(p.suitCharge),
    suitProtected,
    wearingSuit: p.equippedOutfit !== 'SCAVENGER_COAT',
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
    backpack: {...world.backpack},
    bunkerSupplies: {...world.bunkerSupplies},
    backpackCount: sumSupplies(world.backpack),
    backpackCap: getBackpackCap(world.upgrades),
    districtName: getDistrictName(p.x, p.y),
    distanceToBunker: nearestBunkerDist,
    lastMessage: world.lastMessage,
    nearestSurvivorDist: nearestDist,
    nearestSurvivorDir: nearestDir,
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

  // 1. Sky gradient
  const stormFactor = world.stormActive
    ? 1
    : Math.max(0, 1 - world.dayTimeLeft / 45);
  const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
  skyGrad.addColorStop(0, stormFactor > 0.5 ? '#1B1612' : '#14171B');
  skyGrad.addColorStop(0.55, stormFactor > 0.5 ? '#3B2616' : '#262422');
  skyGrad.addColorStop(1, stormFactor > 0.5 ? '#6B3F19' : '#4A3828');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Underground earth dark background below GROUND_Y
  const groundScreenY = GROUND_Y - camY;
  if (groundScreenY < viewH) {
    ctx.fillStyle = '#0D0E10';
    ctx.fillRect(0, Math.max(0, groundScreenY), viewW, viewH - groundScreenY);
  }

  // Far skyline
  ctx.fillStyle = '#181A1D';
  for (let i = 0; i < 28; i++) {
    const bx = i * 165 - ((camX * 0.18) % 165);
    const bh = 110 + ((i * 53) % 130);
    const bw = 90 + ((i * 29) % 55);
    ctx.fillRect(bx, GROUND_Y - camY * 0.5 - bh, bw, bh + 80);
  }

  ctx.save();
  ctx.translate(-camX, -camY);

  // Underground Subway / Culvert Chambers Backdrop
  const tunnels = [
    {x: 660, w: 780, label: 'OUTSKIRTS CULVERT'},
    {x: 1780, w: 1060, label: 'MAIN ST. SUBWAY'},
    {x: 4040, w: 1920, label: 'DEEP METRO TUNNEL'},
  ];
  for (const t of tunnels) {
    if (t.x + t.w < camX - 60 || t.x > camX + viewW + 60) continue;
    ctx.fillStyle = '#14171B';
    ctx.fillRect(t.x, GROUND_Y + 26, t.w, TUNNEL_FLOOR_Y - GROUND_Y - 26);
    ctx.strokeStyle = '#262B33';
    ctx.lineWidth = 3;
    ctx.strokeRect(t.x, GROUND_Y + 26, t.w, TUNNEL_FLOOR_Y - GROUND_Y - 26);
    // Tunnel support pillars & dim lights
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
            ctx.fillStyle = '#131518';
            ctx.fillRect(wx, wy, 28, 36);
            ctx.strokeStyle = '#333840';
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

  // Platforms
  for (const pl of world.platforms) {
    if (pl.crumbled) continue;
    if (pl.x + pl.w < camX - 40 || pl.x > camX + viewW + 40) continue;

    if (pl.kind === 'GROUND' || pl.kind === 'TUNNEL') {
      ctx.fillStyle = pl.kind === 'TUNNEL' ? '#1A1E24' : '#1D2024';
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = '#333840';
      ctx.fillRect(pl.x, pl.y, pl.w, 8);
    } else if (pl.kind === 'CONCRETE') {
      ctx.fillStyle = '#373D45';
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = '#525A65';
      ctx.fillRect(pl.x, pl.y, pl.w, 4);
    } else if (pl.kind === 'CRUMBLE') {
      const shakeX = pl.crumbleTimer ? (Math.random() - 0.5) * 4 : 0;
      ctx.fillStyle = pl.crumbleTimer ? '#92400E' : '#57534E';
      ctx.fillRect(pl.x + shakeX, pl.y, pl.w, pl.h);
    } else if (pl.kind === 'VEHICLE') {
      ctx.fillStyle = '#6B7280';
      ctx.fillRect(pl.x, pl.y, pl.w, 6);
    } else {
      ctx.fillStyle = '#4B5563';
      ctx.fillRect(pl.x, pl.y, pl.w, 6);
      ctx.fillStyle = '#2D3238';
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

  // Loose Supply Nodes (with Rarity border!)
  for (const s of world.supplies) {
    if (s.collected) continue;
    if (s.x < camX - 40 || s.x > camX + viewW + 40) continue;
    const bob = Math.sin(now * 3.2 + s.bobOffset) * 3.5;
    const rMeta = RARITY_META[s.rarity];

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

  // Player (Outfit-colored!)
  const p = world.player;
  const outfit = OUTFITS[p.equippedOutfit];
  const weapon = WEAPONS[p.equippedWeapon];
  const flashInvuln = p.invulnTimer > 0 && Math.floor(now * 16) % 2 === 0;
  if (!flashInvuln) {
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
    ctx.scale(p.facing, 1);

    ctx.fillStyle = '#5C4D3C';
    ctx.fillRect(-15, -8, 8, 18);
    ctx.fillStyle = outfit.jacketColor;
    ctx.fillRect(-8, -8, 16, 19);
    ctx.fillStyle = '#374151';
    ctx.fillRect(-7, -21, 15, 13);
    ctx.fillStyle = outfit.visorColor;
    ctx.fillRect(1, -18, 7, 5);
    const legSwing =
      Math.abs(p.vx) > 20 && p.onGround ? Math.sin(p.animTime * 4) * 5 : 0;
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(-6 + legSwing, 11, 5, 10);
    ctx.fillRect(2 - legSwing, 11, 5, 10);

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

  if (world.activeInteraction) {
    const ix = p.x + p.w / 2;
    const iy = p.y - 24;
    ctx.fillStyle = 'rgba(17, 19, 21, 0.9)';
    ctx.fillRect(ix - 80, iy - 18, 160, 22);
    ctx.strokeStyle = '#E59838';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ix - 80, iy - 18, 160, 22);
    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 11px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${world.activeInteraction.label} [E]`, ix, iy - 3);
  }

  ctx.restore();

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
