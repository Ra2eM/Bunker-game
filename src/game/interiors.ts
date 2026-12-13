import {sound} from './sound';
import {InputState, ShopId, TownInteraction, WorldState} from './types';
import {GROUND_Y} from './world';

const INTERIOR_FLOOR_Y = GROUND_Y;
const BUNKER_ROOM_WIDTH = 1040;
const SHOP_ROOM_WIDTH = 920;

const BUNKER_QUOTES = [
  'Air scrubbers sound steady today.',
  'Glad we made it inside before the fallout.',
  'Checking the water reserves.',
  'Need anything patched up?',
  'This shelter is holding strong.',
];

const SHOP_GREETINGS: Record<ShopId, string[]> = {
  GROCER: [
    'Fresh cans & filtered water—fair Caps or trade!',
    'Keep your strength up out there, scavenger.',
    'Got extra scrap? I will pay Caps for it.',
  ],
  PHARMACY: [
    'Radiation spikes kill fast. Stock up on Rad-Away.',
    'Sealed medkits from St. Jude reserves.',
    'Stay clear of those glowing puddles.',
  ],
  HARDWARE: [
    'Need fuel or scrap to build a new bunker?',
    'Heavy steel plates cost plenty—bring Caps!',
    'Keep that crowbar sharp.',
  ],
};

