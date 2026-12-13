import {
  BunkerSite,
  ChargeStation,
  Hazard,
  LootContainer,
  MapStructure,
  Platform,
  ShopDef,
  StoryEntry,
  Supplies,
  SupplyKind,
  SupplyNode,
  Survivor,
  TransportVehicle,
  Upgrades,
  WorldProp,
  WorldState,
} from './types';

export const WORLD_WIDTH = 8000;
export const GROUND_Y = 460;
export const TUNNEL_FLOOR_Y = 615;
export const BUNKER_X = 160;
export const BUNKER_Y = GROUND_Y;
export const DAY_DURATION = 160;

export function getDistrictName(x: number, y = GROUND_Y): string {
  if (y > GROUND_Y + 35) {
    if (x < 1600) return 'Outskirts Culvert';
    if (x < 3300) return 'Main St. Subway';
    return 'Deep Metro Tunnel';
  }
  if (x < 1200) return 'Bunker Outskirts';
  if (x < 3350) return 'Shattered Main Street';
  if (x < 5550) return 'St. Jude Clinic & Overpass';
  return 'Crater Rail Yard';
}

export function getMaxEscort(upgrades: Upgrades): number {
  return 2 + upgrades.packLevel;
}

export function getBackpackCap(upgrades: Upgrades): number {
  return 16 + upgrades.packLevel * 6;
}

export function getSuitMaxCharge(upgrades: Upgrades): number {
  return 100 + (upgrades.suitCapLevel ?? 0) * 40;
}

export function getPowerBankMax(upgrades: Upgrades): number {
  return 60 + (upgrades.powerBankLevel ?? 0) * 40;
}

export function sumSupplies(s: Supplies): number {
  return (
    s.food +
    s.water +
    s.medkit +
    s.radAway +
    s.fuel +
    s.scrap +
    (s.armorPlate ?? 0) +
    (s.radPills ?? 0) +
    (s.filterMask ?? 0)
  );
}

export function emptySupplies(): Supplies {
  return {
    food: 0,
    water: 0,
    medkit: 0,
    radAway: 0,
    fuel: 0,
    scrap: 0,
    armorPlate: 0,
    radPills: 0,
    filterMask: 0,
  };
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
    case 'ARMOR_PLATE':
      target.armorPlate = (target.armorPlate ?? 0) + amount;
      break;
    case 'RAD_PILLS':
      target.radPills = (target.radPills ?? 0) + amount;
      break;
    case 'FILTER_MASK':
      target.filterMask = (target.filterMask ?? 0) + amount;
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
      x: 2820,
      built: false,
      cost: {scrap: 14, fuel: 8, food: 4, water: 4},
    },
    {
      id: 'bunker_06',
      name: 'Shelter 06 · Clinic Annex',
      district: 'St. Jude Clinic & Overpass',
      x: 5030,
      built: false,
      cost: {scrap: 20, fuel: 12, food: 6, water: 6},
    },
    {
      id: 'bunker_07',
      name: 'Shelter 07 · Rail Citadel',
      district: 'Crater Rail Yard',
      x: 6820,
      built: false,
      cost: {scrap: 26, fuel: 16, food: 8, water: 8},
    },
  ];
}

export function createChargeStations(): ChargeStation[] {
  return [
    {
      id: 'cs_1',
      name: 'Outskirts Solar Relay',
      district: 'Bunker Outskirts',
      x: 560,
      y: GROUND_Y,
      online: true,
    },
    {
      id: 'cs_2',
      name: 'Main St. Grid Pylon',
      district: 'Shattered Main Street',
      x: 2180,
      y: GROUND_Y,
      online: true,
    },
    {
      id: 'cs_3',
      name: 'Overpass Substation',
      district: 'St. Jude Clinic & Overpass',
      x: 3420,
      y: GROUND_Y,
      online: false,
      repairScrapCost: 2,
    },
    {
      id: 'cs_4',
      name: 'Clinic Emergency Dock',
      district: 'St. Jude Clinic & Overpass',
      x: 5260,
      y: GROUND_Y,
      online: true,
    },
    {
      id: 'cs_5',
      name: 'Rail Yard Transformer',
      district: 'Crater Rail Yard',
      x: 6620,
      y: GROUND_Y,
      online: false,
      repairScrapCost: 3,
    },
  ];
}

export function createVehicles(): TransportVehicle[] {
  return [
    {
      id: 'veh_buggy',
      name: 'E-Scout Buggy',
      kind: 'E_BUGGY',
      x: 420,
      y: GROUND_Y - 34,
      vx: 0,
      vy: 0,
      w: 58,
      h: 34,
      facing: 1,
      onGround: true,
      battery: 45,
      maxBattery: 100,
      speedMult: 1.65,
      radShieldBonus: 0.25,
      color: '#E59838',
    },
    {
      id: 'veh_rover',
      name: 'Armored E-Rover',
      kind: 'ARMORED_ROVER',
      x: 3340,
      y: GROUND_Y - 40,
      vx: 0,
      vy: 0,
      w: 72,
      h: 40,
      facing: 1,
      onGround: true,
      battery: 35,
      maxBattery: 100,
      speedMult: 1.5,
      radShieldBonus: 0.55,
      color: '#38BDF8',
    },
    {
      id: 'veh_cart',
      name: 'Depot Rail Cart',
      kind: 'RAIL_CART',
      x: 5980,
      y: GROUND_Y - 36,
      vx: 0,
      vy: 0,
      w: 66,
      h: 36,
      facing: 1,
      onGround: true,
      battery: 25,
      maxBattery: 100,
      speedMult: 1.85,
      radShieldBonus: 0.35,
      color: '#A855F7',
    },
  ];
}

