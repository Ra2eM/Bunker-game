import {stepActiveCharging, updatePlayerStamina} from './engine';
import {OUTFITS, WEAPONS} from './items';
import {sound} from './sound';
import {
  BunkerRoomId,
  InputState,
  OutfitId,
  ShopId,
  TownInteraction,
  WorldState,
} from './types';
import {
  DESERT_TENT_X,
  getPowerBankMax,
  getSuitMaxCharge,
  GROUND_Y,
} from './world';

const INTERIOR_FLOOR_Y = GROUND_Y;
const BUNKER_HALL_WIDTH = 1440;
const BUNKER_SUBROOM_WIDTH = 960;
const SHOP_ROOM_WIDTH = 960;
const TENT_ROOM_WIDTH = 560;

export const ALL_STATION_OUTFITS: OutfitId[] = [
  'SCAVENGER_COAT',
  'HAZMAT_SUIT',
  'RIOT_ARMOR',
  'RUNNER_PARKA',
  'EXO_SUIT',
];

const BUNKER_QUOTES = [
  'Air scrubbers sound steady today.',
  'Glad we made it inside before the fallout.',
  'Need medical help or supplies? Talk to me!',
  'Keep that Hazmat Suit charged before heading out.',
  'Good to see you checking on the rooms.',
];

const SHOP_GREETINGS: Record<ShopId, string[]> = {
  GROCER: [
    'Stocked shelves! Fresh cans, water, and snacks.',
    'Keep your hunger full or you will lose strength!',
    'Selling extra scrap? I pay good Caps.',
  ],
  PHARMACY: [
    'Never leave the bunker without a charged Rad-Suit!',
    'Medkits, Rad-Away, and protective suits right here.',
    'Got radiation burns? Stock up at the counter.',
  ],
  HARDWARE: [
    'Bats, pistols, shotguns, ammo, and bunker steel!',
    'Need Scrap & Fuel to repair or build bunkers?',
    'Arm up before heading into the Deep Metro.',
  ],
};

const HALL_DOORS: Array<{
  room: Exclude<BunkerRoomId, 'HALL'>;
  x: number;
  title: string;
  shortTitle: string;
  accent: string;
}> = [
  {
    room: 'QUARTERS',
    x: 520,
    title: 'Living Quarters & Outfits',
    shortTitle: 'QUARTERS',
    accent: '#A78BFA',
  },
  {
    room: 'CAFETERIA',
    x: 700,
    title: 'Cafeteria & Water',
    shortTitle: 'CAFETERIA',
    accent: '#F59E0B',
  },
  {
    room: 'MEDBAY',
    x: 880,
    title: 'Medical Help Bay',
    shortTitle: 'MED BAY',
    accent: '#F87171',
  },
  {
    room: 'STORAGE',
    x: 1060,
    title: 'Storage & Armory',
    shortTitle: 'STORAGE',
    accent: '#34D399',
  },
  {
    room: 'GENERATOR',
    x: 1240,
    title: 'Generator & Core',
    shortTitle: 'CORE',
    accent: '#38BDF8',
  },
];

export function getSurvivorAssignedRoom(survivorId: string): BunkerRoomId {
  switch (survivorId) {
    case 'surv_1':
    case 'surv_4':
    case 'surv_7':
    case 'surv_11':
      return 'MEDBAY';
    case 'surv_3':
    case 'surv_6':
      return 'CAFETERIA';
    case 'surv_5':
    case 'surv_10':
    case 'surv_12':
      return 'GENERATOR';
    case 'surv_2':
    case 'surv_9':
      return 'STORAGE';
    case 'surv_8':
    default:
      return 'HALL';
  }
}

export function getBunkerRoomTitle(room: BunkerRoomId): string {
  switch (room) {
    case 'HALL':
      return 'Main Corridor';
    case 'QUARTERS':
      return 'Living Quarters';
    case 'CAFETERIA':
      return 'Cafeteria & Water';
    case 'MEDBAY':
      return 'Medical Help Bay';
    case 'STORAGE':
      return 'Storage & Armory';
    case 'GENERATOR':
      return 'Generator Core';
  }
}

export function enterBunkerScene(world: WorldState, bunkerId: string) {
  const targetBunker = world.bunkers.find((b) => b.id === bunkerId);
  if (
    world.scene === 'TOWN' &&
    targetBunker &&
    Math.abs(world.player.x - targetBunker.x) < 160
  ) {
    world.returnTownX = world.player.x;
    world.returnTownY = world.player.y;
  } else if (targetBunker) {
    world.returnTownX = targetBunker.x + 55;
    world.returnTownY = GROUND_Y - world.player.h;
    world.player.x = world.returnTownX;
    world.player.y = world.returnTownY;
    world.player.vx = 0;
    world.player.vy = 0;
  }
  world.scene = 'BUNKER_INTERIOR';
  world.activeBunkerId = bunkerId;
  world.activeShopId = null;
  world.transitionTimer = 0.25;
  world.interior = {
    bunkerRoom: 'HALL',
    playerX: 110,
    playerY: INTERIOR_FLOOR_Y - 42,
    playerVx: 0,
    playerVy: 0,
    playerFacing: 1,
    onGround: true,
    animTime: 0,
    keeperX: 700,
    keeperDir: 1,
    keeperPause: 1,
    keeperSpeech: null,
    keeperSpeechTimer: 0,
  };
  world.cameraX = 0;
  world.cameraY = 0;
  sound.playBunkerDoor();
}

export function switchBunkerRoom(world: WorldState, targetRoom: BunkerRoomId) {
  const prevRoom = world.interior.bunkerRoom ?? 'HALL';
  world.interior.bunkerRoom = targetRoom;
  world.transitionTimer = 0.24;

  if (targetRoom === 'HALL') {
    const door = HALL_DOORS.find((d) => d.room === prevRoom);
    world.interior.playerX = door ? door.x + 12 : 345;
  } else {
    world.interior.playerX = 118;
  }
  world.interior.playerY = INTERIOR_FLOOR_Y - 42;
  world.interior.playerVx = 0;
  world.interior.playerVy = 0;
  world.interior.playerFacing = 1;
  world.interior.onGround = true;
  world.cameraX = 0;
  world.cameraY = 0;
  sound.playBunkerDoor();
}

export function enterShopScene(world: WorldState, shopId: ShopId) {
  world.returnTownX = world.player.x;
  world.returnTownY = world.player.y;
  world.scene = 'SHOP_INTERIOR';
  world.activeShopId = shopId;
  world.transitionTimer = 0.24;
  world.interior = {
    bunkerRoom: 'HALL',
    playerX: 135,
    playerY: INTERIOR_FLOOR_Y - 42,
    playerVx: 0,
    playerVy: 0,
    playerFacing: 1,
    onGround: true,
    animTime: 0,
    keeperX: 700,
    keeperDir: -1,
    keeperPause: 1.4,
    keeperSpeech: SHOP_GREETINGS[shopId][0],
    keeperSpeechTimer: 3.5,
  };
  world.cameraX = 0;
  world.cameraY = 0;
  sound.playPickup(false);
}

export function enterTentScene(world: WorldState, side?: 'LEFT' | 'RIGHT') {
  const tentX = world.tentX ?? DESERT_TENT_X;
  const entrySide =
    side ?? (world.player.x + world.player.w / 2 < tentX ? 'LEFT' : 'RIGHT');
  world.returnTownX = entrySide === 'LEFT' ? tentX - 66 : tentX + 46;
  world.returnTownY = GROUND_Y - world.player.h;
  world.scene = 'TENT_INTERIOR';
  world.activeBunkerId = 'tent_camp';
  world.activeShopId = null;
  world.transitionTimer = 0.22;
  world.interior = {
    bunkerRoom: 'HALL',
    playerX: entrySide === 'LEFT' ? 115 : TENT_ROOM_WIDTH - 145,
    playerY: INTERIOR_FLOOR_Y - 42,
    playerVx: 0,
    playerVy: 0,
    playerFacing: entrySide === 'LEFT' ? 1 : -1,
    onGround: true,
    animTime: 0,
    keeperX: 300,
    keeperDir: 1,
    keeperPause: 1,
    keeperSpeech: null,
    keeperSpeechTimer: 0,
  };
  world.cameraX = 0;
  world.cameraY = 0;
  sound.playPickup(false);
}

export function exitInteriorScene(world: WorldState) {
  if (world.scene === 'TENT_INTERIOR') {
    const tentX = world.tentX ?? DESERT_TENT_X;
    const goLeft = world.interior.playerX < TENT_ROOM_WIDTH / 2;
    world.scene = 'TOWN';
    world.activeShopId = null;
    world.transitionTimer = 0.22;
    world.player.x = goLeft ? tentX - 66 : tentX + 46;
    world.player.y = GROUND_Y - world.player.h;
    world.player.facing = goLeft ? -1 : 1;
    world.player.vx = 0;
    world.player.vy = 0;
    sound.playPickup(false);
    return;
  }
  world.scene = 'TOWN';
  world.activeShopId = null;
  world.transitionTimer = 0.24;
  world.player.x = world.returnTownX;
  world.player.y = world.returnTownY;
  world.player.vx = 0;
  world.player.vy = 0;
  sound.playBunkerDoor();
}

