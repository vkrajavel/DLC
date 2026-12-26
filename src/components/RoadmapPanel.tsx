import { ArrowUpRight, X } from 'lucide-react';
import { CharacterProfile } from '../types/character';
import { CHAPTERS, PERSONALITIES } from '../data/presets';
import { soundEngine } from '../engine/soundEngine';

interface RoadmapPanelProps {
  profile: CharacterProfile;
  onJumpToAge: (age: number) => void;
  onClose: () => void;
}

export function RoadmapPanel({
  profile,
  onJumpToAge,
  onClose,
}: RoadmapPanelProps) {
  const personality = PERSONALITIES.find((p) => p.id === profile.personality);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#070a0f]/80 p-4">
      <div className="w-full max-w-4xl max-h-[84vh] flex flex-col bg-[#0f141c] border border-white/14 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="dtl-display text-xl font-semibold text-[#f2efe9]">
              Lifetime Chapters · Ages 0 to 70
            </h2>
            <p className="text-xs text-white/60 mt-0.5">
              {profile.name} · {personality?.label} · Arrived by{' '}
              {profile.openingDecisions.transport === 'ambulance'
                ? 'Ambulance'
                : 'Personal Car'}
            </p>
          </div>
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="p-2 text-white/65 hover:text-white rounded-md hover:bg-white/8 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 dtl-scroll">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {CHAPTERS.map((ch) => {
              const isCurrent =
                profile.age >= ch.minAge && profile.age <= ch.maxAge;
              const targetAge =
                ch.number === 1
                  ? 0
                  : Math.round((ch.minAge + ch.maxAge) / 2);

              return (
                <div
                  key={ch.number}
                  className={`p-4 rounded-lg border flex flex-col justify-between gap-3 ${
                    isCurrent
                      ? 'bg-[#d99b26]/10 border-[#d99b26]/70'
                      : 'bg-white/4 border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-white/55 mb-1">
                      <span>Chapter {ch.number}</span>
                      <span className="dtl-mono text-[#d99b26]">{ch.ageRange}</span>
                    </div>
                    <h3 className="dtl-display font-semibold text-[#f2efe9] text-base">
                      {ch.title}
                    </h3>
                    <p className="text-xs text-white/70 mt-1.5 leading-relaxed">
                      {ch.summary}
                    </p>
                    <p className="text-xs text-white/50 mt-2 pt-2 border-t border-white/8 leading-relaxed">
                      {ch.consequenceHook}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      onJumpToAge(targetAge);
                    }}
                    className="flex items-center justify-between px-3 py-1.5 text-xs font-medium bg-white/8 hover:bg-[#d99b26] hover:text-[#0a0d12] text-white/85 rounded-md transition-colors cursor-pointer"
                  >
                    <span>Preview Age {targetAge}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