export function createMapStructures(): MapStructure[] {
  return [
    {
      id: 'st_story_1',
      kind: 'STORY_TERMINAL',
      name: 'Civil Defense Siren Box',
      x: 330,
      y: GROUND_Y,
      storyId: 'log_2',
    },
    {
      id: 'st_pump_1',
      kind: 'WATER_PUMP',
      name: 'Hand Water Cistern',
      x: 1300,
      y: GROUND_Y,
      usedToday: false,
    },
    {
      id: 'st_vend_1',
      kind: 'VENDING_MACHINE',
      name: 'Metro Ration Dispenser',
      x: 1790,
      y: GROUND_Y,
      usedToday: false,
    },
    {
      id: 'st_story_2',
      kind: 'STORY_TERMINAL',
      name: "Mayor's Notice Board",
      x: 2680,
      y: GROUND_Y,
      storyId: 'log_3',
    },
    {
      id: 'st_decon_1',
      kind: 'DECON_SHOWER',
      name: 'Street Decon Booth',
      x: 3180,
      y: GROUND_Y,
      usedToday: false,
    },
    {
      id: 'st_radio_1',
      kind: 'RADIO_TOWER',
      name: 'Overpass Beacon Dish',
      x: 3770,
      y: 295,
      storyId: 'log_4',
      usedToday: false,
    },
    {
      id: 'st_story_3',
      kind: 'STORY_TERMINAL',
      name: 'Clinic Quarantine Log',
      x: 4540,
      y: GROUND_Y,
      storyId: 'log_5',
    },
    {
      id: 'st_decon_2',
      kind: 'DECON_SHOWER',
      name: 'Hospital Decon Arch',
      x: 4920,
      y: GROUND_Y,
      usedToday: false,
    },
    {
      id: 'st_story_4',
      kind: 'STORY_TERMINAL',
      name: 'Metro Grid Control',
      x: 4520,
      y: TUNNEL_FLOOR_Y,
      storyId: 'log_6',
    },
    {
      id: 'st_vend_2',
      kind: 'VENDING_MACHINE',
      name: 'Depot Supply Kiosk',
      x: 6410,
      y: GROUND_Y,
      usedToday: false,
    },
    {
      id: 'st_story_5',
      kind: 'STORY_TERMINAL',
      name: 'Rail Yard Black Box',
      x: 7410,
      y: 355,
      storyId: 'log_7',
    },
  ];
}

export function createStoryLogs(): StoryEntry[] {
  return [
    {
      id: 'log_1',
      chapter: 1,
      title: 'Day Zero: Shelter 04 Awakens',
      location: 'Shelter 04 Airlock',
      body: 'At 06:14, Project Beacon sirens tore across Ashford Valley before the flash whitened the sky. Shelter 04 sealed just in time—but ten townsfolk never made it inside. Charge your Hazmat Suit, keep your portable Power Bank topped off, and bring everyone home.',
      discovered: true,
    },
    {
      id: 'log_2',
      chapter: 2,
      title: 'Civil Defense Directive 09',
      location: 'Bunker Outskirts',
      body: 'Emergency broadcast tape: "Ashfall cloud moving east-to-west. Standard clothing offers zero protection—only powered Hazmat rigs or armored cabs shield against fallout particles. Utility E-Scooters and solar relays remain active along Highway 4."',
      discovered: false,
      rewardText: '+6 Caps & Radio Map Ping',
    },
    {
      id: 'log_3',
      chapter: 3,
      title: "Mayor Harlan's Last Dispatch",
      location: 'Shattered Main Street',
      body: '"We split the town into three safe zones: Valley Grocer, Mercy Pharmacy, and Iron Hardware. Shopkeepers refused to abandon the wounded. If anyone from Shelter 04 reads this—keep the trades alive and watch the subway grates; crawlers nested below."',
      discovered: false,
      rewardText: '+8 Caps & +1 Rad-Pills',
    },
    {
      id: 'log_4',
      chapter: 4,
      title: 'Project Beacon Frequency',
      location: 'Overpass Beacon Dish',
      body: 'The dish locked onto an automated military orbital relay: "Regional evacuation convoys diverted to Shelter 07 Rail Citadel. Any surviving engineer carrying high-capacity Power Banks can restart dead substations with salvaged scrap."',
      discovered: false,
      rewardText: '+10 Caps & +2 Ammo',
    },
    {
      id: 'log_5',
      chapter: 5,
      title: 'Dr. Vance & St. Jude Triage',
      location: 'St. Jude Clinic',
      body: 'Quarantine log #44: "Radiation sickness spikes fast once suit batteries hit zero. We stockpiled Armor Plates, Iodine Rad-Pills, and Charcoal Filter Masks across upper wards—take what you need to survive the Crater Yard."',
      discovered: false,
      rewardText: '+1 Medkit & +1 Filter Mask',
    },
    {
      id: 'log_6',
      chapter: 6,
      title: 'Beneath the Ash: Metro Grid',
      location: 'Deep Metro Tunnel',
      body: 'Maintenance slate: "Subway cables still carry trickle current from Geothermal Shaft 3. The tunnels shield travelers from sky storms, though Tunnel Crawlers hunt by sound. Keep a spare weapon ready."',
      discovered: false,
      rewardText: '+12 Caps & +2 Scrap',
    },
    {
      id: 'log_7',
      chapter: 7,
      title: 'The Black Box of Train 404',
      location: 'Crater Rail Yard',
      body: 'Flight recorder from the derailed relief train: "Cargo manifest intact—EXO-SUIT prototype and Scout Rifle secured in the gantry safes. If all ten Ashford survivors reach shelter, the valley can rebuild."',
      discovered: false,
      rewardText: '+15 Caps & +1 Armor Plate',
    },
    {
      id: 'log_8',
      chapter: 8,
      title: 'A New Dawn for Ashford',
      location: 'Bunker Network Complete',
      body: 'With all ten survivors sheltered and the radiation grid stabilized, Shelter 04 transmits the first all-clear signal since the blast. Ashford Valley endures.',
      discovered: false,
    },
  ];
}