export function stepInterior(
  world: WorldState,
  input: InputState,
  dt: number,
  viewportWidth: number,
  callbacks: {
    onOpenBunkerTerminal: () => void;
    onOpenShopCounter: (shopId: ShopId) => void;
    onOpenWardrobe: () => void;
    onTriggerSurvivorPerk: (survivorId: string) => void;
    onRepairCrisis: () => void;
    onUseCafeteria: () => void;
    onUseMedbay: () => void;
    onRechargeSuit: () => void;
    onSleepBunk: () => void;
    onOpenTentStorage?: () => void;
    onSleepTent?: () => void;
  }
) {
  const clampedDt = Math.min(dt, 0.04);
  const intr = world.interior;
  const p = world.player;
  const outfit = OUTFITS[p.equippedOutfit];
  const room: BunkerRoomId = intr.bunkerRoom ?? 'HALL';

  const roomWidth =
    world.scene === 'TENT_INTERIOR'
      ? TENT_ROOM_WIDTH
      : world.scene === 'SHOP_INTERIOR'
      ? SHOP_ROOM_WIDTH
      : room === 'HALL'
      ? BUNKER_HALL_WIDTH
      : BUNKER_SUBROOM_WIDTH;

  if (world.transitionTimer && world.transitionTimer > 0) {
    world.transitionTimer = Math.max(0, world.transitionTimer - clampedDt);
  }

  stepActiveCharging(world, clampedDt);

  if ((p.sleepCooldownTimer ?? 0) > 0) {
    p.sleepCooldownTimer = Math.max(0, (p.sleepCooldownTimer ?? 0) - clampedDt);
  }

  // Passive Station Wall Charging in Bunker (player can go far away from charger!)
  if (world.scene === 'BUNKER_INTERIOR' && world.crisis?.kind !== 'GENERATOR') {
    const suitMax = getSuitMaxCharge(world.upgrades);
    const bankMax = getPowerBankMax(world.upgrades);
    if (!p.suitCharges) {
      p.suitCharges = {
        SCAVENGER_COAT: 100,
        HAZMAT_SUIT: p.suitCharge,
        RIOT_ARMOR: 100,
        RUNNER_PARKA: 100,
        EXO_SUIT: 100,
      };
    }

    if (p.powerBankInBunker && (p.powerBankCharge ?? 0) < bankMax) {
      // Power bank is docked in the bunker wall dock: charges slowly (~1.6%/sec)
      p.powerBankCharge = Math.min(bankMax, (p.powerBankCharge ?? 0) + 1.6 * clampedDt);
      // Suits do not charge while power bank is charging
    } else {
      // Docked suits (any owned outfit not currently worn) charge slowly in background
      const dockedSuits = ALL_STATION_OUTFITS.filter(
        (id) =>
          id !== p.equippedOutfit &&
          p.ownedOutfits.includes(id) &&
          OUTFITS[id].usesCharge &&
          (p.suitCharges[id] ?? 0) < suitMax
      );
      if (dockedSuits.length > 0) {
        let lowestId = dockedSuits[0];
        for (const id of dockedSuits) {
          if ((p.suitCharges[id] ?? 0) < (p.suitCharges[lowestId] ?? 0)) {
            lowestId = id;
          }
        }
        p.suitCharges[lowestId] = Math.min(suitMax, (p.suitCharges[lowestId] ?? 0) + 1.6 * clampedDt);
      }
    }
  }

  // Stamina, Sprint, Low-Stamina Slowdown & Suit Speed inside rooms
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const {isSprinting, speedMultiplier} = updatePlayerStamina(
    world,
    dir,
    input.sprint,
    clampedDt,
    1.35
  );

  const baseSpeed = Math.max(
    130,
    235 +
      (world.chapter === 2 ? 0 : outfit.speedBonus) +
      world.upgrades.bootsLevel * 12
  );
  const speed = baseSpeed * speedMultiplier;
  if (dir !== 0) {
    intr.playerFacing = dir > 0 ? 1 : -1;
    intr.playerVx = dir * speed;
    intr.animTime += clampedDt * (isSprinting ? 3.0 : 2.1);
  } else {
    intr.playerVx *= 0.65;
    if (Math.abs(intr.playerVx) < 5) intr.playerVx = 0;
  }

  // Jump inside interior
  if (input.jumpJustPressed && intr.onGround) {
    intr.playerVy = -510;
    intr.onGround = false;
    sound.playJump(false);
  }
  intr.playerVy = Math.min(680, intr.playerVy + 1420 * clampedDt);

  intr.playerX = Math.max(
    46,
    Math.min(roomWidth - 72, intr.playerX + intr.playerVx * clampedDt)
  );
  const prevBottom = intr.playerY + 42;
  intr.playerY += intr.playerVy * clampedDt;
  intr.onGround = false;

  // Room-specific jumpable upper structures (Bunk beds in Quarters, Catwalk in Storage)
  if (world.scene === 'BUNKER_INTERIOR') {
    if (room === 'QUARTERS') {
      const bunkY = INTERIOR_FLOOR_Y - 102;
      if (
        intr.playerX + 22 > 260 &&
        intr.playerX < 515 &&
        intr.playerVy >= 0 &&
        prevBottom <= bunkY + 14 &&
        intr.playerY + 42 >= bunkY
      ) {
        intr.playerY = bunkY - 42;
        intr.playerVy = 0;
        intr.onGround = true;
      }
    } else if (room === 'STORAGE') {
      const catwalkY = INTERIOR_FLOOR_Y - 108;
      if (
        intr.playerX + 22 > 260 &&
        intr.playerX < 520 &&
        intr.playerVy >= 0 &&
        prevBottom <= catwalkY + 14 &&
        intr.playerY + 42 >= catwalkY
      ) {
        intr.playerY = catwalkY - 42;
        intr.playerVy = 0;
        intr.onGround = true;
      }
    }

    if (world.crisis?.kind === 'SCRUBBER') {
      p.radiation = Math.min(100, p.radiation + 2.0 * clampedDt);
    }
  }

  if (intr.playerY + 42 >= INTERIOR_FLOOR_Y) {
    intr.playerY = INTERIOR_FLOOR_Y - 42;
    intr.playerVy = 0;
    intr.onGround = true;
  }

  // Helpful Survivors walking inside their assigned Bunker rooms
  if (world.scene === 'BUNKER_INTERIOR') {
    const locals = world.survivors.filter(
      (s) =>
        s.status === 'IN_BUNKER' &&
        (s.homeBunkerId ?? 'bunker_04') === world.activeBunkerId &&
        getSurvivorAssignedRoom(s.id) === room
    );
    for (const s of locals) {
      if (s.interiorX === undefined || s.interiorX > roomWidth - 110) {
        s.interiorX = 280 + Math.random() * (roomWidth - 420);
      }
      if (s.interiorTargetX === undefined || s.interiorTargetX > roomWidth - 110) {
        s.interiorTargetX = 240 + Math.random() * (roomWidth - 360);
      }
      if (s.interiorPauseTimer === undefined) s.interiorPauseTimer = 0.5;
      if (s.interiorSpeechTimer && s.interiorSpeechTimer > 0) {
        s.interiorSpeechTimer -= clampedDt;
        if (s.interiorSpeechTimer <= 0) s.interiorSpeech = null;
      }

      if (s.interiorPauseTimer > 0) {
        s.interiorPauseTimer -= clampedDt;
        if (s.interiorPauseTimer <= 0) {
          s.interiorTargetX = 210 + Math.random() * (roomWidth - 340);
          if (Math.random() < 0.35) {
            s.interiorSpeech =
              BUNKER_QUOTES[Math.floor(Math.random() * BUNKER_QUOTES.length)];
            s.interiorSpeechTimer = 3.2;
          }
        }
      } else {
        const dx = s.interiorTargetX - s.interiorX;
        if (Math.abs(dx) < 8) {
          s.interiorPauseTimer = 1.4 + Math.random() * 2.4;
        } else {
          s.interiorFacing = dx > 0 ? 1 : -1;
          s.interiorX += s.interiorFacing * 64 * clampedDt;
        }
      }
    }
  }

  // Shopkeeper walking behind counter
  if (world.scene === 'SHOP_INTERIOR' && world.activeShopId) {
    if (intr.keeperSpeechTimer > 0) {
      intr.keeperSpeechTimer -= clampedDt;
      if (intr.keeperSpeechTimer <= 0) intr.keeperSpeech = null;
    }
    if (intr.keeperPause > 0) {
      intr.keeperPause -= clampedDt;
      if (intr.keeperPause <= 0) {
        intr.keeperDir = intr.keeperDir === 1 ? -1 : 1;
        if (Math.random() < 0.45) {
          const lines = SHOP_GREETINGS[world.activeShopId];
          intr.keeperSpeech = lines[Math.floor(Math.random() * lines.length)];
          intr.keeperSpeechTimer = 3.2;
        }
      }
    } else {
      intr.keeperX += intr.keeperDir * 44 * clampedDt;
      if (intr.keeperX <= 620) {
        intr.keeperX = 620;
        intr.keeperPause = 1.6 + Math.random() * 1.8;
      } else if (intr.keeperX >= 800) {
        intr.keeperX = 800;
        intr.keeperPause = 1.6 + Math.random() * 1.8;
      }
    }
  }

  // Room-specific interactive doors & stations!
  let interaction: TownInteraction | null = null;
  const px = intr.playerX;

  if (world.scene === 'TENT_INTERIOR') {
    if (px <= 105) {
      interaction = {kind: 'EXIT_INTERIOR', label: 'Exit Left (West Desert)'};
    } else if (px >= TENT_ROOM_WIDTH - 115) {
      interaction = {kind: 'EXIT_INTERIOR', label: 'Exit Right (East Desert)'};
    } else if (px >= 165 && px <= 275) {
      interaction = {kind: 'TENT_STORAGE', label: 'Tent Storage & Upgrades'};
    } else if (px >= 295 && px <= 405) {
      const cd = Math.ceil(p.sleepCooldownTimer ?? 0);
      interaction = {
        kind: 'SLEEP_TENT',
        label: cd > 0 ? `Sleep Mat (${cd}s)` : 'Sleep in Bedroll (Next Day)',
      };
    }
  } else if (world.scene === 'SHOP_INTERIOR' && world.activeShopId) {
    if (px <= 145) {
      interaction = {kind: 'EXIT_INTERIOR', label: 'Exit to Street'};
    } else if (px >= 565) {
      interaction = {
        kind: 'SHOP_COUNTER',
        shopId: world.activeShopId,
        label: 'Trade at Counter',
      };
    }
  } else if (world.scene === 'BUNKER_INTERIOR') {
    if (room === 'HALL') {
      if (px <= 130) {
        interaction = {kind: 'EXIT_INTERIOR', label: 'Exit to Town'};
      } else if (px >= 135 && px <= 485) {
        if (px >= 405) {
          interaction = {
            kind: 'SUIT_DOCK',
            label: p.powerBankInBunker
              ? 'Power Bank Dock (In Bunker · Press E to Manage)'
              : 'Power Bank Dock (Empty Cradle · Press E to Manage)',
          };
        } else {
          const sIdx = Math.max(0, Math.min(4, Math.floor((px - 140) / 54)));
          const oId = ALL_STATION_OUTFITS[sIdx];
          const oName = OUTFITS[oId]?.name ?? 'Suit';
          const isWearing = p.equippedOutfit === oId;
          const suitChg = Math.round(p.suitCharges?.[oId] ?? 0);
          interaction = {
            kind: 'SUIT_DOCK',
            label: `Suit Station #${sIdx + 1}: ${oName} (${isWearing ? 'Wearing · Press E to Dock' : `Docked ${suitChg}% · Press E to Swap`})`,
          };
        }
      } else {
        const nearDoor = HALL_DOORS.find(
          (d) => Math.abs(px + 13 - (d.x + 32)) < 46
        );
        if (nearDoor) {
          interaction = {
            kind: 'ENTER_BUNKER_ROOM',
            room: nearDoor.room,
            label: `Enter ${nearDoor.shortTitle}`,
          };
        }
      }
    } else {
      // Sub-rooms: left door always leads back to Main Hall
      if (px <= 135) {
        interaction = {
          kind: 'ENTER_BUNKER_ROOM',
          room: 'HALL',
          label: 'Back to Main Hall',
        };
      } else if (room === 'QUARTERS') {
        if (px >= 270 && px <= 500) {
          const sleepCd = Math.ceil(p.sleepCooldownTimer ?? 0);
          interaction = {
            kind: 'SLEEP_BUNK',
            label: sleepCd > 0 ? `Resting Cooldown (${sleepCd}s)` : 'Sleep (Next Day)',
          };
        } else if (px >= 645 && px <= 780) {
          interaction = {kind: 'WARDROBE', label: 'Outfits Locker'};
        }
      } else if (room === 'CAFETERIA') {
        if (px >= 470 && px <= 720) {
          interaction = {kind: 'CAFETERIA', label: 'Eat & Drink Water'};
        }
      } else if (room === 'MEDBAY') {
        if (px >= 460 && px <= 720) {
          interaction = {kind: 'MEDBAY', label: 'Medical Treatment'};
        }
      } else if (room === 'STORAGE') {
        if (px >= 520 && px <= 730) {
          interaction = {kind: 'BUNKER_TERMINAL', label: 'Storage & Upgrades'};
        }
      } else if (room === 'GENERATOR') {
        if (world.crisis && px >= 440 && px <= 680) {
          interaction = {
            kind: 'REPAIR_BUNKER',
            label: `Repair ${world.crisis.title}`,
          };
        } else if (px >= 690 && px <= 850) {
          interaction = {kind: 'SUIT_DOCK', label: 'Aux Suit Charger'};
        }
      }
    }

    // If not at a door or fixed console, check nearby helpful NPC in this room
    if (!interaction) {
      const locals = world.survivors.filter(
        (s) =>
          s.status === 'IN_BUNKER' &&
          (s.homeBunkerId ?? 'bunker_04') === world.activeBunkerId &&
          getSurvivorAssignedRoom(s.id) === room
      );
      const near = locals.find(
        (s) => Math.abs((s.interiorX ?? 400) - px) < 52
      );
      if (near) {
        interaction = {
          kind: 'TALK_SURVIVOR',
          survivorId: near.id,
          label: `Help: ${near.name}`,
        };
      }
    }
  }

  world.activeInteraction = interaction;

  if (input.interactJustPressed && interaction) {
    switch (interaction.kind) {
      case 'EXIT_INTERIOR':
        exitInteriorScene(world);
        return;
      case 'ENTER_BUNKER_ROOM':
        switchBunkerRoom(world, interaction.room);
        return;
      case 'SLEEP_BUNK':
        callbacks.onSleepBunk();
        return;
      case 'SUIT_DOCK':
        callbacks.onRechargeSuit();
        return;
      case 'WARDROBE':
        callbacks.onOpenWardrobe();
        return;
      case 'CAFETERIA':
        callbacks.onUseCafeteria();
        return;
      case 'MEDBAY':
        callbacks.onUseMedbay();
        return;
      case 'BUNKER_TERMINAL':
        callbacks.onOpenBunkerTerminal();
        return;
      case 'REPAIR_BUNKER':
        callbacks.onRepairCrisis();
        return;
      case 'TALK_SURVIVOR':
        callbacks.onTriggerSurvivorPerk(interaction.survivorId);
        return;
      case 'SHOP_COUNTER':
        callbacks.onOpenShopCounter(interaction.shopId);
        return;
      case 'TENT_STORAGE':
        callbacks.onOpenTentStorage?.();
        return;
      case 'SLEEP_TENT':
        callbacks.onSleepTent?.();
        return;
    }
  }

  const targetCam = Math.max(
    0,
    Math.min(roomWidth - viewportWidth, intr.playerX - viewportWidth * 0.45)
  );
  world.cameraX += (targetCam - world.cameraX) * Math.min(1, clampedDt * 8);
  world.cameraY = 0;
}

