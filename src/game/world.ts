import {
  BunkerSite,
  ChargeStation,
  DesertBuilding,
  DesertResources,
  DesertTraveler,
  DigSite,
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

export const WORLD_WIDTH = 14000;
export const DESERT_WORLD_WIDTH = 7200;
export const DESERT_TENT_X = 3600;
export const DESERT_DAY_DURATION = 180;
export const GROUND_Y = 460;
export const TUNNEL_FLOOR_Y = 615;
export const BUNKER_X = 160;
export const BUNKER_Y = GROUND_Y;
export const DAY_DURATION = 160;

export interface SubwayPortal {
  id: string;
  x: number;
  surfaceLabel: string;
  tunnelLabel: string;
}

export const SUBWAY_PORTALS: SubwayPortal[] = [
  {
    id: 'sp_culvert_w',
    x: 810,
    surfaceLabel: 'Descend to Culvert',
    tunnelLabel: 'Climb to Outskirts',
  },
  {
    id: 'sp_culvert_e',
    x: 1290,
    surfaceLabel: 'Descend to Culvert',
    tunnelLabel: 'Climb to Ashford',
  },
  {
    id: 'sp_main_w',
    x: 1950,
    surfaceLabel: 'Descend to Subway',
    tunnelLabel: 'Climb to Main St.',
  },
  {
    id: 'sp_main_e',
    x: 2665,
    surfaceLabel: 'Descend to Subway',
    tunnelLabel: 'Climb to Hardware',
  },
  {
    id: 'sp_metro_w',
    x: 4205,
    surfaceLabel: 'Descend to Metro',
    tunnelLabel: 'Climb to Overpass',
  },
  {
    id: 'sp_metro_e',
    x: 5785,
    surfaceLabel: 'Descend to Metro',
    tunnelLabel: 'Climb to Rail Yard',
  },
  {
    id: 'sp_toll_w',
    x: 8510,
    surfaceLabel: 'Descend to Toll Tube',
    tunnelLabel: 'Climb to Tollway',
  },
  {
    id: 'sp_toll_e',
    x: 9850,
    surfaceLabel: 'Descend to Toll Tube',
    tunnelLabel: 'Climb to Deadwood',
  },
  {
    id: 'sp_dam_w',
    x: 11260,
    surfaceLabel: 'Descend to Dam Tunnel',
    tunnelLabel: 'Climb to Observatory',
  },
  {
    id: 'sp_dam_e',
    x: 12660,
    surfaceLabel: 'Descend to Dam Tunnel',
    tunnelLabel: 'Climb to Beacon Dam',
  },
];

export function getDistrictName(x: number, y = GROUND_Y): string {
  if (y > GROUND_Y + 35) {
    if (x < 1600) return 'Outskirts Culvert';
    if (x < 3300) return 'Main St. Subway';
    if (x < 6500) return 'Deep Metro Tunnel';
    if (x < 10300) return 'Tollway Transit Tube';
    return 'Dam Service Tunnel';
  }
  if (x < 1200) return 'Bunker Outskirts';
  if (x < 3350) return 'Shattered Main Street';
  if (x < 5550) return 'St. Jude Clinic & Overpass';
  if (x < 7950) return 'Crater Rail Yard';
  if (x < 10350) return 'Flooded Tollway';
  if (x < 12450) return 'Deadwood Observatory';
  return 'Beacon Dam Crossing';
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

export function getUpgradeCost(level: number): {scrap: number; fuel: number; core: number} {
  return {
    scrap: Math.max(1, 1 + Math.floor(level * 0.1)),
    fuel: Math.max(0, Math.floor(level * 0.05)),
    core: Math.max(1, 1 + Math.floor(level * 0.04)),
  };
}

export function getChapter1Status(world: WorldState) {
  const builtBunkers = world.bunkers.filter((b) => b.built).length;
  const survivorsSaved = world.survivors.filter((s) => s.status === 'IN_BUNKER').length;
  const totalSurvivors = world.survivors.length;
  const suitsUnlocked = world.player.ownedOutfits.length;
  const upgradeValues = [
    world.upgrades.bootsLevel ?? 0,
    world.upgrades.maskLevel ?? 0,
    world.upgrades.packLevel ?? 0,
    world.upgrades.crowbarLevel ?? 0,
    world.upgrades.powerBankLevel ?? 0,
    world.upgrades.suitCapLevel ?? 0,
    world.upgrades.hullArmorLevel ?? 0,
    world.upgrades.solarGridLevel ?? 0,
    world.upgrades.hydroponicsLevel ?? 0,
    world.upgrades.scavengerRadarLevel ?? 0,
  ];
  const minUpgradeLevel = Math.min(...upgradeValues);

  const dayOk = world.day >= 50;
  const bunkersOk = builtBunkers >= 2;
  const survivorsOk = survivorsSaved >= totalSurvivors;
  const suitsOk = suitsUnlocked >= 5;
  const upgradesOk = minUpgradeLevel >= 25;

  return {
    day: world.day,
    dayOk,
    builtBunkers,
    bunkersOk,
    survivorsSaved,
    totalSurvivors,
    survivorsOk,
    suitsUnlocked,
    suitsOk,
    minUpgradeLevel,
    upgradesOk,
    canFinish: dayOk && bunkersOk && survivorsOk && suitsOk && upgradesOk,
  };
}

export function emptyDesertResources(): DesertResources {
  return {
    stone: 0,
    coal: 0,
    iron: 0,
    forgedTools: 0,
    food: 0,
    water: 0,
  };
}

export function sumDesertResources(r: DesertResources): number {
  return r.stone + r.coal + r.iron + r.forgedTools + r.food + r.water;
}

export function getDesertToolName(tier: number): string {
  if (tier >= 4) return 'Steel Master Shovel-Pick';
  if (tier === 3) return 'Iron Shovel & Pickaxe';
  if (tier === 2) return 'Stone Pick-Shovel';
  return 'Camp Shovel';
}

export function getDesertCivilizationScore(world: WorldState): number {
  const buildings = world.desertBuildings ?? [];
  let points = 0;
  for (const b of buildings) {
    if (b.built) {
      points += (b.civValue ?? 8) + Math.max(0, b.level - 1) * 2;
    }
  }
  const residents = (world.desertTravelers ?? []).filter(
    (t) => t.status === 'RESIDENT'
  ).length;
  points += residents * 4;
  return Math.max(0, Math.min(100, Math.round(points)));
}

export function getDesertTravelerSpawnChance(world: WorldState): number {
  const civ = getDesertCivilizationScore(world);
  return Math.min(0.92, 0.2 + civ * 0.0072);
}

export function getDesertTravelerStayChance(
  world: WorldState,
  traveler: DesertTraveler
): number {
  const civ = getDesertCivilizationScore(world);
  return Math.min(
    0.92,
    Math.max(0.14, 0.16 + civ * 0.0072 + (traveler.stayChanceBonus ?? 0))
  );
}

export function sumSupplies(s: Supplies): number {
  return (
    s.food +
    s.water +
    s.medkit +
    s.radAway +
    s.fuel +
    s.scrap +
    (s.core ?? 0) +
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
    core: 0,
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
    case 'CORE':
      target.core = (target.core ?? 0) + amount;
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
      cost: {scrap: 8, fuel: 4, food: 2, water: 2},
    },
    {
      id: 'bunker_06',
      name: 'Shelter 06 · Clinic Annex',
      district: 'St. Jude Clinic & Overpass',
      x: 5030,
      built: false,
      cost: {scrap: 12, fuel: 6, food: 3, water: 3},
    },
    {
      id: 'bunker_07',
      name: 'Shelter 07 · Rail Citadel',
      district: 'Crater Rail Yard',
      x: 6820,
      built: false,
      cost: {scrap: 16, fuel: 8, food: 4, water: 4},
    },
    {
      id: 'bunker_08',
      name: 'Shelter 08 · Tollway Vault',
      district: 'Flooded Tollway',
      x: 9180,
      built: false,
      cost: {scrap: 20, fuel: 10, food: 5, water: 5},
    },
    {
      id: 'bunker_09',
      name: 'Shelter 09 · Beacon Dam',
      district: 'Beacon Dam Crossing',
      x: 13200,
      built: false,
      cost: {scrap: 24, fuel: 12, food: 6, water: 6},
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
    {
      id: 'cs_6',
      name: 'Tollway Solar Canopy',
      district: 'Flooded Tollway',
      x: 8250,
      y: GROUND_Y,
      online: true,
    },
    {
      id: 'cs_7',
      name: 'Deadwood Ridge Pylon',
      district: 'Deadwood Observatory',
      x: 10850,
      y: GROUND_Y,
      online: false,
      repairScrapCost: 3,
    },
    {
      id: 'cs_8',
      name: 'Dam Turbine Charger',
      district: 'Beacon Dam Crossing',
      x: 12880,
      y: GROUND_Y,
      online: true,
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
      battery: 40,
      maxBattery: 100,
      speedMult: 1.55,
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
      battery: 35,
      maxBattery: 100,
      speedMult: 1.85,
      radShieldBonus: 0.35,
      color: '#A855F7',
    },
    {
      id: 'veh_van',
      name: 'Solar Expedition Van',
      kind: 'SOLAR_VAN',
      x: 8140,
      y: GROUND_Y - 42,
      vx: 0,
      vy: 0,
      w: 78,
      h: 42,
      facing: 1,
      onGround: true,
      battery: 55,
      maxBattery: 120,
      speedMult: 1.75,
      radShieldBonus: 0.65,
      color: '#10B981',
    },
    {
      id: 'veh_moto',
      name: 'Volt Trail Bike',
      kind: 'TRAIL_BIKE',
      x: 10740,
      y: GROUND_Y - 30,
      vx: 0,
      vy: 0,
      w: 50,
      h: 30,
      facing: 1,
      onGround: true,
      battery: 50,
      maxBattery: 100,
      speedMult: 2.05,
      radShieldBonus: 0.2,
      color: '#F43F5E',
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
      x: 1390,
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
      x: 2555,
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
    {
      id: 'st_pump_2',
      kind: 'WATER_PUMP',
      name: 'Tollway Wellhead',
      x: 8780,
      y: GROUND_Y,
      usedToday: false,
    },
    {
      id: 'st_story_6',
      kind: 'STORY_TERMINAL',
      name: 'Tollway Convoy Log',
      x: 9420,
      y: GROUND_Y,
      storyId: 'log_9',
    },
    {
      id: 'st_decon_3',
      kind: 'DECON_SHOWER',
      name: 'Observatory Scrub Gate',
      x: 11060,
      y: GROUND_Y,
      usedToday: false,
    },
    {
      id: 'st_vend_3',
      kind: 'VENDING_MACHINE',
      name: 'Dam Worker Dispenser',
      x: 12420,
      y: GROUND_Y,
      usedToday: false,
    },
    {
      id: 'st_story_7',
      kind: 'RADIO_TOWER',
      name: 'Beacon Dam Telemetry',
      x: 13520,
      y: 260,
      storyId: 'log_10',
      usedToday: false,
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
      body: 'At 06:14, Project Beacon sirens tore across Ashford Valley before the flash whitened the sky. Shelter 04 sealed just in time—but twelve townsfolk remain scattered along the 14km highway to Beacon Dam. Hunt wasteland threats for Villain Cores to upgrade your gear, and bring everyone home.',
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
      body: '"We split the town into three safe zones: Valley Grocer, Mercy Pharmacy, and Iron Hardware. Shopkeepers refused to abandon the wounded. Drop through the street grates or use the ladder hatches to enter the subways below."',
      discovered: false,
      rewardText: '+8 Caps & +1 Rad-Pills',
    },
    {
      id: 'log_4',
      chapter: 4,
      title: 'Project Beacon Frequency',
      location: 'Overpass Beacon Dish',
      body: 'The dish locked onto an automated military orbital relay: "Regional evacuation convoys diverted east past Crater Yard toward Beacon Dam. Any surviving engineer carrying high-capacity Power Banks can restart dead substations with salvaged scrap."',
      discovered: false,
      rewardText: '+10 Caps & +2 Ammo',
    },
    {
      id: 'log_5',
      chapter: 5,
      title: 'Dr. Vance & St. Jude Triage',
      location: 'St. Jude Clinic',
      body: 'Quarantine log #44: "Radiation sickness spikes fast once suit batteries hit zero. We stockpiled Armor Plates, Iodine Rad-Pills, and Charcoal Filter Masks across upper wards—take what you need to survive the eastern highways."',
      discovered: false,
      rewardText: '+1 Medkit & +1 Filter Mask',
    },
    {
      id: 'log_6',
      chapter: 6,
      title: 'Beneath the Ash: Metro Grid',
      location: 'Deep Metro Tunnel',
      body: 'Maintenance slate: "Subway cables still carry trickle current from Geothermal Shaft 3. The tunnels shield travelers from sky storms, though Tunnel Crawlers hunt by sound. Every mutant or raider you defeat drops a bio-electric Core useful for bunker upgrades."',
      discovered: false,
      rewardText: '+12 Caps & +2 Scrap',
    },
    {
      id: 'log_7',
      chapter: 7,
      title: 'The Black Box of Train 404',
      location: 'Crater Rail Yard',
      body: 'Flight recorder from the derailed relief train: "Cargo manifest intact—EXO-SUIT prototype and Scout Rifle secured in the gantry safes. The highway beyond Crater Yard leads straight to the Flooded Tollway and Beacon Dam."',
      discovered: false,
      rewardText: '+15 Caps & +1 Armor Plate',
    },
    {
      id: 'log_9',
      chapter: 8,
      title: 'Highway 9 Convoy Manifest',
      location: 'Flooded Tollway',
      body: 'Tollbooth terminal: "Solar Expedition Van fueled and parked east of the rail crater. Once Shelter 08 and Shelter 09 are built, travelers can fast-travel across the entire valley through any Bunker Command terminal."',
      discovered: false,
      rewardText: '+16 Caps & +1 Fuel',
    },
    {
      id: 'log_10',
      chapter: 9,
      title: 'Hydro-Core Online at Beacon Dam',
      location: 'Beacon Dam Crossing',
      body: 'Dam control slate: "The spillway turbines still spin clean beneath the ash. Escort the final survivors back through the Bunker network to light up the valley grid permanently."',
      discovered: false,
      rewardText: '+20 Caps & +2 Villain Cores',
    },
    {
      id: 'log_8',
      chapter: 10,
      title: 'A New Dawn for Ashford',
      location: 'Bunker Network Complete',
      body: 'With all twelve survivors sheltered and the Beacon Dam hydro-grid stabilized, the bunker network transmits the first valley-wide all-clear signal since the blast. Ashford Valley endures.',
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
    {id: 'g7', x: 5850, y: GROUND_Y, w: 2600, h: 48, kind: 'GROUND'},
    // Shaft 4 down into Tollway Transit Tube (8450..8570)
    {id: 'g7_bridge', x: 8450, y: GROUND_Y, w: 120, h: 12, kind: 'ONE_WAY'},
    {id: 'g8', x: 8570, y: GROUND_Y, w: 1220, h: 48, kind: 'GROUND'},
    // Shaft 4b up (9790..9910)
    {id: 'g8_bridge', x: 9790, y: GROUND_Y, w: 120, h: 12, kind: 'ONE_WAY'},
    {id: 'g9', x: 9910, y: GROUND_Y, w: 1290, h: 48, kind: 'GROUND'},
    // Shaft 5 down into Dam Service Tunnel (11200..11320)
    {id: 'g9_bridge', x: 11200, y: GROUND_Y, w: 120, h: 12, kind: 'ONE_WAY'},
    {id: 'g10', x: 11320, y: GROUND_Y, w: 1280, h: 48, kind: 'GROUND'},
    // Shaft 5b up (12600..12720)
    {id: 'g10_bridge', x: 12600, y: GROUND_Y, w: 120, h: 12, kind: 'ONE_WAY'},
    {id: 'g11', x: 12720, y: GROUND_Y, w: 1380, h: 48, kind: 'GROUND'},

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

    {id: 't4_floor', x: 8360, y: TUNNEL_FLOOR_Y, w: 1640, h: 110, kind: 'TUNNEL'},
    {id: 't4_step1', x: 8455, y: 540, w: 110, h: 14, kind: 'ONE_WAY'},
    {id: 't4_ledge', x: 9120, y: 550, w: 190, h: 14, kind: 'ONE_WAY'},
    {id: 't4_step2', x: 9795, y: 540, w: 110, h: 14, kind: 'ONE_WAY'},

    {id: 't5_floor', x: 11110, y: TUNNEL_FLOOR_Y, w: 1700, h: 110, kind: 'TUNNEL'},
    {id: 't5_step1', x: 11205, y: 540, w: 110, h: 14, kind: 'ONE_WAY'},
    {id: 't5_ledge', x: 11880, y: 550, w: 200, h: 14, kind: 'ONE_WAY'},
    {id: 't5_step2', x: 12605, y: 540, w: 110, h: 14, kind: 'ONE_WAY'},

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

    // District 5: Flooded Tollway (8000..10350)
    {id: 'p_toll_1', x: 8040, y: 365, w: 190, h: 16, kind: 'ONE_WAY'},
    {id: 'p_toll_2', x: 8280, y: 270, w: 240, h: 18, kind: 'CONCRETE'},
    {id: 'p_toll_roof', x: 8660, y: 240, w: 220, h: 16, kind: 'ROOF'},
    {id: 'p_toll_crumble', x: 8930, y: 295, w: 140, h: 14, kind: 'CRUMBLE'},
    {id: 'p_toll_span', x: 9380, y: 345, w: 260, h: 18, kind: 'CONCRETE'},
    {id: 'p_toll_hi', x: 9440, y: 215, w: 180, h: 16, kind: 'ROOF'},
    {id: 'p_toll_bus', x: 9960, y: 378, w: 210, h: 20, kind: 'VEHICLE'},

    // District 6: Deadwood Observatory (10350..12450)
    {id: 'p_obs_1', x: 10540, y: 360, w: 180, h: 16, kind: 'ONE_WAY'},
    {id: 'p_obs_2', x: 10820, y: 260, w: 230, h: 18, kind: 'ROOF'},
    {id: 'p_obs_dome', x: 11120, y: 165, w: 210, h: 18, kind: 'ROOF'},
    {id: 'p_obs_sky', x: 11460, y: 245, w: 170, h: 14, kind: 'CRUMBLE'},
    {id: 'p_obs_3', x: 11760, y: 315, w: 240, h: 18, kind: 'CONCRETE'},
    {id: 'p_obs_top', x: 11820, y: 190, w: 160, h: 16, kind: 'ROOF'},
    {id: 'p_obs_4', x: 12140, y: 355, w: 180, h: 16, kind: 'ONE_WAY'},

    // District 7: Beacon Dam Crossing (12450..14000)
    {id: 'p_dam_1', x: 12780, y: 365, w: 200, h: 18, kind: 'CONCRETE'},
    {id: 'p_dam_2', x: 13040, y: 265, w: 210, h: 18, kind: 'CONCRETE'},
    {id: 'p_dam_3', x: 13350, y: 260, w: 280, h: 20, kind: 'CONCRETE'},
    {id: 'p_dam_top', x: 13410, y: 155, w: 180, h: 16, kind: 'ROOF'},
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
    {x: 7680, y: GROUND_Y - 130, w: 95, h: 130, kind: 'SIGN', title: 'TOLLWAY →'},
    {x: 8260, y: GROUND_Y - 190, w: 280, h: 190, kind: 'TOWER', title: 'TOLL PLAZA'},
    {x: 8455, y: GROUND_Y - 82, w: 110, h: 32, kind: 'SUBWAY_SIGN', title: '↓ TOLL TUBE'},
    {x: 9360, y: GROUND_Y - 230, w: 310, h: 230, kind: 'BUILDING', title: 'HIGHWAY CONTROL', windows: true},
    {x: 9950, y: GROUND_Y - 82, w: 230, h: 82, kind: 'BUS_WRECK'},
    {x: 10440, y: GROUND_Y - 125, w: 105, h: 125, kind: 'SIGN', title: 'OBSERVATORY'},
    {x: 10810, y: GROUND_Y - 295, w: 480, h: 295, kind: 'BUILDING', title: 'DEADWOOD OBSERVATORY', windows: true},
    {x: 11205, y: GROUND_Y - 82, w: 110, h: 32, kind: 'SUBWAY_SIGN', title: '↓ DAM TUBE'},
    {x: 11750, y: GROUND_Y - 250, w: 260, h: 250, kind: 'CRANE', title: 'SPILLWAY RIG'},
    {x: 12490, y: GROUND_Y - 130, w: 105, h: 130, kind: 'SIGN', title: 'BEACON DAM'},
    {x: 13320, y: GROUND_Y - 270, w: 360, h: 270, kind: 'BUILDING', title: 'BEACON HYDRO DAM', windows: true},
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
    {
      id: 'lc_18',
      x: 8400,
      y: 270,
      kind: 'TOOL_CHEST',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'SCRAP',
      rewardAmount: 5,
      rewardCaps: 22,
      rewardAmmo: 6,
    },
    {
      id: 'lc_19',
      x: 9220,
      y: TUNNEL_FLOOR_Y,
      kind: 'SAFE',
      rarity: 'EPIC',
      searched: false,
      rewardSupply: 'FUEL',
      rewardAmount: 5,
      rewardCaps: 28,
      rewardAmmo: 8,
      rewardExtraSupply: 'RAD_PILLS',
    },
    {
      id: 'lc_20',
      x: 9520,
      y: 215,
      kind: 'MED_CABINET',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'MEDKIT',
      rewardAmount: 3,
      rewardCaps: 18,
      rewardExtraSupply: 'FILTER_MASK',
    },
    {
      id: 'lc_21',
      x: 11220,
      y: 165,
      kind: 'SAFE',
      rarity: 'EPIC',
      searched: false,
      rewardSupply: 'SCRAP',
      rewardAmount: 6,
      rewardCaps: 32,
      rewardAmmo: 10,
    },
    {
      id: 'lc_22',
      x: 11900,
      y: 190,
      kind: 'LOCKER',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'ARMOR_PLATE',
      rewardAmount: 2,
      rewardCaps: 20,
      rewardExtraSupply: 'RAD_AWAY',
    },
    {
      id: 'lc_23',
      x: 12160,
      y: TUNNEL_FLOOR_Y,
      kind: 'TOOL_CHEST',
      rarity: 'RARE',
      searched: false,
      rewardSupply: 'FUEL',
      rewardAmount: 5,
      rewardCaps: 24,
      rewardAmmo: 8,
    },
    {
      id: 'lc_24',
      x: 13500,
      y: 155,
      kind: 'SAFE',
      rarity: 'EPIC',
      searched: false,
      rewardSupply: 'SCRAP',
      rewardAmount: 8,
      rewardCaps: 40,
      rewardAmmo: 12,
      rewardExtraSupply: 'ARMOR_PLATE',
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
    [8140, 335, 'FOOD', 3, 'UNCOMMON'],
    [8770, 210, 'FUEL', 3, 'RARE'],
    [9450, TUNNEL_FLOOR_Y - 26, 'SCRAP', 4, 'RARE'],
    [10050, 348, 'WATER', 3, 'UNCOMMON'],
    [10920, 230, 'MEDKIT', 2, 'RARE'],
    [11780, TUNNEL_FLOOR_Y - 26, 'RAD_AWAY', 3, 'RARE'],
    [12220, 325, 'FILTER_MASK', 1, 'RARE'],
    [12880, 335, 'FUEL', 4, 'EPIC'],
    [13140, 235, 'ARMOR_PLATE', 2, 'EPIC'],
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
    // Eastern Highway & Dam Hazards & Villains
    {id: 'rad7', x: 8680, y: GROUND_Y - 12, w: 160, h: 16, kind: 'RAD_POOL'},
    {id: 'rad8', x: 10940, y: GROUND_Y - 12, w: 150, h: 16, kind: 'RAD_POOL'},
    {id: 'rad9', x: 12950, y: GROUND_Y - 12, w: 160, h: 16, kind: 'RAD_POOL'},
    {id: 'stm5', x: 8960, y: GROUND_Y - 64, w: 36, h: 64, kind: 'STEAM_VENT', cycleOffset: 0.4},
    {id: 'stm6', x: 11680, y: GROUND_Y - 64, w: 36, h: 64, kind: 'STEAM_VENT', cycleOffset: 1.7},
    {
      id: 'h5',
      x: 8160,
      y: GROUND_Y - 30,
      w: 38,
      h: 28,
      kind: 'FERAL_HOUND',
      minX: 7920,
      maxX: 8410,
      vx: 105,
      hp: 3 + hpBonus,
      maxHp: 3 + hpBonus,
      stunTimer: 0,
      facing: 1,
    },
    {
      id: 'tc_4',
      x: 8980,
      y: TUNNEL_FLOOR_Y - 26,
      w: 36,
      h: 26,
      kind: 'TUNNEL_CRAWLER',
      minX: 8640,
      maxX: 9660,
      vx: 110,
      hp: 4 + hpBonus,
      maxHp: 4 + hpBonus,
      stunTimer: 0,
      facing: 1,
    },
    {
      id: 'rb_3',
      x: 9480,
      y: GROUND_Y - 48,
      w: 34,
      h: 48,
      kind: 'RAIDER_BRUTE',
      minX: 9280,
      maxX: 9740,
      vx: -70,
      hp: 6 + hpBonus,
      maxHp: 6 + hpBonus,
      stunTimer: 0,
      facing: -1,
    },
    {
      id: 'sp_3',
      x: 10910,
      y: 260 - 42,
      w: 30,
      h: 42,
      kind: 'SPITTER_MUTANT',
      minX: 10830,
      maxX: 11020,
      vx: 45,
      hp: 4 + hpBonus,
      maxHp: 4 + hpBonus,
      stunTimer: 0,
      facing: -1,
      shootCooldown: 1.3,
    },
    {
      id: 'tc_5',
      x: 11960,
      y: TUNNEL_FLOOR_Y - 26,
      w: 36,
      h: 26,
      kind: 'TUNNEL_CRAWLER',
      minX: 11420,
      maxX: 12480,
      vx: -112,
      hp: 4 + hpBonus,
      maxHp: 4 + hpBonus,
      stunTimer: 0,
      facing: -1,
    },
    {
      id: 's4',
      x: 11850,
      y: GROUND_Y - 46,
      w: 32,
      h: 46,
      kind: 'ASH_STALKER',
      minX: 11520,
      maxX: 12260,
      vx: 95,
      hp: 5 + hpBonus,
      maxHp: 5 + hpBonus,
      stunTimer: 0,
      facing: 1,
    },
    {
      id: 'rb_4',
      x: 13440,
      y: 260 - 48,
      w: 34,
      h: 48,
      kind: 'RAIDER_BRUTE',
      minX: 13360,
      maxX: 13590,
      vx: 64,
      hp: 7 + hpBonus,
      maxHp: 7 + hpBonus,
      stunTimer: 0,
      facing: 1,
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
      dialogue: 'Found the yard clear! More signals pinged east along the Tollway.',
    },
    {
      id: 'surv_11',
      name: 'Lena',
      role: 'Hydro Chemist',
      perkDesc: 'Brewed +2 Rad-Away & +1 Rad-Pills in the Bunker daily',
      district: 'Tollway Transit Tube',
      x: 9380,
      y: TUNNEL_FLOOR_Y - 38,
      coatColor: '#EC4899',
      dialogue: 'I sheltered inside the flooded toll tube! Let us get moving.',
    },
    {
      id: 'surv_12',
      name: 'Gabe',
      role: 'Dam Foreman',
      perkDesc: 'Forges +1 Villain Core & +2 Scrap at the workshop daily',
      district: 'Beacon Dam Deck',
      x: 13440,
      y: 260 - 38,
      coatColor: '#06B6D4',
      dialogue: 'Last one out at Beacon Dam—take me home through the bunker network!',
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

export function createDesertBuildings(): DesertBuilding[] {
  return [
    {
      id: 'db_condenser',
      kind: 'WATER_CONDENSER',
      name: 'Stone Well & Cistern',
      desc: 'Draws cool groundwater beneath the dunes (+3 Water/day). Boosts town appeal.',
      x: 3180,
      built: false,
      level: 0,
      stoneCost: 6,
      coalCost: 2,
      ironCost: 0,
      toolCost: 0,
      scrapCost: 6,
      fuelCost: 2,
      capsCost: 0,
      buildTimeTotal: 14,
      dailyWater: 3,
      settlersAdded: 2,
      civValue: 8,
    },
    {
      id: 'db_outpost',
      kind: 'OUTPOST_CAMP',
      name: 'Settler Cabins',
      desc: 'Shaded sandstone cottages giving travelers a real home (+2 Food/day).',
      x: 4020,
      built: false,
      level: 0,
      stoneCost: 8,
      coalCost: 2,
      ironCost: 1,
      toolCost: 0,
      scrapCost: 8,
      fuelCost: 2,
      capsCost: 0,
      buildTimeTotal: 18,
      dailyFood: 2,
      settlersAdded: 3,
      civValue: 10,
    },
    {
      id: 'db_workshop',
      kind: 'WORKSHOP',
      name: 'Town Smithy & Kiln',
      desc: 'Stone furnace that refines iron and coal daily (+2 Stone, +1 Coal/day).',
      x: 3360,
      built: false,
      level: 0,
      stoneCost: 10,
      coalCost: 4,
      ironCost: 2,
      toolCost: 0,
      scrapCost: 10,
      fuelCost: 4,
      capsCost: 0,
      buildTimeTotal: 20,
      dailyStone: 2,
      dailyCoal: 1,
      settlersAdded: 2,
      civValue: 9,
    },
    {
      id: 'db_farm',
      kind: 'DESERT_FARM',
      name: 'Oasis Terrace Farm',
      desc: 'Irrigated plots growing desert grain, figs & melons (+4 Food, +1 Water/day).',
      x: 2680,
      built: false,
      level: 0,
      stoneCost: 10,
      coalCost: 2,
      ironCost: 2,
      toolCost: 0,
      scrapCost: 10,
      fuelCost: 2,
      capsCost: 0,
      buildTimeTotal: 22,
      dailyFood: 4,
      dailyWater: 1,
      settlersAdded: 3,
      civValue: 10,
    },
    {
      id: 'db_solar',
      kind: 'SOLAR_ARRAY',
      name: 'Stone Bakery & Hearths',
      desc: 'Warm communal ovens feeding newcomers and drawing passing caravans (+3 Food/day).',
      x: 4460,
      built: false,
      level: 0,
      stoneCost: 12,
      coalCost: 5,
      ironCost: 2,
      toolCost: 0,
      scrapCost: 12,
      fuelCost: 5,
      capsCost: 0,
      buildTimeTotal: 24,
      dailyFood: 3,
      settlersAdded: 3,
      civValue: 9,
    },
    {
      id: 'db_bazaar',
      kind: 'BAZAAR',
      name: 'Caravan Square',
      desc: 'Bustling desert market attracting merchants and settlers (+2 Stone, +2 Coal/day).',
      x: 2150,
      built: false,
      level: 0,
      stoneCost: 14,
      coalCost: 4,
      ironCost: 4,
      toolCost: 1,
      scrapCost: 14,
      fuelCost: 4,
      capsCost: 0,
      buildTimeTotal: 26,
      dailyStone: 2,
      dailyCoal: 2,
      settlersAdded: 4,
      civValue: 10,
    },
    {
      id: 'db_clinic',
      kind: 'CLINIC',
      name: 'Desert Apothecary',
      desc: 'Cool shaded clinic keeping residents healthy (+2 Food, +3 Water/day).',
      x: 4940,
      built: false,
      level: 0,
      stoneCost: 16,
      coalCost: 5,
      ironCost: 5,
      toolCost: 1,
      scrapCost: 16,
      fuelCost: 5,
      capsCost: 0,
      buildTimeTotal: 28,
      dailyFood: 2,
      dailyWater: 3,
      settlersAdded: 3,
      civValue: 10,
    },
    {
      id: 'db_school',
      kind: 'SCHOOL',
      name: 'Sandstone Schoolhouse',
      desc: 'Teaches masonry, mining, and craft (+2 Iron, +2 Stone/day).',
      x: 1650,
      built: false,
      level: 0,
      stoneCost: 18,
      coalCost: 6,
      ironCost: 7,
      toolCost: 2,
      scrapCost: 18,
      fuelCost: 6,
      capsCost: 0,
      buildTimeTotal: 30,
      dailyStone: 2,
      dailyIron: 2,
      settlersAdded: 4,
      civValue: 11,
    },
    {
      id: 'db_tower',
      kind: 'WATCHTOWER',
      name: 'Lantern Watchtower',
      desc: 'Guides distant travelers straight to your town (+2 Coal, +1 Iron/day).',
      x: 5450,
      built: false,
      level: 0,
      stoneCost: 20,
      coalCost: 6,
      ironCost: 8,
      toolCost: 2,
      scrapCost: 20,
      fuelCost: 6,
      capsCost: 0,
      buildTimeTotal: 32,
      dailyCoal: 2,
      dailyIron: 1,
      settlersAdded: 3,
      civValue: 10,
    },
    {
      id: 'db_citadel',
      kind: 'CITADEL_HALL',
      name: 'Sunstone Town Hall',
      desc: 'Grand sandstone hall crowning your thriving desert town (+3 Food, +3 Water, +3 Iron/day).',
      x: 5950,
      built: false,
      level: 0,
      stoneCost: 28,
      coalCost: 10,
      ironCost: 12,
      toolCost: 3,
      scrapCost: 28,
      fuelCost: 10,
      capsCost: 0,
      buildTimeTotal: 40,
      dailyFood: 3,
      dailyWater: 3,
      dailyStone: 4,
      dailyCoal: 2,
      dailyIron: 3,
      settlersAdded: 6,
      civValue: 15,
    },
  ];
}

export function createDigSites(): DigSite[] {
  return [
    {
      id: 'dig_w1',
      kind: 'STONE_QUARRY',
      name: 'West Sandstone Pit',
      x: 2920,
      y: GROUND_Y,
      depth: 0,
      maxDepth: 3,
      digProgress: 0,
      chargesLeft: 8,
      maxCharges: 8,
      minToolTier: 1,
    },
    {
      id: 'dig_w2',
      kind: 'COAL_SEAM',
      name: 'West Coal Seam',
      x: 2420,
      y: GROUND_Y,
      depth: 0,
      maxDepth: 3,
      digProgress: 0,
      chargesLeft: 8,
      maxCharges: 8,
      minToolTier: 1,
    },
    {
      id: 'dig_w3',
      kind: 'IRON_DEPOSIT',
      name: 'Red Ridge Iron Vein',
      x: 1320,
      y: GROUND_Y,
      depth: 0,
      maxDepth: 3,
      digProgress: 0,
      chargesLeft: 7,
      maxCharges: 7,
      minToolTier: 2,
    },
    {
      id: 'dig_w4',
      kind: 'DEEP_VEIN',
      name: 'West Deep Mine',
      x: 680,
      y: GROUND_Y,
      depth: 0,
      maxDepth: 3,
      digProgress: 0,
      chargesLeft: 6,
      maxCharges: 6,
      minToolTier: 3,
    },
    {
      id: 'dig_e1',
      kind: 'STONE_QUARRY',
      name: 'East Gravel Quarry',
      x: 3820,
      y: GROUND_Y,
      depth: 0,
      maxDepth: 3,
      digProgress: 0,
      chargesLeft: 8,
      maxCharges: 8,
      minToolTier: 1,
    },
    {
      id: 'dig_e2',
      kind: 'COAL_SEAM',
      name: 'Black Dust Coal Seam',
      x: 4240,
      y: GROUND_Y,
      depth: 0,
      maxDepth: 3,
      digProgress: 0,
      chargesLeft: 8,
      maxCharges: 8,
      minToolTier: 1,
    },
    {
      id: 'dig_e3',
      kind: 'IRON_DEPOSIT',
      name: 'Rust Canyon Iron Vein',
      x: 4700,
      y: GROUND_Y,
      depth: 0,
      maxDepth: 3,
      digProgress: 0,
      chargesLeft: 7,
      maxCharges: 7,
      minToolTier: 2,
    },
    {
      id: 'dig_e4',
      kind: 'DEEP_VEIN',
      name: 'East Deep Iron Shaft',
      x: 6420,
      y: GROUND_Y,
      depth: 0,
      maxDepth: 3,
      digProgress: 0,
      chargesLeft: 6,
      maxCharges: 6,
      minToolTier: 3,
    },
  ];
}

const TRAVELER_PROFILES = [
  {
    name: 'Hana',
    role: 'Well Digger',
    coatColor: '#0EA5E9',
    greeting: 'Been walking across the dry flats for days. Does your camp have steady shelter?',
    desiredTrait: 'Stone Well & Cabins',
    bonus: 0.04,
  },
  {
    name: 'Tomas',
    role: 'Iron Smith',
    coatColor: '#EA580C',
    greeting: 'Heard the ring of a shovel out here. A town with a forge could really thrive.',
    desiredTrait: 'Town Smithy & Tools',
    bonus: 0.03,
  },
  {
    name: 'Mira',
    role: 'Stone Mason',
    coatColor: '#10B981',
    greeting: 'Good sandstone in these dunes! Looking for a growing town that needs builders.',
    desiredTrait: 'Active Town Buildings',
    bonus: 0.05,
  },
  {
    name: 'Eli',
    role: 'Desert Baker',
    coatColor: '#F59E0B',
    greeting: 'Carry my own flour, just need warm hearths and neighbors to bake for.',
    desiredTrait: 'Farm & Bakery',
    bonus: 0.04,
  },
  {
    name: 'Nadia',
    role: 'Herbalist',
    coatColor: '#A855F7',
    greeting: 'Searching for a peaceful settlement away from the old ruins.',
    desiredTrait: 'Apothecary & Cistern',
    bonus: 0.03,
  },
  {
    name: 'Kael',
    role: 'Caravan Scout',
    coatColor: '#EC4899',
    greeting: 'I map safe trails across the sand. Your camp looks promising—worth settling?',
    desiredTrait: 'Watchtower & Square',
    bonus: 0.04,
  },
  {
    name: 'Soren',
    role: 'Carpenter',
    coatColor: '#14B8A6',
    greeting: 'Got timber beams and spare nails. Need hands to raise roofs?',
    desiredTrait: 'Settler Cabins',
    bonus: 0.05,
  },
  {
    name: 'Lina',
    role: 'Teacher',
    coatColor: '#6366F1',
    greeting: 'If folks settle here for good, someone ought to teach the young ones.',
    desiredTrait: 'Schoolhouse & Hall',
    bonus: 0.03,
  },
];

export function createDesertTravelerCandidate(
  seed = Math.floor(Math.random() * 1000),
  spawnNearTent = false
): DesertTraveler {
  const prof = TRAVELER_PROFILES[seed % TRAVELER_PROFILES.length];
  const fromLeft = seed % 2 === 0;
  const x = spawnNearTent
    ? fromLeft
      ? DESERT_TENT_X - 280
      : DESERT_TENT_X + 280
    : fromLeft
    ? 480 + (seed % 400)
    : DESERT_WORLD_WIDTH - 480 - (seed % 400);

  return {
    id: `trav_${Date.now()}_${seed}_${Math.floor(Math.random() * 999)}`,
    name: prof.name,
    role: prof.role,
    coatColor: prof.coatColor,
    x,
    y: GROUND_Y - 38,
    vx: 0,
    vy: 0,
    facing: fromLeft ? 1 : -1,
    onGround: true,
    greeting: prof.greeting,
    desiredTrait: prof.desiredTrait,
    status: 'VISITING',
    stayChanceBonus: prof.bonus,
    pauseTimer: 0.8,
    targetX: DESERT_TENT_X + (fromLeft ? -140 : 140),
    talkedToday: false,
  };
}

export function createEmptyUpgrades(): Upgrades {
  return {
    bootsLevel: 0,
    maskLevel: 0,
    packLevel: 0,
    crowbarLevel: 0,
    powerBankLevel: 0,
    suitCapLevel: 0,
    hullArmorLevel: 0,
    solarGridLevel: 0,
    hydroponicsLevel: 0,
    scavengerRadarLevel: 0,
  };
}

export function createChapter2World(_prevWorld?: WorldState): WorldState {
  const base = createInitialWorld();
  const desertBuildings = createDesertBuildings();
  const digSites = createDigSites();
  const desertWidth = DESERT_WORLD_WIDTH;
  const tentX = DESERT_TENT_X;

  const desertPlatforms: Platform[] = [
    {id: 'dg1', x: -120, y: GROUND_Y, w: desertWidth + 240, h: 80, kind: 'GROUND'},
    {id: 'dwall_l', x: -120, y: -120, w: 80, h: 720, kind: 'CONCRETE'},
    {id: 'dwall_r', x: desertWidth, y: -120, w: 120, h: 720, kind: 'CONCRETE'},
    // Natural sandstone ledges left and right of tent
    {id: 'dp_w1', x: 960, y: 375, w: 150, h: 14, kind: 'ONE_WAY'},
    {id: 'dp_w2', x: 1880, y: 360, w: 160, h: 14, kind: 'ONE_WAY'},
    {id: 'dp_w3', x: 2820, y: 380, w: 140, h: 14, kind: 'ONE_WAY'},
    {id: 'dp_e1', x: 4320, y: 380, w: 150, h: 14, kind: 'ONE_WAY'},
    {id: 'dp_e2', x: 5180, y: 355, w: 170, h: 14, kind: 'ONE_WAY'},
    {id: 'dp_e3', x: 6160, y: 370, w: 160, h: 14, kind: 'ONE_WAY'},
  ];

  // Fresh, clean Chapter 2 state — all Chapter 1 upgrades, suits, weapons, bunkers, crates, shops wiped clean!
  const resetUpgrades = createEmptyUpgrades();

  return {
    ...base,
    chapter: 2,
    day: 1,
    dayTimeLeft: DESERT_DAY_DURATION,
    dayDuration: DESERT_DAY_DURATION,
    stormActive: false,
    worldWidth: desertWidth,
    bunkerX: tentX,
    bunkerY: GROUND_Y,
    tentX,
    scene: 'TOWN',
    activeBunkerId: 'tent_camp',
    activeShopId: null,
    returnTownX: tentX,
    returnTownY: GROUND_Y - 42,
    bunkers: [],
    shops: [],
    chargeStations: [],
    vehicles: [],
    structures: [],
    storyLogs: [],
    platforms: desertPlatforms,
    props: [],
    containers: [],
    supplies: [],
    hazards: [],
    projectiles: [],
    survivors: [],
    desertBuildings,
    desertPopulation: 0,
    digSites,
    desertTravelers: [createDesertTravelerCandidate(0, true)],
    desertResources: {
      stone: 2,
      coal: 1,
      iron: 0,
      forgedTools: 0,
      food: 4,
      water: 4,
    },
    tentStorage: {
      stone: 4,
      coal: 2,
      iron: 0,
      forgedTools: 0,
      food: 6,
      water: 6,
    },
    desertToolTier: 1,
    desertSmithedCount: 0,
    tentStorageLevel: 0,
    activeCharging: null,
    crisis: null,
    caps: 0,
    upgrades: resetUpgrades,
    bunkerSupplies: emptySupplies(),
    backpack: emptySupplies(),
    player: {
      ...base.player,
      x: tentX + 18,
      y: GROUND_Y - 42,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: 100,
      maxHp: 100,
      hunger: 100,
      stamina: 100,
      radiation: 0,
      suitCharge: 100,
      suitMaxCharge: 100,
      powerBankCharge: 0,
      powerBankMax: 0,
      armorShield: 0,
      radPillsTimer: 0,
      filterMaskTimer: 0,
      ridingVehicleId: null,
      ammo: 0,
      equippedWeapon: 'CROWBAR',
      ownedWeapons: [],
      equippedOutfit: 'SCAVENGER_COAT',
      ownedOutfits: [],
      sleepCooldownTimer: 0,
      nearBunker: false,
    },
    totalRescuedAllTime: 0,
    distanceTraveled: 0,
    causeOfDeath: null,
    activeInteraction: null,
    lastMessage:
      'Chapter 2: New Beginning in the Sunstone Desert! All upgrades & Chapter 1 gear reset to Lv.0—explore left or right of your Tent to dig Stone, Coal & Iron.',
    lastMessageTimer: 7.5,
    cameraX: Math.max(0, tentX - 420),
    cameraY: 0,
  };
}

export function createInitialWorld(): WorldState {
  return {
    day: 1,
    chapter: 1,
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
    desertBuildings: createDesertBuildings(),
    desertPopulation: 5,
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
    caps: 45,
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
      hunger: 95,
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
      ammo: 10,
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
      suitCharges: {
        SCAVENGER_COAT: 100,
        HAZMAT_SUIT: 100,
        RIOT_ARMOR: 100,
        RUNNER_PARKA: 100,
        EXO_SUIT: 100,
      },
      powerBankInBunker: false,
    },
    platforms: createPlatforms(),
    props: createWorldProps(),
    containers: createLootContainers(),
    supplies: createSupplyNodes(),
    hazards: createHazards(1),
    projectiles: [],
    survivors: createInitialSurvivors(),
    bunkerSupplies: {
      food: 8,
      water: 8,
      medkit: 3,
      radAway: 3,
      fuel: 8,
      scrap: 10,
      core: 4,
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
      hullArmorLevel: 0,
      solarGridLevel: 0,
      hydroponicsLevel: 0,
      scavengerRadarLevel: 0,
    },
    particles: [],
    floatingTexts: [],
    lastMessage:
      'Day Zero: Welcome to Shelter 04! Build 2 bunkers, rescue all 12 survivors, unlock 5 suits & upgrade all to Lv.25 before Day 50!',
    lastMessageTimer: 7.0,
    cameraX: 0,
    cameraY: 0,
    shakeTimer: 0,
    transitionTimer: 0,
    totalRescuedAllTime: 0,
    distanceTraveled: 0,
    causeOfDeath: null,
    activeInteraction: null,
  };
}

export function ensureWorldDefaults(world: WorldState): WorldState {
  world.chapter = world.chapter ?? 1;
  if (!world.desertBuildings) world.desertBuildings = createDesertBuildings();
  if (!world.upgrades) world.upgrades = createEmptyUpgrades();

  if (world.chapter === 2) {
    const hadDesertResources = Boolean(world.desertResources);
    const hadTentStorage = Boolean(world.tentStorage);
    const hadDigSites = Array.isArray(world.digSites);
    const hasCh1OnlyUpgrades =
      (world.upgrades.maskLevel ?? 0) > 0 ||
      (world.upgrades.powerBankLevel ?? 0) > 0 ||
      (world.upgrades.suitCapLevel ?? 0) > 0 ||
      (world.upgrades.hullArmorLevel ?? 0) > 0 ||
      (world.upgrades.solarGridLevel ?? 0) > 0 ||
      (world.upgrades.hydroponicsLevel ?? 0) > 0 ||
      (world.upgrades.scavengerRadarLevel ?? 0) > 0;
    const hasCh1Leftovers =
      (world.bunkers?.length ?? 0) > 0 ||
      (world.shops?.length ?? 0) > 0 ||
      (world.containers?.length ?? 0) > 0 ||
      (world.hazards?.length ?? 0) > 0 ||
      (world.survivors?.length ?? 0) > 0 ||
      (world.player.ownedOutfits?.length ?? 0) > 0 ||
      (world.player.ownedWeapons?.length ?? 0) > 0;
    const exceedsCh2UpgradeCaps =
      (world.upgrades.bootsLevel ?? 0) > 6 ||
      (world.upgrades.packLevel ?? 0) > 8 ||
      (world.upgrades.crowbarLevel ?? 0) > 6;

    if (
      !hadDesertResources ||
      !hadTentStorage ||
      !hadDigSites ||
      hasCh1OnlyUpgrades ||
      hasCh1Leftovers ||
      exceedsCh2UpgradeCaps
    ) {
      world.upgrades = createEmptyUpgrades();
      world.tentStorageLevel = 0;
      world.desertToolTier = Math.min(4, Math.max(1, world.desertToolTier ?? 1));
      world.bunkers = [];
      world.shops = [];
      world.chargeStations = [];
      world.vehicles = [];
      world.structures = [];
      world.storyLogs = [];
      world.props = [];
      world.containers = [];
      world.supplies = [];
      world.hazards = [];
      world.projectiles = [];
      world.survivors = [];
      world.caps = 0;
      world.backpack = emptySupplies();
      world.bunkerSupplies = emptySupplies();
      world.activeCharging = null;
      world.crisis = null;
      world.stormActive = false;
      world.worldWidth = DESERT_WORLD_WIDTH;
      world.tentX = DESERT_TENT_X;
      world.bunkerX = DESERT_TENT_X;
      world.player.x = DESERT_TENT_X + 18;
      world.player.y = GROUND_Y - 42;
      world.player.vx = 0;
      world.player.vy = 0;
      world.player.ownedWeapons = [];
      world.player.ownedOutfits = [];
      world.player.radiation = 0;
      world.player.armorShield = 0;
      world.player.powerBankCharge = 0;
      world.player.powerBankMax = 0;
      world.player.ridingVehicleId = null;
      world.platforms = [
        {id: 'dg1', x: -120, y: GROUND_Y, w: DESERT_WORLD_WIDTH + 240, h: 80, kind: 'GROUND'},
        {id: 'dwall_l', x: -120, y: -120, w: 80, h: 720, kind: 'CONCRETE'},
        {id: 'dwall_r', x: DESERT_WORLD_WIDTH, y: -120, w: 120, h: 720, kind: 'CONCRETE'},
        {id: 'dp_w1', x: 960, y: 375, w: 150, h: 14, kind: 'ONE_WAY'},
        {id: 'dp_w2', x: 1880, y: 360, w: 160, h: 14, kind: 'ONE_WAY'},
        {id: 'dp_w3', x: 2820, y: 380, w: 140, h: 14, kind: 'ONE_WAY'},
        {id: 'dp_e1', x: 4320, y: 380, w: 150, h: 14, kind: 'ONE_WAY'},
        {id: 'dp_e2', x: 5180, y: 355, w: 170, h: 14, kind: 'ONE_WAY'},
        {id: 'dp_e3', x: 6160, y: 370, w: 160, h: 14, kind: 'ONE_WAY'},
      ];
      if (world.scene === 'BUNKER_INTERIOR' || world.scene === 'SHOP_INTERIOR') {
        world.scene = 'TOWN';
      }
    }

    world.tentX = world.tentX ?? DESERT_TENT_X;
    if (!world.digSites) world.digSites = createDigSites();
    if (!world.desertTravelers) world.desertTravelers = [];
    if (!world.desertResources) {
      world.desertResources = {
        stone: 2,
        coal: 1,
        iron: 0,
        forgedTools: 0,
        food: 4,
        water: 4,
      };
    }
    if (!world.tentStorage) {
      world.tentStorage = {
        stone: 4,
        coal: 2,
        iron: 0,
        forgedTools: 0,
        food: 6,
        water: 6,
      };
    }
    world.desertToolTier = world.desertToolTier ?? 1;
    world.desertSmithedCount = world.desertSmithedCount ?? 0;
    world.tentStorageLevel = Math.max(0, Math.min(8, world.tentStorageLevel ?? 0));
    world.upgrades.maskLevel = 0;
    world.upgrades.powerBankLevel = 0;
    world.upgrades.suitCapLevel = 0;
    world.upgrades.hullArmorLevel = 0;
    world.upgrades.solarGridLevel = 0;
    world.upgrades.hydroponicsLevel = 0;
    world.upgrades.scavengerRadarLevel = 0;
    world.upgrades.bootsLevel = Math.max(0, Math.min(6, world.upgrades.bootsLevel ?? 0));
    world.upgrades.packLevel = Math.max(0, Math.min(8, world.upgrades.packLevel ?? 0));
    world.upgrades.crowbarLevel = Math.max(0, Math.min(6, world.upgrades.crowbarLevel ?? 0));
    for (const db of world.desertBuildings) {
      db.stoneCost = db.stoneCost ?? db.scrapCost ?? 6;
      db.coalCost = db.coalCost ?? db.fuelCost ?? 2;
      db.ironCost = db.ironCost ?? 0;
      db.civValue = db.civValue ?? 9;
    }
  } else {
    if (!world.chargeStations) world.chargeStations = createChargeStations();
    if (!world.vehicles) world.vehicles = createVehicles();
    if (!world.structures) world.structures = createMapStructures();
    if (!world.storyLogs) world.storyLogs = createStoryLogs();
  }
  if (world.desertPopulation === undefined) {
    world.desertPopulation = (world.desertTravelers ?? []).filter(
      (t) => t.status === 'RESIDENT'
    ).length;
  }
  if (world.activeCharging === undefined) world.activeCharging = null;

  world.upgrades.powerBankLevel = world.upgrades.powerBankLevel ?? 0;
  world.upgrades.suitCapLevel = world.upgrades.suitCapLevel ?? 0;
  world.upgrades.hullArmorLevel = world.upgrades.hullArmorLevel ?? 0;
  world.upgrades.solarGridLevel = world.upgrades.solarGridLevel ?? 0;
  world.upgrades.hydroponicsLevel = world.upgrades.hydroponicsLevel ?? 0;
  world.upgrades.scavengerRadarLevel = world.upgrades.scavengerRadarLevel ?? 0;

  world.player.suitMaxCharge = getSuitMaxCharge(world.upgrades);
  world.player.powerBankMax = world.chapter === 2 ? 0 : getPowerBankMax(world.upgrades);
  if (world.chapter === 2) {
    world.player.powerBankCharge = 0;
  } else if (world.player.powerBankCharge === undefined) {
    world.player.powerBankCharge = world.player.powerBankMax;
  }
  world.player.armorShield = world.player.armorShield ?? 0;
  world.player.radPillsTimer = world.player.radPillsTimer ?? 0;
  world.player.filterMaskTimer = world.player.filterMaskTimer ?? 0;
  world.player.dropThroughTimer = world.player.dropThroughTimer ?? 0;
  if (world.player.ridingVehicleId === undefined) {
    world.player.ridingVehicleId = null;
  }
  if (!world.player.suitCharges) {
    world.player.suitCharges = {
      SCAVENGER_COAT: 100,
      HAZMAT_SUIT: world.player.suitCharge ?? 100,
      RIOT_ARMOR: 100,
      RUNNER_PARKA: 100,
      EXO_SUIT: 100,
    };
  }
  world.player.powerBankInBunker = world.player.powerBankInBunker ?? false;
  world.player.equipmentCondition = world.player.equipmentCondition ?? 100;
  world.bunkerPowerGrid = world.bunkerPowerGrid ?? {
    lifeSupport: true,
    defenses: true,
    hydroponics: true,
    chargers: true,
  };
  world.boss = world.boss ?? (world.chapter === 2 ? {
    id: 'boss_drake',
    name: 'Desert Sand Drake',
    title: 'Apex Dune Guardian',
    x: 4800,
    y: GROUND_Y - 58,
    w: 78,
    h: 58,
    hp: 120,
    maxHp: 120,
    facing: -1,
    attackCooldown: 2.5,
    specialTimer: 0,
    active: false,
    defeated: false,
  } : {
    id: 'boss_colossus',
    name: 'Wasteland Colossus',
    title: 'Crater Rail Guardian',
    x: 7300,
    y: GROUND_Y - 70,
    w: 68,
    h: 70,
    hp: 150,
    maxHp: 150,
    facing: -1,
    attackCooldown: 2.0,
    specialTimer: 0,
    active: false,
    defeated: false,
  });

  world.backpack.core = world.backpack.core ?? 0;
  world.backpack.armorPlate = world.backpack.armorPlate ?? 0;
  world.backpack.radPills = world.backpack.radPills ?? 0;
  world.backpack.filterMask = world.backpack.filterMask ?? 0;
  world.bunkerSupplies.core = world.bunkerSupplies.core ?? 0;
  world.bunkerSupplies.armorPlate = world.bunkerSupplies.armorPlate ?? 0;
  world.bunkerSupplies.radPills = world.bunkerSupplies.radPills ?? 0;
  world.bunkerSupplies.filterMask = world.bunkerSupplies.filterMask ?? 0;
  world.distanceTraveled = world.distanceTraveled ?? 0;

  // Migrate older 8000px saves smoothly to the expanded 14000px expedition map (Ch.1 only)
  if (world.chapter !== 2 && (world.worldWidth ?? 8000) < WORLD_WIDTH) {
    world.worldWidth = WORLD_WIDTH;
    const oldPlatforms = world.platforms.filter(
      (pl) => pl.id !== 'g7' && pl.id !== 'wall_r'
    );
    const havePl = new Set(oldPlatforms.map((pl) => pl.id));
    for (const pl of createPlatforms()) {
      if (!havePl.has(pl.id)) {
        oldPlatforms.push(pl);
      }
    }
    world.platforms = oldPlatforms;

    for (const prop of createWorldProps()) {
      if (prop.x >= 7600 && !world.props.some((p) => p.x === prop.x && p.kind === prop.kind)) {
        world.props.push(prop);
      }
    }

    const mergeById = <T extends {id: string}>(target: T[], fresh: T[]) => {
      const ids = new Set(target.map((x) => x.id));
      for (const item of fresh) {
        if (!ids.has(item.id)) target.push(item);
      }
    };

    mergeById(world.bunkers, createInitialBunkers());
    mergeById(world.chargeStations ?? (world.chargeStations = []), createChargeStations());
    mergeById(world.vehicles ?? (world.vehicles = []), createVehicles());
    mergeById(world.structures ?? (world.structures = []), createMapStructures());
    mergeById(world.storyLogs ?? (world.storyLogs = []), createStoryLogs());
    mergeById(world.containers, createLootContainers());
    mergeById(world.supplies, createSupplyNodes());
    mergeById(world.hazards, createHazards(world.day));

    const alreadyWon = world.survivors.every((s) => s.status === 'IN_BUNKER');
    if (!alreadyWon) {
      mergeById(world.survivors, createInitialSurvivors());
    }
  }

  return world;
}