export function createShops(): ShopDef[] {
  return [
    {
      id: 'GROCER',
      name: 'Valley Grocer',
      subtitle: 'Food, Water & Rations',
      keeperName: 'Old Sal',
      keeperRole: 'Provisions Trader',
      townX: 1540,
      accentColor: '#E59838',
    },
    {
      id: 'PHARMACY',
      name: 'Mercy Pharmacy',
      subtitle: 'Medkits, Rad-Away & Suits',
      keeperName: 'Dr. Vance',
      keeperRole: 'Apothecary',
      townX: 2400,
      accentColor: '#EF4444',
    },
    {
      id: 'HARDWARE',
      name: 'Iron Hardware',
      subtitle: 'Weapons, Ammo, Scrap & Gear',
      keeperName: 'Rocco',
      keeperRole: 'Armorer & Salvage',
      townX: 2990,
      accentColor: '#38BDF8',
    },
  ];
}

export function createPlatforms(): Platform[] {
  return [
    // --- Street Level Ground Slabs (with manhole/subway shafts for downward paths!) ---
    {id: 'g1', x: -120, y: GROUND_Y, w: 870, h: 48, kind: 'GROUND'},
    // Shaft 1 down (750..870) -> grate bridge above it
    {id: 'g1_bridge', x: 750, y: GROUND_Y, w: 120, h: 12, kind: 'ONE_WAY'},
    {id: 'g2', x: 870, y: GROUND_Y, w: 360, h: 48, kind: 'GROUND'},
    // Shaft 1b up (1230..1350)
    {id: 'g2_bridge', x: 1230, y: GROUND_Y, w: 120, h: 12, kind: 'ONE_WAY'},
    {id: 'g3', x: 1350, y: GROUND_Y, w: 540, h: 48, kind: 'GROUND'},
    // Shaft 2 down into Main St Subway (1890..2010)
    {id: 'g3_bridge', x: 1890, y: GROUND_Y, w: 120, h: 12, kind: 'ONE_WAY'},
    {id: 'g4', x: 2010, y: GROUND_Y, w: 590, h: 48, kind: 'GROUND'},
    // Shaft 2b up (2600..2730)
    {id: 'g4_bridge', x: 2600, y: GROUND_Y, w: 130, h: 12, kind: 'ONE_WAY'},
    {id: 'g5', x: 2730, y: GROUND_Y, w: 1410, h: 48, kind: 'GROUND'},
    // Shaft 3 down into Deep Metro (4140..4270)
    {id: 'g5_bridge', x: 4140, y: GROUND_Y, w: 130, h: 12, kind: 'ONE_WAY'},
    {id: 'g6', x: 4270, y: GROUND_Y, w: 1450, h: 48, kind: 'GROUND'},
    // Shaft 3b up (5720..5850)
    {id: 'g6_bridge', x: 5720, y: GROUND_Y, w: 130, h: 12, kind: 'ONE_WAY'},
    {id: 'g7', x: 5850, y: GROUND_Y, w: 2250, h: 48, kind: 'GROUND'},

    // --- Underground Tunnel Floors & Step Platforms (Down Paths!) ---
    {id: 't1_floor', x: 660, y: TUNNEL_FLOOR_Y, w: 780, h: 110, kind: 'TUNNEL'},
    {id: 't1_step1', x: 755, y: 540, w: 105, h: 14, kind: 'ONE_WAY'},
    {id: 't1_step2', x: 1235, y: 540, w: 105, h: 14, kind: 'ONE_WAY'},

    {id: 't2_floor', x: 1780, y: TUNNEL_FLOOR_Y, w: 1060, h: 110, kind: 'TUNNEL'},
    {id: 't2_step1', x: 1895, y: 540, w: 105, h: 14, kind: 'ONE_WAY'},
    {id: 't2_step2', x: 2610, y: 540, w: 105, h: 14, kind: 'ONE_WAY'},

    {id: 't3_floor', x: 4040, y: TUNNEL_FLOOR_Y, w: 1920, h: 110, kind: 'TUNNEL'},
    {id: 't3_step1', x: 4150, y: 540, w: 110, h: 14, kind: 'ONE_WAY'},
    {id: 't3_ledge', x: 4820, y: 550, w: 200, h: 14, kind: 'ONE_WAY'},
    {id: 't3_step2', x: 5730, y: 540, w: 110, h: 14, kind: 'ONE_WAY'},

    // Left & right boundary walls
    {id: 'wall_l', x: -120, y: -120, w: 80, h: 860, kind: 'CONCRETE'},
    {id: 'wall_r', x: WORLD_WIDTH, y: -120, w: 120, h: 860, kind: 'CONCRETE'},

    // --- High Rooftop & Skybridge Routes (Up Paths!) ---
    // District 1: Outskirts
    {id: 'p_watch1', x: 420, y: 382, w: 140, h: 16, kind: 'ONE_WAY'},
    {id: 'p_house1_a', x: 610, y: 345, w: 190, h: 16, kind: 'ROOF'},
    {id: 'p_house1_b', x: 740, y: 245, w: 190, h: 16, kind: 'ROOF'},
    {id: 'p_house1_c', x: 960, y: 170, w: 160, h: 16, kind: 'ROOF'},
    {id: 'p_car1', x: 980, y: 402, w: 110, h: 16, kind: 'VEHICLE'},
    {id: 'p_bridge1', x: 1140, y: 350, w: 160, h: 16, kind: 'ONE_WAY'},

    // District 2: Main Street
    {id: 'p_grocer_1', x: 1430, y: 370, w: 170, h: 16, kind: 'ONE_WAY'},
    {id: 'p_grocer_2', x: 1550, y: 270, w: 230, h: 18, kind: 'ROOF'},
    {id: 'p_sky1', x: 1820, y: 220, w: 180, h: 14, kind: 'CRUMBLE'},
    {id: 'p_bus', x: 2030, y: 382, w: 210, h: 20, kind: 'VEHICLE'},
    {id: 'p_pharm_1', x: 2270, y: 350, w: 160, h: 16, kind: 'ONE_WAY'},
    {id: 'p_pharm_2', x: 2380, y: 245, w: 240, h: 18, kind: 'ROOF'},
    {id: 'p_pharm_3', x: 2440, y: 148, w: 170, h: 16, kind: 'ROOF'},
    {id: 'p_gap2_a', x: 2660, y: 310, w: 120, h: 16, kind: 'CRUMBLE'},
    {id: 'p_hard_1', x: 2870, y: 375, w: 150, h: 16, kind: 'ONE_WAY'},
    {id: 'p_hard_2', x: 2990, y: 275, w: 200, h: 16, kind: 'ROOF'},
    {id: 'p_hard_3', x: 3210, y: 345, w: 140, h: 16, kind: 'ONE_WAY'},

    // District 3: St. Jude Clinic & Overpass
    {id: 'p_over_ramp', x: 3440, y: 380, w: 150, h: 16, kind: 'ONE_WAY'},
    {id: 'p_over_1', x: 3600, y: 295, w: 370, h: 22, kind: 'CONCRETE'},
    {id: 'p_over_hi', x: 3700, y: 195, w: 190, h: 16, kind: 'ONE_WAY'},
    {id: 'p_over_2', x: 4000, y: 330, w: 110, h: 16, kind: 'CRUMBLE'},
    {id: 'p_clinic_1', x: 4390, y: 365, w: 170, h: 16, kind: 'ONE_WAY'},
    {id: 'p_clinic_2', x: 4530, y: 265, w: 270, h: 18, kind: 'ROOF'},
    {id: 'p_clinic_3', x: 4600, y: 165, w: 170, h: 16, kind: 'ROOF'},
    {id: 'p_clinic_4', x: 4880, y: 315, w: 150, h: 16, kind: 'ONE_WAY'},
    {id: 'p_amb', x: 5110, y: 392, w: 150, h: 18, kind: 'VEHICLE'},
    {id: 'p_tower3', x: 5320, y: 300, w: 150, h: 16, kind: 'ONE_WAY'},
    {id: 'p_tower3_hi', x: 5340, y: 195, w: 130, h: 16, kind: 'ROOF'},

    // District 4: Crater Rail Yard
    {id: 'p_train1', x: 5940, y: 368, w: 240, h: 20, kind: 'VEHICLE'},
    {id: 'p_crane1', x: 6200, y: 270, w: 190, h: 16, kind: 'ONE_WAY'},
    {id: 'p_crane1_top', x: 6220, y: 168, w: 160, h: 16, kind: 'ROOF'},
    {id: 'p_train2', x: 6450, y: 368, w: 240, h: 20, kind: 'VEHICLE'},
    {id: 'p_crane2', x: 6580, y: 262, w: 200, h: 16, kind: 'ONE_WAY'},
    {id: 'p_silo1', x: 6900, y: 350, w: 160, h: 16, kind: 'ONE_WAY'},
    {id: 'p_silo2', x: 7040, y: 245, w: 210, h: 18, kind: 'ROOF'},
    {id: 'p_silo3', x: 7100, y: 148, w: 160, h: 16, kind: 'ROOF'},
    {id: 'p_end_deck', x: 7340, y: 355, w: 260, h: 18, kind: 'CONCRETE'},
  ];
}

