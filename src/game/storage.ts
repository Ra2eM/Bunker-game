import {WorldState} from './types';
import {ensureWorldDefaults} from './world';

const STORAGE_KEY_CH1 = 'ashfall_bunker_save_ch1_v3';
const STORAGE_KEY_CH2 = 'ashfall_bunker_save_ch2_v3';

export interface SaveSummary {
  bestDay: number;
  bestRescued: number;
  hasActiveRun: boolean;
  hasCh1Save: boolean;
  hasCh2Save: boolean;
}

export interface ExportedSaveFile {
  app: 'Ashfall Bunker';
  version: 3;
  chapter: number;
  exportedAt: string;
  day: number;
  rescuedCount: number;
  world: WorldState;
}

export function getStorageKey(chapter = 1): string {
  return chapter === 2 ? STORAGE_KEY_CH2 : STORAGE_KEY_CH1;
}

export function saveWorld(world: WorldState): boolean {
  if (!world || world.player.hp <= 0) return false;
  try {
    const ch = world.chapter ?? 1;
    const key = getStorageKey(ch);
    const existing = loadStats(ch);
    const rescued = world.survivors.filter(
      (s) => s.status === 'IN_BUNKER'
    ).length;
    const payload = {
      bestDay: Math.max(existing.bestDay, world.day),
      bestRescued: Math.max(existing.bestRescued, rescued),
      savedAt: new Date().toISOString(),
      world,
    };
    localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedWorld(chapter = 1): WorldState | null {
  try {
    const key = getStorageKey(chapter);
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const w = parsed?.world as WorldState | undefined;
    if (
      !w ||
      !Array.isArray(w.platforms) ||
      typeof w.player?.suitCharge !== 'number'
    ) {
      return null;
    }
    return ensureWorldDefaults(w);
  } catch {
    return null;
  }
}

export function clearActiveSave(chapter = 1) {
  try {
    const key = getStorageKey(chapter);
    const existing = loadStats(chapter);
    localStorage.setItem(
      key,
      JSON.stringify({
        bestDay: existing.bestDay,
        bestRescued: existing.bestRescued,
        world: null,
      })
    );
  } catch {
    // Ignore
  }
}

export function loadStats(chapter = 1): SaveSummary {
  try {
    const rawCh1 = localStorage.getItem(STORAGE_KEY_CH1);
    const rawCh2 = localStorage.getItem(STORAGE_KEY_CH2);
    const parsedCh1 = rawCh1 ? JSON.parse(rawCh1) : null;
    const parsedCh2 = rawCh2 ? JSON.parse(rawCh2) : null;

    const targetParsed = chapter === 2 ? parsedCh2 : parsedCh1;
    return {
      bestDay: targetParsed?.bestDay ?? 0,
      bestRescued: targetParsed?.bestRescued ?? 0,
      hasActiveRun: Boolean(targetParsed?.world),
      hasCh1Save: Boolean(parsedCh1?.world),
      hasCh2Save: Boolean(parsedCh2?.world),
    };
  } catch {
    return {bestDay: 0, bestRescued: 0, hasActiveRun: false, hasCh1Save: false, hasCh2Save: false};
  }
}

export function exportSaveToFile(world: WorldState): string {
  const rescuedCount = world.survivors.filter(
    (s) => s.status === 'IN_BUNKER'
  ).length;
  const payload: ExportedSaveFile = {
    app: 'Ashfall Bunker',
    version: 3,
    chapter: world.chapter ?? 1,
    exportedAt: new Date().toISOString(),
    day: world.day,
    rescuedCount,
    world,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const filename = `ashfall-bunker-day-${world.day}-save.json`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}

export function parseAndValidateSaveFile(
  rawText: string
): {ok: true; world: WorldState} | {ok: false; error: string} {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') {
      return {ok: false, error: 'Invalid save file format.'};
    }

    const candidate = (parsed.world ?? parsed) as Partial<WorldState>;

    if (
      typeof candidate.day !== 'number' ||
      !candidate.player ||
      typeof candidate.player.x !== 'number' ||
      typeof candidate.player.hp !== 'number' ||
      typeof candidate.player.suitCharge !== 'number' ||
      !Array.isArray(candidate.survivors) ||
      !Array.isArray(candidate.platforms) ||
      !Array.isArray(candidate.bunkers) ||
      !Array.isArray(candidate.shops) ||
      !Array.isArray(candidate.containers) ||
      !candidate.bunkerSupplies ||
      !candidate.backpack ||
      !candidate.upgrades ||
      !candidate.interior
    ) {
      return {
        ok: false,
        error:
          'This file is not a valid Ashfall Bunker v3 save (missing required game data).',
      };
    }

    const hydrated: WorldState = {
      ...(candidate as WorldState),
      particles: Array.isArray(candidate.particles) ? candidate.particles : [],
      floatingTexts: Array.isArray(candidate.floatingTexts)
        ? candidate.floatingTexts
        : [],
      projectiles: Array.isArray(candidate.projectiles)
        ? candidate.projectiles
        : [],
      lastMessage: 'Save file loaded successfully.',
      lastMessageTimer: 4,
      causeOfDeath: null,
    };

    return {ok: true, world: ensureWorldDefaults(hydrated)};
  } catch {
    return {
      ok: false,
      error: 'Could not read save file. Please choose a valid .json save.',
    };
  }
}
