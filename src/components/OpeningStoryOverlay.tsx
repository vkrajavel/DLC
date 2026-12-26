import { Ambulance, ArrowRight, Car, HeartPulse } from 'lucide-react';
import { Gender, OpeningStep, TransportChoice } from '../types/character';
import { soundEngine } from '../engine/soundEngine';

interface OpeningStoryOverlayProps {
  step: OpeningStep;
  transport: TransportChoice;
  transitProgress: number; // 0 to 100
  onAdvance: (next: OpeningStep) => void;
  onSelectTransport: (choice: TransportChoice) => void;
  onSelectBaby: (gender: Gender) => void;
  onSkipToCreator: () => void;
}

export function OpeningStoryOverlay({
  step,
  transport,
  transitProgress,
  onAdvance,
  onSelectTransport,
  onSelectBaby,
  onSkipToCreator,
}: OpeningStoryOverlayProps) {
  const click = () => soundEngine.playClick();

  return (
    <div
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 pointer-events-auto"
      style={{ width: 'min(760px, 94vw)' }}
    >
      <div className="bg-[#0e131b]/95 border border-white/14 rounded-xl p-5 shadow-2xl">
        {step === 'home_talk' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between text-xs text-white/60">
              <span>Chapter 1 · Scene 1 · Family Home</span>
              <button
                onClick={() => {
                  click();
                  onSkipToCreator();
                }}
                className="text-white/55 hover:text-white transition-colors cursor-pointer"
              >
                Skip to Creator
              </button>
            </div>
            <div>
              <h2 className="dtl-display text-xl font-semibold text-[#f2efe9] mb-1">
                A quiet evening before everything changes
              </h2>
              <p className="text-sm text-white/75 leading-relaxed">
                Father and Mother talk warmly in the living room about the baby arriving soon. Tonight marks the beginning of a 70-year story shaped by every choice you make.
              </p>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => {
                  click();
                  onAdvance('home_labour');
                }}
                className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#d99b26] text-[#0a0d12] rounded-lg hover:bg-[#e5ab3c] transition-colors cursor-pointer"
              >
                Continue Scene
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 'home_labour' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 text-xs text-[#e06c5f]">
              <HeartPulse className="w-3.5 h-3.5" />
              <span>Chapter 1 · First Lifetime Decision</span>
            </div>
            <div>
              <h2 className="dtl-display text-xl font-semibold text-[#f2efe9] mb-1">
                Labour pain has started — how do you reach the hospital?
              </h2>
              <p className="text-sm text-white/75 leading-relaxed">
                This choice is permanently remembered in your character's birth record and family story.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => {
                  click();
                  onSelectTransport('ambulance');
                }}
                className="flex items-start gap-3.5 p-3.5 text-left rounded-lg bg-white/5 border border-white/14 hover:border-[#d99b26] transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-md bg-[#d94436]/20 text-[#f07167] shrink-0">
                  <Ambulance className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#f2efe9]">Call an Ambulance</div>
                  <div className="text-xs text-white/60 mt-0.5">
                    Faster emergency arrival with sirens clearing traffic.
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  click();
                  onSelectTransport('personal_car');
                }}
                className="flex items-start gap-3.5 p-3.5 text-left rounded-lg bg-white/5 border border-white/14 hover:border-[#d99b26] transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-md bg-[#d99b26]/20 text-[#e5ab3c] shrink-0">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#f2efe9]">Take the Personal Car</div>
                  <div className="text-xs text-white/60 mt-0.5">
                    Steady family drive together along the quiet evening road.
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}

        {step === 'transit' && (
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between text-xs text-white/65">
              <span>
                {transport === 'ambulance'
                  ? 'En route by Ambulance · Priority lane active'
                  : 'En route by Personal Car · Steady drive'}
              </span>
              <span className="dtl-mono text-[#d99b26]">{Math.round(transitProgress)}%</span>
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#d99b26] transition-all duration-150"
                style={{ width: `${transitProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-white/75">
                {transport === 'ambulance'
                  ? 'Red and blue beacons flash across the avenue as you rush toward the maternity ward.'
                  : 'Headlights cut through the evening streets while Father keeps Mother calm beside him.'}
              </p>
              <button
                onClick={() => {
                  click();
                  onAdvance('hospital_wait');
                }}
                className="px-4 py-2 text-xs font-medium bg-white/10 border border-white/15 rounded-md text-[#f2efe9] hover:bg-white/16 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Arrive Now
              </button>
            </div>
          </div>
        )}

        {step === 'hospital_wait' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#f07167]">Scene 2 · Hospital Maternity Corridor · Emergency Light On</span>
              <span className="text-white/55">
                Arrived by {transport === 'ambulance' ? 'Ambulance' : 'Personal Car'}
              </span>
            </div>
            <div>
              <h2 className="dtl-display text-xl font-semibold text-[#f2efe9] mb-1">
                Father waits outside the delivery room
              </h2>
              <p className="text-sm text-white/75 leading-relaxed">
                The red emergency indicator burns above the frosted double doors. Every second stretches until the doctor finally opens the ward.
              </p>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => {
                  soundEngine.playBirthChime();
                  onAdvance('hospital_birth');
                }}
                className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#d99b26] text-[#0a0d12] rounded-lg hover:bg-[#e5ab3c] transition-colors cursor-pointer"
              >
                Open Delivery Room Doors
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 'hospital_birth' && (
          <div className="flex flex-col gap-4">
            <div className="text-xs text-[#69d69c]">
              Scene 2 · Birth Announcement · New Lifetime Ready
            </div>
            <div>
              <h2 className="dtl-display text-xl font-semibold text-[#f2efe9] mb-1">
                “Congratulations — your baby has arrived safely.”
              </h2>
              <p className="text-sm text-white/75 leading-relaxed">
                The emergency light turns calm green as the doctor steps into the corridor carrying a healthy newborn. Choose who begins this lifetime.
              </p>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => {
                  click();
                  onAdvance('select_baby');
                }}
                className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#d99b26] text-[#0a0d12] rounded-lg hover:bg-[#e5ab3c] transition-colors cursor-pointer"
              >
                Select Baby & Create Character
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 'select_baby' && (
          <div className="flex flex-col gap-4">
            <div className="text-xs text-white/60">
              Chapter 1 · Baby Selection · Age 0
            </div>
            <div>
              <h2 className="dtl-display text-xl font-semibold text-[#f2efe9] mb-1">
                One birth. One lifetime. Choose your beginning.
              </h2>
              <p className="text-sm text-white/75">
                Your selection carries your birth memory ({transport === 'ambulance' ? 'Ambulance arrival' : 'Personal Car arrival'}) straight into the 3D Character Creator at Age 0–70.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  soundEngine.playSaveChime();
                  onSelectBaby('male');
                }}
                className="py-3.5 px-4 rounded-lg bg-[#1c2e45] border border-[#5f8fc4]/50 text-[#f2efe9] font-semibold text-sm hover:border-[#d99b26] transition-colors cursor-pointer"
              >
                It’s a Boy
              </button>
              <button
                onClick={() => {
                  soundEngine.playSaveChime();
                  onSelectBaby('female');
                }}
                className="py-3.5 px-4 rounded-lg bg-[#422230] border border-[#cf7b9a]/50 text-[#f2efe9] font-semibold text-sm hover:border-[#d99b26] transition-colors cursor-pointer"
              >
                It’s a Girl
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
