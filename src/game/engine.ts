import {
  enterBunkerScene,
  enterShopScene,
  renderInterior,
  stepInterior,
} from './interiors';
import {sound} from './sound';
import {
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
} from './world';

export const VIRTUAL_HEIGHT = 540;

const GRAVITY = 1480;
const MAX_FALL = 700;
const BASE_SPEED = 265;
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
    life: 1.3,
    maxLife: 1.3,
  });
}

export function setToast(world: WorldState, message: string, duration = 4.5) {
  world.lastMessage = message;
  world.lastMessageTimer = duration;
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
  if (p.hp < p.maxHp) {
    if (world.backpack.medkit > 0) {
      world.backpack.medkit -= 1;
      p.hp = Math.min(p.maxHp, p.hp + 45);
      sound.playPickup(true);
      addFloatingText(world, p.x + p.w / 2, p.y - 10, '+45 HP', '#34D399');
      return true;
    }
    if (world.backpack.food > 0) {
      world.backpack.food -= 1;
      p.hp = Math.min(p.maxHp, p.hp + 20);
      sound.playPickup(false);
      addFloatingText(world, p.x + p.w / 2, p.y - 10, '+20 HP (Food)', '#E59838');
      return true;
    }
  }
  if (p.radiation >= 15 && world.backpack.radAway > 0) {
    world.backpack.radAway -= 1;
    p.radiation = Math.max(0, p.radiation - 45);
    sound.playPickup(true);
    addFloatingText(world, p.x + p.w / 2, p.y - 10, '-45 RAD', '#84CC16');
    return true;
  }
  setToast(world, 'No Medkits, Rad-Away, or Food in backpack!', 2.4);
  return false;
}

