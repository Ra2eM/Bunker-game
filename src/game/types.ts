export type GameScreen =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'BUNKER'
  | 'BACKPACK'
  | 'SHOP'
  | 'BUILD_BUNKER'
  | 'WARDROBE'
  | 'STORY'
  | 'VICTORY'
  | 'GAME_OVER';

export type SceneMode = 'TOWN' | 'BUNKER_INTERIOR' | 'SHOP_INTERIOR' | 'TENT_INTERIOR';

export type BunkerRoomId =
  | 'HALL'
  | 'QUARTERS'
  | 'CAFETERIA'
  | 'MEDBAY'
  | 'STORAGE'
  | 'GENERATOR';

export type ShopId = 'GROCER' | 'PHARMACY' | 'HARDWARE';

export type Rarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC';

export type WeaponId =
  | 'CROWBAR'
  | 'BASEBALL_BAT'
  | 'MACHETE'
  | 'PISTOL'
  | 'SHOTGUN'
  | 'RIFLE';

export type OutfitId =
  | 'SCAVENGER_COAT'
  | 'HAZMAT_SUIT'
  | 'RIOT_ARMOR'
  | 'RUNNER_PARKA'
  | 'EXO_SUIT';

export type SupplyKind =
  | 'FOOD'
  | 'WATER'
  | 'MEDKIT'
  | 'RAD_AWAY'
  | 'FUEL'
  | 'SCRAP'
  | 'CORE'
  | 'ARMOR_PLATE'
  | 'RAD_PILLS'
  | 'FILTER_MASK';

export interface Supplies {
  food: number;
  water: number;
  medkit: number;
  radAway: number;
  fuel: number;
  scrap: number;
  core?: number;
  armorPlate?: number;
  radPills?: number;
  filterMask?: number;
}

export interface BunkerSite {
  id: string;
  name: string;
  district: string;
  x: number;
  built: boolean;
  cost: {
    scrap: number;
    fuel: number;
    food: number;
    water: number;
  };
}

export interface ShopDef {
  id: ShopId;
  name: string;
  subtitle: string;
  keeperName: string;
  keeperRole: string;
  townX: number;
  accentColor: string;
}

export interface ChargeStation {
  id: string;
  name: string;
  district: string;
  x: number;
  y: number;
  online: boolean;
  repairScrapCost?: number;
}

export interface TransportVehicle {
  id: string;
  name: string;
  kind: 'E_BUGGY' | 'ARMORED_ROVER' | 'RAIL_CART' | 'SOLAR_VAN' | 'TRAIL_BIKE';
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  battery: number;
  maxBattery: number;
  speedMult: number;
  radShieldBonus: number;
  color: string;
}

export interface MapStructure {
  id: string;
  kind: 'STORY_TERMINAL' | 'DECON_SHOWER' | 'WATER_PUMP' | 'VENDING_MACHINE' | 'RADIO_TOWER';
  name: string;
  x: number;
  y: number;
  usedToday?: boolean;
  storyId?: string;
}

export interface StoryEntry {
  id: string;
  chapter: number;
  title: string;
  location: string;
  body: string;
  discovered: boolean;
  rewardText?: string;
}

export interface ActiveChargingState {
  target: 'STATION' | 'BUNKER_DOCK' | 'POWER_BANK_TRANSFER' | 'TRANSPORT' | 'DECON';
  stationId?: string;
  vehicleId?: string;
  label: string;
  progress: number; // 0 to 1
  ratePerSec: number;
}

export interface Platform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'GROUND' | 'CONCRETE' | 'ONE_WAY' | 'ROOF' | 'CRUMBLE' | 'VEHICLE' | 'TUNNEL';
  label?: string;
  crumbleTimer?: number;
  crumbled?: boolean;
  respawnTimer?: number;
}

export interface WorldProp {
  x: number;
  y: number;
  w: number;
  h: number;
  kind:
    | 'BUILDING'
    | 'SIGN'
    | 'LAMP'
    | 'CAR_WRECK'
    | 'BUS_WRECK'
    | 'TOWER'
    | 'CRANE'
    | 'SUBWAY_SIGN';
  title?: string;
  color?: string;
  windows?: boolean;
}