export function createWorldProps(): WorldProp[] {
  return [
    {x: 340, y: GROUND_Y - 150, w: 26, h: 150, kind: 'LAMP'},
    {x: 600, y: GROUND_Y - 220, w: 340, h: 220, kind: 'BUILDING', title: 'ASHFORD HOMES', windows: true},
    {x: 755, y: GROUND_Y - 82, w: 110, h: 32, kind: 'SUBWAY_SIGN', title: '↓ CULVERT'},
    {x: 965, y: GROUND_Y - 56, w: 140, h: 56, kind: 'CAR_WRECK'},
    {x: 1355, y: GROUND_Y - 115, w: 70, h: 115, kind: 'SIGN', title: 'MAIN ST →'},
    {x: 1410, y: GROUND_Y - 225, w: 380, h: 225, kind: 'BUILDING', title: 'VALLEY GROCER', windows: true},
    {x: 1895, y: GROUND_Y - 82, w: 110, h: 32, kind: 'SUBWAY_SIGN', title: '↓ SUBWAY'},
    {x: 2020, y: GROUND_Y - 82, w: 230, h: 82, kind: 'BUS_WRECK'},
    {x: 2250, y: GROUND_Y - 245, w: 390, h: 245, kind: 'BUILDING', title: 'MERCY PHARMACY', windows: true},
    {x: 2860, y: GROUND_Y - 210, w: 350, h: 210, kind: 'BUILDING', title: 'IRON HARDWARE', windows: true},
    {x: 3360, y: GROUND_Y - 120, w: 80, h: 120, kind: 'SIGN', title: 'CLINIC 1KM'},
    {x: 3600, y: GROUND_Y - 165, w: 370, h: 165, kind: 'TOWER', title: 'OVERPASS'},
    {x: 4150, y: GROUND_Y - 82, w: 110, h: 32, kind: 'SUBWAY_SIGN', title: '↓ METRO'},
    {x: 4370, y: GROUND_Y - 295, w: 460, h: 295, kind: 'BUILDING', title: 'ST. JUDE CLINIC', windows: true},
    {x: 5100, y: GROUND_Y - 72, w: 170, h: 72, kind: 'CAR_WRECK'},
    {x: 5500, y: GROUND_Y - 150, w: 26, h: 150, kind: 'LAMP'},
    {x: 5930, y: GROUND_Y - 95, w: 260, h: 95, kind: 'BUS_WRECK'},
    {x: 6180, y: GROUND_Y - 290, w: 230, h: 290, kind: 'CRANE', title: 'GANTRY 02'},
    {x: 6440, y: GROUND_Y - 95, w: 260, h: 95, kind: 'BUS_WRECK'},
    {x: 6880, y: GROUND_Y - 240, w: 390, h: 240, kind: 'BUILDING', title: 'DEPOT CONTROL', windows: true},
    {x: 7680, y: GROUND_Y - 130, w: 80, h: 130, kind: 'SIGN', title: 'CRATER EDGE'},
  ];
}