export function startNextDay(world: WorldState): {
  lostSurvivors: string[];
  bunkerCollapsed: boolean;
} {
  world.day += 1;
  world.dayTimeLeft = world.dayDuration;
  world.stormActive = false;

  const inBunker = world.survivors.filter((s) => s.status === 'IN_BUNKER');
  const lostSurvivors: string[] = [];

  const fuelNeeded = 1 + Math.floor(inBunker.length / 4);
  const hasPower = world.bunkerSupplies.fuel >= fuelNeeded;
  if (hasPower) {
    world.bunkerSupplies.fuel -= fuelNeeded;
  }

  for (const s of inBunker) {
    if (world.bunkerSupplies.food > 0) {
      world.bunkerSupplies.food -= 1;
      s.hunger = Math.min(100, s.hunger + 30);
    } else {
      s.hunger = Math.max(0, s.hunger - 28);
    }

    if (world.bunkerSupplies.water > 0) {
      world.bunkerSupplies.water -= 1;
      s.thirst = Math.min(100, s.thirst + 32);
    } else {
      s.thirst = Math.max(0, s.thirst - 30);
    }

    if (!hasPower) {
      s.radiation = Math.min(100, s.radiation + 16);
    } else {
      s.radiation = Math.max(0, s.radiation - 5);
    }

    if (s.hunger <= 10 || s.thirst <= 10 || s.radiation >= 75) {
      s.health = Math.max(0, s.health - 24);
    } else if (s.hunger >= 50 && s.thirst >= 50 && s.radiation < 40) {
      s.health = Math.min(100, s.health + 12);
    }

    if (s.health <= 0) {
      lostSurvivors.push(s.name);
    }
  }

  // Player rests at active bunker
  const currentBunker =
    world.bunkers.find((b) => b.id === world.activeBunkerId && b.built) ??
    world.bunkers[0];
  world.player.hp = world.player.maxHp;
  world.player.radiation = Math.max(0, world.player.radiation - 45);
  world.returnTownX = currentBunker.x + 55;
  world.returnTownY = GROUND_Y - world.player.h;
  if (world.scene === 'TOWN') {
    world.player.x = world.returnTownX;
    world.player.y = world.returnTownY;
    world.player.vx = 0;
    world.player.vy = 0;
  }

  // Refresh town scavenging nodes & enemies for the new day
  const freshSupplies = createSupplyNodes();
  world.supplies.forEach((node, idx) => {
    if (node.collected && Math.random() < 0.78) {
      node.collected = false;
      node.amount = freshSupplies[idx]?.amount ?? node.amount;
    }
  });
  world.hazards = createHazards(world.day);
  world.platforms.forEach((pl) => {
    if (pl.kind === 'CRUMBLE') {
      pl.crumbled = false;
      pl.crumbleTimer = 0;
      pl.respawnTimer = 0;
    }
  });

  if (lostSurvivors.length > 0) {
    setToast(
      world,
      `Day ${world.day}: ${lostSurvivors.join(', ')} succumbed due to lack of supplies.`,
      5.5
    );
  } else {
    setToast(
      world,
      `Day ${world.day} begins. Air scrubbers ${hasPower ? 'running' : 'offline (need Fuel)'}.`,
      4.5
    );
  }

  return {lostSurvivors, bunkerCollapsed: false};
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
    if (pl.kind === 'GROUND' || pl.kind === 'CONCRETE') {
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

    const isSolidAll = pl.kind === 'GROUND' || pl.kind === 'CONCRETE';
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
    onGameOver: (reason: string) => void;
    onVictory: () => void;
  }
) {
  const clampedDt = Math.min(dt, 0.04);

  if (world.lastMessageTimer > 0) {
    world.lastMessageTimer -= clampedDt;
    if (world.lastMessageTimer <= 0) world.lastMessage = null;
  }

  if (world.scene !== 'TOWN') {
    stepInterior(world, input, clampedDt, viewportWidth, {
      onOpenBunkerTerminal: callbacks.onOpenBunkerModal,
      onOpenShopCounter: callbacks.onOpenShopModal,
    });
    return;
  }

  const p = world.player;
  const nowMs = performance.now();

  // Ambient ash particles
  if (Math.random() < (world.stormActive ? 0.65 : 0.28)) {
    world.particles.push({
      x: world.cameraX + Math.random() * (viewportWidth + 160),
      y: -10,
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

  // Day timer & fallout storm
  if (world.dayTimeLeft > 0) {
    world.dayTimeLeft = Math.max(0, world.dayTimeLeft - clampedDt);
    if (world.dayTimeLeft === 0 && !world.stormActive) {
      world.stormActive = true;
      setToast(world, 'Fallout storm rolling in! Reach any Bunker!', 5.5);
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

  // Horizontal movement
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const maxSpeed = BASE_SPEED + world.upgrades.bootsLevel * 16;
  if (moveDir !== 0) {
    p.facing = moveDir > 0 ? 1 : -1;
    p.vx += moveDir * 2100 * clampedDt;
    if (Math.abs(p.vx) > maxSpeed) p.vx = Math.sign(p.vx) * maxSpeed;
    p.animTime += clampedDt * (Math.abs(p.vx) / 140);
  } else {
    const decel = 2300 * clampedDt;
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

  // Pit fall recovery
  if (p.y > GROUND_Y + 150) {
    p.hp = Math.max(0, p.hp - 22);
    p.invulnTimer = 1.1;
    world.shakeTimer = 0.25;
    sound.playHurt();
    p.x = Math.max(180, p.x - 160);
    p.y = GROUND_Y - 110;
    p.vx = 0;
    p.vy = 0;
    setToast(world, 'Fell into a fissure! Climbed back out (-22 HP).', 3);
    if (p.hp <= 0) {
      callbacks.onGameOver('Fell into a collapsed street fissure.');
      return;
    }
  }

  // Crowbar attack
  if (input.attackJustPressed && p.attackCooldown <= 0) {
    p.attackTimer = 0.2;
    p.attackCooldown = 0.36;
    sound.playAttack();
  }

  const crowbarReach = 44 + world.upgrades.crowbarLevel * 10;
  const crowbarDmg = 1 + world.upgrades.crowbarLevel;
  const atkX = p.facing === 1 ? p.x + p.w - 4 : p.x - crowbarReach + 4;
  const atkY = p.y + 4;
  const atkW = crowbarReach;
  const atkH = p.h - 4;

  // Nearby built bunker check
  const nearBuiltBunker = world.bunkers.find(
    (b) => b.built && Math.abs(p.x - b.x) < 105 && p.y >= GROUND_Y - 120
  );
  p.nearBunker = Boolean(nearBuiltBunker);

  let highestRadIntensity = world.stormActive ? 0.45 : 0;
  const maskResist = 1 - Math.min(0.75, world.upgrades.maskLevel * 0.23);

  if (world.stormActive && !p.nearBunker) {
    p.radiation = Math.min(100, p.radiation + 2.4 * maskResist * clampedDt);
  }

  for (const h of world.hazards) {
    if (h.kind === 'RAD_POOL') {
      const dist = Math.abs(p.x + p.w / 2 - (h.x + h.w / 2));
      if (dist < 180) {
        highestRadIntensity = Math.max(highestRadIntensity, 1 - dist / 180);
      }
      if (aabb(p.x + 4, p.y + 6, p.w - 8, p.h - 6, h.x, h.y, h.w, h.h)) {
        p.radiation = Math.min(100, p.radiation + 16 * maskResist * clampedDt);
        if (p.invulnTimer <= 0) {
          p.hp = Math.max(0, p.hp - 12);
          p.invulnTimer = 0.75;
          p.vy = -260;
          sound.playHurt();
          addFloatingText(world, p.x + p.w / 2, p.y - 8, '-12 HP (RAD)', '#84CC16');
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
          addFloatingText(world, p.x + p.w / 2, p.y - 8, '-15 HP (STEAM)', '#F87171');
        }
      }
    } else if (h.kind === 'FERAL_HOUND' || h.kind === 'ASH_STALKER') {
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
      }

      if (
        p.attackTimer > 0.1 &&
        (!h.stunTimer || h.stunTimer <= 0.15) &&
        aabb(atkX, atkY, atkW, atkH, h.x, h.y, h.w, h.h)
      ) {
        h.hp = (h.hp ?? 1) - crowbarDmg;
        h.stunTimer = 0.45;
        h.x += p.facing * 26;
        sound.playHitEnemy();
        spawnParticles(world, h.x + h.w / 2, h.y + h.h / 2, 9, '#F59E0B', 130, 300);
        addFloatingText(
          world,
          h.x + h.w / 2,
          h.y - 10,
          (h.hp ?? 0) <= 0 ? 'KO!' : `-${crowbarDmg}`,
          '#FBBF24'
        );
        if ((h.hp ?? 0) <= 0) {
          const capDrop = h.kind === 'ASH_STALKER' ? 8 : 5;
          world.caps += capDrop;
          addFloatingText(world, h.x + h.w / 2, h.y - 24, `+${capDrop} Caps`, '#FBBF24');
          if (sumSupplies(world.backpack) < getBackpackCap(world.upgrades)) {
            world.backpack.scrap += 1;
            addFloatingText(world, h.x + h.w / 2, h.y - 38, '+1 Scrap', '#94A3B8');
          }
          continue;
        }
      }

      if (
        (!h.stunTimer || h.stunTimer <= 0) &&
        p.invulnTimer <= 0 &&
        aabb(p.x + 3, p.y + 4, p.w - 6, p.h - 4, h.x + 2, h.y + 2, h.w - 4, h.h - 2)
      ) {
        const dmg = h.kind === 'ASH_STALKER' ? 20 : 14;
        p.hp = Math.max(0, p.hp - dmg);
        p.invulnTimer = 0.95;
        p.vy = -290;
        p.vx = Math.sign(p.x - h.x || 1) * 240;
        world.shakeTimer = 0.22;
        sound.playHurt();
        if (h.kind === 'ASH_STALKER') {
          p.radiation = Math.min(100, p.radiation + 10 * maskResist);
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
      p.radiation >= 80
        ? 'Succumbed to acute radiation sickness in the ruins.'
        : 'Overwhelmed by hazards in the dying town.'
    );
    return;
  }

  // Supply collection (+ Caps!)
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

      const labelMap: Record<SupplyKind, [string, string]> = {
        FOOD: [`+${take} Food`, '#E59838'],
        WATER: [`+${take} Water`, '#38B2AC'],
        MEDKIT: [`+${take} Medkit`, '#F87171'],
        RAD_AWAY: [`+${take} Rad-Away`, '#84CC16'],
        FUEL: [`+${take} Fuel`, '#FBBF24'],
        SCRAP: [`+${take} Scrap`, '#94A3B8'],
      };
      const [txt, col] = labelMap[s.kind];
      addFloatingText(world, s.x, s.y - 16, `${txt} · +${bonusCaps}c`, col);
      spawnParticles(world, s.x, s.y, 7, col, 85, 160);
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
          addFloatingText(world, s.x + s.w / 2, s.y - 16, `${s.name} rescued!`, '#34D399');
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

    if (Math.abs(p.x - s.x) > 420 || s.y > GROUND_Y + 120) {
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

  // Auto-bank survivors & supplies at any built bunker!
  if (nearBuiltBunker) {
    const newlyBanked: Survivor[] = [];
    for (const s of world.survivors) {
      if (s.status === 'FOLLOWING') {
        s.status = 'IN_BUNKER';
        s.homeBunkerId = nearBuiltBunker.id;
        s.interiorX = 280 + Math.random() * 440;
        s.interiorTargetX = 260 + Math.random() * 520;
        s.interiorPauseTimer = 0.6;
        newlyBanked.push(s);
      }
    }
    if (newlyBanked.length > 0) {
      world.totalRescuedAllTime += newlyBanked.length;
      world.caps += newlyBanked.length * 12;
      sound.playBunkerDoor();
      const names = newlyBanked.map((n) => n.name).join(' & ');
      addFloatingText(
        world,
        nearBuiltBunker.x + 20,
        GROUND_Y - 90,
        `Saved: ${names} (+${newlyBanked.length * 12}c)`,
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

  // Determine active context interaction in town (Built Bunker, Unbuilt Bunker Site, or Shop)
  let interaction: TownInteraction | null = null;
  if (nearBuiltBunker) {
    interaction = {
      kind: 'ENTER_BUNKER',
      bunkerId: nearBuiltBunker.id,
      label: `Enter ${nearBuiltBunker.name}`,
    };
  } else {
    const nearBuildSite = world.bunkers.find(
      (b) => !b.built && Math.abs(p.x - b.x) < 95 && p.y >= GROUND_Y - 120
    );
    if (nearBuildSite) {
      interaction = {
        kind: 'BUILD_BUNKER',
        bunkerId: nearBuildSite.id,
        label: `Build ${nearBuildSite.name}`,
      };
    } else {
      const nearShop = world.shops.find(
        (sh) => Math.abs(p.x - sh.townX) < 75 && p.y >= GROUND_Y - 110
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
  }

  // Particles & floating texts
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

  const targetCamX = Math.max(
    -40,
    Math.min(
      world.worldWidth - viewportWidth + 40,
      p.x + p.w / 2 - viewportWidth * 0.42 + p.facing * 55
    )
  );
  world.cameraX += (targetCamX - world.cameraX) * Math.min(1, clampedDt * 6.5);
  world.cameraY = 0;
}

export function buildHudSnapshot(world: WorldState): HudSnapshot {
  const p = world.player;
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

  // Distance to closest built bunker
  const builtBunkers = world.bunkers.filter((b) => b.built);
  let nearestBunkerDist = 0;
  if (builtBunkers.length > 0) {
    nearestBunkerDist = Math.round(
      Math.min(...builtBunkers.map((b) => Math.abs(p.x - b.x))) / 14
    );
  }

  let activeLocationTitle = getDistrictName(p.x);
  if (world.scene === 'BUNKER_INTERIOR') {
    const b = world.bunkers.find((x) => x.id === world.activeBunkerId);
    activeLocationTitle = `${b?.name ?? 'Shelter'} · Interior`;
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
    radiation: Math.round(p.radiation),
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
    districtName: getDistrictName(p.x),
    distanceToBunker: nearestBunkerDist,
    lastMessage: world.lastMessage,
    nearestSurvivorDist: nearestDist,
    nearestSurvivorDir: nearestDir,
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
    world.cameraX +
    (world.shakeTimer > 0 ? (Math.random() - 0.5) * 8 : 0);
  const camY =
    world.cameraY +
    (world.shakeTimer > 0 ? (Math.random() - 0.5) * 6 : 0);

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

  const sunX = viewW * 0.78 - camX * 0.03;
  const sunGrad = ctx.createRadialGradient(sunX, 145, 10, sunX, 145, 175);
  sunGrad.addColorStop(0, 'rgba(229, 152, 56, 0.32)');
  sunGrad.addColorStop(1, 'rgba(229, 152, 56, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, viewW, viewH);

  // 2. Far ruined city skyline parallax
  ctx.fillStyle = '#181A1D';
  for (let i = 0; i < 28; i++) {
    const bx = i * 165 - ((camX * 0.18) % 165);
    const bh = 110 + ((i * 53) % 130);
    const bw = 90 + ((i * 29) % 55);
    ctx.fillRect(bx, GROUND_Y - bh, bw, bh + 80);
    ctx.fillStyle = '#1D2024';
    ctx.fillRect(bx + 10, GROUND_Y - bh - 12, bw * 0.4, 14);
    ctx.fillStyle = '#181A1D';
  }

  // 3. Utility poles
  ctx.fillStyle = '#202328';
  for (let i = 0; i < 24; i++) {
    const px = i * 240 - ((camX * 0.45) % 240);
    ctx.fillRect(px, GROUND_Y - 190, 6, 190);
    ctx.fillRect(px - 18, GROUND_Y - 172, 42, 4);
  }

  ctx.save();
  ctx.translate(-camX, -camY);

  // 4. Town Buildings & Props
  for (const prop of world.props) {
    if (prop.x + prop.w < camX - 80 || prop.x > camX + viewW + 80) continue;

    if (prop.kind === 'BUILDING') {
      ctx.fillStyle = '#25282D';
      ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
      ctx.strokeStyle = '#16181B';
      ctx.lineWidth = 2;
      ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);

      ctx.fillStyle = '#1E2125';
      ctx.fillRect(prop.x + 14, prop.y - 10, prop.w * 0.35, 10);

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
      if (Math.sin(now * 7 + prop.x) > -0.6) {
        const lg = ctx.createRadialGradient(prop.x + 34, prop.y + 8, 2, prop.x + 34, prop.y + 8, 48);
        lg.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
        lg.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = lg;
        ctx.fillRect(prop.x - 14, prop.y - 30, 96, 96);
      }
    } else if (prop.kind === 'TOWER' || prop.kind === 'CRANE') {
      ctx.strokeStyle = '#474D57';
      ctx.lineWidth = 4;
      ctx.strokeRect(prop.x + 12, prop.y, prop.w - 24, prop.h);
      ctx.beginPath();
      ctx.moveTo(prop.x + 12, prop.y);
      ctx.lineTo(prop.x + prop.w - 12, prop.y + prop.h);
      ctx.moveTo(prop.x + prop.w - 12, prop.y);
      ctx.lineTo(prop.x + 12, prop.y + prop.h);
      ctx.stroke();
    }
  }

  // 4b. Built Bunkers & Unbuilt Bunker Construction Sites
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

      ctx.fillStyle = '#6E6454';
      for (let sb = 0; sb < 5; sb++) {
        ctx.fillRect(bx + 24 + sb * 28, by + 2, 24, 11);
      }

      const doorX = bx + 58;
      const doorY = by + 38;
      ctx.fillStyle = '#4B5563';
      ctx.fillRect(doorX, doorY, 74, 87);
      ctx.strokeStyle = '#E59838';
      ctx.lineWidth = 2;
      ctx.strokeRect(doorX + 3, doorY + 3, 68, 81);

      const glow = ctx.createRadialGradient(
        doorX + 37,
        doorY + 38,
        8,
        doorX + 37,
        doorY + 38,
        92
      );
      glow.addColorStop(0, 'rgba(229, 152, 56, 0.36)');
      glow.addColorStop(1, 'rgba(229, 152, 56, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(bx - 20, by - 20, 230, 155);

      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(doorX - 14, doorY + 20, 7, 11);
      ctx.fillRect(doorX + 81, doorY + 20, 7, 11);

      ctx.fillStyle = '#181B1E';
      ctx.fillRect(doorX - 10, doorY - 22, 94, 16);
      ctx.fillStyle = '#E59838';
      ctx.font = '700 10px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.name.toUpperCase(), doorX + 37, doorY - 10);
    } else {
      // Unbuilt Bunker Construction Pad
      ctx.fillStyle = '#292D33';
      ctx.fillRect(bx + 20, GROUND_Y - 14, 150, 14);
      // Hazard posts
      ctx.fillStyle = '#E59838';
      ctx.fillRect(bx + 26, GROUND_Y - 58, 5, 44);
      ctx.fillRect(bx + 158, GROUND_Y - 58, 5, 44);
      // Blueprint sign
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
      ctx.fillText(
        `${b.cost.scrap}S · ${b.cost.fuel}F`,
        bx + 95,
        GROUND_Y - 47
      );
    }
  }

  // 4c. Walk-In Shop Storefront Doorways
  for (const sh of world.shops) {
    const dx = sh.townX - 24;
    const dy = GROUND_Y - 82;
    if (dx + 60 < camX - 60 || dx > camX + viewW + 60) continue;

    // Warm glowing interior doorway
    const sg = ctx.createRadialGradient(
      sh.townX,
      dy + 40,
      6,
      sh.townX,
      dy + 40,
      65
    );
    sg.addColorStop(0, `${sh.accentColor}44`);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(dx - 30, dy - 20, 110, 110);

    ctx.fillStyle = '#14171A';
    ctx.fillRect(dx, dy, 48, 82);
    ctx.strokeStyle = sh.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(dx, dy, 48, 82);

    // OPEN sign above door
    ctx.fillStyle = '#111315';
    ctx.fillRect(dx - 4, dy - 20, 56, 16);
    ctx.strokeStyle = sh.accentColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(dx - 4, dy - 20, 56, 16);
    ctx.fillStyle = sh.accentColor;
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOP OPEN', sh.townX, dy - 9);
  }

  // 5. Platforms
  for (const pl of world.platforms) {
    if (pl.crumbled) continue;
    if (pl.x + pl.w < camX - 40 || pl.x > camX + viewW + 40) continue;

    if (pl.kind === 'GROUND') {
      ctx.fillStyle = '#1D2024';
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = '#333840';
      ctx.fillRect(pl.x, pl.y, pl.w, 8);
      ctx.fillStyle = '#856A36';
      for (let d = pl.x + 20; d < pl.x + pl.w - 40; d += 85) {
        ctx.fillRect(d, pl.y + 12, 34, 3);
      }
    } else if (pl.kind === 'CONCRETE') {
      ctx.fillStyle = '#373D45';
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = '#525A65';
      ctx.fillRect(pl.x, pl.y, pl.w, 4);
    } else if (pl.kind === 'CRUMBLE') {
      const shakeX = pl.crumbleTimer ? (Math.random() - 0.5) * 4 : 0;
      ctx.fillStyle = pl.crumbleTimer ? '#92400E' : '#57534E';
      ctx.fillRect(pl.x + shakeX, pl.y, pl.w, pl.h);
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pl.x + shakeX, pl.y, pl.w, pl.h);
    } else if (pl.kind === 'VEHICLE') {
      ctx.fillStyle = '#6B7280';
      ctx.fillRect(pl.x, pl.y, pl.w, 6);
    } else {
      ctx.fillStyle = '#4B5563';
      ctx.fillRect(pl.x, pl.y, pl.w, 6);
      ctx.fillStyle = '#2D3238';
      ctx.fillRect(pl.x, pl.y + 6, pl.w, 6);
      ctx.fillStyle = '#6B7280';
      for (let r = pl.x + 8; r < pl.x + pl.w - 4; r += 26) {
        ctx.fillRect(r, pl.y - 10, 2, 10);
      }
      ctx.fillRect(pl.x, pl.y - 10, pl.w, 2);
    }
  }

  // 6. Hazards
  for (const h of world.hazards) {
    if (h.x + h.w < camX - 60 || h.x > camX + viewW + 60) continue;

    if (h.kind === 'RAD_POOL') {
      const glow = ctx.createLinearGradient(h.x, h.y - 18, h.x, h.y + h.h);
      glow.addColorStop(0, 'rgba(132, 204, 22, 0)');
      glow.addColorStop(1, 'rgba(132, 204, 22, 0.35)');
      ctx.fillStyle = glow;
      ctx.fillRect(h.x - 6, h.y - 18, h.w + 12, h.h + 18);

      ctx.fillStyle = '#65A30D';
      ctx.fillRect(h.x, h.y + 2, h.w, h.h - 2);
      ctx.fillStyle = '#BEF264';
      for (let b = 0; b < 4; b++) {
        const bx = h.x + ((b * 37 + now * 22) % (h.w - 10));
        const by = h.y + 4 + Math.sin(now * 5 + b) * 2;
        ctx.fillRect(bx, by, 5, 3);
      }
    } else if (h.kind === 'STEAM_VENT') {
      ctx.fillStyle = '#475569';
      ctx.fillRect(h.x + 4, GROUND_Y - 10, h.w - 8, 10);
      ctx.fillStyle = h.active ? '#EF4444' : '#64748B';
      ctx.fillRect(h.x + 12, GROUND_Y - 12, 12, 4);
    } else if ((h.hp ?? 0) > 0) {
      const stunned = (h.stunTimer ?? 0) > 0;
      if (h.kind === 'FERAL_HOUND') {
        ctx.save();
        ctx.translate(h.x + h.w / 2, h.y + h.h / 2);
        ctx.scale(h.facing ?? 1, 1);
        ctx.fillStyle = stunned ? '#9CA3AF' : '#7F1D1D';
        ctx.fillRect(-17, -8, 30, 16);
        ctx.fillRect(8, -13, 12, 11);
        ctx.fillStyle = '#FBBF24';
        ctx.fillRect(15, -10, 3, 3);
        const stride = Math.sin(now * 14) * 4;
        ctx.fillStyle = '#450A0A';
        ctx.fillRect(-13 + stride, 8, 4, 7);
        ctx.fillRect(6 - stride, 8, 4, 7);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(h.x + h.w / 2, h.y + h.h / 2);
        ctx.scale(h.facing ?? 1, 1);
        ctx.fillStyle = stunned ? '#9CA3AF' : '#3F3F46';
        ctx.fillRect(-11, -14, 22, 30);
        ctx.fillStyle = '#84CC16';
        ctx.fillRect(3, -19, 4, 4);
        ctx.fillStyle = '#27272A';
        ctx.fillRect(-10, -22, 20, 10);
        ctx.restore();
      }
      if ((h.hp ?? 0) < (h.maxHp ?? 1)) {
        ctx.fillStyle = '#111315';
        ctx.fillRect(h.x, h.y - 8, h.w, 4);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(h.x, h.y - 8, h.w * ((h.hp ?? 0) / (h.maxHp ?? 1)), 4);
      }
    }
  }

  // 7. Supply Crates
  const supplyColors: Record<SupplyKind, {bg: string; fg: string; tag: string}> = {
    FOOD: {bg: '#B45309', fg: '#FDE68A', tag: 'FOOD'},
    WATER: {bg: '#0F766E', fg: '#99F6E4', tag: 'H2O'},
    MEDKIT: {bg: '#B91C1C', fg: '#FEE2E2', tag: 'MED'},
    RAD_AWAY: {bg: '#4D7C0F', fg: '#ECFCCB', tag: 'RAD'},
    FUEL: {bg: '#A16207', fg: '#FEF08A', tag: 'FUEL'},
    SCRAP: {bg: '#475569', fg: '#E2E8F0', tag: 'PART'},
  };

  for (const s of world.supplies) {
    if (s.collected) continue;
    if (s.x < camX - 40 || s.x > camX + viewW + 40) continue;
    const bob = Math.sin(now * 3.2 + s.bobOffset) * 3.5;
    const style = supplyColors[s.kind];

    ctx.fillStyle = style.bg;
    ctx.fillRect(s.x - 13, s.y - 12 + bob, 26, 22);
    ctx.strokeStyle = style.fg;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(s.x - 13, s.y - 12 + bob, 26, 22);

    ctx.fillStyle = style.fg;
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(style.tag, s.x, s.y + 2 + bob);
  }

  // 8. Survivors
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
    const step = Math.abs(s.vx) > 20 ? Math.sin(now * 12) * 3 : 0;
    ctx.fillRect(s.x + 5, s.y + 30, 5, 8 + step);
    ctx.fillRect(s.x + 14, s.y + 30, 5, 8 - step);
  }

  // 9. Player
  const p = world.player;
  const flashInvuln = p.invulnTimer > 0 && Math.floor(now * 16) % 2 === 0;
  if (!flashInvuln) {
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
    ctx.scale(p.facing, 1);

    ctx.fillStyle = '#5C4D3C';
    ctx.fillRect(-15, -8, 8, 18);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(-8, -8, 16, 19);
    ctx.fillStyle = '#374151';
    ctx.fillRect(-7, -21, 15, 13);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(1, -18, 7, 5);
    const legSwing =
      Math.abs(p.vx) > 20 && p.onGround ? Math.sin(p.animTime * 4) * 5 : 0;
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(-6 + legSwing, 11, 5, 10);
    ctx.fillRect(2 - legSwing, 11, 5, 10);

    if (p.attackTimer > 0) {
      const reach = 38 + world.upgrades.crowbarLevel * 8;
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(8, 0, reach - 8, -0.7, 0.85);
      ctx.stroke();

      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(8, -4, reach - 10, 4);
    }

    ctx.restore();
  }

  // 10. Particles & Floating Texts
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

  // Interactive prompt over player when near Built Bunker / Build Site / Shop
  if (world.activeInteraction) {
    const ix = p.x + p.w / 2;
    const iy = p.y - 24;
    ctx.fillStyle = 'rgba(17, 19, 21, 0.9)';
    ctx.fillRect(ix - 78, iy - 18, 156, 22);
    ctx.strokeStyle = '#E59838';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ix - 78, iy - 18, 156, 22);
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
