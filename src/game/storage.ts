import {WorldState} from './types';
import {ensureWorldDefaults} from './world';

const STORAGE_KEY = 'ashfall_bunker_save_v3';

export interface SaveSummary {
  bestDay: number;
  bestRescued: number;
  hasActiveRun: boolean;
}

export interface ExportedSaveFile {
  app: 'Ashfall Bunker';
  version: 3;
  exportedAt: string;
  day: number;
  rescuedCount: number;
  world: WorldState;
}

export function saveWorld(world: WorldState): boolean {
  if (!world || world.player.hp <= 0) return false;
  try {
    const existing = loadStats();
    const rescued = world.survivors.filter(
      (s) => s.status === 'IN_BUNKER'
    ).length;
    const payload = {
      bestDay: Math.max(existing.bestDay, world.day),
      bestRescued: Math.max(existing.bestRescued, rescued),
      savedAt: new Date().toISOString(),
      world,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedWorld(): WorldState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const w = parsed?.world as WorldState | undefined;
    if (
      !w ||
      !w.bunkers ||
      !w.shops ||
      !w.interior ||
      !Array.isArray(w.containers) ||
      typeof w.player?.suitCharge !== 'number'
    ) {
      return null;
    }
    return ensureWorldDefaults(w);
  } catch {
    return null;
  }
}

export function clearActiveSave() {
  try {
    const existing = loadStats();
    localStorage.setItem(
      STORAGE_KEY,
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

export function loadStats(): SaveSummary {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {bestDay: 0, bestRescued: 0, hasActiveRun: false};
    const parsed = JSON.parse(raw);
    return {
      bestDay: parsed?.bestDay ?? 0,
      bestRescued: parsed?.bestRescued ?? 0,
      hasActiveRun: Boolean(parsed?.world),
    };
  } catch {
    return {bestDay: 0, bestRescued: 0, hasActiveRun: false};
  }
}

export function exportSaveToFile(world: WorldState): string {
  const rescuedCount = world.survivors.filter(
    (s) => s.status === 'IN_BUNKER'
  ).length;
  const payload: ExportedSaveFile = {
    app: 'Ashfall Bunker',
    version: 3,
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
