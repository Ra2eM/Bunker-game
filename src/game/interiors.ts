import {OUTFITS} from './items';
import {sound} from './sound';
import {InputState, ShopId, TownInteraction, WorldState} from './types';
import {GROUND_Y} from './world';

const INTERIOR_FLOOR_Y = GROUND_Y;
const BUNKER_ROOM_WIDTH = 2120;
const SHOP_ROOM_WIDTH = 960;

const BUNKER_QUOTES = [
  'Air scrubbers sound steady today.',
  'Glad we made it inside before the fallout.',
  'Checking the water reserves in the Cafeteria.',
  'Need medical help or supplies? Talk to me!',
  'Keep that Hazmat Suit charged before heading out.',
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

export function enterBunkerScene(world: WorldState, bunkerId: string) {
  world.returnTownX = world.player.x;
  world.returnTownY = world.player.y;
  world.scene = 'BUNKER_INTERIOR';
  world.activeBunkerId = bunkerId;
  world.activeShopId = null;
  world.interior = {
    playerX: 165,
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

export function enterShopScene(world: WorldState, shopId: ShopId) {
  world.returnTownX = world.player.x;
  world.returnTownY = world.player.y;
  world.scene = 'SHOP_INTERIOR';
  world.activeShopId = shopId;
  world.interior = {
    playerX: 145,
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

export function exitInteriorScene(world: WorldState) {
  world.scene = 'TOWN';
  world.activeShopId = null;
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
  }
) {
  const clampedDt = Math.min(dt, 0.04);
  const intr = world.interior;
  const p = world.player;
  const outfit = OUTFITS[p.equippedOutfit];
  const roomWidth =
    world.scene === 'BUNKER_INTERIOR' ? BUNKER_ROOM_WIDTH : SHOP_ROOM_WIDTH;

  // Stamina & Sprint inside interiors
  const wantsSprint = input.sprint && p.stamina > 2 && (input.left || input.right);
  p.isSprinting = wantsSprint;
  if (wantsSprint) {
    p.stamina = Math.max(0, p.stamina - 18 * outfit.staminaCostMult * clampedDt);
  } else {
    p.stamina = Math.min(100, p.stamina + 28 * clampedDt);
  }

  // Player horizontal movement inside room
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const baseSpeed = 235 + outfit.speedBonus + world.upgrades.bootsLevel * 12;
  const speed = wantsSprint ? baseSpeed * 1.45 : baseSpeed;
  if (dir !== 0) {
    intr.playerFacing = dir > 0 ? 1 : -1;
    intr.playerVx = dir * speed;
    intr.animTime += clampedDt * (wantsSprint ? 3.0 : 2.1);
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
    48,
    Math.min(roomWidth - 74, intr.playerX + intr.playerVx * clampedDt)
  );
  const prevBottom = intr.playerY + 42;
  intr.playerY += intr.playerVy * clampedDt;
  intr.onGround = false;

  // Bunker loft platforms (Living Quarters upper bunk + Storage catwalk)
  if (world.scene === 'BUNKER_INTERIOR') {
    const loftY = INTERIOR_FLOOR_Y - 102;
    if (
      ((intr.playerX + 22 > 395 && intr.playerX < 645) ||
        (intr.playerX + 22 > 1470 && intr.playerX < 1710)) &&
      intr.playerVy >= 0 &&
      prevBottom <= loftY + 14 &&
      intr.playerY + 42 >= loftY
    ) {
      intr.playerY = loftY - 42;
      intr.playerVy = 0;
      intr.onGround = true;
    }

    // Critical bunker crisis ambient effects inside bunker
    if (world.crisis?.kind === 'SCRUBBER') {
      p.radiation = Math.min(100, p.radiation + 2.2 * clampedDt);
    }
  }

  if (intr.playerY + 42 >= INTERIOR_FLOOR_Y) {
    intr.playerY = INTERIOR_FLOOR_Y - 42;
    intr.playerVy = 0;
    intr.onGround = true;
  }

  // Survivors walking across all rooms inside Bunker Interior
  if (world.scene === 'BUNKER_INTERIOR') {
    const locals = world.survivors.filter(
      (s) =>
        s.status === 'IN_BUNKER' &&
        (s.homeBunkerId ?? 'bunker_04') === world.activeBunkerId
    );
    for (const s of locals) {
      if (s.interiorX === undefined) s.interiorX = 450;
      if (s.interiorTargetX === undefined) s.interiorTargetX = 920;
      if (s.interiorPauseTimer === undefined) s.interiorPauseTimer = 0.5;
      if (s.interiorSpeechTimer && s.interiorSpeechTimer > 0) {
        s.interiorSpeechTimer -= clampedDt;
        if (s.interiorSpeechTimer <= 0) s.interiorSpeech = null;
      }

      if (s.interiorPauseTimer > 0) {
        s.interiorPauseTimer -= clampedDt;
        if (s.interiorPauseTimer <= 0) {
          s.interiorTargetX = 360 + Math.random() * 1380;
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
          s.interiorX += s.interiorFacing * 68 * clampedDt;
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

  // Room-specific interactive stations!
  let interaction: TownInteraction | null = null;
  if (intr.playerX <= 155) {
    interaction = {
      kind: 'EXIT_INTERIOR',
      label:
        world.scene === 'BUNKER_INTERIOR' ? 'Exit to Town' : 'Exit to Street',
    };
  } else if (world.scene === 'BUNKER_INTERIOR') {
    const px = intr.playerX;
    if (px >= 200 && px <= 335) {
      interaction = {kind: 'SUIT_DOCK', label: 'Recharge Suit'};
    } else if (px >= 635 && px <= 730) {
      interaction = {kind: 'WARDROBE', label: 'Outfits Locker'};
    } else if (px >= 820 && px <= 1040) {
      interaction = {kind: 'CAFETERIA', label: 'Cafeteria (Eat)'};
    } else if (px >= 1190 && px <= 1410) {
      interaction = {kind: 'MEDBAY', label: 'Medical Bay (Heal)'};
    } else if (px >= 1530 && px <= 1730) {
      interaction = {kind: 'BUNKER_TERMINAL', label: 'Storage & Upgrades'};
    } else if (px >= 1820 && world.crisis) {
      interaction = {
        kind: 'REPAIR_BUNKER',
        label: `Repair ${world.crisis.title}`,
      };
    } else {
      const locals = world.survivors.filter(
        (s) =>
          s.status === 'IN_BUNKER' &&
          (s.homeBunkerId ?? 'bunker_04') === world.activeBunkerId
      );
      const near = locals.find(
        (s) => Math.abs((s.interiorX ?? 450) - px) < 52
      );
      if (near) {
        interaction = {
          kind: 'TALK_SURVIVOR',
          survivorId: near.id,
          label: `Help: ${near.name}`,
        };
      }
    }
  } else if (world.scene === 'SHOP_INTERIOR' && world.activeShopId) {
    if (intr.playerX >= 565) {
      interaction = {
        kind: 'SHOP_COUNTER',
        shopId: world.activeShopId,
        label: 'Trade at Counter',
      };
    }
  }

  world.activeInteraction = interaction;

  if (input.interactJustPressed && interaction) {
    switch (interaction.kind) {
      case 'EXIT_INTERIOR':
        exitInteriorScene(world);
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
  const roomWidth = isBunker ? BUNKER_ROOM_WIDTH : SHOP_ROOM_WIDTH;
  const camX = viewW >= roomWidth ? -(viewW - roomWidth) / 2 : world.cameraX;

  ctx.fillStyle = '#0D0F11';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(-camX, 0);

  if (isBunker) {
    renderMultiRoomBunker(ctx, world, roomWidth, now);
  } else {
    renderStockedShop(ctx, world, roomWidth, now);
  }

  // Draw player wearing equipped outfit!
  ctx.save();
  ctx.translate(intr.playerX + 13, intr.playerY + 21);
  ctx.scale(intr.playerFacing, 1);

  ctx.fillStyle = '#5C4D3C';
  ctx.fillRect(-15, -8, 8, 18);
  ctx.fillStyle = outfit.jacketColor;
  ctx.fillRect(-8, -8, 16, 19);
  ctx.fillStyle = '#374151';
  ctx.fillRect(-7, -21, 15, 13);
  ctx.fillStyle = outfit.visorColor;
  ctx.fillRect(1, -18, 7, 5);
  const legSwing =
    Math.abs(intr.playerVx) > 20 && intr.onGround
      ? Math.sin(intr.animTime * 4) * 5
      : 0;
  ctx.fillStyle = '#1F2937';
  ctx.fillRect(-6 + legSwing, 11, 5, 10);
  ctx.fillRect(2 - legSwing, 11, 5, 10);
  ctx.restore();

  if (world.activeInteraction) {
    const px = intr.playerX + 13;
    const py = intr.playerY - 26;
    ctx.fillStyle = 'rgba(17, 19, 21, 0.92)';
    ctx.fillRect(px - 76, py - 18, 152, 22);
    ctx.strokeStyle = '#E59838';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px - 76, py - 18, 152, 22);
    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 11px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${world.activeInteraction.label} [E]`, px, py - 3);
  }

  ctx.restore();
}

function renderMultiRoomBunker(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  roomWidth: number,
  now: number
) {
  const bunker = world.bunkers.find((b) => b.id === world.activeBunkerId);
  const crisisActive = Boolean(world.crisis);

  // Room backgrounds with subtle zone dividers
  const rooms = [
    {x: 20, w: 340, name: 'AIRLOCK & SUIT DOCK', bg: '#191D22'},
    {x: 360, w: 360, name: 'QUARTERS & OUTFITS', bg: '#1D1C21'},
    {x: 720, w: 360, name: 'CAFETERIA & WATER', bg: '#1E1B18'},
    {x: 1080, w: 360, name: 'MEDICAL HELP BAY', bg: '#172023'},
    {x: 1440, w: 340, name: 'STORAGE & ARMORY', bg: '#1B1E22'},
    {x: 1780, w: 320, name: 'GENERATOR & SCRUBBER', bg: '#1A181A'},
  ];

  for (const r of rooms) {
    ctx.fillStyle = r.bg;
    ctx.fillRect(r.x, 95, r.w, INTERIOR_FLOOR_Y - 95);
    // Archway divider pillar
    ctx.fillStyle = '#2A2F36';
    ctx.fillRect(r.x, 95, 10, INTERIOR_FLOOR_Y - 195);
    // Room plaque
    ctx.fillStyle = '#111315';
    ctx.fillRect(r.x + 22, 112, 165, 22);
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '700 11px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(r.name, r.x + 30, 127);
  }

  // Ceiling & thick floor
  ctx.fillStyle = '#2D3238';
  ctx.fillRect(0, 75, roomWidth, 24);
  ctx.fillRect(0, 75, 28, INTERIOR_FLOOR_Y - 75);
  ctx.fillRect(roomWidth - 28, 75, 28, INTERIOR_FLOOR_Y - 75);

  ctx.fillStyle = '#2A2F36';
  ctx.fillRect(0, INTERIOR_FLOOR_Y, roomWidth, 120);
  ctx.fillStyle = '#3B424B';
  ctx.fillRect(0, INTERIOR_FLOOR_Y, roomWidth, 6);

  // Ceiling lights (flash red if bunker crisis active!)
  for (let lx = 190; lx < roomWidth - 100; lx += 360) {
    ctx.fillStyle = '#4B5563';
    ctx.fillRect(lx - 2, 99, 4, 24);
    const alertPulse = crisisActive && Math.sin(now * 6) > 0;
    ctx.fillStyle = alertPulse ? '#EF4444' : '#FBBF24';
    ctx.fillRect(lx - 8, 123, 16, 7);
    const glow = ctx.createRadialGradient(lx, 128, 6, lx, 190, 180);
    glow.addColorStop(
      0,
      alertPulse ? 'rgba(239, 68, 68, 0.25)' : 'rgba(251, 191, 36, 0.2)'
    );
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 180, 99, 360, 320);
  }

  // --- Room 1: Airlock Exit + Hazmat Suit Charging Dock ---
  ctx.fillStyle = '#374151';
  ctx.fillRect(58, INTERIOR_FLOOR_Y - 108, 74, 108);
  ctx.strokeStyle = '#E59838';
  ctx.lineWidth = 2;
  ctx.strokeRect(62, INTERIOR_FLOOR_Y - 104, 66, 100);
  ctx.fillStyle = '#E59838';
  ctx.font = '700 11px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${bunker?.name ?? 'SHELTER'} EXIT`,
    95,
    INTERIOR_FLOOR_Y - 116
  );

  // Suit Charging Dock (x=220..305)
  ctx.fillStyle = '#29323D';
  ctx.fillRect(220, INTERIOR_FLOOR_Y - 115, 86, 115);
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2;
  ctx.strokeRect(224, INTERIOR_FLOOR_Y - 111, 78, 107);
  // Spare suit icon inside pod
  ctx.fillStyle = '#EAB308';
  ctx.fillRect(253, INTERIOR_FLOOR_Y - 82, 20, 34);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(256, INTERIOR_FLOOR_Y - 96, 14, 12);
  ctx.fillStyle = '#93C5FD';
  ctx.font = '700 10px "Barlow Condensed", sans-serif';
  ctx.fillText('SUIT CHARGER', 263, INTERIOR_FLOOR_Y - 122);

  // --- Room 2: Living Quarters & Wardrobe ---
  ctx.fillStyle = '#6B4F35';
  ctx.fillRect(395, INTERIOR_FLOOR_Y - 102, 250, 10);
  ctx.fillRect(395, INTERIOR_FLOOR_Y - 46, 250, 10);
  ctx.fillStyle = '#4A3623';
  ctx.fillRect(395, INTERIOR_FLOOR_Y - 122, 8, 122);
  ctx.fillRect(516, INTERIOR_FLOOR_Y - 122, 8, 122);
  ctx.fillRect(637, INTERIOR_FLOOR_Y - 122, 8, 122);
  ctx.fillStyle = '#8FA39B';
  ctx.fillRect(407, INTERIOR_FLOOR_Y - 112, 104, 10);
  ctx.fillRect(528, INTERIOR_FLOOR_Y - 112, 104, 10);
  ctx.fillRect(407, INTERIOR_FLOOR_Y - 56, 104, 10);
  ctx.fillRect(528, INTERIOR_FLOOR_Y - 56, 104, 10);

  // Wardrobe Locker (x=660..712)
  ctx.fillStyle = '#3B4252';
  ctx.fillRect(660, INTERIOR_FLOOR_Y - 106, 52, 106);
  ctx.strokeStyle = '#60A5FA';
  ctx.strokeRect(660, INTERIOR_FLOOR_Y - 106, 52, 106);
  ctx.fillStyle = '#93C5FD';
  ctx.font = '700 10px "Barlow Condensed", sans-serif';
  ctx.fillText('OUTFITS', 686, INTERIOR_FLOOR_Y - 114);

  // --- Room 3: Cafeteria & Water Purifier ---
  ctx.fillStyle = '#78553A';
  ctx.fillRect(770, INTERIOR_FLOOR_Y - 34, 110, 8);
  ctx.fillRect(785, INTERIOR_FLOOR_Y - 26, 8, 26);
  ctx.fillRect(858, INTERIOR_FLOOR_Y - 26, 8, 26);
  // Bowls & water cups on table
  ctx.fillStyle = '#E59838';
  ctx.fillRect(795, INTERIOR_FLOOR_Y - 42, 16, 8);
  ctx.fillStyle = '#38B2AC';
  ctx.fillRect(838, INTERIOR_FLOOR_Y - 45, 10, 11);

  // Kitchen Stove & Water Purifier Tank (x=915..1030)
  ctx.fillStyle = '#475569';
  ctx.fillRect(915, INTERIOR_FLOOR_Y - 76, 55, 76);
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(985, INTERIOR_FLOOR_Y - 118, 48, 118);
  ctx.fillStyle = '#5EEAD4';
  ctx.fillRect(995, INTERIOR_FLOOR_Y - 96, 28, 56);
  ctx.fillStyle = '#FDE68A';
  ctx.font = '700 10px "Barlow Condensed", sans-serif';
  ctx.fillText('CAFETERIA', 935, INTERIOR_FLOOR_Y - 125);

  // --- Room 4: Medical Help Bay ---
  // Clinic Cot
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(1125, INTERIOR_FLOOR_Y - 32, 95, 10);
  ctx.fillRect(1130, INTERIOR_FLOOR_Y - 22, 6, 22);
  ctx.fillRect(1208, INTERIOR_FLOOR_Y - 22, 6, 22);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(1130, INTERIOR_FLOOR_Y - 40, 85, 8);
  // Medical Cabinet & Triage Monitor
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(1265, INTERIOR_FLOOR_Y - 112, 84, 112);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(1300, INTERIOR_FLOOR_Y - 90, 14, 34);
  ctx.fillRect(1290, INTERIOR_FLOOR_Y - 80, 34, 14);
  ctx.fillStyle = '#FCA5A5';
  ctx.font = '700 10px "Barlow Condensed", sans-serif';
  ctx.fillText('MEDICAL HELP', 1307, INTERIOR_FLOOR_Y - 120);

  // --- Room 5: Storage & Armory ---
  ctx.fillStyle = '#3F4650';
  ctx.fillRect(1470, INTERIOR_FLOOR_Y - 102, 240, 10);
  ctx.fillRect(1470, INTERIOR_FLOOR_Y - 102, 8, 102);
  ctx.fillRect(1702, INTERIOR_FLOOR_Y - 102, 8, 102);
  // Supply crates
  ctx.fillStyle = '#B45309';
  ctx.fillRect(1490, INTERIOR_FLOOR_Y - 34, 34, 34);
  ctx.fillStyle = '#475569';
  ctx.fillRect(1532, INTERIOR_FLOOR_Y - 42, 40, 42);
  // Command Terminal
  ctx.fillStyle = '#334155';
  ctx.fillRect(1595, INTERIOR_FLOOR_Y - 88, 92, 88);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(1607, INTERIOR_FLOOR_Y - 76, 68, 36);
  ctx.fillStyle = '#34D399';
  ctx.fillRect(1613, INTERIOR_FLOOR_Y - 70, 56, 24);
  ctx.fillStyle = '#E59838';
  ctx.font = '700 10px "Barlow Condensed", sans-serif';
  ctx.fillText('STORAGE TERMINAL', 1641, INTERIOR_FLOOR_Y - 95);

  // --- Room 6: Generator & Air Scrubber Core ---
  ctx.fillStyle = '#374151';
  ctx.fillRect(1845, INTERIOR_FLOOR_Y - 118, 150, 118);
  ctx.fillStyle = '#1F2937';
  ctx.fillRect(1862, INTERIOR_FLOOR_Y - 100, 62, 62);
  // Fan blades
  ctx.save();
  ctx.translate(1893, INTERIOR_FLOOR_Y - 69);
  ctx.rotate(crisisActive ? now * 0.4 : now * 5);
  ctx.fillStyle = crisisActive ? '#EF4444' : '#38BDF8';
  ctx.fillRect(-20, -4, 40, 8);
  ctx.fillRect(-4, -20, 8, 40);
  ctx.restore();

  // Pipes & gauge
  ctx.fillStyle = '#64748B';
  ctx.fillRect(2005, 99, 28, INTERIOR_FLOOR_Y - 99);
  ctx.fillStyle = crisisActive ? '#EF4444' : '#34D399';
  ctx.fillRect(1940, INTERIOR_FLOOR_Y - 96, 36, 20);
  ctx.fillStyle = crisisActive ? '#FCA5A5' : '#A7F3D0';
  ctx.font = '700 11px "Barlow Condensed", sans-serif';
  ctx.fillText(
    crisisActive ? 'CRITICAL FAILURE!' : 'CORE ONLINE',
    1920,
    INTERIOR_FLOOR_Y - 126
  );

  // --- Walking Helpful Survivors ---
  const locals = world.survivors.filter(
    (s) =>
      s.status === 'IN_BUNKER' &&
      (s.homeBunkerId ?? 'bunker_04') === world.activeBunkerId
  );

  for (const s of locals) {
    const sx = s.interiorX ?? 450;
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
  ctx.fillStyle = '#374151';
  ctx.fillRect(58, INTERIOR_FLOOR_Y - 108, 70, 108);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(62, INTERIOR_FLOOR_Y - 104, 62, 100);
  ctx.fillStyle = accent;
  ctx.font = '700 11px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT TO STREET', 93, INTERIOR_FLOOR_Y - 116);

  // Shop Banner
  ctx.fillStyle = '#111315';
  ctx.fillRect(175, 122, 275, 34);
  ctx.strokeStyle = accent;
  ctx.strokeRect(175, 122, 275, 34);
  ctx.fillStyle = '#F3EFE6';
  ctx.font = '700 15px "Barlow Condensed", sans-serif';
  ctx.fillText(
    `${shop?.name.toUpperCase() ?? 'SHOP'} · ${shop?.subtitle.toUpperCase() ?? ''}`,
    312,
    144
  );

  // Stocked Display Shelves (specific recognizable items per shop!)
  for (let s = 0; s < 2; s++) {
    const sx = 195 + s * 185;
    ctx.fillStyle = '#333840';
    ctx.fillRect(sx, INTERIOR_FLOOR_Y - 134, 150, 134);
    ctx.fillStyle = '#181B1E';
    ctx.fillRect(sx + 8, INTERIOR_FLOOR_Y - 120, 134, 34);
    ctx.fillRect(sx + 8, INTERIOR_FLOOR_Y - 74, 134, 34);

    if (world.activeShopId === 'GROCER') {
      // Canned food & blue water jugs on shelves
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = k % 2 === 0 ? '#D97706' : '#B45309';
        ctx.fillRect(sx + 16 + k * 30, INTERIOR_FLOOR_Y - 106, 18, 18);
        ctx.fillStyle = '#38B2AC';
        ctx.fillRect(sx + 14 + k * 30, INTERIOR_FLOOR_Y - 64, 20, 22);
      }
    } else if (world.activeShopId === 'PHARMACY') {
      // Medkits with crosses & lime Rad-Away bottles + yellow suit cells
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
      // Hardware: Bats, Pistols, Fuel Cans, Ammo Crates!
      ctx.fillStyle = '#D97706';
      ctx.fillRect(sx + 18, INTERIOR_FLOOR_Y - 108, 42, 7); // Bat
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(sx + 74, INTERIOR_FLOOR_Y - 110, 24, 12); // Pistol
      ctx.fillRect(sx + 74, INTERIOR_FLOOR_Y - 98, 8, 10);
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(sx + 112, INTERIOR_FLOOR_Y - 114, 22, 24); // Fuel
      // Lower shelf ammo & armor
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

  // Front Counter with items on display!
  ctx.fillStyle = '#4B3A2C';
  ctx.fillRect(600, INTERIOR_FLOOR_Y - 38, 240, 38);
  ctx.fillStyle = '#6D5440';
  ctx.fillRect(594, INTERIOR_FLOOR_Y - 44, 252, 8);
  ctx.fillStyle = '#1F2937';
  ctx.fillRect(625, INTERIOR_FLOOR_Y - 62, 28, 18); // Register
  ctx.fillStyle = '#FBBF24';
  ctx.fillRect(676, INTERIOR_FLOOR_Y - 54, 18, 10); // Item display
  ctx.fillStyle = accent;
  ctx.fillRect(710, INTERIOR_FLOOR_Y - 58, 22, 14);
  ctx.fillStyle = accent;
  ctx.font = '700 11px "Barlow Condensed", sans-serif';
  ctx.fillText('TRADE COUNTER', 720, INTERIOR_FLOOR_Y - 16);
}
