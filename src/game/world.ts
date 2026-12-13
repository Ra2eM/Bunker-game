import {
  BunkerSite,
  Hazard,
  Platform,
  ShopDef,
  Supplies,
  SupplyKind,
  SupplyNode,
  Survivor,
  Upgrades,
  WorldProp,
  WorldState,
} from './types';

export const WORLD_WIDTH = 7600;
export const GROUND_Y = 460;
export const BUNKER_X = 160;
export const BUNKER_Y = GROUND_Y;
export const DAY_DURATION = 150; // seconds per expedition before heavy fallout storm

export function getDistrictName(x: number): string {
  if (x < 1100) return 'Bunker Outskirts';
  if (x < 3300) return 'Shattered Main Street';
  if (x < 5400) return 'St. Jude Clinic & Overpass';
  return 'Crater Rail Yard';
}

export function getMaxEscort(upgrades: Upgrades): number {
  return 2 + upgrades.packLevel;
}

export function getBackpackCap(upgrades: Upgrades): number {
  return 12 + upgrades.packLevel * 6;
}

export function sumSupplies(s: Supplies): number {
  return s.food + s.water + s.medkit + s.radAway + s.fuel + s.scrap;
}

export function emptySupplies(): Supplies {
  return {food: 0, water: 0, medkit: 0, radAway: 0, fuel: 0, scrap: 0};
}

export function addSupply(target: Supplies, kind: SupplyKind, amount: number) {
  switch (kind) {
    case 'FOOD':
      target.food += amount;
      break;
    case 'WATER':
      target.water += amount;
      break;
    case 'MEDKIT':
      target.medkit += amount;
      break;
    case 'RAD_AWAY':
      target.radAway += amount;
      break;
    case 'FUEL':
      target.fuel += amount;
      break;
    case 'SCRAP':
      target.scrap += amount;
      break;
  }
}

export function createInitialBunkers(): BunkerSite[] {
  return [
    {
      id: 'bunker_04',
      name: 'Shelter 04',
      district: 'Bunker Outskirts',
      x: BUNKER_X,
      built: true,
      cost: {scrap: 0, fuel: 0, food: 0, water: 0},
    },
    {
      id: 'bunker_05',
      name: 'Shelter 05 · Main St',
      district: 'Shattered Main Street',
      x: 2790,
      built: false,
      cost: {scrap: 14, fuel: 8, food: 4, water: 4},
    },
    {
      id: 'bunker_06',
      name: 'Shelter 06 · Clinic Annex',
      district: 'St. Jude Clinic & Overpass',
      x: 4990,
      built: false,
      cost: {scrap: 20, fuel: 12, food: 6, water: 6},
    },
    {
      id: 'bunker_07',
      name: 'Shelter 07 · Rail Citadel',
      district: 'Crater Rail Yard',
      x: 6760,
      built: false,
      cost: {scrap: 26, fuel: 16, food: 8, water: 8},
    },
  ];
}

export function createShops(): ShopDef[] {
  return [
    {
      id: 'GROCER',
      name: 'Valley Grocer',
      subtitle: 'Rations & Clean Water',
      keeperName: 'Old Sal',
      keeperRole: 'Provisions Trader',
      townX: 1560,
      accentColor: '#E59838',
    },
    {
      id: 'PHARMACY',
      name: 'Mercy Pharmacy',
      subtitle: 'Medkits & Rad-Away',
      keeperName: 'Dr. Vance',
      keeperRole: 'Apothecary',
      townX: 2400,
      accentColor: '#EF4444',
    },
    {
      id: 'HARDWARE',
      name: 'Iron Hardware',
      subtitle: 'Scrap, Fuel & Parts',
      keeperName: 'Rocco',
      keeperRole: 'Salvage Broker',
      townX: 2970,
      accentColor: '#38BDF8',
    },
  ];
}