export function renderInterior(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  viewW: number,
  viewH: number
) {
  const now = performance.now() / 1000;
  const intr = world.interior;
  const p = world.player;
  const outfit = OUTFITS[p.equippedOutfit];
  const isBunker = world.scene === 'BUNKER_INTERIOR';
  const isTent = world.scene === 'TENT_INTERIOR';
  const room: BunkerRoomId = intr.bunkerRoom ?? 'HALL';

  const roomWidth = isTent
    ? TENT_ROOM_WIDTH
    : !isBunker
    ? SHOP_ROOM_WIDTH
    : room === 'HALL'
    ? BUNKER_HALL_WIDTH
    : BUNKER_SUBROOM_WIDTH;

  const camX = viewW >= roomWidth ? -(viewW - roomWidth) / 2 : world.cameraX;

  ctx.fillStyle = isTent ? '#1A130D' : '#0B0D0F';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(-camX, 0);

  if (isTent) {
    renderTentRoomScene(ctx, world, roomWidth, now);
  } else if (isBunker) {
    renderBunkerRoomScene(ctx, world, room, roomWidth, now);
  } else {
    renderStockedShop(ctx, world, roomWidth, now);
  }

  // Draw player: normal human in Chapter 2, radiation suit in Chapter 1
  if (world.chapter === 2) {
    drawHumanSprite(ctx, intr.playerX + 13, intr.playerY + 21, intr.playerFacing, {
      vx: intr.playerVx,
      onGround: intr.onGround,
      animTime: intr.animTime,
      shirtColor: '#D97706',
      pantsColor: '#334155',
      hairColor: '#3E2723',
      toolTier: world.desertToolTier ?? 1,
      swingTimer: p.attackTimer,
      showTool: true,
    });
  } else {
    ctx.save();
    ctx.translate(intr.playerX + 13, intr.playerY + 21);
    ctx.scale(intr.playerFacing, 1);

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
      Math.abs(intr.playerVx) > 20 && intr.onGround
        ? Math.sin(intr.animTime * 6) * 6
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
    ctx.restore();
  }

  if (world.activeCharging && world.scene === 'BUNKER_INTERIOR') {
    const px = intr.playerX + 13;
    const py = intr.playerY - 46;
    if (world.activeCharging.target === 'BUNKER_DOCK') {
      const isBank = world.activeCharging.label.includes('Power Bank');
      const outfitIdx = ALL_STATION_OUTFITS.indexOf(p.equippedOutfit);
      const dockX =
        room === 'GENERATOR'
          ? 760
          : isBank
          ? 442
          : 168 + (outfitIdx >= 0 ? outfitIdx : 0) * 54;
      ctx.strokeStyle = isBank ? '#38BDF8' : '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(dockX, INTERIOR_FLOOR_Y - 55);
      ctx.lineTo(px, intr.playerY + 18);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(17, 19, 21, 0.94)';
    ctx.fillRect(px - 75, py - 16, 150, 22);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px - 75, py - 16, 150, 22);
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(
      px - 71,
      py - 2,
      142 * Math.max(0, Math.min(1, world.activeCharging.progress)),
      4
    );
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${world.activeCharging.label} ${Math.round(world.activeCharging.progress * 100)}%`,
      px,
      py - 5
    );
  }

  if (world.activeInteraction) {
    const px = intr.playerX + 13;
    const py = intr.playerY - 26;
    ctx.fillStyle = 'rgba(17, 19, 21, 0.92)';
    ctx.fillRect(px - 80, py - 18, 160, 22);
    ctx.strokeStyle = '#E59838';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px - 80, py - 18, 160, 22);
    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 11px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${world.activeInteraction.label} [E]`, px, py - 3);
  }

  ctx.restore();

  // Crisp airlock transition fade when entering through a door
  if (world.transitionTimer && world.transitionTimer > 0) {
    ctx.fillStyle = `rgba(9, 11, 13, ${Math.min(1, world.transitionTimer * 4)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

function drawRoomShell(
  ctx: CanvasRenderingContext2D,
  roomWidth: number,
  wallColor: string,
  accent: string,
  title: string,
  crisisActive: boolean,
  now: number
) {
  ctx.fillStyle = wallColor;
  ctx.fillRect(24, 95, roomWidth - 48, INTERIOR_FLOOR_Y - 95);

  // Subtle wall paneling lines
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let x = 90; x < roomWidth - 40; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 95);
    ctx.lineTo(x, INTERIOR_FLOOR_Y);
    ctx.stroke();
  }

  // Ceiling & thick armored walls + floor
  ctx.fillStyle = '#2A2F36';
  ctx.fillRect(0, 75, roomWidth, 24);
  ctx.fillRect(0, 75, 28, INTERIOR_FLOOR_Y - 75);
  ctx.fillRect(roomWidth - 28, 75, 28, INTERIOR_FLOOR_Y - 75);

  ctx.fillStyle = '#262B31';
  ctx.fillRect(0, INTERIOR_FLOOR_Y, roomWidth, 120);
  ctx.fillStyle = accent;
  ctx.fillRect(0, INTERIOR_FLOOR_Y, roomWidth, 4);

  // Room plaque
  ctx.fillStyle = '#111315';
  ctx.fillRect(160, 114, 240, 26);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(160, 114, 240, 26);
  ctx.fillStyle = '#F3EFE6';
  ctx.font = '700 13px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title.toUpperCase(), 280, 132);

  // Overhead lamps
  for (let lx = 200; lx < roomWidth - 100; lx += 300) {
    ctx.fillStyle = '#4B5563';
    ctx.fillRect(lx - 2, 99, 4, 20);
    const redAlert = crisisActive && Math.sin(now * 6) > 0;
    ctx.fillStyle = redAlert ? '#EF4444' : accent;
    ctx.fillRect(lx - 10, 119, 20, 6);
    const glow = ctx.createRadialGradient(lx, 125, 6, lx, 200, 180);
    glow.addColorStop(
      0,
      redAlert ? 'rgba(239, 68, 68, 0.24)' : `${accent}2E`
    );
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 180, 99, 360, 320);
  }
}

function drawDoorFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  label: string,
  accent: string,
  alertBlink = false
) {
  ctx.fillStyle = '#2B3037';
  ctx.fillRect(x, INTERIOR_FLOOR_Y - 114, 68, 114);
  ctx.fillStyle = '#1A1E24';
  ctx.fillRect(x + 6, INTERIOR_FLOOR_Y - 106, 56, 106);
  ctx.strokeStyle = alertBlink ? '#EF4444' : accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 6, INTERIOR_FLOOR_Y - 106, 56, 106);

  // Door window & handle
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(x + 20, INTERIOR_FLOOR_Y - 88, 28, 26);
  ctx.fillStyle = alertBlink ? '#EF4444' : `${accent}88`;
  ctx.fillRect(x + 23, INTERIOR_FLOOR_Y - 85, 22, 20);
  ctx.fillStyle = '#E59838';
  ctx.fillRect(x + 50, INTERIOR_FLOOR_Y - 52, 6, 14);

  // Header sign
  ctx.fillStyle = '#111315';
  ctx.fillRect(x - 10, INTERIOR_FLOOR_Y - 138, 88, 18);
  ctx.strokeStyle = alertBlink ? '#EF4444' : accent;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x - 10, INTERIOR_FLOOR_Y - 138, 88, 18);
  ctx.fillStyle = alertBlink ? '#FCA5A5' : '#F3EFE6';
  ctx.font = '700 10px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + 34, INTERIOR_FLOOR_Y - 125);
}

function drawBunkerChargingStationWall(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  now: number
) {
  const p = world.player;
  const suitMax = getSuitMaxCharge(world.upgrades);
  const bankMax = getPowerBankMax(world.upgrades);
  const startX = 145;
  const boxW = 46;
  const boxH = 96;
  const boxY = INTERIOR_FLOOR_Y - 104;
  const isCharging = world.activeCharging?.target === 'BUNKER_DOCK';

  // Backing Wall Plate for all 6 stations (5 suits + 1 power bank)
  ctx.fillStyle = '#16191E';
  ctx.fillRect(startX - 10, boxY - 26, 6 * 54 + 14, boxH + 34);
  ctx.strokeStyle = '#2B323B';
  ctx.lineWidth = 2;
  ctx.strokeRect(startX - 10, boxY - 26, 6 * 54 + 14, boxH + 34);

  // Industrial top hazard / title strip
  ctx.fillStyle = '#0F1215';
  ctx.fillRect(startX - 8, boxY - 24, 6 * 54 + 10, 16);
  ctx.fillStyle = '#F59E0B';
  ctx.font = '700 9px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AIRLOCK SUIT & POWER BANK CHARGING DOCKS', startX + 3 * 54 - 3, boxY - 13);

  // Power conduits running down into each station box
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  for (let c = 0; c < 6; c++) {
    const cx = startX + c * 54 + boxW / 2;
    ctx.beginPath();
    ctx.moveTo(cx, boxY - 26);
    ctx.lineTo(cx, boxY);
    ctx.stroke();
  }

  // 1. Draw 5 Suit Stations (Boxes)
  for (let i = 0; i < ALL_STATION_OUTFITS.length; i++) {
    const id = ALL_STATION_OUTFITS[i];
    const o = OUTFITS[id];
    const bx = startX + i * 54;
    const isEquipped = p.equippedOutfit === id;
    const isOwned = p.ownedOutfits.includes(id);
    const charge = Math.round(p.suitCharges?.[id] ?? (id === 'SCAVENGER_COAT' ? 100 : suitMax));
    const powerBankActive = Boolean(p.powerBankInBunker && (p.powerBankCharge ?? 0) < bankMax);
    const isSuitCharging = isOwned && !isEquipped && o.usesCharge && charge < suitMax && !powerBankActive && world.crisis?.kind !== 'GENERATOR';

    // Recessed Wall Box / Locker
    ctx.fillStyle = '#0E1114';
    ctx.fillRect(bx, boxY, boxW, boxH);
    ctx.strokeStyle = isEquipped ? '#38BDF8' : isOwned ? '#3B424D' : '#22272E';
    ctx.lineWidth = isEquipped ? 2 : 1.5;
    ctx.strokeRect(bx, boxY, boxW, boxH);

    // Box top header label (#1 - #5)
    ctx.fillStyle = isEquipped ? '#0284C7' : '#1A212B';
    ctx.fillRect(bx, boxY, boxW, 14);
    ctx.fillStyle = isEquipped ? '#BAE6FD' : '#94A3B8';
    ctx.font = '700 8.5px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`#${i + 1} ${o.name.split(' ')[0]}`, bx + boxW / 2, boxY + 10);

    // Overhead station lamp / LED
    const pulse = isSuitCharging ? 0.5 + 0.5 * Math.sin(now * 6) : 0;
    ctx.fillStyle = isSuitCharging ? `rgba(16, 185, 129, ${0.4 + pulse * 0.6})` : isOwned && !isEquipped ? '#10B981' : isEquipped ? '#38BDF8' : '#64748B';
    ctx.beginPath();
    ctx.arc(bx + boxW / 2, boxY + 18, 2.5, 0, Math.PI * 2);
    ctx.fill();

    if (isEquipped) {
      // EMPTY BOX! Player is wearing this costume
      // Empty coat hanger dangling from top bar
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx + boxW / 2, boxY + 22);
      ctx.lineTo(bx + boxW / 2 - 8, boxY + 30);
      ctx.lineTo(bx + boxW / 2 + 8, boxY + 30);
      ctx.closePath();
      ctx.stroke();

      // Open empty docking clamps
      ctx.fillStyle = '#334155';
      ctx.fillRect(bx + 4, boxY + 50, 6, 8);
      ctx.fillRect(bx + boxW - 10, boxY + 50, 6, 8);

      // Hanging unplugged charging cable
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx + 7, boxY + 20);
      ctx.lineTo(bx + 10, boxY + 44);
      ctx.lineTo(bx + 6, boxY + 62);
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = '600 7.5px "JetBrains Mono", monospace';
      ctx.fillText('[EMPTY]', bx + boxW / 2, boxY + 54);
      ctx.fillStyle = '#38BDF8';
      ctx.font = '700 8px "Barlow Condensed", sans-serif';
      ctx.fillText('WEARING', bx + boxW / 2, boxY + 86);
    } else if (isOwned) {
      // COSTUME STORED IN DOCK
      // Costume jacket hanging inside
      ctx.fillStyle = o.jacketColor;
      ctx.fillRect(bx + 11, boxY + 30, 24, 26);
      // Visor / helmet
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(bx + 16, boxY + 22, 14, 10);
      ctx.fillStyle = o.visorColor;
      ctx.fillRect(bx + 20, boxY + 24, 8, 4);

      // Connected charging umbilical cable
      ctx.strokeStyle = isSuitCharging ? '#10B981' : '#F59E0B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 6, boxY + 18);
      ctx.lineTo(bx + 17, boxY + 38);
      ctx.stroke();

      // Bottom battery charge gauge
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(bx + 4, boxY + 70, boxW - 8, 5);
      const ratio = Math.max(0, Math.min(1, charge / suitMax));
      ctx.fillStyle = ratio > 0.5 ? '#10B981' : ratio > 0.2 ? '#F59E0B' : '#EF4444';
      ctx.fillRect(bx + 5, boxY + 71, (boxW - 10) * ratio, 3);

      ctx.fillStyle = isSuitCharging ? '#34D399' : '#94A3B8';
      ctx.font = '700 8px "Barlow Condensed", sans-serif';
      ctx.fillText(isSuitCharging ? `CHARGING ${charge}%` : `DOCKED ${charge}%`, bx + boxW / 2, boxY + 86);
    } else {
      // Locked / Not yet acquired
      ctx.fillStyle = '#16191E';
      ctx.fillRect(bx + 6, boxY + 26, boxW - 12, 46);
      ctx.strokeStyle = '#2B3037';
      ctx.strokeRect(bx + 6, boxY + 26, boxW - 12, 46);
      ctx.fillStyle = '#525B67';
      ctx.font = '600 7.5px "JetBrains Mono", monospace';
      ctx.fillText('LOCKED', bx + boxW / 2, boxY + 52);
    }
  }

  // 2. Station 6: Power Bank Wall Cradle / Box
  const pbx = startX + 5 * 54;
  const inBunker = Boolean(p.powerBankInBunker);
  const bankCharge = Math.round(p.powerBankCharge ?? 0);
  const isBankCharging = inBunker && bankCharge < bankMax && world.crisis?.kind !== 'GENERATOR';

  ctx.fillStyle = '#0E1114';
  ctx.fillRect(pbx, boxY, boxW, boxH);
  ctx.strokeStyle = inBunker ? '#38BDF8' : '#F59E0B';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pbx, boxY, boxW, boxH);

  // Box header label
  ctx.fillStyle = inBunker ? '#0369A1' : '#78350F';
  ctx.fillRect(pbx, boxY, boxW, 14);
  ctx.fillStyle = '#F3EFE6';
  ctx.font = '700 8.5px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PWR BANK', pbx + boxW / 2, boxY + 10);

  // Status LED
  const bankPulse = isBankCharging ? 0.5 + 0.5 * Math.sin(now * 6) : 0;
  ctx.fillStyle = isBankCharging ? `rgba(56, 189, 248, ${0.4 + bankPulse * 0.6})` : inBunker ? '#38BDF8' : '#78350F';
  ctx.beginPath();
  ctx.arc(pbx + boxW / 2, boxY + 18, 2.5, 0, Math.PI * 2);
  ctx.fill();

  if (inBunker) {
    // POWER BANK IS DOCKED IN THE WALL BOX!
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(pbx + 8, boxY + 26, 30, 40);
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(pbx + 10, boxY + 28, 26, 36);

    // Cyan glowing LED charge bars
    const bRatio = Math.max(0, Math.min(1, bankCharge / (bankMax || 60)));
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(pbx + 13, boxY + 34, 20 * bRatio, 4);
    ctx.fillRect(pbx + 13, boxY + 42, 20 * bRatio, 4);

    // Wall charging cables plugged in
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pbx + 8, boxY + 18);
    ctx.lineTo(pbx + 23, boxY + 28);
    ctx.stroke();

    ctx.fillStyle = isBankCharging ? '#38BDF8' : '#7DD3FC';
    ctx.font = '700 8px "Barlow Condensed", sans-serif';
    ctx.fillText(isBankCharging ? `CHARGING ${bankCharge}%` : `DOCKED ${bankCharge}%`, pbx + boxW / 2, boxY + 86);
  } else {
    // EMPTY BOX! Player took the power bank into field gear!
    ctx.fillStyle = '#D97706';
    ctx.fillRect(pbx + 14, boxY + 45, 5, 10);
    ctx.fillRect(pbx + 27, boxY + 45, 5, 10);

    ctx.fillStyle = '#64748B';
    ctx.font = '600 7.5px "JetBrains Mono", monospace';
    ctx.fillText('[EMPTY]', pbx + boxW / 2, boxY + 38);
    ctx.fillStyle = '#F59E0B';
    ctx.font = '700 8px "Barlow Condensed", sans-serif';
    ctx.fillText('CARRIED', pbx + boxW / 2, boxY + 86);
  }
}