export interface LootContainer {
  id: string;
  x: number;
  y: number;
  kind: 'LOCKER' | 'SAFE' | 'MED_CABINET' | 'FRIDGE' | 'TOOL_CHEST';
  rarity: Rarity;
  searched: boolean;
  respawnTimer?: number;
  rewardSupply: SupplyKind;
  rewardAmount: number;
  rewardCaps: number;
  rewardAmmo?: number;
  rewardWeapon?: WeaponId;
  rewardOutfit?: OutfitId;
  rewardExtraSupply?: SupplyKind;
}

export interface SupplyNode {
  id: string;
  x: number;
  y: number;
  kind: SupplyKind;
  amount: number;
  rarity: Rarity;
  collected: boolean;
  respawnTimer?: number;
  bobOffset: number;
}

export interface Hazard {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind:
    | 'RAD_POOL'
    | 'STEAM_VENT'
    | 'FERAL_HOUND'
    | 'ASH_STALKER'
    | 'SPITTER_MUTANT'
    | 'RAIDER_BRUTE'
    | 'TUNNEL_CRAWLER';
  minX?: number;
  maxX?: number;
  vx?: number;
  hp?: number;
  maxHp?: number;
  stunTimer?: number;
  respawnTimer?: number;
  facing?: 1 | -1;
  cycleOffset?: number;
  active?: boolean;
  shootCooldown?: number;
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
  fromPlayer: boolean;
  color: string;
  radius: number;
  pierce?: boolean;
}

export type SurvivorStatus = 'STRANDED' | 'FOLLOWING' | 'IN_BUNKER';

export interface Survivor {
  id: string;
  name: string;
  role: string;
  perkDesc: string;
  district: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  status: SurvivorStatus;
  coatColor: string;
  dialogue: string;
  health: number;
  hunger: number;
  thirst: number;
  radiation: number;
  homeBunkerId?: string;
  interiorX?: number;
  interiorY?: number;
  interiorTargetX?: number;
  interiorPauseTimer?: number;
  interiorFacing?: 1 | -1;
  interiorSpeech?: string | null;
  interiorSpeechTimer?: number;
  helpedToday?: boolean;
}

export interface BunkerCrisis {
  kind: 'GENERATOR' | 'SCRUBBER' | 'PURIFIER';
  title: string;
  desc: string;
  scrapCost: number;
  fuelCost: number;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsLeft: number;
  hp: number;
  maxHp: number;
  hunger: number; // 0 to 100
  stamina: number; // 0 to 100
  radiation: number; // 0 to 100
  suitCharge: number; // 0 to suitMaxCharge
  suitMaxCharge?: number;
  powerBankCharge?: number; // 0 to powerBankMax
  powerBankMax?: number;
  armorShield?: number; // 0 to 100 temporary ballistic/hazard shield
  radPillsTimer?: number; // seconds remaining of iodine protection
  filterMaskTimer?: number; // seconds remaining of respirator filter protection
  ridingVehicleId?: string | null;
  ammo: number;
  equippedWeapon: WeaponId;
  ownedWeapons: WeaponId[];
  equippedOutfit: OutfitId;
  ownedOutfits: OutfitId[];
  invulnTimer: number;
  attackTimer: number;
  attackCooldown: number;
  dropThroughTimer?: number;
  animTime: number;
  nearBunker: boolean;
  isSprinting: boolean;
  exhausted?: boolean;
  lastSuitOutfit?: OutfitId;
  suitCharges: Record<OutfitId, number>;
  powerBankInBunker?: boolean;
  sleepCooldownTimer?: number;
  dodgeTimer?: number;
  equipmentCondition?: number; // 0 to 100 equipment wear condition
}

export interface BossEntity {
  id: string;
  name: string;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  attackCooldown: number;
  specialTimer: number;
  active: boolean;
  defeated: boolean;
}

export interface BunkerPowerGrid {
  lifeSupport: boolean;
  defenses: boolean;
  hydroponics: boolean;
  chargers: boolean;
}

export interface Upgrades {
  bootsLevel: number;
  maskLevel: number;
  packLevel: number;
  crowbarLevel: number;
  powerBankLevel?: number;
  suitCapLevel?: number;
  hullArmorLevel?: number;
  solarGridLevel?: number;
  hydroponicsLevel?: number;
  scavengerRadarLevel?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  down?: boolean;
  sprint: boolean;
  jumpJustPressed: boolean;
  downJustPressed?: boolean;
  attackJustPressed: boolean;
  interactJustPressed: boolean;
}