export function createPlatforms(): Platform[] {
  const platforms: Platform[] = [
    // Continuous base ground slabs with toxic/gap breaks to encourage platforming
    {id: 'g1', x: -120, y: GROUND_Y, w: 1280, h: 160, kind: 'GROUND'},
    // Gap 1160..1260 (broken sewer trench)
    {id: 'g2', x: 1260, y: GROUND_Y, w: 1380, h: 160, kind: 'GROUND'},
    // Gap 2640..2770 (collapsed street)
    {id: 'g3', x: 2770, y: GROUND_Y, w: 1320, h: 160, kind: 'GROUND'},
    // Gap 4090..4240 (deep fissure)
    {id: 'g4', x: 4240, y: GROUND_Y, w: 1440, h: 160, kind: 'GROUND'},
    // Gap 5680..5820 (crater trench)
    {id: 'g5', x: 5820, y: GROUND_Y, w: 1900, h: 160, kind: 'GROUND'},

    // Left & right boundary walls
    {id: 'wall_l', x: -120, y: 0, w: 80, h: 620, kind: 'CONCRETE'},
    {id: 'wall_r', x: WORLD_WIDTH, y: 0, w: 120, h: 620, kind: 'CONCRETE'},

    // --- District 1: Bunker Outskirts (0 - 1500) ---
    {id: 'p_watch1', x: 420, y: 385, w: 140, h: 16, kind: 'ONE_WAY'},
    {id: 'p_house1_a', x: 640, y: 360, w: 180, h: 16, kind: 'ROOF'},
    {id: 'p_house1_b', x: 760, y: 270, w: 160, h: 16, kind: 'ROOF'},
    {id: 'p_car1', x: 980, y: 405, w: 110, h: 16, kind: 'VEHICLE'},
    {id: 'p_bridge1', x: 1125, y: 390, w: 170, h: 16, kind: 'ONE_WAY'},

    // --- District 2: Shattered Main Street (1500 - 3300) ---
    {id: 'p_grocer_1', x: 1440, y: 370, w: 170, h: 16, kind: 'ONE_WAY'},
    {id: 'p_grocer_2', x: 1560, y: 275, w: 220, h: 18, kind: 'ROOF'},
    {id: 'p_awning', x: 1840, y: 325, w: 130, h: 14, kind: 'CRUMBLE'},
    {id: 'p_bus', x: 2010, y: 382, w: 210, h: 20, kind: 'VEHICLE'},
    {id: 'p_pharm_1', x: 2270, y: 350, w: 160, h: 16, kind: 'ONE_WAY'},
    {id: 'p_pharm_2', x: 2380, y: 250, w: 230, h: 18, kind: 'ROOF'},
    {id: 'p_gap2_a', x: 2655, y: 365, w: 100, h: 16, kind: 'CRUMBLE'},
    {id: 'p_hard_1', x: 2860, y: 375, w: 150, h: 16, kind: 'ONE_WAY'},
    {id: 'p_hard_2', x: 2980, y: 280, w: 190, h: 16, kind: 'ROOF'},
    {id: 'p_hard_3', x: 3180, y: 345, w: 130, h: 16, kind: 'ONE_WAY'},

    // --- District 3: St. Jude Clinic & Overpass (3300 - 5400) ---
    {id: 'p_over_ramp', x: 3420, y: 380, w: 150, h: 16, kind: 'ONE_WAY'},
    {id: 'p_over_1', x: 3580, y: 300, w: 360, h: 22, kind: 'CONCRETE'},
    {id: 'p_over_2', x: 3990, y: 330, w: 110, h: 16, kind: 'CRUMBLE'},
    {id: 'p_over_3', x: 4140, y: 380, w: 110, h: 16, kind: 'ONE_WAY'},
    {id: 'p_clinic_1', x: 4380, y: 365, w: 170, h: 16, kind: 'ONE_WAY'},
    {id: 'p_clinic_2', x: 4520, y: 265, w: 260, h: 18, kind: 'ROOF'},
    {id: 'p_clinic_3', x: 4600, y: 175, w: 140, h: 16, kind: 'ROOF'},
    {id: 'p_clinic_4', x: 4860, y: 320, w: 150, h: 16, kind: 'ONE_WAY'},
    {id: 'p_amb', x: 5080, y: 392, w: 150, h: 18, kind: 'VEHICLE'},
    {id: 'p_tower3', x: 5280, y: 310, w: 120, h: 16, kind: 'ONE_WAY'},

    // --- District 4: Crater Rail Yard (5400 - 7600) ---
    {id: 'p_gap4_a', x: 5690, y: 390, w: 120, h: 16, kind: 'CRUMBLE'},
    {id: 'p_train1', x: 5920, y: 368, w: 240, h: 20, kind: 'VEHICLE'},
    {id: 'p_crane1', x: 6180, y: 270, w: 180, h: 16, kind: 'ONE_WAY'},
    {id: 'p_train2', x: 6420, y: 368, w: 240, h: 20, kind: 'VEHICLE'},
    {id: 'p_crane2', x: 6560, y: 262, w: 200, h: 16, kind: 'ONE_WAY'},
    {id: 'p_silo1', x: 6840, y: 350, w: 160, h: 16, kind: 'ONE_WAY'},
    {id: 'p_silo2', x: 6980, y: 245, w: 210, h: 18, kind: 'ROOF'},
    {id: 'p_end_deck', x: 7260, y: 355, w: 220, h: 18, kind: 'CONCRETE'},
  ];
  return platforms;
}