function renderBunkerRoomScene(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  room: BunkerRoomId,
  roomWidth: number,
  now: number
) {
  const bunker = world.bunkers.find((b) => b.id === world.activeBunkerId);
  const crisisActive = Boolean(world.crisis);

  if (room === 'HALL') {
    drawRoomShell(
      ctx,
      roomWidth,
      '#181B20',
      '#E59838',
      `${bunker?.name ?? 'Shelter 04'} · Main Corridor`,
      crisisActive,
      now
    );

    // Airlock Exit to Town
    drawDoorFrame(ctx, 56, 'EXIT TO TOWN', '#E59838');

    // 5 Wall Suit Charging Station Boxes & Power Bank Cradle beside Exit
    drawBunkerChargingStationWall(ctx, world, now);

    // 5 Real Armored Room Doors leading to separate room scenes!
    for (const d of HALL_DOORS) {
      const blink =
        d.room === 'GENERATOR' && crisisActive && Math.sin(now * 7) > 0;
      drawDoorFrame(ctx, d.x, d.shortTitle, d.accent, blink);
    }
  } else if (room === 'QUARTERS') {
    drawRoomShell(
      ctx,
      roomWidth,
      '#1D1B24',
      '#A78BFA',
      'Living Quarters & Outfits',
      crisisActive,
      now
    );
    drawDoorFrame(ctx, 56, 'MAIN HALL', '#E59838');

    // Warm rug under bunk beds
    ctx.fillStyle = '#4C1D95';
    ctx.fillRect(250, INTERIOR_FLOOR_Y - 4, 280, 4);

    // Double-Decker Bunk Beds (jumpable top bunk!)
    ctx.fillStyle = '#6B4F35';
    ctx.fillRect(260, INTERIOR_FLOOR_Y - 102, 255, 10);
    ctx.fillRect(260, INTERIOR_FLOOR_Y - 46, 255, 10);
    ctx.fillStyle = '#4A3623';
    ctx.fillRect(260, INTERIOR_FLOOR_Y - 126, 8, 126);
    ctx.fillRect(385, INTERIOR_FLOOR_Y - 126, 8, 126);
    ctx.fillRect(507, INTERIOR_FLOOR_Y - 126, 8, 126);
    // Mattresses & pillows
    ctx.fillStyle = '#8FA39B';
    ctx.fillRect(272, INTERIOR_FLOOR_Y - 112, 108, 10);
    ctx.fillRect(398, INTERIOR_FLOOR_Y - 112, 104, 10);
    ctx.fillRect(272, INTERIOR_FLOOR_Y - 56, 108, 10);
    ctx.fillRect(398, INTERIOR_FLOOR_Y - 56, 104, 10);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(276, INTERIOR_FLOOR_Y - 118, 24, 6);
    ctx.fillRect(276, INTERIOR_FLOOR_Y - 62, 24, 6);
    ctx.fillStyle = '#DDD6FE';
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SLEEP BUNK [NEXT DAY]', 388, INTERIOR_FLOOR_Y - 134);

    // Bedside lamp
    ctx.fillStyle = '#475569';
    ctx.fillRect(550, INTERIOR_FLOOR_Y - 42, 34, 42);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(558, INTERIOR_FLOOR_Y - 64, 18, 14);

    // Outfits Wardrobe Locker
    ctx.fillStyle = '#334155';
    ctx.fillRect(675, INTERIOR_FLOOR_Y - 118, 86, 118);
    ctx.strokeStyle = '#A78BFA';
    ctx.lineWidth = 2;
    ctx.strokeRect(679, INTERIOR_FLOOR_Y - 114, 78, 110);
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(694, INTERIOR_FLOOR_Y - 94, 18, 42);
    ctx.fillStyle = '#3B82F6';
    ctx.fillRect(722, INTERIOR_FLOOR_Y - 94, 18, 42);
    ctx.fillStyle = '#DDD6FE';
    ctx.fillText('OUTFITS LOCKER', 718, INTERIOR_FLOOR_Y - 126);
  } else if (room === 'CAFETERIA') {
    drawRoomShell(
      ctx,
      roomWidth,
      '#201B16',
      '#F59E0B',
      'Cafeteria & Water Purifier',
      crisisActive,
      now
    );
    drawDoorFrame(ctx, 56, 'MAIN HALL', '#E59838');

    // Dining Tables
    for (const tx of [235, 395]) {
      ctx.fillStyle = '#78553A';
      ctx.fillRect(tx, INTERIOR_FLOOR_Y - 36, 110, 8);
      ctx.fillRect(tx + 14, INTERIOR_FLOOR_Y - 28, 8, 28);
      ctx.fillRect(tx + 88, INTERIOR_FLOOR_Y - 28, 8, 28);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(tx + 24, INTERIOR_FLOOR_Y - 44, 18, 8);
      ctx.fillStyle = '#38B2AC';
      ctx.fillRect(tx + 68, INTERIOR_FLOOR_Y - 48, 10, 12);
    }

    // Kitchen Counter + Animated Bubbling Water Purifier Columns
    ctx.fillStyle = '#475569';
    ctx.fillRect(545, INTERIOR_FLOOR_Y - 78, 95, 78);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(560, INTERIOR_FLOOR_Y - 94, 28, 16); // Soup pot
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(675, INTERIOR_FLOOR_Y - 135, 75, 135);
    ctx.fillStyle = '#5EEAD4';
    ctx.fillRect(688, INTERIOR_FLOOR_Y - 115, 49, 80);
    // Animated water bubbles
    ctx.fillStyle = '#CCFBF1';
    for (let b = 0; b < 5; b++) {
      const by =
        INTERIOR_FLOOR_Y - 42 - ((now * 32 + b * 16) % 68);
      ctx.beginPath();
      ctx.arc(698 + b * 8, by, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KITCHEN & WATER PURIFIER', 640, INTERIOR_FLOOR_Y - 144);
  } else if (room === 'MEDBAY') {
    drawRoomShell(
      ctx,
      roomWidth,
      '#152023',
      '#F87171',
      'Medical Help Bay',
      crisisActive,
      now
    );
    drawDoorFrame(ctx, 56, 'MAIN HALL', '#E59838');

    // Red Cross Wall Emblem
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(430, 165, 58, 58);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(452, 174, 14, 40);
    ctx.fillRect(439, 187, 40, 14);

    // Hospital Triage Beds
    for (const bx of [240, 385]) {
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(bx, INTERIOR_FLOOR_Y - 34, 105, 10);
      ctx.fillRect(bx + 6, INTERIOR_FLOOR_Y - 24, 6, 24);
      ctx.fillRect(bx + 92, INTERIOR_FLOOR_Y - 24, 6, 24);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(bx + 6, INTERIOR_FLOOR_Y - 42, 92, 8);
    }

    // Animated EKG Heartbeat Monitor + Medicine Cabinet
    ctx.fillStyle = '#334155';
    ctx.fillRect(545, INTERIOR_FLOOR_Y - 96, 70, 96);
    ctx.fillStyle = '#090D11';
    ctx.fillRect(553, INTERIOR_FLOOR_Y - 88, 54, 34);
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x <= 50; x += 2) {
      const phase = (x + now * 35) % 25;
      const spike = phase > 10 && phase < 14 ? -10 : phase === 15 ? 7 : 0;
      const py = INTERIOR_FLOOR_Y - 71 + spike;
      if (x === 0) ctx.moveTo(555 + x, py);
      else ctx.lineTo(555 + x, py);
    }
    ctx.stroke();

    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(640, INTERIOR_FLOOR_Y - 124, 96, 124);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(681, INTERIOR_FLOOR_Y - 98, 14, 34);
    ctx.fillRect(671, INTERIOR_FLOOR_Y - 88, 34, 14);
    ctx.fillStyle = '#FCA5A5';
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MEDICAL TREATMENT STATION', 640, INTERIOR_FLOOR_Y - 134);
  } else if (room === 'STORAGE') {
    drawRoomShell(
      ctx,
      roomWidth,
      '#191D21',
      '#34D399',
      'Storage & Armory',
      crisisActive,
      now
    );
    drawDoorFrame(ctx, 56, 'MAIN HALL', '#E59838');

    // Steel catwalk + Supply Crates
    ctx.fillStyle = '#3F4650';
    ctx.fillRect(260, INTERIOR_FLOOR_Y - 108, 260, 10);
    ctx.fillRect(260, INTERIOR_FLOOR_Y - 108, 8, 108);
    ctx.fillRect(512, INTERIOR_FLOOR_Y - 108, 8, 108);

    ctx.fillStyle = '#B45309';
    ctx.fillRect(280, INTERIOR_FLOOR_Y - 38, 42, 38);
    ctx.fillStyle = '#475569';
    ctx.fillRect(332, INTERIOR_FLOOR_Y - 46, 48, 46);
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(390, INTERIOR_FLOOR_Y - 36, 36, 36);

    // Live Wall Weapon Rack displaying every weapon you've unlocked!
    ctx.fillStyle = '#272C33';
    ctx.fillRect(275, INTERIOR_FLOOR_Y - 185, 230, 56);
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(275, INTERIOR_FLOOR_Y - 185, 230, 56);
    world.player.ownedWeapons.forEach((wId, i) => {
      const w = WEAPONS[wId];
      ctx.fillStyle = w.color;
      ctx.fillRect(292 + i * 34, INTERIOR_FLOOR_Y - 162, 24, 8);
    });

    // Armory Command Terminal
    ctx.fillStyle = '#334155';
    ctx.fillRect(565, INTERIOR_FLOOR_Y - 94, 110, 94);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(580, INTERIOR_FLOOR_Y - 82, 80, 40);
    ctx.fillStyle = '#34D399';
    ctx.fillRect(588, INTERIOR_FLOOR_Y - 75, 64, 26);
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STORAGE & UPGRADES TERMINAL', 620, INTERIOR_FLOOR_Y - 104);
  } else if (room === 'GENERATOR') {
    drawRoomShell(
      ctx,
      roomWidth,
      '#1A1619',
      crisisActive ? '#EF4444' : '#38BDF8',
      'Generator & Air Scrubber Core',
      crisisActive,
      now
    );
    drawDoorFrame(ctx, 56, 'MAIN HALL', '#E59838');

    // Giant Turbine & Air Scrubber Rotor
    ctx.fillStyle = '#374151';
    ctx.fillRect(340, INTERIOR_FLOOR_Y - 145, 250, 145);
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(365, INTERIOR_FLOOR_Y - 122, 84, 84);

    ctx.save();
    ctx.translate(407, INTERIOR_FLOOR_Y - 80);
    ctx.rotate(crisisActive ? now * 0.45 : now * 5.2);
    ctx.fillStyle = crisisActive ? '#EF4444' : '#38BDF8';
    ctx.fillRect(-30, -5, 60, 10);
    ctx.fillRect(-5, -30, 10, 60);
    ctx.restore();

    // Repair Console
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(475, INTERIOR_FLOOR_Y - 84, 86, 84);
    ctx.fillStyle = crisisActive ? '#EF4444' : '#34D399';
    ctx.fillRect(488, INTERIOR_FLOOR_Y - 72, 60, 26);

    ctx.fillStyle = crisisActive ? '#FCA5A5' : '#93C5FD';
    ctx.font = '700 11px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      crisisActive ? `CRITICAL FAILURE: ${world.crisis?.title}` : 'CORE ONLINE',
      465,
      INTERIOR_FLOOR_Y - 154
    );

    // Aux Suit Charger
    ctx.fillStyle = '#29323D';
    ctx.fillRect(720, INTERIOR_FLOOR_Y - 115, 80, 115);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.strokeRect(724, INTERIOR_FLOOR_Y - 111, 72, 107);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(748, INTERIOR_FLOOR_Y - 88, 24, 34);
    ctx.fillStyle = '#93C5FD';
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.fillText('AUX SUIT CHARGER', 760, INTERIOR_FLOOR_Y - 122);
  }

  // Walking Helpful Survivors assigned to THIS room!
  const locals = world.survivors.filter(
    (s) =>
      s.status === 'IN_BUNKER' &&
      (s.homeBunkerId ?? 'bunker_04') === world.activeBunkerId &&
      getSurvivorAssignedRoom(s.id) === room
  );

  for (const s of locals) {
    const sx = Math.min(roomWidth - 110, Math.max(170, s.interiorX ?? 340));
    const sy = INTERIOR_FLOOR_Y - s.h;
    const walking = (s.interiorPauseTimer ?? 0) <= 0;

    ctx.fillStyle = s.coatColor;
    ctx.fillRect(sx + 3, sy + 12, s.w - 6, 18);
    ctx.fillStyle = '#E7C6A5';
    ctx.fillRect(sx + 5, sy + 1, s.w - 10, 11);
    ctx.fillStyle = '#1F2937';
    const step = walking ? Math.sin(now * 9 + sx * 0.05) * 3 : 0;
    ctx.fillRect(sx + 5, sy + 30, 5, 8 + step);
    ctx.fillRect(sx + 14, sy + 30, 5, 8 - step);

    ctx.fillStyle = s.helpedToday ? '#9CA3AF' : '#34D399';
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      s.helpedToday ? s.name : `${s.name} (Perk)`,
      sx + s.w / 2,
      sy - 6
    );

    if (s.interiorSpeech) {
      const bw = Math.min(200, s.interiorSpeech.length * 5.6 + 16);
      ctx.fillStyle = 'rgba(17, 19, 21, 0.92)';
      ctx.fillRect(sx + s.w / 2 - bw / 2, sy - 38, bw, 20);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + s.w / 2 - bw / 2, sy - 38, bw, 20);
      ctx.fillStyle = '#F3EFE6';
      ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(s.interiorSpeech, sx + s.w / 2, sy - 24);
    }
  }
}

