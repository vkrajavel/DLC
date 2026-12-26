import { useState } from 'react';
import {
  DoorClosed,
  DoorOpen,
  Lightbulb,
  Map as MapIcon,
  MapPin,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CITY_HALF_SIZE,
  CITY_LANDMARKS,
  CITY_TILES,
  CityLandmark,
  getTileAtWorld,
  worldToKmLabel,
} from '../data/cityLayout';
import { VehicleMode } from '../types/character';
import { soundEngine } from '../engine/soundEngine';
import {
  BuildingSaveState,
  getInteriorSpec,
  InteriorInteractiveObject,
} from '../data/interiors';
import {
  MobileControlSettings,
  MobileInputState,
} from '../data/mobileControls';
import { MobileControlsHUD } from './MobileControlsHUD';

interface CityHUDProps {
  playerPos: { x: number; z: number };
  vehicleMode: VehicleMode;
  nearestLandmark: CityLandmark | null;
  activeInterior: CityLandmark | null;
  nearestObject: InteriorInteractiveObject | null;
  nearExit: boolean;
  interiorLightsOn: boolean;
  saveState: BuildingSaveState;
  mobileSettings: MobileControlSettings;
  mobileInputRef: React.MutableRefObject<MobileInputState>;
  onEnterBuilding: (lm: CityLandmark) => void;
  onExitBuilding: () => void;
  onToggleLights: () => void;
  onInteractObject: (obj: InteriorInteractiveObject) => void;
  onJump: () => void;
  onAttack: () => void;
  onEnterVehicle: (mode: 'auto' | 'car') => void;
  onExitVehicle: () => void;
  onAdjustZoom: (delta: number) => void;
  onOpenControlSettings: () => void;
  onTeleport: (wx: number, wz: number) => void;
}