export function createWorldProps(): WorldProp[] {
  return [
    {x: 340, y: GROUND_Y - 150, w: 26, h: 150, kind: 'LAMP'},
    {x: 620, y: GROUND_Y - 210, w: 320, h: 210, kind: 'BUILDING', title: 'ASHFORD HOMES', windows: true},
    {x: 965, y: GROUND_Y - 56, w: 140, h: 56, kind: 'CAR_WRECK'},
    {x: 1320, y: GROUND_Y - 115, w: 70, h: 115, kind: 'SIGN', title: 'MAIN ST →'},
    {x: 1420, y: GROUND_Y - 220, w: 380, h: 220, kind: 'BUILDING', title: 'VALLEY GROCER', windows: true},
    {x: 2000, y: GROUND_Y - 82, w: 230, h: 82, kind: 'BUS_WRECK'},
    {x: 2250, y: GROUND_Y - 240, w: 380, h: 240, kind: 'BUILDING', title: 'MERCY PHARMACY', windows: true},
    {x: 2840, y: GROUND_Y - 205, w: 340, h: 205, kind: 'BUILDING', title: 'IRON HARDWARE', windows: true},
    {x: 3340, y: GROUND_Y - 120, w: 80, h: 120, kind: 'SIGN', title: 'CLINIC 1KM'},
    {x: 3580, y: GROUND_Y - 160, w: 360, h: 160, kind: 'TOWER', title: 'OVERPASS'},
    {x: 4360, y: GROUND_Y - 295, w: 460, h: 295, kind: 'BUILDING', title: 'ST. JUDE CLINIC', windows: true},
    {x: 5070, y: GROUND_Y - 72, w: 170, h: 72, kind: 'CAR_WRECK'},
    {x: 5450, y: GROUND_Y - 150, w: 26, h: 150, kind: 'LAMP'},
    {x: 5910, y: GROUND_Y - 95, w: 260, h: 95, kind: 'BUS_WRECK'},
    {x: 6160, y: GROUND_Y - 260, w: 220, h: 260, kind: 'CRANE', title: 'GANTRY 02'},
    {x: 6410, y: GROUND_Y - 95, w: 260, h: 95, kind: 'BUS_WRECK'},
    {x: 6820, y: GROUND_Y - 240, w: 390, h: 240, kind: 'BUILDING', title: 'DEPOT CONTROL', windows: true},
    {x: 7490, y: GROUND_Y - 130, w: 80, h: 130, kind: 'SIGN', title: 'BLAST ZONE'},
  ];
}