export type TownInteraction =
  | {kind: 'ENTER_BUNKER'; bunkerId: string; label: string}
  | {kind: 'BUILD_BUNKER'; bunkerId: string; label: string}
  | {kind: 'ENTER_SHOP'; shopId: ShopId; label: string}
  | {kind: 'SEARCH_CONTAINER'; containerId: string; label: string}
  | {kind: 'USE_CHARGE_STATION'; stationId: string; label: string}
  | {kind: 'BOARD_VEHICLE'; vehicleId: string; label: string}
  | {kind: 'EXIT_VEHICLE'; vehicleId: string; label: string}
  | {kind: 'CHARGE_VEHICLE'; stationId: string; vehicleId: string; label: string}
  | {kind: 'USE_STRUCTURE'; structureId: string; label: string}
  | {kind: 'ENTER_SUBWAY'; targetX: number; targetY: number; label: string}
  | {kind: 'EXIT_SUBWAY'; targetX: number; targetY: number; label: string}
  | {kind: 'EXIT_INTERIOR'; label: string}
  | {kind: 'ENTER_BUNKER_ROOM'; room: BunkerRoomId; label: string}
  | {kind: 'SLEEP_BUNK'; label: string}
  | {kind: 'SUIT_DOCK'; label: string}
  | {kind: 'WARDROBE'; label: string}
  | {kind: 'CAFETERIA'; label: string}
  | {kind: 'MEDBAY'; label: string}
  | {kind: 'BUNKER_TERMINAL'; label: string}
  | {kind: 'REPAIR_BUNKER'; label: string}
  | {kind: 'SHOP_COUNTER'; shopId: ShopId; label: string}
  | {kind: 'TALK_SURVIVOR'; survivorId: string; label: string}
  | {kind: 'OPEN_DESERT_CIV'; buildingId?: string; label: string}
  | {kind: 'ENTER_TENT'; label: string}
  | {kind: 'TENT_STORAGE'; label: string}
  | {kind: 'SLEEP_TENT'; label: string}
  | {kind: 'DIG_SITE'; digSiteId: string; label: string}
  | {kind: 'OPEN_SMITHING'; label: string}
  | {kind: 'TALK_TRAVELER'; travelerId: string; label: string};

export interface InteriorState {
  bunkerRoom?: BunkerRoomId;
  playerX: number;
  playerY: number;
  playerVx: number;
  playerVy: number;
  playerFacing: 1 | -1;
  onGround: boolean;
  animTime: number;
  keeperX: number;
  keeperDir: 1 | -1;
  keeperPause: number;
  keeperSpeech: string | null;
  keeperSpeechTimer: number;
}

export type DesertBuildingKind =
  | 'OUTPOST_CAMP'
  | 'SOLAR_ARRAY'
  | 'WATER_CONDENSER'
  | 'DESERT_FARM'
  | 'WORKSHOP'
  | 'BAZAAR'
  | 'CLINIC'
  | 'WATCHTOWER'
  | 'SCHOOL'
  | 'CITADEL_HALL';

export interface DesertResources {
  stone: number;
  coal: number;
  iron: number;
  forgedTools: number;
  food: number;
  water: number;
}

export type DigSiteKind = 'STONE_QUARRY' | 'COAL_SEAM' | 'IRON_DEPOSIT' | 'DEEP_VEIN';

export interface DigSite {
  id: string;
  kind: DigSiteKind;
  name: string;
  x: number;
  y: number;
  depth: number;
  maxDepth: number;
  digProgress: number;
  chargesLeft: number;
  maxCharges: number;
  minToolTier: number;
}

export interface DesertTraveler {
  id: string;
  name: string;
  role: string;
  coatColor: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  greeting: string;
  desiredTrait: string;
  status: 'VISITING' | 'RESIDENT' | 'LEAVING';
  stayChanceBonus: number;
  homeBuildingId?: string;
  pauseTimer?: number;
  targetX?: number;
  talkedToday?: boolean;
}