function renderStockedShop(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  roomWidth: number,
  now: number
) {
  const shop = world.shops.find((s) => s.id === world.activeShopId);
  const accent = shop?.accentColor ?? '#E59838';
  const intr = world.interior;

  const wallColor =
    world.activeShopId === 'PHARMACY'
      ? '#1A2326'
      : world.activeShopId === 'HARDWARE'
      ? '#1E2024'
      : '#221E1A';
  ctx.fillStyle = wallColor;
  ctx.fillRect(20, 95, roomWidth - 40, INTERIOR_FLOOR_Y - 95);

  ctx.fillStyle = '#2D3238';
  ctx.fillRect(0, 75, roomWidth, 24);
  ctx.fillRect(0, 75, 28, INTERIOR_FLOOR_Y - 75);
  ctx.fillRect(roomWidth - 28, 75, 28, INTERIOR_FLOOR_Y - 75);

  ctx.fillStyle = '#25292E';
  ctx.fillRect(0, INTERIOR_FLOOR_Y, roomWidth, 120);
  ctx.fillStyle = accent;
  ctx.fillRect(0, INTERIOR_FLOOR_Y, roomWidth, 4);

  for (const lx of [220, 480, 740]) {
    ctx.fillStyle = '#4B5563';
    ctx.fillRect(lx - 2, 99, 4, 22);
    ctx.fillStyle = accent;
    ctx.fillRect(lx - 10, 121, 20, 7);
    const g = ctx.createRadialGradient(lx, 128, 8, lx, 190, 165);
    g.addColorStop(0, `${accent}33`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 165, 99, 330, 320);
  }

  // Exit Door
  drawDoorFrame(ctx, 56, 'EXIT TO STREET', accent);

  // Shop Banner
  ctx.fillStyle = '#111315';
  ctx.fillRect(175, 122, 275, 34);
  ctx.strokeStyle = accent;
  ctx.strokeRect(175, 122, 275, 34);
  ctx.fillStyle = '#F3EFE6';
  ctx.font = '700 15px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${shop?.name.toUpperCase() ?? 'SHOP'} · ${shop?.subtitle.toUpperCase() ?? ''}`,
    312,
    144
  );

  // Stocked Display Shelves
  for (let s = 0; s < 2; s++) {
    const sx = 195 + s * 185;
    ctx.fillStyle = '#333840';
    ctx.fillRect(sx, INTERIOR_FLOOR_Y - 134, 150, 134);
    ctx.fillStyle = '#181B1E';
    ctx.fillRect(sx + 8, INTERIOR_FLOOR_Y - 120, 134, 34);
    ctx.fillRect(sx + 8, INTERIOR_FLOOR_Y - 74, 134, 34);

    if (world.activeShopId === 'GROCER') {
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = k % 2 === 0 ? '#D97706' : '#B45309';
        ctx.fillRect(sx + 16 + k * 30, INTERIOR_FLOOR_Y - 106, 18, 18);
        ctx.fillStyle = '#38B2AC';
        ctx.fillRect(sx + 14 + k * 30, INTERIOR_FLOOR_Y - 64, 20, 22);
      }
    } else if (world.activeShopId === 'PHARMACY') {
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(sx + 16 + k * 40, INTERIOR_FLOOR_Y - 110, 26, 20);
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(sx + 26 + k * 40, INTERIOR_FLOOR_Y - 106, 6, 12);
        ctx.fillRect(sx + 23 + k * 40, INTERIOR_FLOOR_Y - 103, 12, 6);

        ctx.fillStyle = k === 2 ? '#EAB308' : '#84CC16';
        ctx.fillRect(sx + 20 + k * 40, INTERIOR_FLOOR_Y - 64, 16, 22);
      }
    } else {
      ctx.fillStyle = '#D97706';
      ctx.fillRect(sx + 18, INTERIOR_FLOOR_Y - 108, 42, 7);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(sx + 74, INTERIOR_FLOOR_Y - 110, 24, 12);
      ctx.fillRect(sx + 74, INTERIOR_FLOOR_Y - 98, 8, 10);
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(sx + 112, INTERIOR_FLOOR_Y - 114, 22, 24);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(sx + 18, INTERIOR_FLOOR_Y - 62, 28, 18);
      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(sx + 60, INTERIOR_FLOOR_Y - 66, 28, 24);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(sx + 100, INTERIOR_FLOOR_Y - 62, 32, 18);
    }
  }

  // Shopkeeper NPC
  const kx = intr.keeperX;
  const ky = INTERIOR_FLOOR_Y - 40;
  const kWalk = intr.keeperPause <= 0;
  ctx.fillStyle = accent;
  ctx.fillRect(kx + 3, ky + 12, 18, 20);
  ctx.fillStyle = '#E7C6A5';
  ctx.fillRect(kx + 5, ky + 1, 14, 11);
  ctx.fillStyle = '#1F2937';
  const kStep = kWalk ? Math.sin(now * 8) * 3 : 0;
  ctx.fillRect(kx + 5, ky + 32, 5, 8 + kStep);
  ctx.fillRect(kx + 14, ky + 32, 5, 8 - kStep);

  ctx.fillStyle = '#F3EFE6';
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(shop?.keeperName ?? 'Trader', kx + 12, ky - 8);

  if (intr.keeperSpeech) {
    const bw = Math.min(240, intr.keeperSpeech.length * 5.6 + 18);
    ctx.fillStyle = 'rgba(17, 19, 21, 0.92)';
    ctx.fillRect(kx + 12 - bw / 2, ky - 42, bw, 22);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1;
    ctx.strokeRect(kx + 12 - bw / 2, ky - 42, bw, 22);
    ctx.fillStyle = '#F3EFE6';
    ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(intr.keeperSpeech, kx + 12, ky - 27);
  }

  // Front Counter
  ctx.fillStyle = '#4B3A2C';
  ctx.fillRect(600, INTERIOR_FLOOR_Y - 38, 240, 38);
  ctx.fillStyle = '#6D5440';
  ctx.fillRect(594, INTERIOR_FLOOR_Y - 44, 252, 8);
  ctx.fillStyle = '#1F2937';
  ctx.fillRect(625, INTERIOR_FLOOR_Y - 62, 28, 18);
  ctx.fillStyle = '#FBBF24';
  ctx.fillRect(676, INTERIOR_FLOOR_Y - 54, 18, 10);
  ctx.fillStyle = accent;
  ctx.fillRect(710, INTERIOR_FLOOR_Y - 58, 22, 14);
  ctx.fillStyle = accent;
  ctx.font = '700 11px "Barlow Condensed", sans-serif';
  ctx.fillText('TRADE COUNTER', 720, INTERIOR_FLOOR_Y - 16);
}