export function enterBunkerScene(world: WorldState, bunkerId: string) {
  world.returnTownX = world.player.x;
  world.returnTownY = world.player.y;
  world.scene = 'BUNKER_INTERIOR';
  world.activeBunkerId = bunkerId;
  world.activeShopId = null;
  world.interior = {
    playerX: 155,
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
    keeperX: 695,
    keeperDir: -1,
    keeperPause: 1.4,
    keeperSpeech: SHOP_GREETINGS[shopId][0],
    keeperSpeechTimer: 3.5,
  };
  world.cameraX = 0;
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
  }
) {
  const clampedDt = Math.min(dt, 0.04);
  const intr = world.interior;
  const roomWidth =
    world.scene === 'BUNKER_INTERIOR' ? BUNKER_ROOM_WIDTH : SHOP_ROOM_WIDTH;

  // Player horizontal movement inside room
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const speed = 240 + world.upgrades.bootsLevel * 12;
  if (dir !== 0) {
    intr.playerFacing = dir > 0 ? 1 : -1;
    intr.playerVx = dir * speed;
    intr.animTime += clampedDt * 2.1;
  } else {
    intr.playerVx *= 0.65;
    if (Math.abs(intr.playerVx) < 5) intr.playerVx = 0;
  }

  // Jump inside interior (fun & lets you hop onto bunk loft!)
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

  // Bunker loft platform (bunk beds top deck in Bunker Interior)
  if (world.scene === 'BUNKER_INTERIOR') {
    const loftY = INTERIOR_FLOOR_Y - 102;
    if (
      intr.playerX + 22 > 240 &&
      intr.playerX < 510 &&
      intr.playerVy >= 0 &&
      prevBottom <= loftY + 14 &&
      intr.playerY + 42 >= loftY
    ) {
      intr.playerY = loftY - 42;
      intr.playerVy = 0;
      intr.onGround = true;
    }
  }

  if (intr.playerY + 42 >= INTERIOR_FLOOR_Y) {
    intr.playerY = INTERIOR_FLOOR_Y - 42;
    intr.playerVy = 0;
    intr.onGround = true;
  }

  // Survivors walking inside Bunker Interior
  if (world.scene === 'BUNKER_INTERIOR') {
    const locals = world.survivors.filter(
      (s) =>
        s.status === 'IN_BUNKER' &&
        (s.homeBunkerId ?? 'bunker_04') === world.activeBunkerId
    );
    for (const s of locals) {
      if (s.interiorX === undefined) s.interiorX = 320;
      if (s.interiorTargetX === undefined) s.interiorTargetX = 620;
      if (s.interiorPauseTimer === undefined) s.interiorPauseTimer = 0.5;
      if (s.interiorSpeechTimer && s.interiorSpeechTimer > 0) {
        s.interiorSpeechTimer -= clampedDt;
        if (s.interiorSpeechTimer <= 0) s.interiorSpeech = null;
      }

      if (s.interiorPauseTimer > 0) {
        s.interiorPauseTimer -= clampedDt;
        if (s.interiorPauseTimer <= 0) {
          s.interiorTargetX = 220 + Math.random() * 680;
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
        if (Math.random() < 0.4) {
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
      } else if (intr.keeperX >= 790) {
        intr.keeperX = 790;
        intr.keeperPause = 1.6 + Math.random() * 1.8;
      }
    }
  }

  // Interaction detection inside interior
  let interaction: TownInteraction | null = null;
  if (intr.playerX <= 165) {
    interaction = {
      kind: 'EXIT_INTERIOR',
      label:
        world.scene === 'BUNKER_INTERIOR' ? 'Exit to Town' : 'Exit to Street',
    };
  } else if (world.scene === 'BUNKER_INTERIOR') {
    if (intr.playerX >= 760) {
      interaction = {
        kind: 'BUNKER_TERMINAL',
        label: 'Bunker Terminal',
      };
    } else {
      // Check if near any walking survivor
      const locals = world.survivors.filter(
        (s) =>
          s.status === 'IN_BUNKER' &&
          (s.homeBunkerId ?? 'bunker_04') === world.activeBunkerId
      );
      const near = locals.find(
        (s) => Math.abs((s.interiorX ?? 300) - intr.playerX) < 52
      );
      if (near) {
        interaction = {
          kind: 'TALK_SURVIVOR',
          survivorId: near.id,
          label: `Care: ${near.name}`,
        };
      }
    }
  } else if (world.scene === 'SHOP_INTERIOR' && world.activeShopId) {
    if (intr.playerX >= 560) {
      interaction = {
        kind: 'SHOP_COUNTER',
        shopId: world.activeShopId,
        label: 'Trade at Counter',
      };
    }
  }

  world.activeInteraction = interaction;

  if (input.interactJustPressed && interaction) {
    if (interaction.kind === 'EXIT_INTERIOR') {
      exitInteriorScene(world);
      return;
    }
    if (
      interaction.kind === 'BUNKER_TERMINAL' ||
      interaction.kind === 'TALK_SURVIVOR'
    ) {
      callbacks.onOpenBunkerTerminal();
      return;
    }
    if (interaction.kind === 'SHOP_COUNTER') {
      callbacks.onOpenShopCounter(interaction.shopId);
      return;
    }
  }

  // Smooth camera inside room
  const targetCam = Math.max(
    0,
    Math.min(roomWidth - viewportWidth, intr.playerX - viewportWidth * 0.45)
  );
  world.cameraX += (targetCam - world.cameraX) * Math.min(1, clampedDt * 8);
}

export function renderInterior(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  viewW: number,
  viewH: number
) {
  const now = performance.now() / 1000;
  const intr = world.interior;
  const isBunker = world.scene === 'BUNKER_INTERIOR';
  const roomWidth = isBunker ? BUNKER_ROOM_WIDTH : SHOP_ROOM_WIDTH;
  const camX = viewW >= roomWidth ? -(viewW - roomWidth) / 2 : world.cameraX;

  // Outer void background
  ctx.fillStyle = '#0D0F11';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(-camX, 0);

  if (isBunker) {
    renderBunkerRoom(ctx, world, roomWidth, now);
  } else {
    renderShopRoom(ctx, world, roomWidth, now);
  }

  // Draw player character
  ctx.save();
  ctx.translate(intr.playerX + 13, intr.playerY + 21);
  ctx.scale(intr.playerFacing, 1);

  ctx.fillStyle = '#5C4D3C';
  ctx.fillRect(-15, -8, 8, 18);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(-8, -8, 16, 19);
  ctx.fillStyle = '#374151';
  ctx.fillRect(-7, -21, 15, 13);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(1, -18, 7, 5);
  const legSwing =
    Math.abs(intr.playerVx) > 20 && intr.onGround
      ? Math.sin(intr.animTime * 4) * 5
      : 0;
  ctx.fillStyle = '#1F2937';
  ctx.fillRect(-6 + legSwing, 11, 5, 10);
  ctx.fillRect(2 - legSwing, 11, 5, 10);
  ctx.restore();

  // Floating interaction prompt above player/object
  if (world.activeInteraction) {
    const px = intr.playerX + 13;
    const py = intr.playerY - 26;
    ctx.fillStyle = 'rgba(17, 19, 21, 0.9)';
    ctx.fillRect(px - 66, py - 18, 132, 22);
    ctx.strokeStyle = '#E59838';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px - 66, py - 18, 132, 22);
    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 11px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${world.activeInteraction.label} [E]`, px, py - 3);
  }

  ctx.restore();
}

function renderBunkerRoom(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  roomWidth: number,
  now: number
) {
  const bunker = world.bunkers.find((b) => b.id === world.activeBunkerId);

  // Concrete room shell
  ctx.fillStyle = '#1B1E23';
  ctx.fillRect(20, 95, roomWidth - 40, INTERIOR_FLOOR_Y - 95);

  // Sub-panel concrete seams
  ctx.strokeStyle = '#262A31';
  ctx.lineWidth = 2;
  for (let x = 120; x < roomWidth - 40; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 95);
    ctx.lineTo(x, INTERIOR_FLOOR_Y);
    ctx.stroke();
  }

  // Ceiling steel I-beams & thick walls
  ctx.fillStyle = '#2D3238';
  ctx.fillRect(0, 75, roomWidth, 24);
  ctx.fillRect(0, 75, 28, INTERIOR_FLOOR_Y - 75);
  ctx.fillRect(roomWidth - 28, 75, 28, INTERIOR_FLOOR_Y - 75);

  // Concrete floor
  ctx.fillStyle = '#2A2F36';
  ctx.fillRect(0, INTERIOR_FLOOR_Y, roomWidth, 90);
  ctx.fillStyle = '#3B424B';
  ctx.fillRect(0, INTERIOR_FLOOR_Y, roomWidth, 6);

  // Warm tungsten ceiling lamps
  const lampXs = [220, 510, 810];
  for (const lx of lampXs) {
    ctx.fillStyle = '#4B5563';
    ctx.fillRect(lx - 2, 99, 4, 24);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(lx - 7, 123, 14, 7);
    const glow = ctx.createRadialGradient(lx, 128, 6, lx, 180, 170);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 170, 99, 340, 320);
  }

  // Left Airlock Exit Door
  ctx.fillStyle = '#374151';
  ctx.fillRect(62, INTERIOR_FLOOR_Y - 108, 74, 108);
  ctx.strokeStyle = '#E59838';
  ctx.lineWidth = 2;
  ctx.strokeRect(66, INTERIOR_FLOOR_Y - 104, 66, 100);
  ctx.fillStyle = '#111315';
  ctx.fillRect(84, INTERIOR_FLOOR_Y - 82, 30, 22);
  ctx.fillStyle = '#E59838';
  ctx.font = '700 11px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT TO TOWN', 99, INTERIOR_FLOOR_Y - 116);

  // Bunker Name Plaque
  ctx.fillStyle = '#111315';
  ctx.fillRect(160, 125, 185, 28);
  ctx.strokeStyle = '#3F4650';
  ctx.strokeRect(160, 125, 185, 28);
  ctx.fillStyle = '#F3EFE6';
  ctx.font = '700 14px "Barlow Condensed", sans-serif';
  ctx.fillText(
    `${bunker?.name ?? 'SHELTER 04'} · INTERIOR`,
    252,
    144
  );

  // Double Bunk Beds (with climbable loft deck at y = INTERIOR_FLOOR_Y - 102)
  ctx.fillStyle = '#6B4F35';
  ctx.fillRect(240, INTERIOR_FLOOR_Y - 102, 270, 10);
  ctx.fillRect(240, INTERIOR_FLOOR_Y - 46, 270, 10);
  // Posts
  ctx.fillStyle = '#4A3623';
  ctx.fillRect(240, INTERIOR_FLOOR_Y - 122, 8, 122);
  ctx.fillRect(370, INTERIOR_FLOOR_Y - 122, 8, 122);
  ctx.fillRect(502, INTERIOR_FLOOR_Y - 122, 8, 122);
  // Mattresses & pillows
  ctx.fillStyle = '#8FA39B';
  ctx.fillRect(252, INTERIOR_FLOOR_Y - 112, 112, 10);
  ctx.fillRect(382, INTERIOR_FLOOR_Y - 112, 112, 10);
  ctx.fillRect(252, INTERIOR_FLOOR_Y - 56, 112, 10);
  ctx.fillRect(382, INTERIOR_FLOOR_Y - 56, 112, 10);

  // Supply Shelf & Water Tank
  ctx.fillStyle = '#3F4650';
  ctx.fillRect(555, INTERIOR_FLOOR_Y - 115, 110, 115);
  ctx.fillStyle = '#1F242B';
  ctx.fillRect(563, INTERIOR_FLOOR_Y - 105, 94, 28);
  ctx.fillRect(563, INTERIOR_FLOOR_Y - 68, 94, 28);
  // Cans & jugs on shelf
  ctx.fillStyle = '#D97706';
  ctx.fillRect(570, INTERIOR_FLOOR_Y - 93, 14, 15);
  ctx.fillRect(588, INTERIOR_FLOOR_Y - 93, 14, 15);
  ctx.fillStyle = '#38B2AC';
  ctx.fillRect(615, INTERIOR_FLOOR_Y - 98, 22, 20);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(570, INTERIOR_FLOOR_Y - 56, 22, 15);

  // Medical Cabinet
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(695, INTERIOR_FLOOR_Y - 108, 72, 108);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(725, INTERIOR_FLOOR_Y - 88, 12, 30);
  ctx.fillRect(716, INTERIOR_FLOOR_Y - 79, 30, 12);

  // Command Terminal & Air Scrubber on right
  ctx.fillStyle = '#334155';
  ctx.fillRect(830, INTERIOR_FLOOR_Y - 94, 115, 94);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(844, INTERIOR_FLOOR_Y - 80, 56, 36);
  ctx.fillStyle = '#34D399';
  ctx.fillRect(850, INTERIOR_FLOOR_Y - 74, 44, 24);
  // Scrubber pipes
  ctx.fillStyle = '#475569';
  ctx.fillRect(956, 99, 26, INTERIOR_FLOOR_Y - 99);
  ctx.fillStyle = '#E59838';
  ctx.font = '700 11px "Barlow Condensed", sans-serif';
  ctx.fillText('TERMINAL & GEAR', 886, INTERIOR_FLOOR_Y - 104);

  // Walking Survivors inside this bunker!
  const locals = world.survivors.filter(
    (s) =>
      s.status === 'IN_BUNKER' &&
      (s.homeBunkerId ?? 'bunker_04') === world.activeBunkerId
  );

  for (const s of locals) {
    const sx = s.interiorX ?? 340;
    const sy = INTERIOR_FLOOR_Y - s.h;
    const walking = (s.interiorPauseTimer ?? 0) <= 0;

    // Coat
    ctx.fillStyle = s.coatColor;
    ctx.fillRect(sx + 3, sy + 12, s.w - 6, 18);
    // Head
    ctx.fillStyle = '#E7C6A5';
    ctx.fillRect(sx + 5, sy + 1, s.w - 10, 11);
    // Legs
    ctx.fillStyle = '#1F2937';
    const step = walking ? Math.sin(now * 9 + sx * 0.05) * 3 : 0;
    ctx.fillRect(sx + 5, sy + 30, 5, 8 + step);
    ctx.fillRect(sx + 14, sy + 30, 5, 8 - step);

    // Name tag
    ctx.fillStyle = '#D6CFC2';
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.name, sx + s.w / 2, sy - 6);

    // Speech bubble
    if (s.interiorSpeech) {
      const bw = Math.min(180, s.interiorSpeech.length * 5.6 + 16);
      ctx.fillStyle = 'rgba(17, 19, 21, 0.9)';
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

function renderShopRoom(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  roomWidth: number,
  now: number
) {
  const shop = world.shops.find((s) => s.id === world.activeShopId);
  const accent = shop?.accentColor ?? '#E59838';
  const intr = world.interior;

  // Interior walls themed by shop type
  const wallColor =
    world.activeShopId === 'PHARMACY'
      ? '#1A2326'
      : world.activeShopId === 'HARDWARE'
      ? '#1E2024'
      : '#221E1A';
  ctx.fillStyle = wallColor;
  ctx.fillRect(20, 95, roomWidth - 40, INTERIOR_FLOOR_Y - 95);

  // Frame
  ctx.fillStyle = '#2D3238';
  ctx.fillRect(0, 75, roomWidth, 24);
  ctx.fillRect(0, 75, 28, INTERIOR_FLOOR_Y - 75);
  ctx.fillRect(roomWidth - 28, 75, 28, INTERIOR_FLOOR_Y - 75);

  // Tiled / concrete floor
  ctx.fillStyle = '#25292E';
  ctx.fillRect(0, INTERIOR_FLOOR_Y, roomWidth, 90);
  ctx.fillStyle = accent;
  ctx.fillRect(0, INTERIOR_FLOOR_Y, roomWidth, 4);

  // Hanging shop lamps
  for (const lx of [220, 480, 720]) {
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

  // Exit Door on left
  ctx.fillStyle = '#374151';
  ctx.fillRect(60, INTERIOR_FLOOR_Y - 108, 70, 108);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(64, INTERIOR_FLOOR_Y - 104, 62, 100);
  ctx.fillStyle = accent;
  ctx.font = '700 11px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT TO STREET', 95, INTERIOR_FLOOR_Y - 116);

  // Shop Banner inside
  ctx.fillStyle = '#111315';
  ctx.fillRect(180, 124, 250, 34);
  ctx.strokeStyle = accent;
  ctx.strokeRect(180, 124, 250, 34);
  ctx.fillStyle = '#F3EFE6';
  ctx.font = '700 15px "Barlow Condensed", sans-serif';
  ctx.fillText(
    `${shop?.name.toUpperCase() ?? 'SHOP'} · ${shop?.subtitle.toUpperCase() ?? ''}`,
    305,
    146
  );

  // Display Shelves in background
  for (let s = 0; s < 2; s++) {
    const sx = 210 + s * 170;
    ctx.fillStyle = '#333840';
    ctx.fillRect(sx, INTERIOR_FLOOR_Y - 125, 130, 125);
    ctx.fillStyle = '#181B1E';
    ctx.fillRect(sx + 8, INTERIOR_FLOOR_Y - 112, 114, 28);
    ctx.fillRect(sx + 8, INTERIOR_FLOOR_Y - 72, 114, 28);
    // Merchandise boxes
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = k % 2 === 0 ? accent : '#94A3B8';
      ctx.fillRect(sx + 14 + k * 26, INTERIOR_FLOOR_Y - 100, 18, 16);
      ctx.fillRect(sx + 14 + k * 26, INTERIOR_FLOOR_Y - 60, 18, 16);
    }
  }

  // Shopkeeper NPC walking behind counter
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

  // Front Shop Counter (drawn in front of shopkeeper's legs!)
  ctx.fillStyle = '#4B3A2C';
  ctx.fillRect(600, INTERIOR_FLOOR_Y - 38, 230, 38);
  ctx.fillStyle = '#6D5440';
  ctx.fillRect(594, INTERIOR_FLOOR_Y - 44, 242, 8);
  // Register / Trade lamp
  ctx.fillStyle = '#1F2937';
  ctx.fillRect(635, INTERIOR_FLOOR_Y - 62, 28, 18);
  ctx.fillStyle = accent;
  ctx.font = '700 11px "Barlow Condensed", sans-serif';
  ctx.fillText('TRADE COUNTER', 715, INTERIOR_FLOOR_Y - 16);
}