export function createLootContainers(): LootContainer[] {
  return [
    // Outskirts Roof & Culvert (hidden off street!)
    {
      id: 'lc_1',
      x: 485,
      y: 382,
      kind: 'FRIDGE',
      rarity: 'COMMON',
      searched: false,
      rewardSupply: 'FOOD',
      rewardAmount: 2,
      rewardCaps: 6,
    },
    {
      id: 'lc_2',
      x: 1030,
      y: 170,
      kind: 'LOCKER',
      rarity: 'UNCOMMON',
      searched: false,
      rewardSupply: 'SCRAP',
      rewardAmount: 3,
      rewardCaps: 10,
      rewardAmmo: 4,
      rewardWeapon: 'BASEBALL_BAT',
    },
    {
      id: 'lc_3',
      x: 1040,
      y: TUNNEL_FLOOR_Y,
      kind: 'MED_CABINET',
      rarity: 'UNCOMMON',
      searched: false,
      rewardSupply: 'MEDKIT',
      rewardAmount: 2,
      rewardCaps: 9,
      rewardAmmo: 3,
    },
    // Main Street Rooftops & Subway
    {
      id: 'lc_4',
      x: 1680,
      y: 270,
      kind: 'FRIDGE',
      rarity: 'UNCOMMON',
      searched: false,
      rewardSupply: 'WATER',
      rewardAmount: 3,
      rewardCaps: 10,
    },
    {
      id: 'lc_5',
      x: 2290,
      y: TUNNEL_FLOOR_Y,
      kind: 'SAFE',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'SCRAP',
      rewardAmount: 4,
      rewardCaps: 20,
      rewardAmmo: 8,
      rewardWeapon: 'PISTOL',
    },
    {
      id: 'lc_6',
      x: 2520,
      y: 148,
      kind: 'MED_CABINET',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'RAD_AWAY',
      rewardAmount: 3,
      rewardCaps: 14,
      rewardOutfit: 'RUNNER_PARKA',
    },
    {
      id: 'lc_7',
      x: 3090,
      y: 275,
      kind: 'TOOL_CHEST',
      rarity: 'UNCOMMON',
      searched: false,
      rewardSupply: 'FUEL',
      rewardAmount: 3,
      rewardCaps: 12,
      rewardAmmo: 4,
    },
    // Clinic & Overpass & Deep Metro
    {
      id: 'lc_8',
      x: 3790,
      y: 195,
      kind: 'SAFE',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'SCRAP',
      rewardAmount: 5,
      rewardCaps: 18,
      rewardAmmo: 6,
      rewardWeapon: 'MACHETE',
    },
    {
      id: 'lc_9',
      x: 4685,
      y: 165,
      kind: 'MED_CABINET',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'MEDKIT',
      rewardAmount: 3,
      rewardCaps: 16,
    },
    {
      id: 'lc_10',
      x: 4920,
      y: 550,
      kind: 'SAFE',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'FUEL',
      rewardAmount: 4,
      rewardCaps: 22,
      rewardAmmo: 8,
      rewardWeapon: 'SHOTGUN',
    },
    {
      id: 'lc_11',
      x: 5400,
      y: 195,
      kind: 'LOCKER',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'FOOD',
      rewardAmount: 4,
      rewardCaps: 15,
      rewardOutfit: 'RIOT_ARMOR',
    },
    {
      id: 'lc_12',
      x: 5540,
      y: TUNNEL_FLOOR_Y,
      kind: 'TOOL_CHEST',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'SCRAP',
      rewardAmount: 6,
      rewardCaps: 18,
      rewardAmmo: 6,
    },
    // Crater Rail Yard
    {
      id: 'lc_13',
      x: 6300,
      y: 168,
      kind: 'SAFE',
      rarity: 'EPIC',
      searched: false,
      rewardSupply: 'FUEL',
      rewardAmount: 5,
      rewardCaps: 30,
      rewardAmmo: 10,
      rewardWeapon: 'RIFLE',
    },
    {
      id: 'lc_14',
      x: 7180,
      y: 148,
      kind: 'LOCKER',
      rarity: 'EPIC',
      searched: false,
      rewardSupply: 'SCRAP',
      rewardAmount: 7,
      rewardCaps: 28,
      rewardOutfit: 'EXO_SUIT',
    },
    {
      id: 'lc_15',
      x: 7470,
      y: 355,
      kind: 'TOOL_CHEST',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'FOOD',
      rewardAmount: 4,
      rewardCaps: 20,
      rewardAmmo: 6,
      rewardExtraSupply: 'ARMOR_PLATE',
    },
    {
      id: 'lc_16',
      x: 760,
      y: 245,
      kind: 'MED_CABINET',
      rarity: 'UNCOMMON',
      searched: false,
      rewardSupply: 'RAD_PILLS',
      rewardAmount: 2,
      rewardCaps: 8,
      rewardExtraSupply: 'FILTER_MASK',
    },
    {
      id: 'lc_17',
      x: 3680,
      y: 295,
      kind: 'LOCKER',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'ARMOR_PLATE',
      rewardAmount: 2,
      rewardCaps: 14,
      rewardAmmo: 4,
    },
  ];
}