export function createSupplyNodes(): SupplyNode[] {
  const defs: Array<[number, number, SupplyKind, number]> = [
    // Outskirts
    [470, 355, 'FOOD', 2],
    [795, 240, 'WATER', 2],
    [920, 428, 'SCRAP', 3],
    [1035, 375, 'SCRAP', 3],
    [1195, 360, 'MEDKIT', 1],

    // Main Street
    [1500, 340, 'FOOD', 2],
    [1640, 245, 'FOOD', 2],
    [1720, 428, 'WATER', 2],
    [2110, 350, 'FUEL', 3],
    [2440, 220, 'MEDKIT', 2],
    [2530, 220, 'RAD_AWAY', 2],
    [2340, 428, 'MEDKIT', 1],
    [3040, 250, 'SCRAP', 4],
    [3120, 428, 'FUEL', 2],
    [3230, 315, 'WATER', 2],
    [3290, 428, 'SCRAP', 3],

    // Clinic & Overpass
    [3680, 270, 'FOOD', 2],
    [3840, 270, 'SCRAP', 4],
    [3920, 428, 'WATER', 2],
    [4450, 335, 'MEDKIT', 2],
    [4620, 235, 'RAD_AWAY', 2],
    [4670, 145, 'MEDKIT', 2],
    [4930, 290, 'WATER', 2],
    [5150, 362, 'FUEL', 3],
    [5330, 280, 'FOOD', 2],
    [5530, 428, 'SCRAP', 4],

    // Crater Rail Yard
    [6020, 338, 'FUEL', 3],
    [6260, 240, 'SCRAP', 5],
    [6520, 338, 'FOOD', 3],
    [6650, 232, 'RAD_AWAY', 2],
    [6910, 320, 'MEDKIT', 2],
    [7070, 215, 'FUEL', 4],
    [7140, 215, 'SCRAP', 5],
    [7360, 325, 'RAD_AWAY', 2],
    [7420, 428, 'FOOD', 3],
  ];

  return defs.map(([x, y, kind, amount], i) => ({
    id: `sup_${i}`,
    x,
    y,
    kind,
    amount,
    collected: false,
    bobOffset: i * 0.7,
  }));
}

export function createHazards(day: number): Hazard[] {
  const hpBonus = Math.floor((day - 1) / 2);
  return [
    {id: 'rad1', x: 850, y: GROUND_Y - 12, w: 100, h: 16, kind: 'RAD_POOL'},
    {id: 'rad2', x: 1850, y: GROUND_Y - 12, w: 120, h: 16, kind: 'RAD_POOL'},
    {id: 'rad3', x: 3560, y: GROUND_Y - 12, w: 140, h: 16, kind: 'RAD_POOL'},
    {id: 'rad4', x: 4780, y: GROUND_Y - 12, w: 140, h: 16, kind: 'RAD_POOL'},
    {id: 'rad5', x: 6120, y: GROUND_Y - 12, w: 170, h: 16, kind: 'RAD_POOL'},
    {id: 'rad6', x: 6680, y: GROUND_Y - 12, w: 140, h: 16, kind: 'RAD_POOL'},

    {id: 'stm1', x: 1480, y: GROUND_Y - 64, w: 36, h: 64, kind: 'STEAM_VENT', cycleOffset: 0},
    {id: 'stm2', x: 2950, y: GROUND_Y - 64, w: 36, h: 64, kind: 'STEAM_VENT', cycleOffset: 1.4},
    {id: 'stm3', x: 4460, y: GROUND_Y - 64, w: 36, h: 64, kind: 'STEAM_VENT', cycleOffset: 0.7},
    {id: 'stm4', x: 6320, y: GROUND_Y - 64, w: 36, h: 64, kind: 'STEAM_VENT', cycleOffset: 2.0},

    {
      id: 'h1',
      x: 1680,
      y: GROUND_Y - 30,
      w: 38,
      h: 28,
      kind: 'FERAL_HOUND',
      minX: 1520,
      maxX: 1810,
      vx: 72,
      hp: 2 + hpBonus,
      maxHp: 2 + hpBonus,
      stunTimer: 0,
      facing: 1,
    },
    {
      id: 'h2',
      x: 2420,
      y: GROUND_Y - 30,
      w: 38,
      h: 28,
      kind: 'FERAL_HOUND',
      minX: 2240,
      maxX: 2580,
      vx: -85,
      hp: 2 + hpBonus,
      maxHp: 2 + hpBonus,
      stunTimer: 0,
      facing: -1,
    },
    {
      id: 'h3',
      x: 3740,
      y: 300 - 30,
      w: 38,
      h: 28,
      kind: 'FERAL_HOUND',
      minX: 3595,
      maxX: 3910,
      vx: 80,
      hp: 2 + hpBonus,
      maxHp: 2 + hpBonus,
      stunTimer: 0,
      facing: 1,
    },
    {
      id: 's1',
      x: 4650,
      y: GROUND_Y - 46,
      w: 32,
      h: 46,
      kind: 'ASH_STALKER',
      minX: 4340,
      maxX: 4740,
      vx: 64,
      hp: 3 + hpBonus,
      maxHp: 3 + hpBonus,
      stunTimer: 0,
      facing: 1,
    },
    {
      id: 'h4',
      x: 5250,
      y: GROUND_Y - 30,
      w: 38,
      h: 28,
      kind: 'FERAL_HOUND',
      minX: 5060,
      maxX: 5580,
      vx: -95,
      hp: 3 + hpBonus,
      maxHp: 3 + hpBonus,
      stunTimer: 0,
      facing: -1,
    },
    {
      id: 's2',
      x: 6040,
      y: 368 - 46,
      w: 32,
      h: 46,
      kind: 'ASH_STALKER',
      minX: 5930,
      maxX: 6130,
      vx: 58,
      hp: 3 + hpBonus,
      maxHp: 3 + hpBonus,
      stunTimer: 0,
      facing: 1,
    },
    {
      id: 's3',
      x: 7020,
      y: GROUND_Y - 46,
      w: 32,
      h: 46,
      kind: 'ASH_STALKER',
      minX: 6850,
      maxX: 7360,
      vx: -82,
      hp: 4 + hpBonus,
      maxHp: 4 + hpBonus,
      stunTimer: 0,
      facing: -1,
    },
  ];
}

