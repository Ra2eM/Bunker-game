export type GameScreen =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'BUNKER'
  | 'BACKPACK'
  | 'SHOP'
  | 'BUILD_BUNKER'
  | 'VICTORY'
  | 'GAME_OVER';

export type SceneMode = 'TOWN' | 'BUNKER_INTERIOR' | 'SHOP_INTERIOR';

export type ShopId = 'GROCER' | 'PHARMACY' | 'HARDWARE';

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
  kind: 'GROUND' | 'CONCRETE' | 'ONE_WAY' | 'ROOF' | 'CRUMBLE' | 'VEHICLE';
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
    | 'BUNKER_DOOR'
    | 'CRANE'
    | 'TREE_DEAD';
  title?: string;
  color?: string;
  windows?: boolean;
}

export interface SupplyNode {
  id: string;
  x: number;
  y: number;
  kind: SupplyKind;
  amount: number;
  collected: boolean;
  bobOffset: number;
}

export interface Hazard {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'RAD_POOL' | 'STEAM_VENT' | 'FERAL_HOUND' | 'ASH_STALKER';
  minX?: number;
  maxX?: number;
  vx?: number;
  hp?: number;
  maxHp?: number;
  stunTimer?: number;
  facing?: 1 | -1;
  cycleOffset?: number;
  active?: boolean;
}

export type SurvivorStatus = 'STRANDED' | 'FOLLOWING' | 'IN_BUNKER';

export interface Survivor {
  id: string;
  name: string;
  role: string;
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
  // Bunker condition (0-100)
  health: number;
  hunger: number; // 100 = full, 0 = starving
  thirst: number; // 100 = hydrated, 0 = dehydrated
  radiation: number; // 0 = clean, 100 = critical
  // Interior walking AI
  homeBunkerId?: string;
  interiorX?: number;
  interiorY?: number;
  interiorTargetX?: number;
  interiorPauseTimer?: number;
  interiorFacing?: 1 | -1;
  interiorSpeech?: string | null;
  interiorSpeechTimer?: number;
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
  radiation: number; // 0 to 100
  stamina: number; // 0 to 100
  invulnTimer: number;
  attackTimer: number;
  attackCooldown: number;
  animTime: number;
  nearBunker: boolean;
}

export interface Upgrades {
  bootsLevel: number; // 0-3 (jump height & double jump)
  maskLevel: number; // 0-3 (radiation resistance)
  packLevel: number; // 0-3 (max escort & carry)
  crowbarLevel: number; // 0-3 (melee damage & reach)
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

export interface TrailPoint {
  x: number;
  y: number;
  jumped: boolean;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpJustPressed: boolean;
  attackJustPressed: boolean;
  interactJustPressed: boolean;
}

export type TownInteraction =
  | {kind: 'ENTER_BUNKER'; bunkerId: string; label: string}
  | {kind: 'BUILD_BUNKER'; bunkerId: string; label: string}
  | {kind: 'ENTER_SHOP'; shopId: ShopId; label: string}
  | {kind: 'EXIT_INTERIOR'; label: string}
  | {kind: 'BUNKER_TERMINAL'; label: string}
  | {kind: 'SHOP_COUNTER'; shopId: ShopId; label: string}
  | {kind: 'TALK_SURVIVOR'; survivorId: string; label: string};

export interface InteriorState {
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
  dayTimeLeft: number; // seconds before fallout storm intensifies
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
  caps: number;
  player: Player;
  platforms: Platform[];
  props: WorldProp[];
  supplies: SupplyNode[];
  hazards: Hazard[];
  survivors: Survivor[];
  bunkerSupplies: Supplies;
  backpack: Supplies;
  upgrades: Upgrades;
  particles: Particle[];
  floatingTexts: FloatingText[];
  trail: TrailPoint[];
  lastMessage: string | null;
  lastMessageTimer: number;
  cameraX: number;
  cameraY: number;
  shakeTimer: number;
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
  radiation: number;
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
  interaction: TownInteraction | null;
}