export function createSupplyNodes(): SupplyNode[] {
  // Sparse hidden loose pickups off main road (most loot is inside searchable containers!)
  const defs: Array<[number, number, SupplyKind, number, SupplyNode['rarity']]> = [
    [680, 315, 'WATER', 2, 'COMMON'],
    [930, TUNNEL_FLOOR_Y - 26, 'SCRAP', 2, 'UNCOMMON'],
    [1180, 320, 'RAD_PILLS', 1, 'UNCOMMON'],
    [1600, 240, 'FOOD', 2, 'COMMON'],
    [2140, 350, 'FUEL', 2, 'UNCOMMON'],
    [2500, TUNNEL_FLOOR_Y - 26, 'RAD_AWAY', 2, 'RARE'],
    [2910, 345, 'ARMOR_PLATE', 1, 'UNCOMMON'],
    [3270, 315, 'FOOD', 2, 'COMMON'],
    [3860, 265, 'SCRAP', 3, 'UNCOMMON'],
    [4580, 235, 'MEDKIT', 2, 'RARE'],
    [4870, 285, 'FILTER_MASK', 1, 'RARE'],
    [5220, TUNNEL_FLOOR_Y - 26, 'FUEL', 3, 'RARE'],
    [6060, 338, 'WATER', 3, 'UNCOMMON'],
    [6660, 232, 'RAD_AWAY', 2, 'RARE'],
    [7120, 215, 'SCRAP', 4, 'EPIC'],
  ];

  return defs.map(([x, y, kind, amount, rarity], i) => ({
    id: `sup_${i}`,
    x,
    y,
    kind,
    amount,
    rarity,
    collected: false,
    bobOffset: i * 0.7,
  }));
}

export function createHazards(day: number): Hazard[] {
  const hpBonus = Math.floor((day - 1) / 2);
  return [
    // Radiation puddles
    {id: 'rad1', x: 920, y: GROUND_Y - 12, w: 100, h: 16, kind: 'RAD_POOL'},
    {id: 'rad2', x: 2050, y: GROUND_Y - 12, w: 120, h: 16, kind: 'RAD_POOL'},
    {id: 'rad3', x: 3560, y: GROUND_Y - 12, w: 140, h: 16, kind: 'RAD_POOL'},
    {id: 'rad4', x: 4820, y: GROUND_Y - 12, w: 140, h: 16, kind: 'RAD_POOL'},
    {id: 'rad5', x: 6150, y: GROUND_Y - 12, w: 170, h: 16, kind: 'RAD_POOL'},
    {id: 'rad6', x: 6700, y: GROUND_Y - 12, w: 140, h: 16, kind: 'RAD_POOL'},

    // Steam vents
    {id: 'stm1', x: 1480, y: GROUND_Y - 64, w: 36, h: 64, kind: 'STEAM_VENT', cycleOffset: 0},
    {id: 'stm2', x: 2940, y: GROUND_Y - 64, w: 36, h: 64, kind: 'STEAM_VENT', cycleOffset: 1.4},
    {id: 'stm3', x: 4460, y: GROUND_Y - 64, w: 36, h: 64, kind: 'STEAM_VENT', cycleOffset: 0.7},
    {id: 'stm4', x: 6320, y: GROUND_Y - 64, w: 36, h: 64, kind: 'STEAM_VENT', cycleOffset: 2.0},

    // Street & Rooftop & Tunnel Enemies
    {
      id: 'tc_1',
      x: 1120,
      y: TUNNEL_FLOOR_Y - 26,
      w: 36,
      h: 26,
      kind: 'TUNNEL_CRAWLER',
      minX: 880,
      maxX: 1260,
      vx: 85,
      hp: 2 + hpBonus,
      maxHp: 2 + hpBonus,
      stunTimer: 0,
      facing: 1,
    },
    {
      id: 'h1',
      x: 1680,
      y: GROUND_Y - 30,
      w: 38,
      h: 28,
      kind: 'FERAL_HOUND',
      minX: 1520,
      maxX: 1840,
      vx: 76,
      hp: 2 + hpBonus,
      maxHp: 2 + hpBonus,
      stunTimer: 0,
      facing: 1,
    },
    {
      id: 'tc_2',
      x: 2150,
      y: TUNNEL_FLOOR_Y - 26,
      w: 36,
      h: 26,
      kind: 'TUNNEL_CRAWLER',
      minX: 1960,
      maxX: 2560,
      vx: 95,
      hp: 3 + hpBonus,
      maxHp: 3 + hpBonus,
      stunTimer: 0,
      facing: 1,
    },
    {
      id: 'sp_1',
      x: 2450,
      y: 245 - 42,
      w: 30,
      h: 42,
      kind: 'SPITTER_MUTANT',
      minX: 2390,
      maxX: 2590,
      vx: 42,
      hp: 3 + hpBonus,
      maxHp: 3 + hpBonus,
      stunTimer: 0,
      facing: -1,
      shootCooldown: 1.5,
    },
    {
      id: 'h2',
      x: 3120,
      y: GROUND_Y - 30,
      w: 38,
      h: 28,
      kind: 'FERAL_HOUND',
      minX: 2860,
      maxX: 3340,
      vx: -90,
      hp: 2 + hpBonus,
      maxHp: 2 + hpBonus,
      stunTimer: 0,
      facing: -1,
    },
    {
      id: 'rb_1',
      x: 3740,
      y: 295 - 48,
      w: 34,
      h: 48,
      kind: 'RAIDER_BRUTE',
      minX: 3615,
      maxX: 3930,
      vx: 72,
      hp: 5 + hpBonus,
      maxHp: 5 + hpBonus,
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
      minX: 4350,
      maxX: 4770,
      vx: 68,
      hp: 3 + hpBonus,
      maxHp: 3 + hpBonus,
      stunTimer: 0,
      facing: 1,
    },
    {
      id: 'tc_3',
      x: 4650,
      y: TUNNEL_FLOOR_Y - 26,
      w: 36,
      h: 26,
      kind: 'TUNNEL_CRAWLER',
      minX: 4300,
      maxX: 5560,
      vx: 105,
      hp: 3 + hpBonus,
      maxHp: 3 + hpBonus,
      stunTimer: 0,
      facing: 1,
    },
    {
      id: 'sp_2',
      x: 5370,
      y: 300 - 42,
      w: 30,
      h: 42,
      kind: 'SPITTER_MUTANT',
      minX: 5330,
      maxX: 5450,
      vx: 36,
      hp: 3 + hpBonus,
      maxHp: 3 + hpBonus,
      stunTimer: 0,
      facing: -1,
      shootCooldown: 1.2,
    },
    {
      id: 'h4',
      x: 5250,
      y: GROUND_Y - 30,
      w: 38,
      h: 28,
      kind: 'FERAL_HOUND',
      minX: 5060,
      maxX: 5620,
      vx: -98,
      hp: 3 + hpBonus,
      maxHp: 3 + hpBonus,
      stunTimer: 0,
      facing: -1,
    },
    {
      id: 'rb_2',
      x: 6260,
      y: 270 - 48,
      w: 34,
      h: 48,
      kind: 'RAIDER_BRUTE',
      minX: 6210,
      maxX: 6360,
      vx: 58,
      hp: 6 + hpBonus,
      maxHp: 6 + hpBonus,
      stunTimer: 0,
      facing: -1,
    },
    {
      id: 's3',
      x: 7020,
      y: GROUND_Y - 46,
      w: 32,
      h: 46,
      kind: 'ASH_STALKER',
      minX: 6880,
      maxX: 7420,
      vx: -85,
      hp: 4 + hpBonus,
      maxHp: 4 + hpBonus,
      stunTimer: 0,
      facing: -1,
    },
  ];
}