export function CityHUD({
  playerPos,
  vehicleMode,
  nearestLandmark,
  activeInterior,
  nearestObject,
  nearExit,
  interiorLightsOn,
  saveState,
  mobileSettings,
  mobileInputRef,
  onEnterBuilding,
  onExitBuilding,
  onToggleLights,
  onInteractObject,
  onJump,
  onAttack,
  onEnterVehicle,
  onExitVehicle,
  onAdjustZoom,
  onOpenControlSettings,
  onTeleport,
}: CityHUDProps) {
  const [mapOpen, setMapOpen] = useState(false);
  const [activeInfo, setActiveInfo] = useState<CityLandmark | null>(null);

  const tile = getTileAtWorld(playerPos.x, playerPos.z);
  const { kmX, kmZ } = worldToKmLabel(playerPos.x, playerPos.z);
  const mapPctX = Math.max(4, Math.min(96, ((playerPos.x + CITY_HALF_SIZE) / (CITY_HALF_SIZE * 2)) * 100));
  const mapPctZ = Math.max(4, Math.min(96, ((playerPos.z + CITY_HALF_SIZE) / (CITY_HALF_SIZE * 2)) * 100));

  const milestoneLandmarks = CITY_LANDMARKS.filter((l) => l.milestone);
  const activeSpec = activeInterior ? getInteriorSpec(activeInterior) : null;

  const handleContextInteract = () => {
    if (activeInterior) {
      if (nearestObject) {
        onInteractObject(nearestObject);
      } else {
        onExitBuilding();
      }
    } else if (nearestLandmark) {
      onEnterBuilding(nearestLandmark);
    }
  };

  return (
    <>
      {/* Full Touchscreen Virtual Joystick, Camera Orbit Pad & Action Buttons */}
      <MobileControlsHUD
        settings={mobileSettings}
        inputRef={mobileInputRef}
        vehicleMode={vehicleMode}
        activeInterior={activeInterior}
        nearestLandmark={nearestLandmark}
        nearestObject={nearestObject}
        nearExit={nearExit}
        onJump={onJump}
        onAttack={onAttack}
        onInteract={handleContextInteract}
        onEnterVehicle={onEnterVehicle}
        onExitVehicle={onExitVehicle}
        onAdjustZoom={onAdjustZoom}
      />

      {/* Top-Left District / Interior Readout */}
      <div className="fixed top-[66px] left-5 z-20 pointer-events-none flex flex-col gap-0.5 max-w-[290px]">
        {activeInterior && activeSpec ? (
          <>
            <div className="text-xs font-medium text-[#d99b26] tracking-wide">
              {activeInterior.tamilSign} · Interior
            </div>
            <div className="dtl-display text-lg font-semibold text-[#f2efe9] leading-tight">
              {activeInterior.name}
            </div>
            <div className="text-xs text-white/75 flex flex-wrap items-center gap-x-1.5">
              <span className="capitalize">{activeSpec.access}</span>
              <span aria-hidden="true">·</span>
              <span>{activeSpec.npcName}</span>
              <span aria-hidden="true">·</span>
              <span className="dtl-mono text-[#e5be63]">₹{saveState.walletCoins}</span>
            </div>
            <div className="text-[11px] text-white/55 mt-0.5">
              {activeSpec.rooms.join(' · ')}
            </div>
          </>
        ) : (
          <>
            <div className="text-xs font-medium text-[#d99b26] tracking-wide">
              {tile.tamilName}
            </div>
            <div className="dtl-display text-lg font-semibold text-[#f2efe9] leading-tight">
              {tile.name}
            </div>
            <div className="text-xs text-white/75 flex items-center gap-1.5 dtl-mono">
              <span>{kmX}E</span>
              <span aria-hidden="true">·</span>
              <span>{kmZ}S</span>
              <span aria-hidden="true">·</span>
              <span className="font-sans text-[#e5be63]">₹{saveState.walletCoins}</span>
            </div>
            <div className="text-[11px] text-white/55 mt-0.5">
              {saveState.visitedIds.length}/{CITY_LANDMARKS.length} entered
              {vehicleMode !== 'foot' ? ` · ${vehicleMode === 'auto' ? 'Auto' : 'Car'}` : ''}
            </div>
          </>
        )}
      </div>

      {/* Top-Right Compact Controls Settings + 4x4 Minimap */}
      <div className="fixed top-[66px] right-16 z-20 flex items-start gap-2">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onOpenControlSettings();
          }}
          title="Mobile Control Settings"
          aria-label="Open mobile control settings"
          className="h-9 px-2.5 flex items-center gap-1.5 rounded-lg border border-white/18 bg-[#0e131b]/90 text-xs font-medium text-[#f2efe9] hover:border-[#d99b26] transition-colors cursor-pointer shadow-lg"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#d99b26]" />
          <span className="hidden sm:inline">Controls</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setMapOpen(true);
          }}
          title="Open 4 km × 4 km City Map"
          aria-label="Open city map"
          className="relative w-[96px] h-[96px] rounded-lg border border-white/22 bg-[#0e131b]/90 overflow-hidden shadow-lg cursor-pointer hover:border-[#d99b26] transition-colors"
        >
          <div className="grid grid-cols-4 grid-rows-4 w-full h-full">
            {CITY_TILES.map((t) => (
              <div
                key={t.id}
                className="border border-black/25"
                style={{
                  backgroundColor:
                    t.category === 'Beach' ? '#1c6d87' : t.color,
                  opacity: t.id === tile.id ? 1 : 0.72,
                }}
              />
            ))}
          </div>
          <div
            className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f5c049] border border-[#0a0d12] shadow"
            style={{ left: `${mapPctX}%`, top: `${mapPctZ}%` }}
          />
          <span className="absolute bottom-1 left-1.5 text-[10px] font-semibold text-white drop-shadow">
            4×4 km
          </span>
        </button>
      </div>

      {/* Top-Center Contextual Prompts (clear of bottom thumb joystick/buttons) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 pointer-events-none max-w-[44vw]">
        {activeInterior ? (
          <>
            {nearestObject && (
              <button
                type="button"
                onClick={() => onInteractObject(nearestObject)}
                className="pointer-events-auto flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#d99b26] text-[#0a0d12] text-xs font-semibold shadow-xl hover:bg-[#e5ab3c] transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{nearestObject.actionLabel}</span>
              </button>
            )}

            <div className="pointer-events-auto flex items-center gap-1.5 p-1 rounded-lg bg-[#0e131b]/92 border border-white/14 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onToggleLights();
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  interiorLightsOn
                    ? 'bg-white/14 text-[#f5d07a]'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {interiorLightsOn ? 'Lights' : 'Dark'}
              </button>

              <button
                type="button"
                onClick={onExitBuilding}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  nearExit
                    ? 'bg-[#d99b26] text-[#0a0d12]'
                    : 'bg-[#8f2e28] text-[#f2efe9] hover:bg-[#a83831]'
                }`}
              >
                <DoorClosed className="w-3.5 h-3.5" />
                Exit
              </button>
            </div>
          </>
        ) : (
          <div className="pointer-events-auto flex items-center gap-1.5">
            {nearestLandmark && !activeInfo && (
              <>
                <button
                  type="button"
                  onClick={() => onEnterBuilding(nearestLandmark)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#d99b26] text-[#0a0d12] text-xs font-semibold shadow-lg hover:bg-[#e5ab3c] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <DoorOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="max-w-[160px] truncate">Enter {nearestLandmark.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveInfo(nearestLandmark);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0e131b]/92 border border-white/18 text-xs text-white/85 hover:text-white cursor-pointer"
                >
                  Info
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setMapOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#0e131b]/92 border border-white/14 text-white/88 hover:border-[#d99b26] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
            >
              <MapIcon className="w-3.5 h-3.5 text-[#d99b26]" />
              Map
            </button>
          </div>
        )}
      </div>

      {/* Landmark Inspection Card */}
      {activeInfo && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-30 w-[min(420px,88vw)] bg-[#0f141c]/96 border border-[#d99b26]/70 rounded-xl p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs text-[#d99b26] font-medium">
                {activeInfo.tamilSign}
              </div>
              <h3 className="dtl-display text-lg font-semibold text-[#f2efe9]">
                {activeInfo.name}
              </h3>
              <div className="text-xs text-white/55 mt-0.5">
                {activeInfo.category} · {getTileAtWorld(activeInfo.wx, activeInfo.wz).name}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveInfo(null)}
              className="p-1 text-white/60 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-sm text-white/75 mt-2.5 leading-relaxed">
            {activeInfo.interactionNote}
          </p>
        </div>
      )}

      {/* Full 4 km x 4 km (16 km²) Fast Travel District Map */}
      {mapOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070a0f]/86 p-4">
          <div className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#0f141c] border border-white/14 rounded-xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
              <div>
                <h2 className="dtl-display text-lg font-semibold text-[#f2efe9]">
                  South Indian Coastal City · 4 km × 4 km (16 km²)
                </h2>
                <p className="text-xs text-white/60">
                  Left-hand traffic · Coastline on eastern edge · Tap any district to travel
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMapOpen(false)}
                className="p-1.5 text-white/65 hover:text-white rounded-md hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-12 gap-4 dtl-scroll">
              <div className="md:col-span-8 grid grid-cols-4 gap-1.5">
                {CITY_TILES.map((t) => {
                  const isHere = t.id === tile.id;
                  return (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => {
                        soundEngine.playClick();
                        onTeleport(t.wx, t.wz + 22);
                        setMapOpen(false);
                      }}
                      className={`p-2.5 rounded-lg border text-left flex flex-col justify-between min-h-[78px] transition-colors cursor-pointer hover:border-[#d99b26] ${
                        isHere ? 'border-[#d99b26]' : 'border-white/12'
                      }`}
                      style={{
                        backgroundColor:
                          t.category === 'Beach' ? '#164d63' : `${t.color}38`,
                      }}
                    >
                      <div className="text-[10px] text-white/65">{t.category}</div>
                      <div>
                        <div className="text-[11px] text-[#f5d07a] truncate">
                          {t.tamilName}
                        </div>
                        <div className="text-xs font-semibold text-[#f2efe9] leading-tight">
                          {t.name}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="md:col-span-4 flex flex-col gap-3">
                <div>
                  <div className="text-xs font-semibold text-white/80 mb-1.5">
                    Milestone Locations
                  </div>
                  <div className="flex flex-col gap-1">
                    {milestoneLandmarks.map((lm) => (
                      <button
                        type="button"
                        key={lm.id}
                        onClick={() => {
                          soundEngine.playClick();
                          onTeleport(lm.wx, lm.wz + 14);
                          setMapOpen(false);
                        }}
                        className="flex items-center justify-between px-2.5 py-1.5 text-left text-xs rounded-md bg-white/6 hover:bg-[#d99b26] hover:text-[#0a0d12] text-[#f2efe9] transition-colors cursor-pointer"
                      >
                        <span className="truncate font-medium">{lm.name}</span>
                        <span className="text-[11px] opacity-75 ml-2 shrink-0">
                          {lm.tamilSign}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-white/80 mb-1.5">
                    Iconic Landmarks
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {['temple', 'church', 'mosque', 'marriage_mahal', 'petrol_bunk', 'bus_stand', 'railway_station', 'cinema_theatre', 'lighthouse'].map((id) => {
                      const lm = CITY_LANDMARKS.find((l) => l.id === id);
                      if (!lm) return null;
                      return (
                        <button
                          type="button"
                          key={lm.id}
                          onClick={() => {
                            soundEngine.playClick();
                            onTeleport(lm.wx, lm.wz + 16);
                            setMapOpen(false);
                          }}
                          className="px-2 py-1 text-[11px] rounded bg-white/6 border border-white/12 text-white/80 hover:border-[#d99b26] hover:text-white cursor-pointer"
                        >
                          {lm.name.split(' ')[0]} {lm.kind === 'lighthouse' ? 'Lighthouse' : lm.kind === 'marriage_mahal' ? 'Mahal' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
