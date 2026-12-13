export type GameScreen =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'BUNKER'
  | 'BACKPACK'
  | 'SHOP'
  | 'BUILD_BUNKER'
  | 'WARDROBE'
  | 'VICTORY'
  | 'GAME_OVER';

export type SceneMode = 'TOWN' | 'BUNKER_INTERIOR' | 'SHOP_INTERIOR';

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
  | 'SCRAP';

export interface Supplies {
  food: number;
  water: number;
  medkit: number;
  radAway: number;
  fuel: number;
  scrap: number;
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
  rewardSupply: SupplyKind;
  rewardAmount: number;
  rewardCaps: number;
  rewardAmmo?: number;
  rewardWeapon?: WeaponId;
  rewardOutfit?: OutfitId;
}

export interface SupplyNode {
  id: string;
  x: number;
  y: number;
  kind: SupplyKind;
  amount: number;
  rarity: Rarity;
  collected: boolean;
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
  suitCharge: number; // 0 to 100
  ammo: number;
  equippedWeapon: WeaponId;
  ownedWeapons: WeaponId[];
  equippedOutfit: OutfitId;
  ownedOutfits: OutfitId[];
  invulnTimer: number;
  attackTimer: number;
  attackCooldown: number;
  animTime: number;
  nearBunker: boolean;
  isSprinting: boolean;
  exhausted?: boolean;
  lastSuitOutfit?: OutfitId;
}

export interface Upgrades {
  bootsLevel: number;
  maskLevel: number;
  packLevel: number;
  crowbarLevel: number;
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
  sprint: boolean;
  jumpJustPressed: boolean;
  attackJustPressed: boolean;
  interactJustPressed: boolean;
}

export type TownInteraction =
  | {kind: 'ENTER_BUNKER'; bunkerId: string; label: string}
  | {kind: 'BUILD_BUNKER'; bunkerId: string; label: string}
  | {kind: 'ENTER_SHOP'; shopId: ShopId; label: string}
  | {kind: 'SEARCH_CONTAINER'; containerId: string; label: string}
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
  | {kind: 'TALK_SURVIVOR'; survivorId: string; label: string};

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

export interface WorldState {
  day: number;
  dayTimeLeft: number;
  dayDuration: number;
  stormActive: boolean;
  worldWidth: number;
  bunkerX: number;
  bunkerY: number;
  scene: SceneMode;
  activeBunkerId: string;
  activeShopId: ShopId | null;
  returnTownX: number;
  returnTownY: number;
  bunkers: BunkerSite[];
  shops: ShopDef[];
  interior: InteriorState;
  crisis: BunkerCrisis | null;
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
  causeOfDeath: string | null;
  activeInteraction: TownInteraction | null;
}

export interface HudSnapshot {
  scene: SceneMode;
  activeLocationTitle: string;
  day: number;
  dayTimeLeft: number;
  dayDuration: number;
  stormActive: boolean;
  hp: number;
  maxHp: number;
  hunger: number;
  stamina: number;
  isExhausted: boolean;
  radiation: number;
  suitCharge: number;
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
  backpack: Supplies;
  bunkerSupplies: Supplies;
  backpackCount: number;
  backpackCap: number;
  districtName: string;
  distanceToBunker: number;
  lastMessage: string | null;
  nearestSurvivorDist: number | null;
  nearestSurvivorDir: -1 | 0 | 1;
  crisis: BunkerCrisis | null;
  interaction: TownInteraction | null;
}