export function createInitialSurvivors(): Survivor[] {
  const list: Array<
    Omit<
      Survivor,
      | 'vx'
      | 'vy'
      | 'w'
      | 'h'
      | 'facing'
      | 'onGround'
      | 'status'
      | 'health'
      | 'hunger'
      | 'thirst'
      | 'radiation'
    >
  > = [
    {
      id: 'surv_1',
      name: 'Elena',
      role: 'Field Nurse',
      district: 'Bunker Outskirts',
      x: 820,
      y: 232,
      coatColor: '#38B2AC',
      dialogue: 'Thank God! I packed bandages—lead me to the bunker!',
    },
    {
      id: 'surv_2',
      name: 'Mateo',
      role: 'Courier Kid',
      district: 'Bunker Outskirts',
      x: 1360,
      y: GROUND_Y - 38,
      coatColor: '#E59838',
      dialogue: 'My bike broke in the ashfall. Can I stick with you?',
    },
    {
      id: 'surv_3',
      name: 'Nora',
      role: 'Grocer',
      district: 'Shattered Main Street',
      x: 1680,
      y: 237,
      coatColor: '#D97706',
      dialogue: 'The street hounds drove me onto the roof. Ready to move!',
    },
    {
      id: 'surv_4',
      name: 'Dr. Lin',
      role: 'Surgeon',
      district: 'Shattered Main Street',
      x: 2490,
      y: 212,
      coatColor: '#60A5FA',
      dialogue: 'People need medical help back at shelter. Let us go!',
    },
    {
      id: 'surv_5',
      name: 'Old Hank',
      role: 'Mechanic',
      district: 'Shattered Main Street',
      x: 3060,
      y: 242,
      coatColor: '#9CA3AF',
      dialogue: 'I can fix your bunker air scrubbers once we get inside!',
    },
    {
      id: 'surv_6',
      name: 'Priya',
      role: 'Botanist',
      district: 'St. Jude Clinic & Overpass',
      x: 3790,
      y: 262,
      coatColor: '#34D399',
      dialogue: 'The overpass is cracking. Get us off this concrete!',
    },
    {
      id: 'surv_7',
      name: 'Marcus',
      role: 'Paramedic',
      district: 'St. Jude Clinic & Overpass',
      x: 4655,
      y: 137,
      coatColor: '#F87171',
      dialogue: 'Found spare iodine tablets up here—cover me!',
    },
    {
      id: 'surv_8',
      name: 'Sofia',
      role: 'Radio Tech',
      district: 'St. Jude Clinic & Overpass',
      x: 5330,
      y: 272,
      coatColor: '#A78BFA',
      dialogue: 'I heard your shelter beacon from the clinic tower!',
    },
    {
      id: 'surv_9',
      name: 'Capt. Reyes',
      role: 'Firefighter',
      district: 'Crater Rail Yard',
      x: 6620,
      y: 224,
      coatColor: '#FB923C',
      dialogue: 'Heavy rads out here. Keep moving west to the hatch!',
    },
    {
      id: 'surv_10',
      name: 'Maya',
      role: 'Rail Engineer',
      district: 'Crater Rail Yard',
      x: 7340,
      y: 317,
      coatColor: '#FBBF24',
      dialogue: 'That blast shook the whole yard. Last one out—let us run!',
    },
  ];

  return list.map((s, idx) => ({
    ...s,
    vx: 0,
    vy: 0,
    w: 24,
    h: 38,
    facing: -1,
    onGround: false,
    status: 'STRANDED',
    health: 78 + Math.floor(Math.random() * 16),
    hunger: 58 + Math.floor(Math.random() * 20),
    thirst: 55 + Math.floor(Math.random() * 20),
    radiation: 12 + Math.floor(Math.random() * 18),
    interiorX: 290 + (idx % 5) * 125,
    interiorY: GROUND_Y - 38,
    interiorTargetX: 340 + (idx % 4) * 160,
    interiorPauseTimer: 1 + (idx % 3),
    interiorFacing: idx % 2 === 0 ? 1 : -1,
    interiorSpeech: null,
    interiorSpeechTimer: 0,
  }));
}

