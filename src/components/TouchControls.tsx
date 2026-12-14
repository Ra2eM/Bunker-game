import {useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Cross,
  Crosshair,
  DoorOpen,
  Hammer,
  PlugZap,
  Shovel,
  Zap,
} from 'lucide-react';
import {WEAPONS} from '../game/items';
import {WeaponId} from '../game/types';

interface TouchControlsProps {
  chapter?: number;
  interactionLabel: string | null;
  canFieldMed: boolean;
  canPowerBank: boolean;
  showAttack: boolean;
  equippedWeapon: WeaponId;
  ownedWeaponCount: number;
  ammo: number;
  isRunning: boolean;
  isExhausted: boolean;
  onSprintToggle: () => void;
  onMoveChange: (dir: -1 | 0 | 1) => void;
  onJumpChange: (pressed: boolean) => void;
  onAttack: () => void;
  onCycleWeapon: () => void;
  onInteract: () => void;
  onFieldMed: () => void;
  onPowerBank: () => void;
}

export function TouchControls({
  chapter = 1,
  interactionLabel,
  canFieldMed,
  canPowerBank,
  showAttack,
  equippedWeapon,
  ownedWeaponCount,
  ammo,
  isRunning,
  isExhausted,
  onSprintToggle,
  onMoveChange,
  onJumpChange,
  onAttack,
  onCycleWeapon,
  onInteract,
  onFieldMed,
  onPowerBank,
}: TouchControlsProps) {
  const isCh2 = chapter === 2;
  const padRef = useRef<HTMLDivElement | null>(null);
  const movePointerId = useRef<number | null>(null);
  const jumpPointerId = useRef<number | null>(null);

  const [activeDir, setActiveDir] = useState<-1 | 0 | 1>(0);
  const [jumpActive, setJumpActive] = useState(false);

  const weapon = WEAPONS[equippedWeapon];

  const updateDirectionFromClientX = (clientX: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rel = (clientX - rect.left) / rect.width;
    const dir: -1 | 0 | 1 = rel < 0.45 ? -1 : rel > 0.55 ? 1 : 0;
    setActiveDir(dir);
    onMoveChange(dir);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 safe-controls-padding flex items-end justify-between select-none game-surface">
      {/* Left thumb zone: Run Toggle + Slide Left/Right rocker */}
      <div className="flex flex-col items-start gap-1.5 short:gap-1">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            if (!isExhausted) onSprintToggle();
          }}
          aria-label="Toggle Run"
          className={`pointer-events-auto min-h-[34px] sm:min-h-[38px] short:min-h-[30px] lg:min-h-[42px] px-2.5 sm:px-3 short:px-2.5 rounded-xl border text-[11px] sm:text-xs font-bold flex items-center gap-1.5 shadow-lg active:scale-95 transition ${
            isExhausted
              ? 'bg-orange-950/80 border-orange-400/50 text-orange-300 opacity-75'
              : isRunning
              ? 'bg-sky-400 border-sky-200 text-[#111315]'
              : 'bg-[#111315]/70 border-white/20 text-[#E2DDD5]'
          }`}
        >
          <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>{isExhausted ? 'Low Stam' : isRunning ? 'Run: ON' : 'Run'}</span>
        </button>

        <div
          ref={padRef}
          onPointerDown={(e) => {
            e.preventDefault();
            movePointerId.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateDirectionFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (movePointerId.current !== e.pointerId) return;
            updateDirectionFromClientX(e.clientX);
          }}
          onPointerUp={(e) => {
            if (movePointerId.current !== e.pointerId) return;
            movePointerId.current = null;
            setActiveDir(0);
            onMoveChange(0);
          }}
          onPointerCancel={(e) => {
            if (movePointerId.current !== e.pointerId) return;
            movePointerId.current = null;
            setActiveDir(0);
            onMoveChange(0);
          }}
          className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 bg-[#111315]/60 backdrop-blur-md border border-white/15 rounded-2xl p-1 sm:p-1.5 shadow-xl"
          aria-label="Movement controls"
        >
          <div
            className={`w-[46px] h-[44px] sm:w-[58px] sm:h-[52px] short:w-[52px] short:h-[44px] lg:w-[64px] lg:h-[58px] rounded-xl flex items-center justify-center transition-colors ${
              activeDir === -1
                ? 'bg-amber-500/85 text-[#111315]'
                : 'bg-white/10 text-[#E2DDD5]'
            }`}
          >
            <ArrowLeft className="w-6 h-6 lg:w-7 lg:h-7" />
          </div>
          <div
            className={`w-[46px] h-[44px] sm:w-[58px] sm:h-[52px] short:w-[52px] short:h-[44px] lg:w-[64px] lg:h-[58px] rounded-xl flex items-center justify-center transition-colors ${
              activeDir === 1
                ? 'bg-amber-500/85 text-[#111315]'
                : 'bg-white/10 text-[#E2DDD5]'
            }`}
          >
            <ArrowRight className="w-6 h-6 lg:w-7 lg:h-7" />
          </div>
        </div>
      </div>

      {/* Right thumb zone: Compact multi-column action buttons */}
      <div className="pointer-events-auto flex items-end gap-1.5 sm:gap-2">
        {((!isCh2 && canPowerBank) || canFieldMed) && (
          <div className="flex flex-col items-center gap-1 sm:gap-1.5">
            {!isCh2 && canPowerBank && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onPowerBank();
                }}
                aria-label="Stream Power Bank into Suit"
                className="w-9 h-9 sm:w-10 sm:h-10 short:w-9 short:h-9 lg:w-11 lg:h-11 rounded-xl bg-sky-600/85 active:bg-sky-500 border border-sky-300/45 text-white flex flex-col items-center justify-center shadow-lg active:scale-95 transition"
              >
                <PlugZap className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
                <span className="text-[8px] lg:text-[9px] font-bold">Bank</span>
              </button>
            )}

            {canFieldMed && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onFieldMed();
                }}
                aria-label={isCh2 ? 'Eat or Drink Rations' : 'Use Food or Medical Supply'}
                className="w-9 h-9 sm:w-10 sm:h-10 short:w-9 short:h-9 lg:w-11 lg:h-11 rounded-xl bg-red-600/85 active:bg-red-500 border border-red-300/40 text-white flex items-center justify-center shadow-lg active:scale-95 transition"
              >
                <Cross className="w-4 h-4 lg:w-5 lg:h-5" />
              </button>
            )}
          </div>
        )}

        {showAttack && (
          <div className="flex flex-col items-center gap-1 sm:gap-1.5">
            {!isCh2 && ownedWeaponCount > 1 && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onCycleWeapon();
                }}
                aria-label="Switch Weapon"
                className="w-10 h-8 sm:w-11 sm:h-9 short:w-10 short:h-8 lg:w-12 lg:h-10 rounded-xl bg-[#111315]/75 border border-white/20 text-[#E2DDD5] flex flex-col items-center justify-center shadow-lg active:scale-95 transition"
              >
                <Crosshair className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-amber-400" />
                <span className="text-[8px] lg:text-[9px] font-semibold">Swap</span>
              </button>
            )}

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onAttack();
              }}
              aria-label={
                isCh2
                  ? 'Dig with Shovel'
                  : weapon.kind === 'RANGED'
                  ? 'Fire weapon'
                  : 'Strike'
              }
              className="w-11 h-11 sm:w-13 sm:h-13 short:w-11 short:h-11 lg:w-14 lg:h-14 rounded-2xl bg-[#111315]/75 active:bg-amber-500/85 active:text-[#111315] backdrop-blur-md border border-white/20 text-[#E2DDD5] flex flex-col items-center justify-center shadow-lg active:scale-95 transition"
            >
              {isCh2 ? (
                <Shovel className="w-4 h-4 lg:w-5 lg:h-5 text-amber-300" />
              ) : weapon.kind === 'RANGED' ? (
                <Crosshair className="w-4 h-4 lg:w-5 lg:h-5" />
              ) : (
                <Hammer className="w-4 h-4 lg:w-5 lg:h-5" />
              )}
              <span className="text-[9px] lg:text-[10px] font-semibold mt-0.5">
                {isCh2 ? 'Dig' : weapon.kind === 'RANGED' ? `Fire (${ammo})` : 'Hit'}
              </span>
            </button>
          </div>
        )}

        <div className="flex flex-col items-end gap-1 sm:gap-1.5">
          {interactionLabel && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onInteract();
              }}
              aria-label={interactionLabel}
              className="min-w-[60px] max-w-[116px] sm:max-w-[136px] px-2 h-9 sm:h-10 short:h-9 lg:h-11 rounded-2xl bg-amber-500 active:bg-amber-400 text-[#111315] font-bold text-xs flex flex-col items-center justify-center shadow-lg active:scale-95 transition"
            >
              <DoorOpen className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
              <span className="text-[9px] lg:text-[10px] leading-tight truncate max-w-full">
                {interactionLabel}
              </span>
            </button>
          )}

          <div
            role="button"
            tabIndex={0}
            aria-label="Jump"
            onPointerDown={(e) => {
              e.preventDefault();
              jumpPointerId.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              setJumpActive(true);
              onJumpChange(true);
            }}
            onPointerUp={(e) => {
              if (jumpPointerId.current !== e.pointerId) return;
              jumpPointerId.current = null;
              setJumpActive(false);
              onJumpChange(false);
            }}
            onPointerCancel={(e) => {
              if (jumpPointerId.current !== e.pointerId) return;
              jumpPointerId.current = null;
              setJumpActive(false);
              onJumpChange(false);
            }}
            className={`w-[56px] h-[56px] sm:w-[64px] sm:h-[64px] short:w-[54px] short:h-[54px] lg:w-[68px] lg:h-[68px] rounded-2xl backdrop-blur-md border-2 flex flex-col items-center justify-center shadow-xl transition-colors ${
              jumpActive
                ? 'bg-amber-500 border-amber-300 text-[#111315]'
                : 'bg-[#111315]/70 border-amber-500/60 text-[#F3EFE6]'
            }`}
          >
            <ArrowUp className="w-5 h-5 lg:w-6 lg:h-6" />
            <span className="text-[10px] lg:text-[11px] font-bold">Jump</span>
          </div>
        </div>
      </div>
    </div>
  );
}