export function createInitialSurvivors(): Survivor[] {
  // Hidden in upper apartments, underground tunnels, crane towers, and guarded alleys!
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
      perkDesc: 'Heals +30 HP & cures 25% Rad for free in the Bunker',
      district: 'Ashford Top Floor',
      x: 1020,
      y: 170 - 38,
      coatColor: '#38B2AC',
      dialogue: 'You climbed all the way up here! Let us get back to Shelter 04.',
    },
    {
      id: 'surv_2',
      name: 'Mateo',
      role: 'Scout Runner',
      perkDesc: 'Hands you +2 Ammo & +6 Caps per day',
      district: 'Outskirts Culvert',
      x: 1120,
      y: TUNNEL_FLOOR_Y - 38,
      coatColor: '#E59838',
      dialogue: 'I hid down in this culvert after the flash. Lead the way!',
    },
    {
      id: 'surv_3',
      name: 'Nora',
      role: 'Grocer',
      perkDesc: 'Cooks +2 Food & +1 Water in the Cafeteria daily',
      district: 'Valley Grocer Roof',
      x: 1710,
      y: 270 - 38,
      coatColor: '#D97706',
      dialogue: 'Saved a sack of canned goods up here—ready to run!',
    },
    {
      id: 'surv_4',
      name: 'Dr. Lin',
      role: 'Surgeon',
      perkDesc: 'Treats all injured bunker survivors daily & heals you',
      district: 'Pharmacy Spire',
      x: 2515,
      y: 148 - 38,
      coatColor: '#60A5FA',
      dialogue: 'Trapped on the pharmacy attic! Cover me on the way down.',
    },
    {
      id: 'surv_5',
      name: 'Old Hank',
      role: 'Chief Mechanic',
      perkDesc: 'Helps repair critical bunker failures & gives +2 Scrap',
      district: 'Main St. Subway',
      x: 2440,
      y: TUNNEL_FLOOR_Y - 38,
      coatColor: '#9CA3AF',
      dialogue: 'Found a dark subway pocket down here. Let us head to shelter!',
    },
    {
      id: 'surv_6',
      name: 'Priya',
      role: 'Botanist',
      perkDesc: 'Purifies +2 Water & reduces radiation sickness in bunker',
      district: 'Overpass Upper Span',
      x: 3820,
      y: 195 - 38,
      coatColor: '#34D399',
      dialogue: 'The Brute kept me pinned up on the overpass. Thank you!',
    },
    {
      id: 'surv_7',
      name: 'Marcus',
      role: 'Paramedic',
      perkDesc: 'Supplies +1 Medkit & +1 Rad-Away when talked to',
      district: 'St. Jude Roof',
      x: 4655,
      y: 165 - 38,
      coatColor: '#F87171',
      dialogue: 'Hospital roof was the only clean air left. Ready to move!',
    },
    {
      id: 'surv_8',
      name: 'Sofia',
      role: 'Radio Tech',
      perkDesc: 'Scans the town to pinpoint missing survivors & containers',
      district: 'Deep Metro Tunnel',
      x: 5040,
      y: TUNNEL_FLOOR_Y - 38,
      coatColor: '#A78BFA',
      dialogue: 'My radio caught your shelter beacon down in the metro!',
    },
    {
      id: 'surv_9',
      name: 'Capt. Reyes',
      role: 'Firefighter',
      perkDesc: 'Hands out +4 Ammo & reinforces armor daily',
      district: 'Gantry Tower Top',
      x: 6280,
      y: 168 - 38,
      coatColor: '#FB923C',
      dialogue: 'Climbed the gantry to spot clean routes. Let us roll!',
    },
    {
      id: 'surv_10',
      name: 'Maya',
      role: 'Rail Engineer',
      perkDesc: 'Recharges +35% Suit Battery & gives +2 Fuel daily',
      district: 'Depot Roof Spire',
      x: 7160,
      y: 148 - 38,
      coatColor: '#FBBF24',
      dialogue: 'Last survivor in the yard—let us get back to the bunker!',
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
    interiorX: 430 + (idx % 6) * 230,
    interiorY: GROUND_Y - 38,
    interiorTargetX: 480 + (idx % 5) * 260,
    interiorPauseTimer: 1 + (idx % 3),
    interiorFacing: idx % 2 === 0 ? 1 : -1,
    interiorSpeech: null,
    interiorSpeechTimer: 0,
    helpedToday: false,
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
    // Start inside Shelter 04 so the player experiences the multi-room bunker & suit charger right away!
    scene: 'BUNKER_INTERIOR',
    activeBunkerId: 'bunker_04',
    activeShopId: null,
    returnTownX: 235,
    returnTownY: GROUND_Y - 42,
    bunkers: createInitialBunkers(),
    shops: createShops(),
    chargeStations: createChargeStations(),
    vehicles: createVehicles(),
    structures: createMapStructures(),
    storyLogs: createStoryLogs(),
    activeCharging: null,
    interior: {
      bunkerRoom: 'HALL',
      playerX: 165,
      playerY: GROUND_Y - 42,
      playerVx: 0,
      playerVy: 0,
      playerFacing: 1,
      onGround: true,
      animTime: 0,
      keeperX: 695,
      keeperDir: -1,
      keeperPause: 1.5,
      keeperSpeech: null,
      keeperSpeechTimer: 0,
    },
    crisis: null,
    caps: 22,
    player: {
      x: 235,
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
      hunger: 92,
      stamina: 100,
      radiation: 0,
      suitCharge: 100,
      suitMaxCharge: 100,
      powerBankCharge: 60,
      powerBankMax: 60,
      armorShield: 0,
      radPillsTimer: 0,
      filterMaskTimer: 0,
      ridingVehicleId: null,
      ammo: 6,
      equippedWeapon: 'CROWBAR',
      ownedWeapons: ['CROWBAR'],
      equippedOutfit: 'HAZMAT_SUIT',
      ownedOutfits: ['SCAVENGER_COAT', 'HAZMAT_SUIT'],
      invulnTimer: 0,
      attackTimer: 0,
      attackCooldown: 0,
      animTime: 0,
      nearBunker: true,
      isSprinting: false,
    },
    platforms: createPlatforms(),
    props: createWorldProps(),
    containers: createLootContainers(),
    supplies: createSupplyNodes(),
    hazards: createHazards(1),
    projectiles: [],
    survivors: createInitialSurvivors(),
    bunkerSupplies: {
      food: 5,
      water: 5,
      medkit: 2,
      radAway: 2,
      fuel: 4,
      scrap: 4,
      armorPlate: 1,
      radPills: 1,
      filterMask: 0,
    },
    backpack: {
      ...emptySupplies(),
      armorPlate: 1,
    },
    upgrades: {
      bootsLevel: 0,
      maskLevel: 0,
      packLevel: 0,
      crowbarLevel: 0,
      powerBankLevel: 0,
      suitCapLevel: 0,
    },
    particles: [],
    floatingTexts: [],
    lastMessage:
      'Day Zero: Welcome to Shelter 04! Charge your Suit & Power Bank, grab gear, and read field terminals to uncover Ashford Valley.',
    lastMessageTimer: 6.5,
    cameraX: 0,
    cameraY: 0,
    shakeTimer: 0,
    transitionTimer: 0,
    totalRescuedAllTime: 0,
    causeOfDeath: null,
    activeInteraction: null,
  };
}

