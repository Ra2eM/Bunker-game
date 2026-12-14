import {useCallback, useEffect, useRef, useState} from 'react';
import {onAuthStateChanged, User} from 'firebase/auth';
import {
  Check,
  Cloud,
  Compass,
  Download,
  KeyRound,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Save,
  Shirt,
  Smartphone,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {BackpackModal, BackpackUseKind} from './components/BackpackModal';
import {BuildBunkerModal} from './components/BuildBunkerModal';
import {BunkerModal} from './components/BunkerModal';
import {CloudSaveModal} from './components/CloudSaveModal';
import {
  DesertCivModal,
  getDesertBuildingUpgradeCost,
} from './components/DesertCivModal';
import {DeveloperModal} from './components/DeveloperModal';
import {HudOverlay} from './components/HudOverlay';
import {ResetConfirmModal} from './components/ResetConfirmModal';
import {ShopListing, ShopModal} from './components/ShopModal';
import {SmithingModal} from './components/SmithingModal';
import {StoryModal} from './components/StoryModal';
import {
  DesertResourceKey,
  getTentUpgradeCost,
  TentModal,
  TentUpgradeKey,
} from './components/TentModal';
import {TitleScreen} from './components/TitleScreen';
import {TouchControls} from './components/TouchControls';
import {TravelerModal} from './components/TravelerModal';
import {VictoryModal} from './components/VictoryModal';
import {WardrobeModal} from './components/WardrobeModal';
import {auth, signInWithGoogle, signOutAccount} from './firebase';
import {
  ensureUserProfile,
  saveWorldToCloudSlot,
} from './game/cloudSaves';
import {
  buildHudSnapshot,
  cycleWeapon,
  getDesertSatchelCap,
  renderWorld,
  setToast,
  startNextDay,
  startTimedCharging,
  stepWorld,
  togglePowerBankTransfer,
  useFieldMed,
  VIRTUAL_HEIGHT,
} from './game/engine';
import {enterBunkerScene} from './game/interiors';
import {OUTFITS, WEAPONS} from './game/items';
import {sound} from './game/sound';
import {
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
  OutfitId,
  ShopId,
  SupplyKind,
  Upgrades,
  WeaponId,
  WorldState,
} from './game/types';
import {
  addSupply,
  createChapter2World,
  createInitialWorld,
  emptyDesertResources,
  getChapter1Status,
  getDesertCivilizationScore,
  getDesertToolName,
  getDesertTravelerStayChance,
  getPowerBankMax,
  getSuitMaxCharge,
  getUpgradeCost,
  sumDesertResources,
} from './game/world';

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
  const [touchRunActive, setTouchRunActive] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSavesOpen, setCloudSavesOpen] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [deathBackupNotice, setDeathBackupNotice] = useState<string | null>(null);
  const [showDeveloperModal, setShowDeveloperModal] = useState(false);
  const [unlockedChapter2, setUnlockedChapter2] = useState<boolean>(
    () => localStorage.getItem('ashfall_ch2_unlocked') === 'true'
  );
  const [showResetModal, setShowResetModal] = useState(false);
  const [showDesertCivModal, setShowDesertCivModal] = useState(false);
  const [focusDesertBuildingId, setFocusDesertBuildingId] = useState<string | null>(null);
  const [showTentModal, setShowTentModal] = useState(false);
  const [showSmithingModal, setShowSmithingModal] = useState(false);
  const [activeTravelerId, setActiveTravelerId] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const pauseFileInputRef = useRef<HTMLInputElement | null>(null);
  const worldRef = useRef<WorldState>(createInitialWorld());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    jump: false,
    down: false,
    sprint: false,
    jumpJustPressed: false,
    downJustPressed: false,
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

  // Subscribe to Firebase Google Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        void ensureUserProfile(user, loadStats()).catch((err) => {
          console.error('Failed to sync user profile:', err);
        });
      }
    });
    return unsub;
  }, []);

  const syncCloudAutoSave = useCallback(
    async (world: WorldState, silent = true) => {
      if (!firebaseUser) return false;
      setCloudSyncing(true);
      try {
        await ensureUserProfile(firebaseUser, loadStats());
        await saveWorldToCloudSlot(firebaseUser.uid, world, {
          saveId: 'autosave',
          slotName: 'Cloud Auto-Save',
          isAutoSave: true,
        });
        return true;
      } catch (err) {
        if (!silent) {
          console.error('Cloud autosave error:', err);
        }
        return false;
      } finally {
        setCloudSyncing(false);
      }
    },
    [firebaseUser]
  );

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

  const unlockChapter2Flag = useCallback(() => {
    try {
      localStorage.setItem('ashfall_ch2_unlocked', 'true');
    } catch {
      // ignore storage quota
    }
    setUnlockedChapter2(true);
  }, []);

  const performResetRun = useCallback(
    (chapter: 1 | 2) => {
      sound.unlock();
      const fresh =
        chapter === 2 ? createChapter2World() : createInitialWorld();
      if (chapter === 2) {
        unlockChapter2Flag();
      }
      worldRef.current = fresh;
      saveWorld(fresh);
      setSaveSummary(loadStats());
      setShowResetModal(false);
      setShowDeveloperModal(false);
      setShowDesertCivModal(false);
      setShowTentModal(false);
      setShowSmithingModal(false);
      setActiveTravelerId(null);
      setDeathBackupNotice(null);
      setHud(buildHudSnapshot(fresh));
      setScreen('PLAYING');
    },
    [unlockChapter2Flag]
  );

  const requestResetConfirmation = useCallback(() => {
    setShowResetModal(true);
  }, []);

  const handleTitleNewGame = useCallback(() => {
    if (saveSummary.hasActiveRun || unlockedChapter2) {
      setShowResetModal(true);
    } else {
      performResetRun(1);
    }
  }, [saveSummary.hasActiveRun, unlockedChapter2, performResetRun]);

  const triggerChapter1Victory = useCallback(() => {
    unlockChapter2Flag();
    saveWorld(worldRef.current);
    setSaveSummary(loadStats());
    setHud(buildHudSnapshot(worldRef.current));
    setScreen('VICTORY');
  }, [unlockChapter2Flag]);

  const handleEnterChapter2 = useCallback(() => {
    sound.unlock();
    unlockChapter2Flag();
    const existingCh2 = loadSavedWorld(2);
    const ch2 = existingCh2 ?? createChapter2World(worldRef.current);
    worldRef.current = ch2;
    saveWorld(ch2);
    setSaveSummary(loadStats());
    setShowDesertCivModal(false);
    setShowTentModal(false);
    setShowSmithingModal(false);
    setActiveTravelerId(null);
    setHud(buildHudSnapshot(ch2));
    setScreen('PLAYING');
  }, [unlockChapter2Flag]);

  const handleSwitchChapter = useCallback(
    (chapter: 1 | 2) => {
      sound.unlock();
      const existing = loadSavedWorld(chapter);
      const nextWorld =
        existing ??
        (chapter === 2
          ? createChapter2World(worldRef.current)
          : createInitialWorld());
      if (chapter === 2) {
        unlockChapter2Flag();
      }
      worldRef.current = nextWorld;
      saveWorld(nextWorld);
      setSaveSummary(loadStats());
      setShowDeveloperModal(false);
      setShowDesertCivModal(false);
      setShowTentModal(false);
      setShowSmithingModal(false);
      setActiveTravelerId(null);
      setHud(buildHudSnapshot(nextWorld));
      setScreen('PLAYING');
    },
    [unlockChapter2Flag]
  );

  const continueGame = useCallback(() => {
    sound.unlock();
    const loadedCh2 = loadSavedWorld(2);
    const loadedCh1 = loadSavedWorld(1);
    const loaded = loadedCh2 ?? loadedCh1;
    if (loaded) {
      if (loaded.chapter === 2) {
        unlockChapter2Flag();
      }
      worldRef.current = loaded;
      setHud(buildHudSnapshot(loaded));
      setScreen('PLAYING');
    } else {
      performResetRun(unlockedChapter2 ? 2 : 1);
    }
  }, [performResetRun, unlockChapter2Flag, unlockedChapter2]);

  const restartAtLastSave = useCallback(() => {
    sound.unlock();
    const currentCh = worldRef.current.chapter ?? 1;
    const loaded = loadSavedWorld(currentCh) ?? loadSavedWorld(1);
    if (loaded) {
      loaded.player.hp = Math.max(35, loaded.player.hp);
      loaded.player.invulnTimer = 2.0;
      loaded.activeCharging = null;
      loaded.causeOfDeath = null;
      if (loaded.chapter === 2) {
        unlockChapter2Flag();
      }
      worldRef.current = loaded;
      saveWorld(loaded);
      setToast(loaded, 'Resumed from your last saved checkpoint.', 3.2);
      setDeathBackupNotice(null);
      setHud(buildHudSnapshot(loaded));
      setScreen('PLAYING');
    } else if (firebaseUser) {
      setDeathBackupNotice(
        'No local save checkpoint found—open Cloud Saves to restore a cloud slot.'
      );
      setCloudSavesOpen(true);
    } else {
      setDeathBackupNotice(
        'No local save found yet. Sign in to Google Cloud Saves or start a fresh run.'
      );
    }
  }, [firebaseUser, unlockChapter2Flag]);

  const openBackpack = useCallback(() => {
    sound.unlock();
    setModalVersion((v) => v + 1);
    setScreen('BACKPACK');
  }, []);

  const openStoryArchive = useCallback((storyId: string | null = null) => {
    sound.unlock();
    setActiveStoryId(storyId);
    setModalVersion((v) => v + 1);
    setScreen('STORY');
  }, []);

  // Continuous auto-save every 8s while playing + on tab hide/close
  useEffect(() => {
    if (screen === 'TITLE_MENU' || screen === 'GAME_OVER') return;

    const persistNow = () => {
      if (worldRef.current.player.hp <= 0) return;
      saveWorld(worldRef.current);
      setSaveSummary(loadStats());
    };

    const interval = window.setInterval(() => {
      if (screen === 'PLAYING') {
        persistNow();
      }
    }, 8000);

    const cloudInterval = window.setInterval(() => {
      if (screen === 'PLAYING' && firebaseUser) {
        void syncCloudAutoSave(worldRef.current, true);
      }
    }, 45000);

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
      window.clearInterval(cloudInterval);
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [screen, firebaseUser, syncCloudAutoSave]);

  const handleManualSave = useCallback(async () => {
    const ok = saveWorld(worldRef.current);
    setSaveSummary(loadStats());
    if (firebaseUser) {
      const cloudOk = await syncCloudAutoSave(worldRef.current, false);
      setSaveFeedback(
        cloudOk
          ? 'Saved locally & synced to Google Cloud!'
          : ok
          ? 'Saved locally (Cloud sync failed).'
          : 'Could not save.'
      );
    } else {
      setSaveFeedback(ok ? 'Game saved locally!' : 'Could not save to storage.');
    }
    setTimeout(() => setSaveFeedback(null), 3000);
  }, [firebaseUser, syncCloudAutoSave]);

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
        if (result.world.chapter === 2) {
          unlockChapter2Flag();
        }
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
      if (showResetModal) {
        if (e.key === 'Escape') setShowResetModal(false);
        return;
      }
      if (showDeveloperModal) {
        if (e.key === 'Escape') setShowDeveloperModal(false);
        return;
      }
      if (showDesertCivModal) {
        if (e.key === 'Escape') setShowDesertCivModal(false);
        return;
      }
      if (showTentModal) {
        if (e.key === 'Escape') setShowTentModal(false);
        return;
      }
      if (showSmithingModal) {
        if (e.key === 'Escape') setShowSmithingModal(false);
        return;
      }
      if (activeTravelerId) {
        if (e.key === 'Escape') setActiveTravelerId(null);
        return;
      }
      if (cloudSavesOpen) {
        if (e.key === 'Escape') {
          setCloudSavesOpen(false);
        }
        return;
      }
      if (screen !== 'PLAYING') {
        if (
          e.key === 'Escape' &&
          (screen === 'PAUSED' ||
            screen === 'BACKPACK' ||
            screen === 'SHOP' ||
            screen === 'BUILD_BUNKER' ||
            screen === 'WARDROBE' ||
            screen === 'STORY' ||
            screen === 'BUNKER')
        ) {
          setScreen('PLAYING');
        } else if (
          (e.code === 'KeyB' || e.code === 'KeyI') &&
          screen === 'BACKPACK'
        ) {
          setScreen('PLAYING');
        } else if (e.code === 'KeyL' && screen === 'STORY') {
          setScreen('PLAYING');
        }
        return;
      }

      sound.unlock();
      const inp = inputRef.current;
      const code = e.code;

      if (code === 'ArrowLeft' || code === 'KeyA') inp.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') inp.right = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') inp.sprint = true;
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        if (!inp.jump) inp.jumpJustPressed = true;
        inp.jump = true;
        e.preventDefault();
      }
      if (code === 'ArrowDown' || code === 'KeyS') {
        if (!inp.down) inp.downJustPressed = true;
        inp.down = true;
        e.preventDefault();
      }
      if (code === 'KeyF' || code === 'KeyJ' || code === 'Enter') {
        inp.attackJustPressed = true;
      }
      if (code === 'KeyQ') {
        if (worldRef.current.chapter !== 2) {
          cycleWeapon(worldRef.current);
          setHud(buildHudSnapshot(worldRef.current));
        }
      }
      if (code === 'KeyV') {
        if (worldRef.current.chapter !== 2) {
          if (worldRef.current.scene === 'BUNKER_INTERIOR') {
            setModalVersion((v) => v + 1);
            setScreen('WARDROBE');
          } else {
            setToast(worldRef.current, 'Enter a Bunker to change suits at the 5 Suit Stations.', 2.8);
          }
        }
      }
      if (code === 'KeyR') {
        if (worldRef.current.chapter !== 2) {
          togglePowerBankTransfer(worldRef.current);
          setHud(buildHudSnapshot(worldRef.current));
        }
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
      if (code === 'KeyL') {
        if (worldRef.current.chapter !== 2) {
          openStoryArchive(null);
        }
      }
      if (code === 'Escape' || code === 'KeyP') {
        if (worldRef.current.player.hp > 0) {
          saveWorld(worldRef.current);
          setSaveSummary(loadStats());
        }
        setSaveFeedback(null);
        setScreen('PAUSED');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const inp = inputRef.current;
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'KeyA') inp.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') inp.right = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight') {
        inp.sprint = touchRunActive;
      }
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        inp.jump = false;
      }
      if (code === 'ArrowDown' || code === 'KeyS') {
        inp.down = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    screen,
    openBackpack,
    openStoryArchive,
    touchRunActive,
    cloudSavesOpen,
    showResetModal,
    showDeveloperModal,
    showDesertCivModal,
    showTentModal,
    showSmithingModal,
    activeTravelerId,
  ]);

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

        const minPortraitViewW = 440;
        const scale =
          cssW < cssH
            ? Math.min(cssH / VIRTUAL_HEIGHT, cssW / minPortraitViewW)
            : cssH / VIRTUAL_HEIGHT;
        const viewW = cssW / scale;
        const viewH = cssH / scale;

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
            onOpenWardrobeModal: () => {
              saveWorld(worldRef.current);
              setModalVersion((v) => v + 1);
              setScreen('WARDROBE');
            },
            onOpenDesertCiv: (buildingId) => {
              saveWorld(worldRef.current);
              setFocusDesertBuildingId(buildingId ?? null);
              setModalVersion((v) => v + 1);
              setShowDesertCivModal(true);
            },
            onOpenTentStorage: () => {
              saveWorld(worldRef.current);
              setModalVersion((v) => v + 1);
              setShowTentModal(true);
            },
            onSleepTent: () => {
              handleRestDesertDay();
            },
            onOpenSmithing: () => {
              saveWorld(worldRef.current);
              setModalVersion((v) => v + 1);
              setShowSmithingModal(true);
            },
            onOpenTraveler: (travelerId) => {
              saveWorld(worldRef.current);
              setActiveTravelerId(travelerId);
              setModalVersion((v) => v + 1);
            },
            onOpenStoryLog: (storyId) => {
              saveWorld(worldRef.current);
              setActiveStoryId(storyId ?? null);
              setModalVersion((v) => v + 1);
              setScreen('STORY');
            },
            onTriggerSurvivorPerk: (survivorId) => {
              handleTriggerSurvivorPerk(survivorId);
            },
            onRepairCrisis: () => {
              handleRepairCrisis();
            },
            onUseCafeteria: () => {
              handleUseCafeteria();
            },
            onUseMedbay: () => {
              handleUseMedbay();
            },
            onRechargeSuit: () => {
              handleRechargeSuit();
            },
            onSleepBunk: () => {
              handleSleepBunk();
            },
            onGameOver: (reason) => {
              worldRef.current.causeOfDeath = reason;
              setDeathBackupNotice(null);
              setSaveSummary(loadStats());
              setScreen('GAME_OVER');
            },
            onVictory: () => {
              triggerChapter1Victory();
            },
          });

          inputRef.current.jumpJustPressed = false;
          inputRef.current.downJustPressed = false;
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

  const handleUpgrade = (key: keyof Upgrades) =>
    mutateWorld((w) => {
      const lvl = w.upgrades[key] ?? 0;
      if (lvl >= 75) {
        setToast(w, 'This upgrade has reached the maximum level (75)!', 2.5);
        return;
      }
      const {scrap: scrapCost, fuel: fuelCost, core: coreCost} = getUpgradeCost(lvl);
      const totalCores = (w.bunkerSupplies.core ?? 0) + (w.backpack.core ?? 0);
      if (
        w.bunkerSupplies.scrap >= scrapCost &&
        w.bunkerSupplies.fuel >= fuelCost &&
        totalCores >= coreCost
      ) {
        w.bunkerSupplies.scrap -= scrapCost;
        w.bunkerSupplies.fuel -= fuelCost;
        const fromBunker = Math.min(w.bunkerSupplies.core ?? 0, coreCost);
        w.bunkerSupplies.core = (w.bunkerSupplies.core ?? 0) - fromBunker;
        const remCore = coreCost - fromBunker;
        if (remCore > 0) {
          w.backpack.core = Math.max(0, (w.backpack.core ?? 0) - remCore);
        }
        w.upgrades[key] = lvl + 1;
        w.player.suitMaxCharge = getSuitMaxCharge(w.upgrades);
        w.player.powerBankMax = getPowerBankMax(w.upgrades);
        sound.playBunkerDoor();
      } else {
        setToast(
          w,
          `Need ${scrapCost} Scrap, ${fuelCost} Fuel & ${coreCost} Villain Core${coreCost > 1 ? 's' : ''} (dropped by defeated enemies).`,
          3.4
        );
      }
    });

  const advanceDayAndCheckFinale = (exitBunkerModal: boolean) => {
    const w = worldRef.current;
    const p = w.player;
    if ((p.sleepCooldownTimer ?? 0) > 0) {
      const rem = Math.ceil(p.sleepCooldownTimer!);
      setToast(
        w,
        `Not tired yet! Stay awake for ${rem}s before resting again.`,
        2.5
      );
      setModalVersion((v) => v + 1);
      setHud(buildHudSnapshot(w));
      return;
    }
    sound.unlock();
    startNextDay(w);
    if ((w.chapter ?? 1) === 1 && w.day >= 50) {
      const status = getChapter1Status(w);
      if (status.canFinish) {
        triggerChapter1Victory();
        return;
      }
      const missing: string[] = [];
      if (!status.bunkersOk) missing.push(`${status.builtBunkers}/2 Bunkers`);
      if (!status.survivorsOk) missing.push(`${status.survivorsSaved}/12 Survivors`);
      if (!status.suitsOk) missing.push(`${status.suitsUnlocked}/5 Suits`);
      if (!status.upgradesOk) {
        missing.push(`All Upgrades Lv.${status.minUpgradeLevel}/25`);
      }
      setToast(
        w,
        `Day ${w.day} City Repaired! Complete Chapter 1 goals to launch Finale: ${missing.join(', ')}`,
        6.5
      );
    }
    sound.playPickup(true);
    saveWorld(w);
    setModalVersion((v) => v + 1);
    setHud(buildHudSnapshot(w));
    if (exitBunkerModal) {
      setScreen('PLAYING');
    }
  };

  const handleStartNextDay = () => advanceDayAndCheckFinale(true);

  const handleSleepBunk = () => advanceDayAndCheckFinale(false);

  const handleRestDesertDay = () => advanceDayAndCheckFinale(false);

  const deductDesertPool = (
    w: WorldState,
    key: DesertResourceKey,
    amount: number
  ) => {
    if (amount <= 0) return;
    if (!w.tentStorage) w.tentStorage = emptyDesertResources();
    if (!w.desertResources) w.desertResources = emptyDesertResources();
    const fromChest = Math.min(w.tentStorage[key], amount);
    w.tentStorage[key] -= fromChest;
    const rem = amount - fromChest;
    if (rem > 0) {
      w.desertResources[key] = Math.max(0, w.desertResources[key] - rem);
    }
  };

  const getDesertPoolTotal = (w: WorldState, key: DesertResourceKey) =>
    (w.tentStorage?.[key] ?? 0) + (w.desertResources?.[key] ?? 0);

  const handleBuildOrUpgradeDesertBuilding = (buildingId: string) =>
    mutateWorld((w) => {
      const b = (w.desertBuildings ?? []).find((item) => item.id === buildingId);
      if (!b) return;
      if (b.constructing) {
        setToast(
          w,
          `${b.name} is already under construction (${Math.ceil(b.buildTimeRemaining ?? 0)}s left).`,
          2.6
        );
        return;
      }
      if (b.built && b.level >= 10) {
        setToast(w, `${b.name} is already at max level (10)!`, 2.4);
        return;
      }
      const cost = getDesertBuildingUpgradeCost(b);
      if (
        getDesertPoolTotal(w, 'stone') < cost.stone ||
        getDesertPoolTotal(w, 'coal') < cost.coal ||
        getDesertPoolTotal(w, 'iron') < cost.iron ||
        getDesertPoolTotal(w, 'forgedTools') < cost.toolkits
      ) {
        setToast(
          w,
          `Need ${cost.stone} Stone, ${cost.coal} Coal${cost.iron > 0 ? `, ${cost.iron} Iron` : ''}${cost.toolkits > 0 ? `, ${cost.toolkits} Toolkit(s)` : ''}.`,
          3.2
        );
        return;
      }

      deductDesertPool(w, 'stone', cost.stone);
      deductDesertPool(w, 'coal', cost.coal);
      deductDesertPool(w, 'iron', cost.iron);
      deductDesertPool(w, 'forgedTools', cost.toolkits);

      b.constructing = true;
      b.buildTimeTotal = cost.buildSeconds;
      b.buildTimeRemaining = cost.buildSeconds;
      b.buildTargetLevel = b.built ? Math.min(10, b.level + 1) : 1;

      sound.playBunkerDoor();
      setToast(
        w,
        `Construction started on ${b.name}! Takes ${cost.buildSeconds}s (or sleep in Tent to advance).`,
        3.8
      );
    });

  const handleRushDesertBuild = (buildingId: string) =>
    mutateWorld((w) => {
      const b = (w.desertBuildings ?? []).find((item) => item.id === buildingId);
      if (!b || !b.constructing) return;
      if (getDesertPoolTotal(w, 'forgedTools') < 1) {
        setToast(w, 'Need 1 Forged Toolkit to rush construction.', 2.6);
        return;
      }
      deductDesertPool(w, 'forgedTools', 1);
      b.buildTimeRemaining = Math.max(0, (b.buildTimeRemaining ?? 0) - 15);
      if (b.buildTimeRemaining <= 0) {
        b.constructing = false;
        b.buildTimeRemaining = 0;
        b.built = true;
        b.level = b.buildTargetLevel ?? Math.max(1, b.level + 1);
        sound.playPickup(true);
        setToast(
          w,
          `${b.name} Lv.${b.level} completed! Civilization ${getDesertCivilizationScore(w)}%`,
          3.6
        );
      } else {
        sound.playPickup(false);
        setToast(
          w,
          `Sped up ${b.name}! ${Math.ceil(b.buildTimeRemaining)}s remaining.`,
          2.8
        );
      }
    });

  const handleTransferTentResource = (
    key: DesertResourceKey,
    direction: 'TO_TENT' | 'TO_SATCHEL'
  ) =>
    mutateWorld((w) => {
      if (!w.desertResources) w.desertResources = emptyDesertResources();
      if (!w.tentStorage) w.tentStorage = emptyDesertResources();
      if (direction === 'TO_TENT') {
        if (w.desertResources[key] <= 0) return;
        w.desertResources[key] -= 1;
        w.tentStorage[key] += 1;
        sound.playPickup(false);
      } else {
        if (w.tentStorage[key] <= 0) return;
        const cap = getDesertSatchelCap(w.upgrades);
        if (sumDesertResources(w.desertResources) >= cap) {
          setToast(w, `Satchel is full (${cap}/${cap})!`, 2.4);
          return;
        }
        w.tentStorage[key] -= 1;
        w.desertResources[key] += 1;
        sound.playPickup(false);
      }
    });

  const handleStoreAllDesert = () =>
    mutateWorld((w) => {
      if (!w.desertResources) w.desertResources = emptyDesertResources();
      if (!w.tentStorage) w.tentStorage = emptyDesertResources();
      const keys: DesertResourceKey[] = [
        'stone',
        'coal',
        'iron',
        'forgedTools',
        'food',
        'water',
      ];
      for (const k of keys) {
        w.tentStorage[k] += w.desertResources[k];
        w.desertResources[k] = 0;
      }
      sound.playPickup(true);
      setToast(w, 'Stored all carried desert materials into your Tent Chest!', 3.0);
    });

  const handleDesertUpgrade = (key: TentUpgradeKey) =>
    mutateWorld((w) => {
      const lvl =
        key === 'tentStorageLevel'
          ? w.tentStorageLevel ?? 0
          : w.upgrades[key] ?? 0;
      const maxLvl = key === 'packLevel' || key === 'tentStorageLevel' ? 8 : 6;
      if (lvl >= maxLvl) {
        setToast(w, 'This camp upgrade is already at max level!', 2.4);
        return;
      }
      const cost = getTentUpgradeCost(lvl);
      if (
        getDesertPoolTotal(w, 'stone') < cost.stone ||
        getDesertPoolTotal(w, 'coal') < cost.coal ||
        getDesertPoolTotal(w, 'iron') < cost.iron
      ) {
        setToast(
          w,
          `Need ${cost.stone} Stone, ${cost.coal} Coal${cost.iron > 0 ? ` & ${cost.iron} Iron` : ''}.`,
          3.0
        );
        return;
      }
      deductDesertPool(w, 'stone', cost.stone);
      deductDesertPool(w, 'coal', cost.coal);
      deductDesertPool(w, 'iron', cost.iron);
      if (key === 'tentStorageLevel') {
        w.tentStorageLevel = lvl + 1;
        w.player.maxHp = 100 + w.tentStorageLevel * 10;
        w.player.hp = Math.min(w.player.maxHp, w.player.hp + 10);
      } else {
        w.upgrades[key] = lvl + 1;
      }
      sound.playBunkerDoor();
      setToast(w, `Camp upgrade raised to Lv.${lvl + 1}!`, 2.8);
    });

  const handleTentEatDrink = (kind: 'FOOD' | 'WATER') =>
    mutateWorld((w) => {
      const p = w.player;
      const poolKey: DesertResourceKey = kind === 'FOOD' ? 'food' : 'water';
      if (getDesertPoolTotal(w, poolKey) <= 0) {
        setToast(w, `No ${kind === 'FOOD' ? 'Desert Rations' : 'Clean Water'} left!`, 2.5);
        return;
      }
      deductDesertPool(w, poolKey, 1);
      if (kind === 'FOOD') {
        p.hunger = Math.min(100, p.hunger + 38);
        p.hp = Math.min(p.maxHp, p.hp + 15);
        setToast(w, `Ate Desert Rations! Hunger ${Math.round(p.hunger)}%`, 2.4);
      } else {
        p.stamina = Math.min(100, p.stamina + 40);
        p.hp = Math.min(p.maxHp, p.hp + 18);
        setToast(w, `Drank Clean Water! HP ${Math.ceil(p.hp)}/${p.maxHp}`, 2.4);
      }
      sound.playPickup(false);
    });

  const handleForgeToolTier = (nextTier: number) =>
    mutateWorld((w) => {
      const curTier = w.desertToolTier ?? 1;
      if (curTier !== nextTier - 1) return;
      const costMap: Record<number, {stone: number; coal: number; iron: number}> = {
        2: {stone: 4, coal: 2, iron: 0},
        3: {stone: 4, coal: 4, iron: 4},
        4: {stone: 6, coal: 6, iron: 8},
      };
      const cost = costMap[nextTier];
      if (!cost) return;
      if (
        getDesertPoolTotal(w, 'stone') < cost.stone ||
        getDesertPoolTotal(w, 'coal') < cost.coal ||
        getDesertPoolTotal(w, 'iron') < cost.iron
      ) {
        setToast(
          w,
          `Need ${cost.stone} Stone, ${cost.coal} Coal${cost.iron > 0 ? `, ${cost.iron} Iron` : ''} to forge Tier ${nextTier}.`,
          3.0
        );
        return;
      }
      deductDesertPool(w, 'stone', cost.stone);
      deductDesertPool(w, 'coal', cost.coal);
      deductDesertPool(w, 'iron', cost.iron);
      w.desertToolTier = nextTier;
      w.desertSmithedCount = (w.desertSmithedCount ?? 0) + 1;
      sound.playBunkerDoor();
      setToast(
        w,
        `Forged ${getDesertToolName(nextTier)} (Tier ${nextTier})!`,
        3.6
      );
    });

  const handleCraftToolkit = () =>
    mutateWorld((w) => {
      if (
        getDesertPoolTotal(w, 'stone') < 2 ||
        getDesertPoolTotal(w, 'coal') < 2 ||
        getDesertPoolTotal(w, 'iron') < 2
      ) {
        setToast(w, 'Need 2 Stone, 2 Coal & 2 Iron to craft a Toolkit.', 2.8);
        return;
      }
      deductDesertPool(w, 'stone', 2);
      deductDesertPool(w, 'coal', 2);
      deductDesertPool(w, 'iron', 2);
      if (!w.desertResources) w.desertResources = emptyDesertResources();
      if (!w.tentStorage) w.tentStorage = emptyDesertResources();
      const cap = getDesertSatchelCap(w.upgrades);
      if (sumDesertResources(w.desertResources) < cap) {
        w.desertResources.forgedTools += 1;
      } else {
        w.tentStorage.forgedTools += 1;
      }
      w.desertSmithedCount = (w.desertSmithedCount ?? 0) + 1;
      sound.playPickup(true);
      setToast(w, 'Forged +1 Construction Toolkit!', 2.8);
    });

  const handleCookDesertRations = () =>
    mutateWorld((w) => {
      if (
        getDesertPoolTotal(w, 'coal') < 1 ||
        getDesertPoolTotal(w, 'stone') < 1
      ) {
        setToast(w, 'Need 1 Coal & 1 Stone to cook Hearth Rations.', 2.6);
        return;
      }
      deductDesertPool(w, 'coal', 1);
      deductDesertPool(w, 'stone', 1);
      if (!w.tentStorage) w.tentStorage = emptyDesertResources();
      w.tentStorage.food += 2;
      w.tentStorage.water += 2;
      sound.playPickup(false);
      setToast(w, 'Prepared +2 Desert Rations & +2 Clean Water in Tent Pantry!', 3.0);
    });

  const handleInviteTraveler = (travelerId: string) =>
    mutateWorld((w) => {
      const tr = (w.desertTravelers ?? []).find((t) => t.id === travelerId);
      if (!tr || tr.talkedToday || tr.status === 'RESIDENT') return;
      const chance = getDesertTravelerStayChance(w, tr);
      tr.talkedToday = true;
      if (Math.random() < chance) {
        tr.status = 'RESIDENT';
        const residents = (w.desertTravelers ?? []).filter(
          (item) => item.status === 'RESIDENT'
        ).length;
        w.desertPopulation = residents;
        sound.playSurvivorFound();
        setToast(
          w,
          `${tr.name} (${tr.role}) agreed to stay and settle in your town!`,
          4.2
        );
      } else {
        tr.status = 'LEAVING';
        setToast(
          w,
          `${tr.name} declined for now—build more town structures to raise Civilization (${getDesertCivilizationScore(w)}%)!`,
          4.2
        );
      }
    });

  // Room & NPC actions inside Bunker
  const handleRechargeSuit = () => {
    setScreen('WARDROBE');
  };

  const handleUseCafeteria = () =>
    mutateWorld((w) => {
      const p = w.player;
      let ate = false;
      let drank = false;
      if (w.bunkerSupplies.food > 0 && (p.hunger < 100 || p.hp < p.maxHp)) {
        w.bunkerSupplies.food -= 1;
        p.hunger = Math.min(100, p.hunger + 45);
        p.hp = Math.min(p.maxHp, p.hp + 15);
        ate = true;
      }
      if (w.bunkerSupplies.water > 0 && p.radiation > 0) {
        w.bunkerSupplies.water -= 1;
        p.radiation = Math.max(0, p.radiation - 15);
        drank = true;
      }
      if (ate || drank) {
        sound.playPickup(false);
        setToast(
          w,
          `Cafeteria meal served! Hunger ${Math.round(p.hunger)}% · HP ${Math.ceil(p.hp)}.`,
          2.8
        );
      } else if (w.bunkerSupplies.food <= 0) {
        setToast(w, 'Cafeteria food stocks empty! Scavenge or buy food.', 2.8);
      } else {
        setToast(w, 'You are already full and healthy.', 2.2);
      }
    });

  const handleUseMedbay = () =>
    mutateWorld((w) => {
      const p = w.player;
      const freeDoc = w.survivors.some(
        (s) => s.status === 'IN_BUNKER' && (s.id === 'surv_1' || s.id === 'surv_4')
      );
      if (p.hp >= p.maxHp && p.radiation <= 0) {
        setToast(w, 'Medical Bay scan clear—no treatment needed.', 2.4);
        return;
      }
      if (freeDoc) {
        p.hp = Math.min(p.maxHp, p.hp + 45);
        p.radiation = Math.max(0, p.radiation - 45);
        sound.playPickup(true);
        setToast(w, 'Bunker medical staff treated your wounds & radiation free of charge!', 3.2);
        return;
      }
      let used = false;
      if (p.hp < p.maxHp && w.bunkerSupplies.medkit > 0) {
        w.bunkerSupplies.medkit -= 1;
        p.hp = Math.min(p.maxHp, p.hp + 55);
        used = true;
      }
      if (p.radiation > 0 && w.bunkerSupplies.radAway > 0) {
        w.bunkerSupplies.radAway -= 1;
        p.radiation = Math.max(0, p.radiation - 55);
        used = true;
      }
      if (used) {
        sound.playPickup(true);
        setToast(w, 'Medical Bay treatment complete.', 2.5);
      } else {
        setToast(w, 'Need Medkit or Rad-Away in bunker storage (or rescue Nurse Elena / Dr. Lin).', 3.4);
      }
    });

  const handleRepairCrisis = () =>
    mutateWorld((w) => {
      const c = w.crisis;
      if (!c) return;
      const discount = w.survivors.some(
        (s) => s.status === 'IN_BUNKER' && (s.id === 'surv_5' || s.id === 'surv_10')
      )
        ? 1
        : 0;
      const needScrap = Math.max(1, c.scrapCost - discount);
      const needFuel = c.fuelCost;

      if (
        w.bunkerSupplies.scrap + w.backpack.scrap < needScrap ||
        w.bunkerSupplies.fuel + w.backpack.fuel < needFuel
      ) {
        setToast(
          w,
          `Need ${needScrap} Scrap & ${needFuel} Fuel to repair ${c.title}!`,
          3.4
        );
        return;
      }

      const deduct = (key: 'scrap' | 'fuel', amount: number) => {
        const fromB = Math.min(w.bunkerSupplies[key], amount);
        w.bunkerSupplies[key] -= fromB;
        w.backpack[key] = Math.max(0, w.backpack[key] - (amount - fromB));
      };

      deduct('scrap', needScrap);
      deduct('fuel', needFuel);
      w.crisis = null;
      sound.playBunkerDoor();
      setToast(w, `${c.title} repaired! All bunker systems back online.`, 3.8);
    });

  const handleTriggerSurvivorPerk = (survivorId: string) =>
    mutateWorld((w) => {
      const s = w.survivors.find((x) => x.id === survivorId);
      if (!s || s.status !== 'IN_BUNKER') return;
      if (s.helpedToday) {
        setToast(w, `${s.name}: "Already helped you today—stay safe out there!"`, 2.6);
        return;
      }

      s.helpedToday = true;
      const p = w.player;
      let msg = '';

      switch (s.id) {
        case 'surv_1': // Elena - Field Nurse
        case 'surv_4': // Dr. Lin - Surgeon
          p.hp = Math.min(p.maxHp, p.hp + 35);
          p.radiation = Math.max(0, p.radiation - 30);
          msg = `${s.name} healed +35 HP & cleared -30% Radiation!`;
          break;
        case 'surv_2': // Mateo - Scout
          p.ammo += 2;
          w.caps += 6;
          msg = `${s.name} handed you +2 Ammo & +6 Caps!`;
          break;
        case 'surv_3': // Nora - Grocer
          w.bunkerSupplies.food += 1;
          p.hunger = Math.min(100, p.hunger + 30);
          msg = `${s.name} served warm rations (+30 Hunger & +1 Food)!`;
          break;
        case 'surv_5': // Old Hank - Mechanic
          w.bunkerSupplies.scrap += 2;
          msg = `${s.name} salvaged +2 Scrap for bunker repairs!`;
          break;
        case 'surv_6': // Priya - Botanist
          w.bunkerSupplies.water += 2;
          p.radiation = Math.max(0, p.radiation - 15);
          msg = `${s.name} purified +2 Water & gave herbal detox!`;
          break;
        case 'surv_7': // Marcus - Paramedic
          w.bunkerSupplies.medkit += 1;
          w.bunkerSupplies.radAway += 1;
          msg = `${s.name} stocked +1 Medkit & +1 Rad-Away!`;
          break;
        case 'surv_8': { // Sofia - Radio Tech
          const missing = w.survivors.filter((m) => m.status === 'STRANDED');
          const unsearched = w.containers.filter(
            (c) => !c.searched && (c.rarity === 'RARE' || c.rarity === 'EPIC')
          );
          if (missing.length > 0) {
            const target = missing[0];
            msg = `Sofia's scanner: ${target.name} signal detected at ${target.district}!`;
          } else if (unsearched.length > 0) {
            msg = `Sofia's scanner: ${unsearched.length} Rare/Epic containers remain in town!`;
          } else {
            w.caps += 10;
            msg = `Sofia intercepted a stash code (+10 Caps)!`;
          }
          break;
        }
        case 'surv_9': // Capt. Reyes
          p.ammo += 4;
          msg = `${s.name} gave you +4 Ammo for your guns!`;
          break;
        case 'surv_10': { // Maya - Rail Engineer
          const suitMax = getSuitMaxCharge(w.upgrades);
          p.suitCharge = Math.min(suitMax, p.suitCharge + 45);
          w.bunkerSupplies.fuel += 2;
          msg = `${s.name} boosted Suit Charge +45 & added +2 Fuel!`;
          break;
        }
        case 'surv_11': // Lena - Detox Chemist
          w.bunkerSupplies.radAway += 2;
          w.backpack.radPills = (w.backpack.radPills ?? 0) + 1;
          msg = `${s.name} mixed +2 Rad-Away & +1 Iodine Rad-Pills!`;
          break;
        case 'surv_12': // Gabe - Dam Warden
          w.bunkerSupplies.core = (w.bunkerSupplies.core ?? 0) + 1;
          w.bunkerSupplies.scrap += 2;
          msg = `${s.name} shared +1 Villain Core & +2 Scrap!`;
          break;
        default:
          w.caps += 5;
          msg = `${s.name} gave you +5 Caps.`;
      }

      s.interiorSpeech = 'Glad to help!';
      s.interiorSpeechTimer = 2.8;
      sound.playPickup(true);
      setToast(w, msg, 4.5);
    });

  // Equip Weapons & Outfits
  const handleEquipWeapon = (weaponId: WeaponId) =>
    mutateWorld((w) => {
      if (!w.player.ownedWeapons.includes(weaponId)) return;
      w.player.equippedWeapon = weaponId;
      sound.playPickup(false);
      setToast(w, `Equipped ${WEAPONS[weaponId].name}`, 2.4);
    });

  const handleEquipOutfit = (outfitId: OutfitId) =>
    mutateWorld((w) => {
      if (w.scene !== 'BUNKER_INTERIOR') {
        setToast(
          w,
          'Enter a Bunker to change your Radiation Suit at the 5 Suit Charging Stations!',
          3.2
        );
        return;
      }
      if (!w.player.ownedOutfits.includes(outfitId)) return;
      const p = w.player;
      if (!p.suitCharges) {
        p.suitCharges = {
          SCAVENGER_COAT: 100,
          HAZMAT_SUIT: p.suitCharge,
          RIOT_ARMOR: 100,
          RUNNER_PARKA: 100,
          EXO_SUIT: 100,
        };
      }
      p.suitCharges[p.equippedOutfit] = p.suitCharge;
      p.equippedOutfit = outfitId;
      const suitMax = getSuitMaxCharge(w.upgrades);
      p.suitMaxCharge = suitMax;
      p.suitCharge = p.suitCharges[outfitId] ?? suitMax;

      const outfit = OUTFITS[outfitId];
      p.maxHp = 100 + outfit.maxHpBonus;
      p.hp = Math.min(p.hp, p.maxHp);
      sound.playPickup(true);
      setToast(w, `Equipped ${outfit.name} (Charge: ${Math.round(p.suitCharge)}%)`, 2.8);
    });

  const handleChargeOutfit = (outfitId: OutfitId) =>
    mutateWorld((w) => {
      const p = w.player;
      if (!p.suitCharges) p.suitCharges = {SCAVENGER_COAT: 100, HAZMAT_SUIT: 100, RIOT_ARMOR: 100, RUNNER_PARKA: 100, EXO_SUIT: 100};
      const suitMax = getSuitMaxCharge(w.upgrades);
      if ((p.suitCharges[outfitId] ?? suitMax) >= suitMax) {
        setToast(w, `${OUTFITS[outfitId].name} is already fully charged.`, 2.2);
        return;
      }
      if (p.equippedOutfit !== outfitId) {
        p.suitCharges[p.equippedOutfit] = p.suitCharge;
        p.equippedOutfit = outfitId;
        p.suitCharge = p.suitCharges[outfitId] ?? suitMax;
      }
      startTimedCharging(w, {
        target: 'BUNKER_DOCK',
        label: `${OUTFITS[outfitId].name} Charging Station`,
        progress: p.suitCharge / suitMax,
        ratePerSec: 3.2,
      });
      setToast(w, `Charging ${OUTFITS[outfitId].name} slowly at station...`, 2.6);
    });

  const handleChargePowerBank = () =>
    mutateWorld((w) => {
      const p = w.player;
      const bankMax = getPowerBankMax(w.upgrades);
      if ((p.powerBankCharge ?? 0) >= bankMax) {
        setToast(w, 'Power Bank is already fully charged.', 2.2);
        return;
      }
      startTimedCharging(w, {
        target: 'BUNKER_DOCK',
        label: 'Power Bank Station',
        progress: (p.powerBankCharge ?? 0) / bankMax,
        ratePerSec: 3.2,
      });
      setToast(w, 'Charging Power Bank slowly at station...', 2.6);
    });

  const handleTogglePowerBankStorage = () =>
    mutateWorld((w) => {
      const p = w.player;
      p.powerBankInBunker = !p.powerBankInBunker;
      sound.playPickup(false);
      setToast(
        w,
        p.powerBankInBunker
          ? 'Power Bank stored safely in Bunker storage.'
          : 'Power Bank taken from Bunker into field gear.',
        2.8
      );
    });

  const handleStoreAllBackpack = () =>
    mutateWorld((w) => {
      const bp = w.backpack;
      const bs = w.bunkerSupplies;
      bs.food += bp.food;
      bs.water += bp.water;
      bs.medkit += bp.medkit;
      bs.radAway += bp.radAway;
      bs.fuel += bp.fuel;
      bs.scrap += bp.scrap;
      bs.core = (bs.core ?? 0) + (bp.core ?? 0);
      bs.armorPlate = (bs.armorPlate ?? 0) + (bp.armorPlate ?? 0);
      bs.radPills = (bs.radPills ?? 0) + (bp.radPills ?? 0);
      bs.filterMask = (bs.filterMask ?? 0) + (bp.filterMask ?? 0);

      bp.food = 0;
      bp.water = 0;
      bp.medkit = 0;
      bp.radAway = 0;
      bp.fuel = 0;
      bp.scrap = 0;
      bp.core = 0;
      bp.armorPlate = 0;
      bp.radPills = 0;
      bp.filterMask = 0;

      sound.playPickup(true);
      setToast(w, 'All backpack items transferred to bunker storage!', 3.0);
    });

  // Backpack item actions
  const handleUseBackpackItem = (kind: BackpackUseKind) =>
    mutateWorld((w) => {
      const p = w.player;
      if (w.chapter === 2) {
        const res = w.desertResources ?? emptyDesertResources();
        w.desertResources = res;
        if (kind === 'FOOD' && res.food > 0 && (p.hunger < 100 || p.hp < p.maxHp)) {
          res.food -= 1;
          p.hunger = Math.min(100, p.hunger + 38);
          p.hp = Math.min(p.maxHp, p.hp + 15);
          sound.playPickup(false);
        } else if (
          kind === 'WATER' &&
          res.water > 0 &&
          (p.hp < p.maxHp || p.stamina < 100)
        ) {
          res.water -= 1;
          p.hp = Math.min(p.maxHp, p.hp + 18);
          p.stamina = Math.min(100, p.stamina + 35);
          sound.playPickup(false);
        }
        return;
      }
      const suitMax = getSuitMaxCharge(w.upgrades);
      if (
        kind === 'FOOD' &&
        w.backpack.food > 0 &&
        (p.hunger < 100 || p.hp < p.maxHp)
      ) {
        w.backpack.food -= 1;
        p.hunger = Math.min(100, p.hunger + 35);
        p.hp = Math.min(p.maxHp, p.hp + 15);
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
      } else if (
        kind === 'FUEL_CHARGE' &&
        w.backpack.fuel > 0 &&
        p.suitCharge < suitMax
      ) {
        w.backpack.fuel -= 1;
        p.suitCharge = Math.min(suitMax, p.suitCharge + 40);
        sound.playPickup(true);
        setToast(w, 'Fuel Cell used! Suit Battery +40.', 2.5);
      } else if (
        kind === 'ARMOR_PLATE' &&
        (w.backpack.armorPlate ?? 0) > 0 &&
        (p.armorShield ?? 0) < 100
      ) {
        w.backpack.armorPlate = (w.backpack.armorPlate ?? 0) - 1;
        p.armorShield = Math.min(100, (p.armorShield ?? 0) + 45);
        sound.playPickup(true);
        setToast(
          w,
          `Equipped Ceramic Armor Plate! (${Math.round(p.armorShield)} Shield)`,
          2.8
        );
      } else if (kind === 'RAD_PILLS' && (w.backpack.radPills ?? 0) > 0) {
        w.backpack.radPills = (w.backpack.radPills ?? 0) - 1;
        p.radPillsTimer = (p.radPillsTimer ?? 0) + 65;
        sound.playPickup(true);
        setToast(w, 'Rad-Blocker Pills active! -65% radiation gain for 65s.', 3.0);
      } else if (kind === 'FILTER_MASK' && (w.backpack.filterMask ?? 0) > 0) {
        w.backpack.filterMask = (w.backpack.filterMask ?? 0) - 1;
        p.filterMaskTimer = (p.filterMaskTimer ?? 0) + 45;
        sound.playPickup(true);
        setToast(w, 'HEPA Filter Cartridge sealed! Fallout blocked for 45s.', 3.0);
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
        case 'ARMOR_PLATE':
          if ((w.backpack.armorPlate ?? 0) > 0) {
            w.backpack.armorPlate = (w.backpack.armorPlate ?? 0) - 1;
          }
          break;
        case 'RAD_PILLS':
          if ((w.backpack.radPills ?? 0) > 0) {
            w.backpack.radPills = (w.backpack.radPills ?? 0) - 1;
          }
          break;
        case 'FILTER_MASK':
          if ((w.backpack.filterMask ?? 0) > 0) {
            w.backpack.filterMask = (w.backpack.filterMask ?? 0) - 1;
          }
          break;
        case 'CORE':
          if ((w.backpack.core ?? 0) > 0) {
            w.backpack.core = (w.backpack.core ?? 0) - 1;
          }
          break;
      }
    });

  // Shop buy & sell
  const handleBuyShopListing = (listing: ShopListing) =>
    mutateWorld((w) => {
      if (w.caps < listing.buyPrice) return;
      const suitMax = getSuitMaxCharge(w.upgrades);
      if (listing.kind === 'SUPPLY') {
        w.caps -= listing.buyPrice;
        addSupply(w.backpack, listing.supplyKind, listing.amount);
        sound.playPickup(
          listing.supplyKind === 'MEDKIT' ||
            listing.supplyKind === 'RAD_AWAY' ||
            listing.supplyKind === 'ARMOR_PLATE'
        );
      } else if (listing.kind === 'AMMO') {
        w.caps -= listing.buyPrice;
        w.player.ammo += listing.amount;
        sound.playPickup(false);
      } else if (listing.kind === 'SUIT_CELL') {
        w.caps -= listing.buyPrice;
        w.player.suitCharge = Math.min(
          suitMax,
          w.player.suitCharge + listing.chargeAmount
        );
        sound.playPickup(true);
      } else if (listing.kind === 'WEAPON') {
        if (w.player.ownedWeapons.includes(listing.weaponId)) return;
        w.caps -= listing.buyPrice;
        w.player.ownedWeapons.push(listing.weaponId);
        w.player.equippedWeapon = listing.weaponId;
        if (WEAPONS[listing.weaponId].kind === 'RANGED') {
          w.player.ammo += 6;
        }
        sound.playPickup(true);
        setToast(w, `Bought & equipped ${WEAPONS[listing.weaponId].name}!`, 3);
      } else if (listing.kind === 'OUTFIT') {
        if (w.player.ownedOutfits.includes(listing.outfitId)) return;
        w.caps -= listing.buyPrice;
        w.player.ownedOutfits.push(listing.outfitId);
        if (w.scene === 'BUNKER_INTERIOR') {
          w.player.equippedOutfit = listing.outfitId;
          w.player.maxHp = 100 + OUTFITS[listing.outfitId].maxHpBonus;
          w.player.suitCharge = suitMax;
          setToast(w, `Bought & equipped ${OUTFITS[listing.outfitId].name}!`, 3);
        } else {
          setToast(
            w,
            `Bought ${OUTFITS[listing.outfitId].name}! Head inside a Bunker to put it on.`,
            3.4
          );
        }
        sound.playPickup(true);
      }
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
      } else if (kind === 'ARMOR_PLATE' && (w.backpack.armorPlate ?? 0) > 0) {
        w.backpack.armorPlate = (w.backpack.armorPlate ?? 0) - 1;
        sold = true;
      } else if (kind === 'RAD_PILLS' && (w.backpack.radPills ?? 0) > 0) {
        w.backpack.radPills = (w.backpack.radPills ?? 0) - 1;
        sold = true;
      } else if (kind === 'FILTER_MASK' && (w.backpack.filterMask ?? 0) > 0) {
        w.backpack.filterMask = (w.backpack.filterMask ?? 0) - 1;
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

  const handleTravelToBunker = (bunkerId: string) =>
    mutateWorld((w) => {
      const target = w.bunkers.find((b) => b.id === bunkerId && b.built);
      if (!target) return;
      enterBunkerScene(w, target.id);
      setToast(w, `Fast-traveled via tunnel express to ${target.name}!`, 3.2);
      setScreen('PLAYING');
    });

  const canFieldMed =
    hud.chapter === 2
      ? ((hud.hp < hud.maxHp || hud.stamina < 80) &&
          hud.desertResources.water > 0) ||
        (hud.hunger < 75 && hud.desertResources.food > 0)
      : (hud.hp < hud.maxHp &&
          (hud.backpack.medkit > 0 || hud.backpack.food > 0)) ||
        (hud.hunger < 65 && hud.backpack.food > 0) ||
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
          user={firebaseUser}
          isFullscreen={isFullscreen}
          unlockedChapter2={unlockedChapter2}
          onToggleFullscreen={toggleFullscreen}
          onOpenCloudSaves={() => setCloudSavesOpen(true)}
          onNewGame={handleTitleNewGame}
          onContinue={continueGame}
          onSwitchChapter={handleSwitchChapter}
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
                showTouchControls={showTouchControls}
                onToggleMute={() => {
                  const next = !muted;
                  setMuted(next);
                  sound.setMuted(next);
                }}
                onToggleFullscreen={toggleFullscreen}
                onOpenBackpack={openBackpack}
                onOpenStory={() => openStoryArchive(null)}
                onOpenDesertCiv={() => {
                  setFocusDesertBuildingId(null);
                  setModalVersion((v) => v + 1);
                  setShowDesertCivModal(true);
                }}
                onCycleWeapon={() => {
                  sound.unlock();
                  cycleWeapon(worldRef.current);
                  setHud(buildHudSnapshot(worldRef.current));
                }}
                onTogglePowerBank={() => {
                  sound.unlock();
                  togglePowerBankTransfer(worldRef.current);
                  setHud(buildHudSnapshot(worldRef.current));
                }}
                onTriggerInteraction={() => {
                  sound.unlock();
                  inputRef.current.interactJustPressed = true;
                }}
                onPause={() => {
                  if (worldRef.current.player.hp > 0) {
                    saveWorld(worldRef.current);
                    setSaveSummary(loadStats());
                  }
                  setSaveFeedback(null);
                  setScreen('PAUSED');
                }}
              />

              {showTouchControls && (
                <TouchControls
                  chapter={hud.chapter}
                  interactionLabel={hud.interaction?.label ?? null}
                  canFieldMed={canFieldMed && hud.scene === 'TOWN'}
                  canPowerBank={
                    hud.chapter !== 2 &&
                    ((hud.powerBankCharge > 0 && hud.suitCharge < hud.suitMaxCharge) ||
                      hud.activeCharging?.target === 'POWER_BANK_TRANSFER')
                  }
                  showAttack={hud.scene === 'TOWN'}
                  equippedWeapon={hud.equippedWeapon}
                  ownedWeaponCount={hud.ownedWeapons.length}
                  ammo={hud.ammo}
                  isRunning={touchRunActive}
                  isExhausted={hud.isExhausted}
                  onSprintToggle={() => {
                    sound.unlock();
                    const next = !touchRunActive;
                    setTouchRunActive(next);
                    inputRef.current.sprint = next;
                  }}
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
                  onCycleWeapon={() => {
                    sound.unlock();
                    cycleWeapon(worldRef.current);
                    setHud(buildHudSnapshot(worldRef.current));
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
                  onPowerBank={() => {
                    sound.unlock();
                    togglePowerBankTransfer(worldRef.current);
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
              onTogglePowerBank={() => {
                sound.unlock();
                togglePowerBankTransfer(worldRef.current);
                setModalVersion((v) => v + 1);
                setHud(buildHudSnapshot(worldRef.current));
              }}
              onDropItem={handleDropBackpackItem}
              onEquipWeapon={handleEquipWeapon}
              onEquipOutfit={handleEquipOutfit}
              onClose={() => setScreen('PLAYING')}
            />
          )}

          {screen === 'WARDROBE' && (
            <WardrobeModal
              key={modalVersion}
              world={worldRef.current}
              onEquipOutfit={handleEquipOutfit}
              onChargeOutfit={handleChargeOutfit}
              onChargePowerBank={handleChargePowerBank}
              onTogglePowerBankStorage={handleTogglePowerBankStorage}
              onStoreAllBackpack={handleStoreAllBackpack}
              onClose={() => setScreen('PLAYING')}
            />
          )}

          {screen === 'STORY' && (
            <StoryModal
              key={modalVersion}
              logs={worldRef.current.storyLogs ?? []}
              initialStoryId={activeStoryId}
              onClose={() => setScreen('PLAYING')}
            />
          )}

          {screen === 'SHOP' && (
            <ShopModal
              key={modalVersion}
              world={worldRef.current}
              shopId={activeShopModalId}
              onBuyListing={handleBuyShopListing}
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
              onTriggerPerk={handleTriggerSurvivorPerk}
              onRepairCrisis={handleRepairCrisis}
              onRechargeSuit={handleRechargeSuit}
              onUseCafeteria={handleUseCafeteria}
              onUseMedbay={handleUseMedbay}
              onOpenWardrobe={() => {
                setModalVersion((v) => v + 1);
                setScreen('WARDROBE');
              }}
              onOpenStory={() => openStoryArchive(null)}
              onUpgrade={handleUpgrade}
              onTravelToBunker={handleTravelToBunker}
              onStoreAllBackpack={handleStoreAllBackpack}
              onStartNextDay={handleStartNextDay}
              onFinishChapter1={triggerChapter1Victory}
              onExitBunker={() => setScreen('PLAYING')}
            />
          )}

          {screen === 'PAUSED' && (
            <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 safe-hud-padding">
              <div className="w-full max-w-2xl max-h-[94dvh] bg-[#181B1E] border border-white/15 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
                {/* Pause Header */}
                <div className="px-3.5 sm:px-5 py-2.5 short:py-2 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-3 shrink-0">
                  <div className="min-w-0">
                    <p className="text-[11px] sm:text-xs font-mono-tabular text-amber-400 truncate">
                      Day {hud.day} · {hud.activeLocationTitle} · Auto-Save Active
                    </p>
                    <h2 className="font-display text-xl sm:text-3xl short:text-xl font-bold text-[#F3EFE6] leading-none">
                      Pause Menu
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScreen('PLAYING')}
                    className="min-h-[38px] short:min-h-[34px] px-3.5 sm:px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs transition whitespace-nowrap shrink-0"
                  >
                    Resume Game
                  </button>
                </div>

                {/* Scrollable Body (landscape friendly 2-column grid) */}
                <div className="flex-1 custom-scroll p-3 sm:p-5 short:p-3 grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 short:gap-2.5">
                  {/* Left: Status & Controls */}
                  <div className="space-y-3">
                    {hud.chapter === 2 ? (
                      <>
                        <div className="bg-[#111315] border border-white/10 rounded-xl p-3 space-y-2">
                          <p className="text-xs font-semibold text-amber-400">
                            Desert Settlement Status
                          </p>
                          <div className="grid grid-cols-2 gap-1.5 text-xs font-mono-tabular text-[#D6CFC2]">
                            <span>Health: {hud.hp}/{hud.maxHp}</span>
                            <span>Phase: {hud.dayPhaseLabel}</span>
                            <span>Hunger: {hud.hunger}%</span>
                            <span>Stamina: {hud.stamina}%</span>
                            <span>Tool: {hud.desertToolName}</span>
                            <span>Civilization: {hud.civilizationScore}%</span>
                            <span>Residents: {hud.desertPopulation}</span>
                            <span>Town Buildings: {hud.desertBuiltCount}/{hud.desertTotalCount}</span>
                            <span>Stone / Coal: {hud.desertResources.stone + hud.tentStorage.stone} / {hud.desertResources.coal + hud.tentStorage.coal}</span>
                            <span>Iron / Tools: {hud.desertResources.iron + hud.tentStorage.iron} / {hud.desertResources.forgedTools + hud.tentStorage.forgedTools}</span>
                          </div>
                        </div>

                        <div className="bg-[#111315] border border-white/10 rounded-xl p-3 space-y-1.5">
                          <p className="text-xs font-semibold text-sky-300">
                            Chapter 2 Controls & Tips
                          </p>
                          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-[#9CA3AF]">
                            <span>Move: A / D or Arrows</span>
                            <span>Run: Shift (drains stamina)</span>
                            <span>Jump: Space / W</span>
                            <span>Dig Pit (Shovel): F / J / E</span>
                            <span>Enter Tent / Forge: E</span>
                            <span>Talk to Traveler: E</span>
                            <span>Eat/Drink Quick: H</span>
                            <span>Open Satchel: B / I</span>
                          </div>
                          <p className="text-[11px] text-[#9CA3AF] pt-1 border-t border-white/10">
                            Walk left or right of your Tent to dig Stone, Coal, and Iron. Forge tools at the Anvil, build your town, invite wandering travelers, and sleep inside your Tent at night.
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="bg-[#111315] border border-white/10 rounded-xl p-3 space-y-2">
                          <p className="text-xs font-semibold text-amber-400">
                            Expedition Status
                          </p>
                          <div className="grid grid-cols-2 gap-1.5 text-xs font-mono-tabular text-[#D6CFC2]">
                            <span>Health: {hud.hp}/{hud.maxHp}</span>
                            <span>Armor: {hud.armorShield}</span>
                            <span>Hunger: {hud.hunger}%</span>
                            <span>Stamina: {hud.stamina}%</span>
                            <span>Radiation: {hud.radiation}%</span>
                            <span>Suit: {hud.wearingSuit ? `${hud.suitCharge}/${hud.suitMaxCharge}` : 'OFF'}</span>
                            <span>Bank: {hud.powerBankCharge}/{hud.powerBankMax}</span>
                            <span>Cores: {(worldRef.current.bunkerSupplies.core ?? 0) + (worldRef.current.backpack.core ?? 0)}</span>
                            <span>Travel: {hud.travelMeters >= 1000 ? `${(hud.travelMeters / 1000).toFixed(1)}km` : `${hud.travelMeters}m`}</span>
                            <span>Saved: {hud.rescuedCount}/{hud.totalSurvivors}</span>
                          </div>
                        </div>

                        <div className="bg-[#111315] border border-white/10 rounded-xl p-3 space-y-1.5">
                          <p className="text-xs font-semibold text-sky-300">
                            Controls & Tips
                          </p>
                          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-[#9CA3AF]">
                            <span>Move: A / D or Arrows</span>
                            <span>Run: Shift (drains stamina)</span>
                            <span>Jump / Exit Ride: Space / W</span>
                            <span>Drop Through Grate: S / ↓</span>
                            <span>Attack / Fire: F / J</span>
                            <span>Subway / Interact / Ride: E</span>
                            <span>Suit On/Off (Bunker): V</span>
                            <span>Power Bank Transfer: R</span>
                            <span>Story Archive: L</span>
                            <span>Swap Weapon / Bag: Q / B</span>
                          </div>
                          <p className="text-[11px] text-[#9CA3AF] pt-1 border-t border-white/10">
                            Use Subway Ladders (E) or press S/↓ on grates to descend underground, harvest Villain Cores from defeated enemies for upgrades, and travel across built Bunkers.
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Right: Pause Actions */}
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setShowDeveloperModal(true)}
                      className="min-h-[42px] w-full rounded-xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 font-semibold text-xs flex items-center justify-center gap-2 transition"
                    >
                      <KeyRound className="w-4 h-4 text-amber-400" />
                      🛠️ Developer Menu (Secured)
                    </button>

                    <button
                      type="button"
                      onClick={() => setCloudSavesOpen(true)}
                      className="min-h-[42px] w-full rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-semibold text-xs flex items-center justify-center gap-2 transition"
                    >
                      <Cloud className="w-4 h-4 text-sky-300" />
                      <span className="truncate">
                        {firebaseUser
                          ? `Google Cloud Saves (${firebaseUser.displayName || firebaseUser.email})`
                          : 'Sign in with Google · Cloud Saves'}
                      </span>
                    </button>

                    {hud.chapter !== 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (worldRef.current.scene === 'BUNKER_INTERIOR') {
                            setModalVersion((v) => v + 1);
                            setScreen('WARDROBE');
                          } else {
                            setToast(worldRef.current, 'Enter a Bunker to change suits at the 5 Suit Charging Stations.', 3.0);
                          }
                        }}
                        className={`min-h-[40px] w-full rounded-xl border font-semibold text-xs flex items-center justify-center gap-2 transition ${
                          hud.scene === 'BUNKER_INTERIOR'
                            ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/35 text-amber-200'
                            : 'bg-white/5 border-white/10 text-[#9CA3AF]'
                        }`}
                      >
                        <Shirt className="w-4 h-4" />
                        5 Suit Charging Stations (Garage)
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleManualSave()}
                      disabled={cloudSyncing}
                      className="min-h-[40px] w-full rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 disabled:opacity-60 border border-emerald-500/35 text-emerald-300 font-semibold text-xs flex items-center justify-center gap-2 transition"
                    >
                      {saveFeedback?.startsWith('Saved') ? (
                        <>
                          <Check className="w-4 h-4" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          {firebaseUser ? 'Save Local + Cloud' : 'Save Progress'}
                        </>
                      )}
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleExportSave}
                        className="min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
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
                        className="min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        <Upload className="w-4 h-4" />
                        Import Save
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = !muted;
                          setMuted(next);
                          sound.setMuted(next);
                        }}
                        className="min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        {muted ? 'Audio: Off' : 'Audio: On'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowTouchControls((v) => !v)}
                        className="min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        <Smartphone className="w-4 h-4" />
                        Touch: {showTouchControls ? 'On' : 'Off'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      className="min-h-[40px] w-full rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs flex items-center justify-center gap-2 transition"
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

                    {unlockedChapter2 && (
                      <button
                        type="button"
                        onClick={() =>
                          handleSwitchChapter(
                            (worldRef.current.chapter ?? 1) === 2 ? 1 : 2
                          )
                        }
                        className="min-h-[40px] w-full rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 font-semibold text-xs flex items-center justify-center gap-2 transition"
                      >
                        <Compass className="w-4 h-4 text-amber-400" />
                        {(worldRef.current.chapter ?? 1) === 2
                          ? 'Switch to Chapter 1 (Bunker)'
                          : 'Switch to Chapter 2 (Desert)'}
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={requestResetConfirmation}
                        className="min-h-[40px] rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-red-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restart Run
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          saveWorld(worldRef.current);
                          setSaveSummary(loadStats());
                          setScreen('TITLE_MENU');
                        }}
                        className="min-h-[40px] rounded-xl bg-white/5 hover:bg-white/10 text-[#9CA3AF] font-semibold text-xs transition"
                      >
                        Exit to Title
                      </button>
                    </div>

                    {saveFeedback && (
                      <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-3 py-1.5 text-xs text-emerald-300 font-medium text-center">
                        {saveFeedback}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {screen === 'GAME_OVER' && (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 safe-hud-padding">
              <div className="w-full max-w-md max-h-[94dvh] overflow-y-auto custom-scroll bg-[#181B1E] border border-white/15 rounded-2xl p-4 sm:p-6 short:p-3.5 space-y-3 sm:space-y-4 short:space-y-2.5 shadow-2xl">
                <div>
                  <p className="text-xs font-mono-tabular font-semibold text-red-400">
                    {hud.chapter === 2 ? 'Desert Journey Ended' : 'Expedition Lost'}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl short:text-2xl font-bold text-[#F3EFE6] mt-0.5 leading-none">
                    {hud.chapter === 2 ? 'Overcome by the Dunes' : 'Lost in the Ashfall'}
                  </h2>
                </div>

                <p className="text-xs sm:text-sm text-[#D6CFC2] leading-relaxed">
                  {worldRef.current.causeOfDeath ??
                    (hud.chapter === 2
                      ? 'You collapsed in the desert before reaching your Tent.'
                      : 'You fell before reaching the safety of the bunker.')}
                </p>

                <div className="grid grid-cols-3 gap-2 bg-[#111315] border border-white/10 rounded-xl p-3 text-center font-mono-tabular">
                  <div>
                    <p className="text-[11px] text-[#9CA3AF]">Days</p>
                    <p className="text-lg font-bold text-[#F3EFE6]">{hud.day}</p>
                  </div>
                  {hud.chapter === 2 ? (
                    <>
                      <div>
                        <p className="text-[11px] text-[#9CA3AF]">Civilized</p>
                        <p className="text-lg font-bold text-amber-400">
                          {hud.civilizationScore}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#9CA3AF]">Residents</p>
                        <p className="text-lg font-bold text-emerald-400">
                          {hud.desertPopulation}
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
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
                    </>
                  )}
                </div>

                {deathBackupNotice && (
                  <div className="rounded-xl bg-amber-500/15 border border-amber-400/35 px-3 py-2 text-xs text-amber-200">
                    {deathBackupNotice}
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={restartAtLastSave}
                    className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-sm transition"
                  >
                    Restart at Last Save
                  </button>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setCloudSavesOpen(true)}
                      className="min-h-[40px] px-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-semibold text-xs transition"
                    >
                      Cloud Saves
                    </button>
                    <button
                      type="button"
                      onClick={requestResetConfirmation}
                      className="min-h-[40px] px-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-red-200 font-semibold text-xs transition"
                    >
                      New Run
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSaveSummary(loadStats());
                        setScreen('TITLE_MENU');
                      }}
                      className="min-h-[40px] px-2 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition"
                    >
                      Title
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {screen === 'VICTORY' && (
            <VictoryModal
              world={worldRef.current}
              hud={hud}
              onPlayChapter2={handleEnterChapter2}
              onNewRun={requestResetConfirmation}
              onTitle={() => {
                setSaveSummary(loadStats());
                setScreen('TITLE_MENU');
              }}
            />
          )}
        </>
      )}

      {isPortraitMobile && !dismissPortraitWarn && isTouchDevice && (
        <div className="fixed inset-0 z-50 bg-[#111315]/95 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center gap-3 overflow-y-auto custom-scroll safe-hud-padding">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <RotateCw className="w-6 h-6" />
          </div>
          <div className="max-w-xs space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-[#F3EFE6]">
              Landscape Recommended
            </h2>
            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              Both portrait and 19.5:9 widescreen landscape are supported, with landscape giving the widest view for thumb controls.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissPortraitWarn(true)}
            className="min-h-[42px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-bold text-[#111315] transition"
          >
            Continue in Portrait
          </button>
        </div>
      )}

      {fullscreenHint && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-md bg-[#181B1E]/95 border border-amber-500/40 rounded-xl px-4 py-2.5 text-xs text-[#F3EFE6] text-center shadow-2xl">
          {fullscreenHint}
        </div>
      )}

      {cloudSavesOpen && (
        <CloudSaveModal
          user={firebaseUser}
          authReady={authReady}
          canSaveCurrentRun={screen !== 'TITLE_MENU' && screen !== 'GAME_OVER'}
          currentWorld={worldRef.current}
          onSignIn={async () => {
            await signInWithGoogle();
          }}
          onSignOut={async () => {
            await signOutAccount();
          }}
          onLoadWorldFromCloud={(loadedWorld, slotName) => {
            sound.unlock();
            if (loadedWorld.chapter === 2) {
              unlockChapter2Flag();
            }
            worldRef.current = loadedWorld;
            setToast(worldRef.current, `Loaded cloud save "${slotName}"`, 3.2);
            saveWorld(worldRef.current);
            setSaveSummary(loadStats());
            setHud(buildHudSnapshot(worldRef.current));
            setModalVersion((v) => v + 1);
            setCloudSavesOpen(false);
            setScreen('PLAYING');
          }}
          onSyncStats={() => {
            if (firebaseUser && firebaseUser.emailVerified) {
              void ensureUserProfile(firebaseUser, loadStats());
            }
          }}
          onClose={() => setCloudSavesOpen(false)}
        />
      )}

      {showDesertCivModal && (
        <DesertCivModal
          key={modalVersion}
          world={worldRef.current}
          focusBuildingId={focusDesertBuildingId}
          onBuildOrUpgrade={handleBuildOrUpgradeDesertBuilding}
          onRushConstruction={handleRushDesertBuild}
          onRestDesertDay={handleRestDesertDay}
          onClose={() => setShowDesertCivModal(false)}
        />
      )}

      {showTentModal && (
        <TentModal
          key={modalVersion}
          world={worldRef.current}
          onTransfer={handleTransferTentResource}
          onStoreAll={handleStoreAllDesert}
          onUpgrade={handleDesertUpgrade}
          onEatDrink={handleTentEatDrink}
          onSleep={() => {
            setShowTentModal(false);
            handleRestDesertDay();
          }}
          onClose={() => setShowTentModal(false)}
        />
      )}

      {showSmithingModal && (
        <SmithingModal
          key={modalVersion}
          world={worldRef.current}
          onForgeToolTier={handleForgeToolTier}
          onCraftToolkit={handleCraftToolkit}
          onCookRations={handleCookDesertRations}
          onRushConstruction={handleRushDesertBuild}
          onClose={() => setShowSmithingModal(false)}
        />
      )}

      {activeTravelerId && (() => {
        const traveler = (worldRef.current.desertTravelers ?? []).find(
          (t) => t.id === activeTravelerId
        );
        if (!traveler) return null;
        return (
          <TravelerModal
            key={`${modalVersion}_${traveler.id}`}
            world={worldRef.current}
            traveler={traveler}
            onInviteToStay={handleInviteTraveler}
            onClose={() => setActiveTravelerId(null)}
          />
        );
      })()}

      {showResetModal && (
        <ResetConfirmModal
          unlockedChapter2={unlockedChapter2}
          currentChapter={worldRef.current.chapter ?? 1}
          onConfirm={performResetRun}
          onClose={() => setShowResetModal(false)}
        />
      )}

      {showDeveloperModal && (
        <DeveloperModal
          world={worldRef.current}
          onUpdate={() => {
            setModalVersion((v) => v + 1);
            setHud(buildHudSnapshot(worldRef.current));
            saveWorld(worldRef.current);
          }}
          onClose={() => setShowDeveloperModal(false)}
          onTriggerVictory={() => {
            setShowDeveloperModal(false);
            triggerChapter1Victory();
          }}
          onSwitchChapter={handleSwitchChapter}
        />
      )}
    </div>
  );
}
