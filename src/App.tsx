import {useCallback, useEffect, useRef, useState} from 'react';
import {
  Check,
  Download,
  Maximize2,
  Minimize2,
  RotateCw,
  Save,
  Smartphone,
  Upload,
} from 'lucide-react';
import {BackpackModal} from './components/BackpackModal';
import {BuildBunkerModal} from './components/BuildBunkerModal';
import {BunkerModal} from './components/BunkerModal';
import {HudOverlay} from './components/HudOverlay';
import {ShopModal} from './components/ShopModal';
import {TitleScreen} from './components/TitleScreen';
import {TouchControls} from './components/TouchControls';
import {
  buildHudSnapshot,
  renderWorld,
  setToast,
  startNextDay,
  stepWorld,
  useFieldMed,
  VIRTUAL_HEIGHT,
} from './game/engine';
import {enterBunkerScene} from './game/interiors';
import {sound} from './game/sound';
import {
  clearActiveSave,
  exportSaveToFile,
  loadSavedWorld,
  loadStats,
  parseAndValidateSaveFile,
  saveWorld,
} from './game/storage';
import {
  GameScreen,
  HudSnapshot,
  InputState,
  ShopId,
  SupplyKind,
  WorldState,
} from './game/types';
import {addSupply, createInitialWorld} from './game/world';

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [saveSummary, setSaveSummary] = useState(() => loadStats());
  const [muted, setMuted] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissPortraitWarn, setDismissPortraitWarn] = useState(false);
  const [modalVersion, setModalVersion] = useState(0);
  const [activeShopModalId, setActiveShopModalId] = useState<ShopId>('GROCER');
  const [activeBuildBunkerId, setActiveBuildBunkerId] =
    useState<string>('bunker_05');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenHint, setFullscreenHint] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const pauseFileInputRef = useRef<HTMLInputElement | null>(null);
  const worldRef = useRef<WorldState>(createInitialWorld());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    jump: false,
    jumpJustPressed: false,
    attackJustPressed: false,
    interactJustPressed: false,
  });

  const [hud, setHud] = useState<HudSnapshot>(() =>
    buildHudSnapshot(worldRef.current)
  );

  // Detect touch support, portrait orientation, and fullscreen changes
  useEffect(() => {
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsTouchDevice(hasTouch);
    setShowTouchControls(hasTouch);

    const checkOrientation = () => {
      const portrait =
        window.innerHeight > window.innerWidth && window.innerWidth < 768;
      setIsPortraitMobile(portrait);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);

    const onFullscreenChange = () => {
      const doc = document as Document & {webkitFullscreenElement?: Element};
      setIsFullscreen(
        Boolean(document.fullscreenElement || doc.webkitFullscreenElement)
      );
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);

    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener(
        'webkitfullscreenchange',
        onFullscreenChange
      );
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const el = (rootRef.current ?? document.documentElement) as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    try {
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
        return;
      }

      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      } else {
        throw new Error('Fullscreen API unavailable');
      }
    } catch {
      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
      setFullscreenHint(
        isIOS
          ? 'On iPhone Safari, tap Share → Add to Home Screen (or use the preview New Tab button) for edge-to-edge fullscreen.'
          : 'Fullscreen is blocked inside this preview frame. Click "Open in new tab" in the preview bar or use F11.'
      );
      setTimeout(() => setFullscreenHint(null), 5500);
    }
  }, []);

  const startNewGame = useCallback(() => {
    sound.unlock();
    const fresh = createInitialWorld();
    worldRef.current = fresh;
    saveWorld(fresh);
    setHud(buildHudSnapshot(fresh));
    setScreen('PLAYING');
  }, []);

  const continueGame = useCallback(() => {
    sound.unlock();
    const loaded = loadSavedWorld();
    if (loaded) {
      worldRef.current = loaded;
      setHud(buildHudSnapshot(loaded));
      setScreen('PLAYING');
    } else {
      startNewGame();
    }
  }, [startNewGame]);

  const openBackpack = useCallback(() => {
    sound.unlock();
    setModalVersion((v) => v + 1);
    setScreen('BACKPACK');
  }, []);

  // Continuous auto-save every 8s while playing + on tab hide/close
  useEffect(() => {
    if (screen === 'TITLE_MENU' || screen === 'GAME_OVER') return;

    const persistNow = () => {
      saveWorld(worldRef.current);
      setSaveSummary(loadStats());
    };

    const interval = window.setInterval(() => {
      if (screen === 'PLAYING') {
        persistNow();
      }
    }, 8000);

    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        persistNow();
      }
    };
    const onPageHide = () => persistNow();

    document.addEventListener('visibilitychange', onVisChange);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [screen]);

  const handleManualSave = useCallback(() => {
    const ok = saveWorld(worldRef.current);
    setSaveSummary(loadStats());
    setSaveFeedback(ok ? 'Game saved!' : 'Could not save to storage.');
    setTimeout(() => setSaveFeedback(null), 2600);
  }, []);

  const handleExportSave = useCallback(() => {
    saveWorld(worldRef.current);
    const filename = exportSaveToFile(worldRef.current);
    setSaveFeedback(`Exported ${filename}`);
    setTimeout(() => setSaveFeedback(null), 3200);
  }, []);

  const handleImportSaveFile = useCallback(
    async (file: File): Promise<{ok: boolean; error?: string}> => {
      try {
        const text = await file.text();
        const result = parseAndValidateSaveFile(text);
        if (!result.ok) {
          setSaveFeedback(result.error);
          setTimeout(() => setSaveFeedback(null), 4000);
          return {ok: false, error: result.error};
        }
        sound.unlock();
        worldRef.current = result.world;
        saveWorld(result.world);
        setSaveSummary(loadStats());
        setHud(buildHudSnapshot(result.world));
        setModalVersion((v) => v + 1);
        setScreen('PLAYING');
        setSaveFeedback(null);
        return {ok: true};
      } catch {
        const error = 'Failed to read save file.';
        setSaveFeedback(error);
        setTimeout(() => setSaveFeedback(null), 4000);
        return {ok: false, error};
      }
    },
    []
  );

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'PLAYING') {
        if (
          e.key === 'Escape' &&
          (screen === 'PAUSED' ||
            screen === 'BACKPACK' ||
            screen === 'SHOP' ||
            screen === 'BUILD_BUNKER' ||
            screen === 'BUNKER')
        ) {
          setScreen('PLAYING');
        } else if (
          (e.code === 'KeyB' || e.code === 'KeyI') &&
          screen === 'BACKPACK'
        ) {
          setScreen('PLAYING');
        }
        return;
      }

      sound.unlock();
      const inp = inputRef.current;
      const code = e.code;

      if (code === 'ArrowLeft' || code === 'KeyA') inp.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') inp.right = true;
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        if (!inp.jump) inp.jumpJustPressed = true;
        inp.jump = true;
        e.preventDefault();
      }
      if (
        code === 'KeyF' ||
        code === 'KeyJ' ||
        code === 'ShiftLeft' ||
        code === 'ShiftRight'
      ) {
        inp.attackJustPressed = true;
      }
      if (code === 'KeyE') {
        inp.interactJustPressed = true;
      }
      if (code === 'KeyH') {
        useFieldMed(worldRef.current);
        setHud(buildHudSnapshot(worldRef.current));
      }
      if (code === 'KeyB' || code === 'KeyI') {
        openBackpack();
      }
      if (code === 'Escape' || code === 'KeyP') {
        setScreen('PAUSED');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const inp = inputRef.current;
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'KeyA') inp.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') inp.right = false;
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        inp.jump = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [screen, openBackpack]);

  // Main 60fps Game Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = Math.max(320, rect.width);
        const cssH = Math.max(200, rect.height);
        const targetW = Math.round(cssW * dpr);
        const targetH = Math.round(cssH * dpr);

        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const scale = cssH / VIRTUAL_HEIGHT;
        const viewW = cssW / scale;
        const viewH = VIRTUAL_HEIGHT;

        if (screen === 'PLAYING') {
          stepWorld(worldRef.current, inputRef.current, dt, viewW, {
            onOpenBunkerModal: () => {
              saveWorld(worldRef.current);
              setModalVersion((v) => v + 1);
              setScreen('BUNKER');
            },
            onOpenShopModal: (shopId) => {
              saveWorld(worldRef.current);
              setActiveShopModalId(shopId);
              setModalVersion((v) => v + 1);
              setScreen('SHOP');
            },
            onOpenBuildBunkerModal: (bunkerId) => {
              saveWorld(worldRef.current);
              setActiveBuildBunkerId(bunkerId);
              setModalVersion((v) => v + 1);
              setScreen('BUILD_BUNKER');
            },
            onGameOver: (reason) => {
              worldRef.current.causeOfDeath = reason;
              clearActiveSave();
              setSaveSummary(loadStats());
              setScreen('GAME_OVER');
            },
            onVictory: () => {
              saveWorld(worldRef.current);
              setSaveSummary(loadStats());
              setScreen('VICTORY');
            },
          });

          inputRef.current.jumpJustPressed = false;
          inputRef.current.attackJustPressed = false;
          inputRef.current.interactJustPressed = false;

          hudTick += dt;
          if (hudTick >= 0.08) {
            hudTick = 0;
            setHud(buildHudSnapshot(worldRef.current));
          }
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr * scale, dpr * scale);
          renderWorld(ctx, worldRef.current, viewW, viewH);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    if (screen !== 'TITLE_MENU') {
      rafId = requestAnimationFrame(frame);
    }

    return () => cancelAnimationFrame(rafId);
  }, [screen]);

  const mutateWorld = (fn: (w: WorldState) => void) => {
    fn(worldRef.current);
    saveWorld(worldRef.current);
    setModalVersion((v) => v + 1);
    setHud(buildHudSnapshot(worldRef.current));
  };

  // Bunker care & upgrades
  const handleFeed = (id: string) =>
    mutateWorld((w) => {
      const s = w.survivors.find((x) => x.id === id);
      if (s && w.bunkerSupplies.food > 0 && s.hunger < 100) {
        w.bunkerSupplies.food -= 1;
        s.hunger = Math.min(100, s.hunger + 35);
        sound.playPickup(false);
      }
    });

  const handleHydrate = (id: string) =>
    mutateWorld((w) => {
      const s = w.survivors.find((x) => x.id === id);
      if (s && w.bunkerSupplies.water > 0 && s.thirst < 100) {
        w.bunkerSupplies.water -= 1;
        s.thirst = Math.min(100, s.thirst + 35);
        sound.playPickup(false);
      }
    });

  const handleHeal = (id: string) =>
    mutateWorld((w) => {
      const s = w.survivors.find((x) => x.id === id);
      if (s && w.bunkerSupplies.medkit > 0 && s.health < 100) {
        w.bunkerSupplies.medkit -= 1;
        s.health = Math.min(100, s.health + 40);
        sound.playPickup(true);
      }
    });

  const handleDetox = (id: string) =>
    mutateWorld((w) => {
      const s = w.survivors.find((x) => x.id === id);
      if (s && w.bunkerSupplies.radAway > 0 && s.radiation > 0) {
        w.bunkerSupplies.radAway -= 1;
        s.radiation = Math.max(0, s.radiation - 45);
        sound.playPickup(true);
      }
    });

  const handleAutoCare = () =>
    mutateWorld((w) => {
      const inBunker = w.survivors.filter((s) => s.status === 'IN_BUNKER');
      for (const s of inBunker) {
        while (s.hunger < 75 && w.bunkerSupplies.food > 0) {
          w.bunkerSupplies.food -= 1;
          s.hunger = Math.min(100, s.hunger + 35);
        }
        while (s.thirst < 75 && w.bunkerSupplies.water > 0) {
          w.bunkerSupplies.water -= 1;
          s.thirst = Math.min(100, s.thirst + 35);
        }
        while (s.radiation > 25 && w.bunkerSupplies.radAway > 0) {
          w.bunkerSupplies.radAway -= 1;
          s.radiation = Math.max(0, s.radiation - 45);
        }
        while (s.health < 80 && w.bunkerSupplies.medkit > 0) {
          w.bunkerSupplies.medkit -= 1;
          s.health = Math.min(100, s.health + 40);
        }
      }
      sound.playPickup(true);
    });

  const handleUpgrade = (
    key: 'bootsLevel' | 'maskLevel' | 'packLevel' | 'crowbarLevel'
  ) =>
    mutateWorld((w) => {
      const lvl = w.upgrades[key];
      if (lvl >= 3) return;
      const scrapCost = 2 + lvl * 2;
      const fuelCost = 1 + lvl;
      if (
        w.bunkerSupplies.scrap >= scrapCost &&
        w.bunkerSupplies.fuel >= fuelCost
      ) {
        w.bunkerSupplies.scrap -= scrapCost;
        w.bunkerSupplies.fuel -= fuelCost;
        w.upgrades[key] = lvl + 1;
        sound.playBunkerDoor();
      }
    });

  const handleStartNextDay = () => {
    sound.unlock();
    worldRef.current.scene = 'TOWN';
    startNextDay(worldRef.current);
    saveWorld(worldRef.current);
    setHud(buildHudSnapshot(worldRef.current));
    setScreen('PLAYING');
  };

  // Backpack item actions
  const handleUseBackpackItem = (
    kind: 'FOOD' | 'WATER' | 'MEDKIT' | 'RAD_AWAY'
  ) =>
    mutateWorld((w) => {
      const p = w.player;
      if (kind === 'FOOD' && w.backpack.food > 0 && p.hp < p.maxHp) {
        w.backpack.food -= 1;
        p.hp = Math.min(p.maxHp, p.hp + 20);
        sound.playPickup(false);
      } else if (
        kind === 'WATER' &&
        w.backpack.water > 0 &&
        (p.hp < p.maxHp || p.radiation > 0)
      ) {
        w.backpack.water -= 1;
        p.hp = Math.min(p.maxHp, p.hp + 15);
        p.radiation = Math.max(0, p.radiation - 10);
        sound.playPickup(false);
      } else if (kind === 'MEDKIT' && w.backpack.medkit > 0 && p.hp < p.maxHp) {
        w.backpack.medkit -= 1;
        p.hp = Math.min(p.maxHp, p.hp + 45);
        sound.playPickup(true);
      } else if (
        kind === 'RAD_AWAY' &&
        w.backpack.radAway > 0 &&
        p.radiation > 0
      ) {
        w.backpack.radAway -= 1;
        p.radiation = Math.max(0, p.radiation - 45);
        sound.playPickup(true);
      }
    });

  const handleDropBackpackItem = (kind: SupplyKind) =>
    mutateWorld((w) => {
      switch (kind) {
        case 'FOOD':
          if (w.backpack.food > 0) w.backpack.food -= 1;
          break;
        case 'WATER':
          if (w.backpack.water > 0) w.backpack.water -= 1;
          break;
        case 'MEDKIT':
          if (w.backpack.medkit > 0) w.backpack.medkit -= 1;
          break;
        case 'RAD_AWAY':
          if (w.backpack.radAway > 0) w.backpack.radAway -= 1;
          break;
        case 'FUEL':
          if (w.backpack.fuel > 0) w.backpack.fuel -= 1;
          break;
        case 'SCRAP':
          if (w.backpack.scrap > 0) w.backpack.scrap -= 1;
          break;
      }
    });

  // Shop buy & sell
  const handleShopBuy = (kind: SupplyKind, price: number, amount: number) =>
    mutateWorld((w) => {
      if (w.caps < price) return;
      w.caps -= price;
      addSupply(w.backpack, kind, amount);
      sound.playPickup(kind === 'MEDKIT' || kind === 'RAD_AWAY');
    });

  const handleShopSell = (kind: SupplyKind, price: number) =>
    mutateWorld((w) => {
      let sold = false;
      if (kind === 'FOOD' && w.backpack.food > 0) {
        w.backpack.food -= 1;
        sold = true;
      } else if (kind === 'WATER' && w.backpack.water > 0) {
        w.backpack.water -= 1;
        sold = true;
      } else if (kind === 'MEDKIT' && w.backpack.medkit > 0) {
        w.backpack.medkit -= 1;
        sold = true;
      } else if (kind === 'RAD_AWAY' && w.backpack.radAway > 0) {
        w.backpack.radAway -= 1;
        sold = true;
      } else if (kind === 'FUEL' && w.backpack.fuel > 0) {
        w.backpack.fuel -= 1;
        sold = true;
      } else if (kind === 'SCRAP' && w.backpack.scrap > 0) {
        w.backpack.scrap -= 1;
        sold = true;
      }
      if (sold) {
        w.caps += price;
        sound.playPickup(false);
      }
    });

  // Construct new expensive bunker
  const handleBuildBunker = (bunkerId: string) =>
    mutateWorld((w) => {
      const site = w.bunkers.find((b) => b.id === bunkerId);
      if (!site || site.built) return;

      const deduct = (
        key: 'scrap' | 'fuel' | 'food' | 'water',
        amount: number
      ) => {
        const fromBunker = Math.min(w.bunkerSupplies[key], amount);
        w.bunkerSupplies[key] -= fromBunker;
        const rem = amount - fromBunker;
        w.backpack[key] = Math.max(0, w.backpack[key] - rem);
      };

      if (
        w.bunkerSupplies.scrap + w.backpack.scrap < site.cost.scrap ||
        w.bunkerSupplies.fuel + w.backpack.fuel < site.cost.fuel ||
        w.bunkerSupplies.food + w.backpack.food < site.cost.food ||
        w.bunkerSupplies.water + w.backpack.water < site.cost.water
      ) {
        return;
      }

      deduct('scrap', site.cost.scrap);
      deduct('fuel', site.cost.fuel);
      deduct('food', site.cost.food);
      deduct('water', site.cost.water);
      site.built = true;
      setToast(w, `${site.name} constructed! Stepping inside...`, 4.5);
      enterBunkerScene(w, site.id);
      setScreen('PLAYING');
    });

  const canFieldMed =
    (hud.hp < hud.maxHp &&
      (hud.backpack.medkit > 0 || hud.backpack.food > 0)) ||
    (hud.radiation >= 15 && hud.backpack.radAway > 0);

  const buildTargetSite = worldRef.current.bunkers.find(
    (b) => b.id === activeBuildBunkerId
  );

  return (
    <div
      ref={rootRef}
      className="relative w-full h-full overflow-hidden bg-[#111315] select-none"
    >
      {screen === 'TITLE_MENU' ? (
        <TitleScreen
          saveSummary={saveSummary}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onNewGame={startNewGame}
          onContinue={continueGame}
          onImportSave={handleImportSaveFile}
        />
      ) : (
        <>
          <canvas
            ref={canvasRef}
            className="block w-full h-full game-surface"
          />

          {screen === 'PLAYING' && (
            <>
              <HudOverlay
                hud={hud}
                muted={muted}
                isFullscreen={isFullscreen}
                onToggleMute={() => {
                  const next = !muted;
                  setMuted(next);
                  sound.setMuted(next);
                }}
                onToggleFullscreen={toggleFullscreen}
                onOpenBackpack={openBackpack}
                onTriggerInteraction={() => {
                  sound.unlock();
                  inputRef.current.interactJustPressed = true;
                }}
                onPause={() => {
                  saveWorld(worldRef.current);
                  setSaveSummary(loadStats());
                  setSaveFeedback(null);
                  setScreen('PAUSED');
                }}
              />

              {showTouchControls && (
                <TouchControls
                  interactionLabel={hud.interaction?.label ?? null}
                  canFieldMed={canFieldMed && hud.scene === 'TOWN'}
                  showAttack={hud.scene === 'TOWN'}
                  onMoveChange={(dir) => {
                    sound.unlock();
                    inputRef.current.left = dir === -1;
                    inputRef.current.right = dir === 1;
                  }}
                  onJumpChange={(pressed) => {
                    sound.unlock();
                    if (pressed && !inputRef.current.jump) {
                      inputRef.current.jumpJustPressed = true;
                    }
                    inputRef.current.jump = pressed;
                  }}
                  onAttack={() => {
                    sound.unlock();
                    inputRef.current.attackJustPressed = true;
                  }}
                  onInteract={() => {
                    sound.unlock();
                    inputRef.current.interactJustPressed = true;
                  }}
                  onFieldMed={() => {
                    sound.unlock();
                    useFieldMed(worldRef.current);
                    setHud(buildHudSnapshot(worldRef.current));
                  }}
                />
              )}
            </>
          )}

          {screen === 'BACKPACK' && (
            <BackpackModal
              key={modalVersion}
              world={worldRef.current}
              onUseItem={handleUseBackpackItem}
              onDropItem={handleDropBackpackItem}
              onClose={() => setScreen('PLAYING')}
            />
          )}

          {screen === 'SHOP' && (
            <ShopModal
              key={modalVersion}
              world={worldRef.current}
              shopId={activeShopModalId}
              onBuy={handleShopBuy}
              onSell={handleShopSell}
              onClose={() => setScreen('PLAYING')}
            />
          )}

          {screen === 'BUILD_BUNKER' && buildTargetSite && (
            <BuildBunkerModal
              key={modalVersion}
              world={worldRef.current}
              bunkerSite={buildTargetSite}
              onBuild={handleBuildBunker}
              onClose={() => setScreen('PLAYING')}
            />
          )}

          {screen === 'BUNKER' && (
            <BunkerModal
              key={modalVersion}
              world={worldRef.current}
              onFeed={handleFeed}
              onHydrate={handleHydrate}
              onHeal={handleHeal}
              onDetox={handleDetox}
              onAutoCare={handleAutoCare}
              onUpgrade={handleUpgrade}
              onStartNextDay={handleStartNextDay}
              onExitBunker={() => setScreen('PLAYING')}
            />
          )}

          {screen === 'PAUSED' && (
            <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 safe-hud-padding">
              <div className="w-full max-w-sm max-h-full custom-scroll bg-[#181B1E] border border-white/15 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-2xl">
                <div>
                  <p className="text-xs font-mono-tabular text-amber-400">
                    Day {hud.day} · {hud.activeLocationTitle} · Auto-Save Active
                  </p>
                  <h2 className="font-display text-3xl font-bold text-[#F3EFE6]">
                    Expedition Paused
                  </h2>
                </div>

                <div className="space-y-1.5 text-xs text-[#9CA3AF]">
                  <p>
                    Rescued:{' '}
                    <span className="text-[#E2DDD5] font-semibold">
                      {hud.rescuedCount}/{hud.totalSurvivors} survivors
                    </span>{' '}
                    · Bunkers: {hud.builtBunkersCount}/{hud.totalBunkersCount}
                  </p>
                  <p>
                    Controls: Move (A/D), Jump (Space), Crowbar (F), Backpack (B), Field Med (H), Interact (E)
                  </p>
                </div>

                {saveFeedback && (
                  <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-3 py-2 text-xs text-emerald-300 font-medium">
                    {saveFeedback}
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setScreen('PLAYING')}
                    className="min-h-[44px] w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-sm transition"
                  >
                    Resume
                  </button>

                  <button
                    type="button"
                    onClick={handleManualSave}
                    className="min-h-[42px] w-full rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/35 text-emerald-300 font-semibold text-sm flex items-center justify-center gap-2 transition"
                  >
                    {saveFeedback === 'Game saved!' ? (
                      <>
                        <Check className="w-4 h-4" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Progress
                      </>
                    )}
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleExportSave}
                      className="min-h-[42px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <Download className="w-4 h-4" />
                      Export Save
                    </button>

                    <input
                      ref={pauseFileInputRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        await handleImportSaveFile(file);
                      }}
                    />

                    <button
                      type="button"
                      onClick={() => pauseFileInputRef.current?.click()}
                      className="min-h-[42px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <Upload className="w-4 h-4" />
                      Import Save
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowTouchControls((v) => !v)}
                    className="min-h-[42px] w-full rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-sm flex items-center justify-center gap-2 transition"
                  >
                    <Smartphone className="w-4 h-4" />
                    Touch Controls: {showTouchControls ? 'On' : 'Off'}
                  </button>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="min-h-[42px] w-full rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-sm flex items-center justify-center gap-2 transition"
                  >
                    {isFullscreen ? (
                      <>
                        <Minimize2 className="w-4 h-4" />
                        Exit Full Screen
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-4 h-4" />
                        Full Screen
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      saveWorld(worldRef.current);
                      setSaveSummary(loadStats());
                      setScreen('TITLE_MENU');
                    }}
                    className="min-h-[42px] w-full rounded-xl bg-white/5 hover:bg-white/10 text-[#9CA3AF] font-semibold text-sm transition"
                  >
                    Save & Exit to Title
                  </button>
                </div>
              </div>
            </div>
          )}

          {(screen === 'GAME_OVER' || screen === 'VICTORY') && (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
              <div className="w-full max-w-md bg-[#181B1E] border border-white/15 rounded-2xl p-6 space-y-4 shadow-2xl">
                <div>
                  <p
                    className={`text-xs font-mono-tabular font-semibold ${
                      screen === 'VICTORY' ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {screen === 'VICTORY'
                      ? 'All Survivors Rescued'
                      : 'Expedition Lost'}
                  </p>
                  <h2 className="font-display text-4xl font-bold text-[#F3EFE6] mt-0.5">
                    {screen === 'VICTORY'
                      ? 'Shelter 04 Thrives'
                      : 'Lost in the Ashfall'}
                  </h2>
                </div>

                <p className="text-sm text-[#D6CFC2] leading-relaxed">
                  {screen === 'VICTORY'
                    ? `You guided all ${hud.totalSurvivors} townsfolk through the nuclear ruins and built ${hud.builtBunkersCount} bunkers in ${hud.day} days.`
                    : worldRef.current.causeOfDeath ??
                      'You fell before reaching the safety of the bunker.'}
                </p>

                <div className="grid grid-cols-3 gap-2 bg-[#111315] border border-white/10 rounded-xl p-3 text-center font-mono-tabular">
                  <div>
                    <p className="text-[11px] text-[#9CA3AF]">Days</p>
                    <p className="text-lg font-bold text-[#F3EFE6]">{hud.day}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#9CA3AF]">Saved</p>
                    <p className="text-lg font-bold text-emerald-400">
                      {hud.rescuedCount}/{hud.totalSurvivors}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#9CA3AF]">Bunkers</p>
                    <p className="text-lg font-bold text-amber-400">
                      {hud.builtBunkersCount}/{hud.totalBunkersCount}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={startNewGame}
                    className="flex-1 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-sm transition"
                  >
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSaveSummary(loadStats());
                      setScreen('TITLE_MENU');
                    }}
                    className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-sm transition"
                  >
                    Title
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {isPortraitMobile && !dismissPortraitWarn && isTouchDevice && (
        <div className="fixed inset-0 z-50 bg-[#111315]/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <RotateCw className="w-7 h-7" />
          </div>
          <div className="max-w-xs space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-[#F3EFE6]">
              Rotate iPhone to Landscape
            </h2>
            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              Ashfall Bunker is built for widescreen landscape play with ergonomic left & right thumb controls.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissPortraitWarn(true)}
            className="min-h-[44px] px-5 rounded-xl bg-white/10 text-xs font-semibold text-[#E2DDD5]"
          >
            Continue Anyway
          </button>
        </div>
      )}

      {fullscreenHint && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-md bg-[#181B1E]/95 border border-amber-500/40 rounded-xl px-4 py-2.5 text-xs text-[#F3EFE6] text-center shadow-2xl">
          {fullscreenHint}
        </div>
      )}
    </div>
  );
}
