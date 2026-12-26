import { Download, Trash2, UserCheck, X } from 'lucide-react';
import { CharacterProfile } from '../types/character';
import {
  exportCharacterAsJson,
  getAgeStage,
  PERSONALITIES,
} from '../data/presets';
import { soundEngine } from '../engine/soundEngine';

interface SavedLivesDrawerProps {
  saved: CharacterProfile[];
  activeId: string;
  onLoad: (profile: CharacterProfile) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function SavedLivesDrawer({
  saved,
  activeId,
  onLoad,
  onDelete,
  onClose,
}: SavedLivesDrawerProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#070a0f]/80 p-4">
      <div className="w-full max-w-3xl max-h-[82vh] flex flex-col bg-[#0f141c] border border-white/14 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="dtl-display text-xl font-semibold text-[#f2efe9]">
              Saved Character Lives
            </h2>
            <p className="text-xs text-white/60 mt-0.5">
              Stored locally in your browser · Ready for Unity 6 JSON import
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
          {saved.length === 0 ? (
            <div className="text-center py-14 text-white/60">
              <p className="text-sm mb-1">No characters saved yet.</p>
              <p className="text-xs text-white/45">
                Customize your character and press Save Character to keep their lifetime identity here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {saved.map((char) => {
                const st = getAgeStage(char.age);
                const pers = PERSONALITIES.find((p) => p.id === char.personality);
                const isActive = char.id === activeId;
                return (
                  <div
                    key={char.id}
                    className={`p-4 rounded-lg border flex flex-col gap-3 ${
                      isActive
                        ? 'bg-white/8 border-[#d99b26]/70'
                        : 'bg-white/4 border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="dtl-display font-semibold text-[#f2efe9] truncate">
                            {char.name}
                          </h3>
                        </div>
                        <div className="text-xs text-white/55 mt-0.5 dtl-mono">
                          {char.id}
                        </div>
                      </div>
                      <span
                        className="w-5 h-5 rounded-full border border-white/25 shrink-0"
                        style={{ backgroundColor: char.skin.tone }}
                        title="Skin tone"
                      />
                    </div>

                    <div className="text-xs text-white/75 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>{char.gender === 'male' ? 'Male' : 'Female'}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {st.label}, Age {char.age}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{pers?.label ?? char.personality}</span>
                    </div>

                    <div className="text-xs text-white/55">
                      Birth arrival:{' '}
                      <span className="text-white/80">
                        {char.openingDecisions.transport === 'ambulance'
                          ? 'Ambulance'
                          : 'Personal Car'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                      <button
                        onClick={() => {
                          soundEngine.playClick();
                          onLoad(char);
                        }}
                        className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold bg-[#d99b26] text-[#0a0d12] rounded-md hover:bg-[#e5ab3c] transition-colors cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Load
                      </button>
                      <button
                        onClick={() => {
                          soundEngine.playClick();
                          exportCharacterAsJson(char);
                        }}
                        title="Export JSON for Unity 6"
                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-white/80 bg-white/8 rounded-md hover:bg-white/14 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        JSON
                      </button>
                      <button
                        onClick={() => {
                          soundEngine.playClick();
                          onDelete(char.id);
                        }}
                        title="Delete saved character"
                        className="p-1.5 text-white/55 hover:text-[#f07167] bg-white/5 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
