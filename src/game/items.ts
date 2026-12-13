import {OutfitId, Rarity, WeaponId} from './types';

export const RARITY_META: Record<
  Rarity,
  {label: string; color: string; bg: string; border: string}
> = {
  COMMON: {
    label: 'Common',
    color: '#CBD5E1',
    bg: 'rgba(148, 163, 184, 0.16)',
    border: '#64748B',
  },
  UNCOMMON: {
    label: 'Uncommon',
    color: '#34D399',
    bg: 'rgba(52, 211, 153, 0.16)',
    border: '#10B981',
  },
  RARE: {
    label: 'Rare',
    color: '#60A5FA',
    bg: 'rgba(96, 165, 250, 0.18)',
    border: '#3B82F6',
  },
  EPIC: {
    label: 'Epic',
    color: '#C084FC',
    bg: 'rgba(192, 132, 252, 0.2)',
    border: '#A855F7',
  },
};

export interface WeaponDef {
  id: WeaponId;
  name: string;
  rarity: Rarity;
  kind: 'MELEE' | 'RANGED';
  damage: number;
  cooldown: number;
  reach: number;
  knockback: number;
  ammoCost: number;
  pellets?: number;
  pierce?: boolean;
  color: string;
  desc: string;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  CROWBAR: {
    id: 'CROWBAR',
    name: 'Iron Crowbar',
    rarity: 'COMMON',
    kind: 'MELEE',
    damage: 1,
    cooldown: 0.36,
    reach: 46,
    knockback: 26,
    ammoCost: 0,
    color: '#CBD5E1',
    desc: 'Reliable prying tool. No ammo needed.',
  },
  BASEBALL_BAT: {
    id: 'BASEBALL_BAT',
    name: 'Spiked Bat',
    rarity: 'UNCOMMON',
    kind: 'MELEE',
    damage: 2,
    cooldown: 0.42,
    reach: 54,
    knockback: 54,
    ammoCost: 0,
    color: '#D97706',
    desc: 'Heavy wooden bat with huge knockback.',
  },
  MACHETE: {
    id: 'MACHETE',
    name: 'Scrap Machete',
    rarity: 'RARE',
    kind: 'MELEE',
    damage: 3,
    cooldown: 0.26,
    reach: 52,
    knockback: 30,
    ammoCost: 0,
    color: '#38BDF8',
    desc: 'Fast, razor-sharp blade for close quarters.',
  },
  PISTOL: {
    id: 'PISTOL',
    name: '9mm Rust Pistol',
    rarity: 'UNCOMMON',
    kind: 'RANGED',
    damage: 2,
    cooldown: 0.34,
    reach: 420,
    knockback: 18,
    ammoCost: 1,
    color: '#FBBF24',
    desc: 'Accurate sidearm. Uses 1 Ammo per shot.',
  },
  SHOTGUN: {
    id: 'SHOTGUN',
    name: 'Pump Shotgun',
    rarity: 'RARE',
    kind: 'RANGED',
    damage: 2,
    cooldown: 0.65,
    reach: 280,
    knockback: 45,
    ammoCost: 2,
    pellets: 3,
    color: '#F87171',
    desc: 'Fires a 3-pellet spread. Uses 2 Ammo.',
  },
  RIFLE: {
    id: 'RIFLE',
    name: 'Scout Rifle',
    rarity: 'EPIC',
    kind: 'RANGED',
    damage: 4,
    cooldown: 0.52,
    reach: 620,
    knockback: 28,
    ammoCost: 1,
    pierce: true,
    color: '#C084FC',
    desc: 'High-velocity piercing shot. Uses 1 Ammo.',
  },
};

export interface OutfitDef {
  id: OutfitId;
  name: string;
  rarity: Rarity;
  radShield: number; // 0 = no rad shield (slowly die outside!), 1 = full rad shield when charged
  usesCharge: boolean;
  chargeDrainPerSec: number;
  maxHpBonus: number;
  speedBonus: number;
  damageReduction: number; // 0 to 0.35
  staminaCostMult: number;
  jacketColor: string;
  visorColor: string;
  desc: string;
}

export const OUTFITS: Record<OutfitId, OutfitDef> = {
  SCAVENGER_COAT: {
    id: 'SCAVENGER_COAT',
    name: 'Street Scavenger Coat',
    rarity: 'COMMON',
    radShield: 0,
    usesCharge: false,
    chargeDrainPerSec: 0,
    maxHpBonus: 0,
    speedBonus: 26,
    damageReduction: 0,
    staminaCostMult: 0.7,
    jacketColor: '#78716C',
    visorColor: '#94A3B8',
    desc: 'Light street wear (Suit OFF). Fast & saves stamina, but fatal in outside radiation!',
  },
  HAZMAT_SUIT: {
    id: 'HAZMAT_SUIT',
    name: 'Hazmat Rad-Suit',
    rarity: 'UNCOMMON',
    radShield: 1.0,
    usesCharge: true,
    chargeDrainPerSec: 1.05,
    maxHpBonus: 0,
    speedBonus: -38,
    damageReduction: 0.1,
    staminaCostMult: 1.38,
    jacketColor: '#EAB308',
    visorColor: '#38BDF8',
    desc: 'Full radiation shield while charged. Heavy suit slows you & drains stamina faster.',
  },
  RIOT_ARMOR: {
    id: 'RIOT_ARMOR',
    name: 'Armored Riot Gear',
    rarity: 'RARE',
    radShield: 0.65,
    usesCharge: true,
    chargeDrainPerSec: 1.25,
    maxHpBonus: 30,
    speedBonus: -48,
    damageReduction: 0.3,
    staminaCostMult: 1.5,
    jacketColor: '#3B82F6',
    visorColor: '#FDE047',
    desc: '+30 Max HP & 30% armor. Heavy plates slow walking & drain extra stamina.',
  },
  RUNNER_PARKA: {
    id: 'RUNNER_PARKA',
    name: 'Runner Rad-Parka',
    rarity: 'RARE',
    radShield: 0.85,
    usesCharge: true,
    chargeDrainPerSec: 0.95,
    maxHpBonus: 10,
    speedBonus: -14,
    damageReduction: 0.15,
    staminaCostMult: 1.15,
    jacketColor: '#10B981',
    visorColor: '#A7F3D0',
    desc: 'Lighter rad-parka (85% shield). Slight weight penalty, good sprint endurance.',
  },
  EXO_SUIT: {
    id: 'EXO_SUIT',
    name: 'MK-II Wasteland Exo',
    rarity: 'EPIC',
    radShield: 1.0,
    usesCharge: true,
    chargeDrainPerSec: 0.65,
    maxHpBonus: 40,
    speedBonus: -20,
    damageReduction: 0.3,
    staminaCostMult: 1.25,
    jacketColor: '#9333EA',
    visorColor: '#F472B6',
    desc: 'Full rad shield, slow charge drain, +40 HP & 30% armor. Heavy frame.',
  },
};