export function drawHumanSprite(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  facing: 1 | -1,
  opts: {
    vx: number;
    onGround: boolean;
    animTime: number;
    shirtColor: string;
    pantsColor?: string;
    hairColor?: string;
    toolTier?: number;
    swingTimer?: number;
    showTool?: boolean;
  }
) {
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.scale(facing, 1);

  const legSwing =
    Math.abs(opts.vx) > 20 && opts.onGround
      ? Math.sin(opts.animTime * 6) * 5.5
      : 0;

  // Casual Legs & Boots
  ctx.fillStyle = opts.pantsColor ?? '#334155';
  ctx.fillRect(-6 + legSwing, 9, 5, 9);
  ctx.fillRect(1 - legSwing, 9, 5, 9);
  ctx.fillStyle = '#451A03';
  ctx.fillRect(-7 + legSwing, 17, 7, 4);
  ctx.fillRect(0 - legSwing, 17, 7, 4);

  // Casual Shirt / Tunic (NO armor, NO tanks, NO battery bar!)
  ctx.fillStyle = opts.shirtColor;
  ctx.fillRect(-7, -8, 14, 18);
  ctx.fillStyle = '#78350F';
  ctx.fillRect(-7, 6, 14, 3);
  // Scarf / collar accent
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(-5, -9, 10, 3);

  // Human Head, Hair & Face
  ctx.fillStyle = '#F3D2B3';
  ctx.fillRect(-5.5, -20, 11, 11);
  // Hair cap
  ctx.fillStyle = opts.hairColor ?? '#3E2723';
  ctx.fillRect(-6, -22, 12, 4.5);
  ctx.fillRect(-6, -19, 3, 5);
  // Eye
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(2, -16.5, 2, 2.5);

  // Forearm & Hand
  ctx.fillStyle = opts.shirtColor;
  ctx.fillRect(2, -5, 5, 7);
  ctx.fillStyle = '#F3D2B3';
  ctx.fillRect(4, 1, 3.5, 3.5);

  // Shovel / Digging Tool held in hand
  if (opts.showTool) {
    const tier = opts.toolTier ?? 1;
    const headCol =
      tier >= 4
        ? '#38BDF8'
        : tier === 3
        ? '#E2E8F0'
        : tier === 2
        ? '#A8A29E'
        : '#94A3B8';
    const swingAngle =
      (opts.swingTimer ?? 0) > 0
        ? Math.sin((opts.swingTimer ?? 0) * 18) * 0.95
        : -0.35;
    ctx.save();
    ctx.translate(6, 1);
    ctx.rotate(swingAngle);
    // Wooden handle
    ctx.fillStyle = '#92400E';
    ctx.fillRect(-1, -14, 2.5, 26);
    // Shovel blade (or pick head for tier >= 2)
    ctx.fillStyle = headCol;
    ctx.fillRect(-3.5, 11, 7.5, 7);
    if (tier >= 2) {
      ctx.fillRect(-6, -13, 12, 3);
    }
    ctx.restore();
  }

  ctx.restore();
}