export function createInitialWorld(): WorldState {
  return {
    day: 1,
    dayTimeLeft: DAY_DURATION,
    dayDuration: DAY_DURATION,
    stormActive: false,
    worldWidth: WORLD_WIDTH,
    bunkerX: BUNKER_X,
    bunkerY: BUNKER_Y,
    scene: 'TOWN',
    activeBunkerId: 'bunker_04',
    activeShopId: null,
    returnTownX: 240,
    returnTownY: GROUND_Y - 42,
    bunkers: createInitialBunkers(),
    shops: createShops(),
    interior: {
      playerX: 160,
      playerY: GROUND_Y - 42,
      playerVx: 0,
      playerVy: 0,
      playerFacing: 1,
      onGround: true,
      animTime: 0,
      keeperX: 670,
      keeperDir: 1,
      keeperPause: 1.5,
      keeperSpeech: null,
      keeperSpeechTimer: 0,
    },
    caps: 18,
    player: {
      x: 240,
      y: GROUND_Y - 42,
      vx: 0,
      vy: 0,
      w: 26,
      h: 42,
      facing: 1,
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpsLeft: 1,
      hp: 100,
      maxHp: 100,
      radiation: 0,
      stamina: 100,
      invulnTimer: 0,
      attackTimer: 0,
      attackCooldown: 0,
      animTime: 0,
      nearBunker: true,
    },
    platforms: createPlatforms(),
    props: createWorldProps(),
    supplies: createSupplyNodes(),
    hazards: createHazards(1),
    survivors: createInitialSurvivors(),
    bunkerSupplies: {
      food: 4,
      water: 4,
      medkit: 2,
      radAway: 2,
      fuel: 3,
      scrap: 3,
    },
    backpack: emptySupplies(),
    upgrades: {
      bootsLevel: 0,
      maskLevel: 0,
      packLevel: 0,
      crowbarLevel: 0,
    },
    particles: [],
    floatingTexts: [],
    trail: [],
    lastMessage:
      'Explore east to rescue survivors, visit town shops, or gather scrap & fuel to build new bunkers!',
    lastMessageTimer: 6.5,
    cameraX: 0,
    cameraY: 0,
    shakeTimer: 0,
    totalRescuedAllTime: 0,
    causeOfDeath: null,
    activeInteraction: null,
  };
}