export interface DesertBuilding {
  id: string;
  kind: DesertBuildingKind;
  name: string;
  desc: string;
  x: number;
  built: boolean;
  level: number;
  stoneCost: number;
  coalCost: number;
  ironCost: number;
  toolCost?: number;
  scrapCost: number;
  fuelCost: number;
  capsCost: number;
  constructing?: boolean;
  buildTimeRemaining?: number;
  buildTimeTotal?: number;
  buildTargetLevel?: number;
  dailyCaps?: number;
  dailyFood?: number;
  dailyWater?: number;
  dailyScrap?: number;
  dailyStone?: number;
  dailyCoal?: number;
  dailyIron?: number;
  settlersAdded: number;
  civValue: number;
}

export interface WorldState {
  day: number;
  chapter?: number;
  dayTimeLeft: number;
  dayDuration: number;
  stormActive: boolean;
  worldWidth: number;
  bunkerX: number;
  bunkerY: number;
  tentX?: number;
  scene: SceneMode;
  activeBunkerId: string;
  activeShopId: ShopId | null;
  returnTownX: number;
  returnTownY: number;
  bunkers: BunkerSite[];
  shops: ShopDef[];
  chargeStations?: ChargeStation[];
  vehicles?: TransportVehicle[];
  structures?: MapStructure[];
  storyLogs?: StoryEntry[];
  desertBuildings?: DesertBuilding[];
  desertPopulation?: number;
  digSites?: DigSite[];
  desertTravelers?: DesertTraveler[];
  desertResources?: DesertResources;
  tentStorage?: DesertResources;
  desertToolTier?: number;
  desertSmithedCount?: number;
  tentStorageLevel?: number;
  activeCharging?: ActiveChargingState | null;
  interior: InteriorState;
  crisis: BunkerCrisis | null;
  boss?: BossEntity | null;
  bunkerPowerGrid?: BunkerPowerGrid;
  caps: number;
  player: Player;
  platforms: Platform[];
  props: WorldProp[];
  containers: LootContainer[];
  supplies: SupplyNode[];
  hazards: Hazard[];
  projectiles: Projectile[];
  survivors: Survivor[];
  bunkerSupplies: Supplies;
  backpack: Supplies;
  upgrades: Upgrades;
  particles: Particle[];
  floatingTexts: FloatingText[];
  lastMessage: string | null;
  lastMessageTimer: number;
  cameraX: number;
  cameraY: number;
  shakeTimer: number;
  transitionTimer?: number;
  totalRescuedAllTime: number;
  distanceTraveled?: number;
  causeOfDeath: string | null;
  activeInteraction: TownInteraction | null;
}

export interface HudSnapshot {
  scene: SceneMode;
  chapter: number;
  activeLocationTitle: string;
  day: number;
  dayTimeLeft: number;
  dayDuration: number;
  isNight: boolean;
  dayPhaseLabel: string;
  stormActive: boolean;
  hp: number;
  maxHp: number;
  hunger: number;
  stamina: number;
  isExhausted: boolean;
  radiation: number;
  suitCharge: number;
  suitMaxCharge: number;
  powerBankCharge: number;
  powerBankMax: number;
  armorShield: number;
  radPillsTimer: number;
  filterMaskTimer: number;
  activeCharging: ActiveChargingState | null;
  ridingVehicle: {
    id: string;
    name: string;
    battery: number;
    maxBattery: number;
  } | null;
  discoveredStoryCount: number;
  totalStoryCount: number;
  suitProtected: boolean;
  wearingSuit: boolean;
  equippedWeapon: WeaponId;
  ownedWeapons: WeaponId[];
  equippedOutfit: OutfitId;
  ammo: number;
  caps: number;
  nearBunker: boolean;
  builtBunkersCount: number;
  totalBunkersCount: number;
  followingCount: number;
  maxEscort: number;
  rescuedCount: number;
  totalSurvivors: number;
  desertPopulation: number;
  desertBuiltCount: number;
  desertTotalCount: number;
  civilizationScore: number;
  desertResources: DesertResources;
  tentStorage: DesertResources;
  desertToolTier: number;
  desertToolName: string;
  activeConstructionCount: number;
  visitingTravelerCount: number;
  backpack: Supplies;
  bunkerSupplies: Supplies;
  backpackCount: number;
  backpackCap: number;
  districtName: string;
  distanceToBunker: number;
  travelMeters: number;
  lastMessage: string | null;
  nearestSurvivorDist: number | null;
  nearestSurvivorDir: -1 | 0 | 1;
  crisis: BunkerCrisis | null;
  interaction: TownInteraction | null;
}
