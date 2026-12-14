import {useEffect, useRef, useState} from 'react';
import {Play, RotateCcw, Sparkles, Sun, Trophy} from 'lucide-react';
import {HudSnapshot, WorldState} from '../game/types';

interface VictoryModalProps {
  world: WorldState;
  hud: HudSnapshot;
  onPlayChapter2: () => void;
  onNewRun: () => void;
  onTitle: () => void;
}

interface Firework {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
}

export function VictoryModal({
  world,
  hud,
  onPlayChapter2,
  onNewRun,
  onTitle,
}: VictoryModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scenePhase, setScenePhase] = useState<'DAWN' | 'CELEBRATION' | 'CONVOY'>('DAWN');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();
    const fireworks: Firework[] = [];
    let nextBurst = 0.6;
    const colors = ['#FBBF24', '#34D399', '#38BDF8', '#F472B6', '#A78BFA'];

    const renderFrame = (now: number) => {
      const t = (now - start) / 1000;
      const w = canvas.width;
      const h = canvas.height;

      if (t < 4.0) setScenePhase('DAWN');
      else if (t < 8.5) setScenePhase('CELEBRATION');
      else setScenePhase('CONVOY');

      const convoyBlend = Math.max(0, Math.min(1, (t - 8.0) / 2.2));
      const sunRise = Math.min(1, t / 3.2);

      // 1. Animated Sky Gradient (Clean Blue Dawn -> Golden Desert Horizon)
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      if (convoyBlend > 0.5) {
        sky.addColorStop(0, '#0EA5E9');
        sky.addColorStop(0.6, '#F59E0B');
        sky.addColorStop(1, '#FDE68A');
      } else {
        sky.addColorStop(0, '#0284C7');
        sky.addColorStop(0.65, '#7DD3FC');
        sky.addColorStop(1, '#FEF3C7');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Rising Sun
      const sunX = w * 0.52 + convoyBlend * 80;
      const sunY = h * (0.78 - sunRise * 0.48);
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 75);
      sunGlow.addColorStop(0, '#FEF9C3');
      sunGlow.addColorStop(0.4, 'rgba(251, 191, 36, 0.55)');
      sunGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 75, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
      ctx.fill();

      // 2. Repaired City Skyline vs Desert Dunes
      const groundY = h * 0.78;
      if (convoyBlend < 0.95) {
        ctx.save();
        ctx.globalAlpha = 1 - convoyBlend;
        const buildings = [
          {x: 24, bw: 54, bh: 74},
          {x: 90, bw: 62, bh: 96},
          {x: 165, bw: 48, bh: 68},
          {x: 228, bw: 70, bh: 105},
          {x: 312, bw: 58, bh: 82},
          {x: 386, bw: 66, bh: 92},
          {x: 468, bw: 54, bh: 76},
        ];
        for (const b of buildings) {
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(b.x, groundY - b.bh, b.bw, b.bh);
          ctx.fillStyle = '#FBBF24';
          for (let wy = groundY - b.bh + 10; wy < groundY - 14; wy += 14) {
            for (let wx = b.x + 8; wx < b.x + b.bw - 10; wx += 14) {
              ctx.fillRect(wx, wy, 7, 8);
            }
          }
        }
        // Shelter 04 Hatch
        ctx.fillStyle = '#334155';
        ctx.fillRect(18, groundY - 34, 68, 34);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(36, groundY - 24, 32, 24);
        ctx.restore();
      }

      if (convoyBlend > 0.05) {
        ctx.save();
        ctx.globalAlpha = convoyBlend;
        ctx.fillStyle = '#B45309';
        for (let i = 0; i < 4; i++) {
          const dx = i * 165 - ((t * 28) % 165);
          ctx.beginPath();
          ctx.moveTo(dx - 30, groundY + 4);
          ctx.quadraticCurveTo(dx + 65, groundY - 48, dx + 165, groundY + 4);
          ctx.fill();
        }
        ctx.restore();
      }

      // Ground strip
      ctx.fillStyle = convoyBlend > 0.5 ? '#D97706' : '#16A34A';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = convoyBlend > 0.5 ? '#92400E' : '#14532D';
      ctx.fillRect(0, groundY + 8, w, h - groundY);

      // 3. Animated Cheering Townsfolk OR Solar Desert Convoy
      if (convoyBlend < 0.7) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - convoyBlend * 1.4);
        const folkColors = ['#38BDF8', '#34D399', '#F472B6', '#FBBF24', '#A78BFA', '#FB923C', '#22D3EE'];
        for (let i = 0; i < folkColors.length; i++) {
          const cx = 105 + i * 54;
          const jump = Math.abs(Math.sin(t * 4.5 + i * 0.9)) * 9;
          const cy = groundY - jump;
          ctx.fillStyle = folkColors[i];
          ctx.fillRect(cx - 5, cy - 16, 10, 11);
          ctx.fillStyle = '#F3D2B3';
          ctx.fillRect(cx - 4, cy - 23, 8, 7);
          // Waving arms
          ctx.strokeStyle = folkColors[i];
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - 5, cy - 13);
          ctx.lineTo(cx - 10, cy - 19 - Math.sin(t * 9 + i) * 4);
          ctx.moveTo(cx + 5, cy - 13);
          ctx.lineTo(cx + 10, cy - 19 + Math.sin(t * 9 + i) * 4);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (convoyBlend > 0.25) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (convoyBlend - 0.25) * 1.4);
        const driveX = ((t - 8.0) * 68) % (w + 180) - 90;
        const bob = Math.sin(t * 14) * 1.2;
        // Solar Van
        ctx.fillStyle = '#10B981';
        ctx.fillRect(driveX, groundY - 26 + bob, 64, 20);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(driveX + 8, groundY - 34 + bob, 44, 10);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(driveX + 38, groundY - 32 + bob, 10, 6);
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(driveX + 14, groundY - 4, 6, 0, Math.PI * 2);
        ctx.arc(driveX + 50, groundY - 4, 6, 0, Math.PI * 2);
        ctx.fill();

        // E-Buggy trailing behind
        const bx = driveX - 66;
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(bx, groundY - 21 + bob, 46, 15);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(bx + 10, groundY - 28 + bob, 22, 8);
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(bx + 10, groundY - 4, 5.5, 0, Math.PI * 2);
        ctx.arc(bx + 36, groundY - 4, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Celebratory Fireworks (t >= 1.5s)
      if (t >= 1.5 && t > nextBurst) {
        nextBurst = t + 0.55 + Math.random() * 0.45;
        const fx = 60 + Math.random() * (w - 120);
        const fy = 26 + Math.random() * (h * 0.35);
        const col = colors[Math.floor(Math.random() * colors.length)];
        for (let k = 0; k < 18; k++) {
          const ang = (k / 18) * Math.PI * 2;
          const spd = 45 + Math.random() * 65;
          fireworks.push({
            x: fx,
            y: fy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            color: col,
            life: 0.9,
            maxLife: 0.9,
          });
        }
      }

      for (let i = fireworks.length - 1; i >= 0; i--) {
        const fw = fireworks[i];
        fw.x += fw.vx * 0.016;
        fw.y += fw.vy * 0.016;
        fw.vy += 45 * 0.016;
        fw.life -= 0.016;
        if (fw.life <= 0) {
          fireworks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, fw.life / fw.maxLife);
        ctx.fillStyle = fw.color;
        ctx.fillRect(fw.x, fw.y, 3, 3);
      }
      ctx.globalAlpha = 1;

      // Top overlay banner on canvas
      ctx.fillStyle = 'rgba(17, 19, 21, 0.72)';
      ctx.fillRect(12, 10, 210, 22);
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        convoyBlend > 0.5
          ? 'CONVOY DEPARTING → CHAPTER 2 DESERT'
          : t >= 4.0
          ? 'RADIATION CLEARED · CITY REBORN!'
          : 'DAY 50 · DAWN OVER ASHFORD VALLEY',
        20,
        24
      );

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xl flex items-center justify-center p-1.5 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-2xl max-h-[94dvh] bg-gradient-to-b from-[#1E232B] to-[#121519] border border-amber-500/40 rounded-3xl overflow-hidden flex flex-col shadow-2xl">
        {/* Scrollable Content for both Desktop & 19.5:9 Mobile */}
        <div className="flex-1 overflow-y-auto custom-scroll p-3.5 sm:p-6 short:p-3 space-y-3 sm:space-y-4 short:space-y-2.5 text-center">
          <div className="flex items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 short:py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[11px] font-bold tracking-wider uppercase">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              Day {hud.day} · Chapter 1 Complete
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-4xl short:text-2xl font-extrabold text-[#F3EFE6] leading-tight">
            {scenePhase === 'CONVOY'
              ? 'Onward to the Desert Civilization'
              : scenePhase === 'CELEBRATION'
              ? 'Ashford Valley Lives Again!'
              : 'Dawn of a Clean World'}
          </h1>

          {/* Real 60fps HTML5 Animated Movie Scene */}
          <div className="relative rounded-2xl overflow-hidden border border-amber-500/35 bg-[#0D1117] shadow-inner">
            <canvas
              ref={canvasRef}
              width={560}
              height={190}
              className="w-full h-36 sm:h-48 short:h-28 object-cover block"
            />
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[#111315]/90 border border-white/10 rounded-xl p-2 sm:p-2.5">
              <p className="text-[10px] text-[#9CA3AF]">Days</p>
              <p className="text-base sm:text-lg font-bold text-amber-400 font-mono-tabular">{hud.day}</p>
            </div>
            <div className="bg-[#111315]/90 border border-white/10 rounded-xl p-2 sm:p-2.5">
              <p className="text-[10px] text-[#9CA3AF]">Saved</p>
              <p className="text-base sm:text-lg font-bold text-emerald-400 font-mono-tabular">
                {hud.rescuedCount}/{hud.totalSurvivors}
              </p>
            </div>
            <div className="bg-[#111315]/90 border border-white/10 rounded-xl p-2 sm:p-2.5">
              <p className="text-[10px] text-[#9CA3AF]">Bunkers & Suits</p>
              <p className="text-base sm:text-lg font-bold text-sky-400 font-mono-tabular">
                {hud.builtBunkersCount}B · {world.player.ownedOutfits.length}S
              </p>
            </div>
          </div>

          {/* Credits */}
          <div className="bg-[#0D0F12] border border-white/10 rounded-2xl p-2.5 sm:p-3 text-left space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Chapter 1 Finale Credits</span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
              Commander: <span className="text-[#F3EFE6] font-semibold">You</span> · Rebuilt City Status:{' '}
              <span className="text-emerald-400 font-semibold">100% Clean & Peaceful</span> · Rescued Townsfolk:{' '}
              <span className="text-[#F3EFE6]">Elena, Mateo, Nora, Dr. Lin, Old Hank, Priya, Marcus, Sofia, Capt. Reyes, Maya, Lena & Gabe</span>.
            </p>
          </div>

          {/* Next Chapter Action (Game Continues!) */}
          <div className="p-3 sm:p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/35 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 text-left">
            <div>
              <p className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Sun className="w-4 h-4 text-amber-400" />
                Next Chapter Awaits: Chapter 2 · Desert Civilization
              </p>
              <p className="text-[11px] text-[#D6CFC2] mt-0.5">
                The story continues! Lead your convoy into the Sunstone Desert and build your own thriving civilization.
              </p>
            </div>
            <button
              type="button"
              onClick={onPlayChapter2}
              className="w-full sm:w-auto min-h-[38px] short:min-h-[34px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs transition whitespace-nowrap shadow-lg flex items-center justify-center gap-1.5"
            >
              <Play className="w-4 h-4 fill-current" /> Enter Chapter 2
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2 short:py-1.5 border-t border-white/10 bg-[#14171A] flex items-center justify-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onNewRun}
            className="min-h-[34px] short:min-h-[30px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Run
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="min-h-[34px] short:min-h-[30px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition"
          >
            Main Title
          </button>
        </div>
      </div>
    </div>
  );
}