export function ensureWorldDefaults(world: WorldState): WorldState {
  if (!world.chargeStations) world.chargeStations = createChargeStations();
  if (!world.vehicles) world.vehicles = createVehicles();
  if (!world.structures) world.structures = createMapStructures();
  if (!world.storyLogs) world.storyLogs = createStoryLogs();
  if (world.activeCharging === undefined) world.activeCharging = null;

  world.upgrades.powerBankLevel = world.upgrades.powerBankLevel ?? 0;
  world.upgrades.suitCapLevel = world.upgrades.suitCapLevel ?? 0;

  world.player.suitMaxCharge = getSuitMaxCharge(world.upgrades);
  world.player.powerBankMax = getPowerBankMax(world.upgrades);
  if (world.player.powerBankCharge === undefined) {
    world.player.powerBankCharge = world.player.powerBankMax;
  }
  world.player.armorShield = world.player.armorShield ?? 0;
  world.player.radPillsTimer = world.player.radPillsTimer ?? 0;
  world.player.filterMaskTimer = world.player.filterMaskTimer ?? 0;
  if (world.player.ridingVehicleId === undefined) {
    world.player.ridingVehicleId = null;
  }

  world.backpack.armorPlate = world.backpack.armorPlate ?? 0;
  world.backpack.radPills = world.backpack.radPills ?? 0;
  world.backpack.filterMask = world.backpack.filterMask ?? 0;
  world.bunkerSupplies.armorPlate = world.bunkerSupplies.armorPlate ?? 0;
  world.bunkerSupplies.radPills = world.bunkerSupplies.radPills ?? 0;
  world.bunkerSupplies.filterMask = world.bunkerSupplies.filterMask ?? 0;

  return world;
}
