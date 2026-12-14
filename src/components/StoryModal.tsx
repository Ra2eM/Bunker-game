import {useState} from 'react';
import {BookOpen, Lock, MapPin, X} from 'lucide-react';
import {StoryEntry} from '../game/types';

interface StoryModalProps {
  logs: StoryEntry[];
  initialStoryId?: string | null;
  onClose: () => void;
}

export function StoryModal({logs, initialStoryId, onClose}: StoryModalProps) {
  const defaultId =
    initialStoryId && logs.some((l) => l.id === initialStoryId)
      ? initialStoryId
      : logs.find((l) => l.discovered)?.id ?? logs[0]?.id ?? 'log_1';

  const [selectedId, setSelectedId] = useState<string>(defaultId);
  const discoveredCount = logs.filter((l) => l.discovered).length;
  const activeLog = logs.find((l) => l.id === selectedId) ?? logs[0];

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-4xl max-h-[94dvh] bg-[#181B1E] border border-white/15 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        <div className="px-3.5 sm:px-4 py-2.5 short:py-1.5 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl short:text-lg font-bold text-[#F3EFE6] leading-none truncate">
                Ashford Valley Story Archive
              </h2>
              <p className="text-[11px] sm:text-xs font-mono-tabular text-[#9CA3AF] mt-0.5 truncate">
                {discoveredCount} of {logs.length} Field Logs Discovered
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close story archive"
            className="min-w-[34px] min-h-[34px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        <div className="flex-1 custom-scroll p-2.5 sm:p-5 short:p-2.5 grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          <div className="md:col-span-5 space-y-2">
            {logs.map((entry) => {
              const selected = entry.id === activeLog?.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={`w-full text-left rounded-xl p-3 border transition flex items-center justify-between gap-2 ${
                    selected
                      ? 'bg-amber-500/15 border-amber-400/60 text-[#F3EFE6]'
                      : entry.discovered
                      ? 'bg-[#14171A] border-white/10 hover:bg-white/5 text-[#E2DDD5]'
                      : 'bg-[#111315] border-white/5 text-[#9CA3AF] opacity-75'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono-tabular text-amber-400">
                      Chapter {entry.chapter}
                    </p>
                    <p className="text-sm font-semibold truncate">
                      {entry.discovered ? entry.title : 'Encrypted Signal'}
                    </p>
                    <p className="text-[11px] text-[#9CA3AF] truncate">
                      {entry.location}
                    </p>
                  </div>
                  {!entry.discovered && (
                    <Lock className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="md:col-span-7 bg-[#14171A] border border-white/10 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4">
            {activeLog && activeLog.discovered ? (
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-mono-tabular text-amber-400">
                    <span>Chapter {activeLog.chapter}</span>
                    <span aria-hidden="true">·</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {activeLog.location}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#F3EFE6]">
                    {activeLog.title}
                  </h3>
                </div>

                <p className="text-sm sm:text-base text-[#E2DDD5] leading-relaxed">
                  {activeLog.body}
                </p>

                {activeLog.rewardText && (
                  <p className="text-xs font-mono-tabular text-emerald-300 pt-2 border-t border-white/10">
                    Discovery Bonus: {activeLog.rewardText}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center py-10 space-y-2">
                <Lock className="w-8 h-8 text-[#9CA3AF]" />
                <h3 className="font-display text-2xl font-bold text-[#F3EFE6]">
                  Signal Not Decoded Yet
                </h3>
                <p className="text-xs text-[#9CA3AF] max-w-sm leading-relaxed">
                  Explore terminals, beacons, and metro control rooms in{' '}
                  <span className="text-amber-300 font-semibold">
                    {activeLog?.location ?? 'the wasteland'}
                  </span>{' '}
                  to unlock this chapter and claim bonus survival gear.
                </p>
              </div>
            )}

            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#9CA3AF]">
              <span>
                Find Story Terminals and the Overpass Beacon Dish across Ashford Valley.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111315] font-bold text-xs transition whitespace-nowrap"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