function renderTentRoomScene(
  ctx: CanvasRenderingContext2D,
  _world: WorldState,
  roomWidth: number,
  now: number
) {
  // Warm desert floor & woven rug
  ctx.fillStyle = '#452714';
  ctx.fillRect(0, INTERIOR_FLOOR_Y, roomWidth, 120);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(0, INTERIOR_FLOOR_Y, roomWidth, 4);

  // Sloped A-Frame Canvas Tent Walls
  ctx.fillStyle = '#3B2818';
  ctx.beginPath();
  ctx.moveTo(20, INTERIOR_FLOOR_Y);
  ctx.lineTo(65, 130);
  ctx.lineTo(roomWidth / 2, 75);
  ctx.lineTo(roomWidth - 65, 130);
  ctx.lineTo(roomWidth - 20, INTERIOR_FLOOR_Y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Inner fabric stripes
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.08)';
  ctx.lineWidth = 2;
  for (let x = 90; x < roomWidth - 80; x += 65) {
    ctx.beginPath();
    ctx.moveTo(x, 120);
    ctx.lineTo(x, INTERIOR_FLOOR_Y);
    ctx.stroke();
  }

  // Center timber tent pole & warm lantern glow
  ctx.fillStyle = '#78350F';
  ctx.fillRect(roomWidth / 2 - 5, 75, 10, INTERIOR_FLOOR_Y - 75);
  const lanternPulse = 0.85 + 0.15 * Math.sin(now * 5);
  const glow = ctx.createRadialGradient(
    roomWidth / 2,
    155,
    8,
    roomWidth / 2,
    240,
    240
  );
  glow.addColorStop(0, `rgba(251, 191, 36, ${0.32 * lanternPulse})`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(30, 80, roomWidth - 60, INTERIOR_FLOOR_Y - 80);
  ctx.fillStyle = '#FBBF24';
  ctx.fillRect(roomWidth / 2 - 7, 146, 14, 18);

  // Woven Desert Rug in center
  ctx.fillStyle = '#9A3412';
  ctx.fillRect(160, INTERIOR_FLOOR_Y - 4, 240, 4);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(175, INTERIOR_FLOOR_Y - 4, 210, 2);

  // Left & Right Open Canvas Tent Flaps (go left or right out of tent!)
  ctx.fillStyle = '#1E140B';
  ctx.fillRect(46, INTERIOR_FLOOR_Y - 104, 52, 104);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(46, INTERIOR_FLOOR_Y - 104, 52, 104);
  ctx.fillStyle = '#FDE68A';
  ctx.font = '700 9px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('← EXIT WEST', 72, INTERIOR_FLOOR_Y - 112);

  ctx.fillStyle = '#1E140B';
  ctx.fillRect(roomWidth - 98, INTERIOR_FLOOR_Y - 104, 52, 104);
  ctx.strokeStyle = '#F59E0B';
  ctx.strokeRect(roomWidth - 98, INTERIOR_FLOOR_Y - 104, 52, 104);
  ctx.fillStyle = '#FDE68A';
  ctx.fillText('EXIT EAST →', roomWidth - 72, INTERIOR_FLOOR_Y - 112);

  // Storage Chest + Camp Upgrade Ledger (Left-Center)
  ctx.fillStyle = '#78350F';
  ctx.fillRect(178, INTERIOR_FLOOR_Y - 42, 68, 42);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(176, INTERIOR_FLOOR_Y - 46, 72, 8);
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(208, INTERIOR_FLOOR_Y - 34, 8, 10);
  ctx.fillStyle = '#FEF3C7';
  ctx.font = '700 10px "Barlow Condensed", sans-serif';
  ctx.fillText('STORAGE & UPGRADES', 212, INTERIOR_FLOOR_Y - 56);

  // Cozy Woven Bedroll & Pillow (Right-Center)
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(310, INTERIOR_FLOOR_Y - 16, 92, 16);
  ctx.fillStyle = '#5EEAD4';
  ctx.fillRect(314, INTERIOR_FLOOR_Y - 20, 68, 8);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(380, INTERIOR_FLOOR_Y - 22, 18, 8);
  ctx.fillStyle = '#A7F3D0';
  ctx.fillText('SLEEP MAT', 356, INTERIOR_FLOOR_Y - 32);

  // Plaque
  ctx.fillStyle = '#111315';
  ctx.fillRect(roomWidth / 2 - 110, 108, 220, 22);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(roomWidth / 2 - 110, 108, 220, 22);
  ctx.fillStyle = '#FDE68A';
  ctx.font = '700 11px "Barlow Condensed", sans-serif';
  ctx.fillText('TRAVELER TENT · CAMP HOME', roomWidth / 2, 123);
}
