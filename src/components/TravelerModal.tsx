import {Building2, MessageCircle, Sparkles, UserCheck, Users, X} from 'lucide-react';
import {DesertTraveler, WorldState} from '../game/types';
import {
  getDesertCivilizationScore,
  getDesertTravelerStayChance,
} from '../game/world';

interface TravelerModalProps {
  world: WorldState;
  traveler: DesertTraveler;
  onInviteToStay: (travelerId: string) => void;
  onClose: () => void;
}

export function TravelerModal({
  world,
  traveler,
  onInviteToStay,
  onClose,
}: TravelerModalProps) {
  const civScore = getDesertCivilizationScore(world);
  const stayPct = Math.round(getDesertTravelerStayChance(world, traveler) * 100);
  const builtCount = (world.desertBuildings ?? []).filter((b) => b.built).length;

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-md max-h-[94dvh] bg-[#181B1E] border border-amber-500/40 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        <div className="px-4 py-2.5 short:py-2 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border border-white/20 flex items-center justify-center text-white shrink-0"
              style={{backgroundColor: traveler.coatColor}}
            >
              <MessageCircle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono-tabular text-amber-300 truncate">
                Desert Traveler · {traveler.role}
              </p>
              <h2 className="font-display text-xl font-bold text-[#F3EFE6] leading-none truncate">
                {traveler.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialogue"
            className="min-w-[34px] min-h-[34px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 custom-scroll p-3.5 sm:p-4 short:p-3 space-y-3">
          <div className="bg-[#111315] border border-white/10 rounded-xl p-3">
            <p className="text-xs text-[#F3EFE6] leading-relaxed">
              "{traveler.greeting}"
            </p>
            <p className="text-[11px] text-amber-300 mt-2">
              Hopes to see: {traveler.desiredTrait}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center bg-[#14171A] border border-white/10 rounded-xl p-2.5 font-mono-tabular">
            <div>
              <p className="text-[10px] text-[#9CA3AF] flex items-center justify-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" />
                Civilized
              </p>
              <p className="text-sm font-bold text-amber-300">{civScore}%</p>
            </div>
            <div>
              <p className="text-[10px] text-[#9CA3AF] flex items-center justify-center gap-1">
                <Building2 className="w-3 h-3 text-sky-400" />
                Buildings
              </p>
              <p className="text-sm font-bold text-sky-300">{builtCount}</p>
            </div>
            <div>
              <p className="text-[10px] text-[#9CA3AF] flex items-center justify-center gap-1">
                <Users className="w-3 h-3 text-emerald-400" />
                Stay Odds
              </p>
              <p className="text-sm font-bold text-emerald-300">{stayPct}%</p>
            </div>
          </div>

          <p className="text-[11px] text-[#9CA3AF] leading-snug">
            Constructing more desert town buildings raises your Civilization score and improves the odds travelers settle permanently.
          </p>

          <div className="flex items-center gap-2 pt-1">
            {traveler.status === 'RESIDENT' ? (
              <div className="flex-1 min-h-[38px] rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5">
                <UserCheck className="w-4 h-4" />
                Joined Your Town!
              </div>
            ) : (
              <button
                type="button"
                disabled={traveler.talkedToday}
                onClick={() => onInviteToStay(traveler.id)}
                className="flex-1 min-h-[38px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-white/10 disabled:text-white/35 text-[#111315] font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <UserCheck className="w-4 h-4" />
                {traveler.talkedToday
                  ? 'Already Spoke Today'
                  : `Ask to Stay (${stayPct}% Chance)`}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] font-semibold text-xs transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
