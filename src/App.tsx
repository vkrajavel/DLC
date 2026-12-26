import { useCallback, useEffect, useRef, useState } from 'react';
import { Smartphone, Volume2, VolumeX } from 'lucide-react';
import {
  AppView,
  CameraPreset,
  CharacterAnimation,
  CharacterProfile,
  Gender,
  OpeningStep,
  TransportChoice,
  VehicleMode,
} from './types/character';
import { CityLandmark } from './data/cityLayout';
import {
  BuildingSaveState,
  InteriorInteractiveObject,
  loadBuildingSaveState,
  saveBuildingSaveState,
} from './data/interiors';
import {
  createDefaultCharacter,
  deleteCharacterFromStorage,
  getAgeStage,
  loadSavedCharacters,
  randomizeCharacter,
  saveCharacterToStorage,
} from './data/presets';
import { soundEngine } from './engine/soundEngine';
import { SceneViewport } from './components/SceneViewport';
import { CreatorDock } from './components/CreatorDock';
import { OpeningStoryOverlay } from './components/OpeningStoryOverlay';
import { SavedLivesDrawer } from './components/SavedLivesDrawer';
import { RoadmapPanel } from './components/RoadmapPanel';
import { CityHUD } from './components/CityHUD';
import { MobileControlsSettings } from './components/MobileControlsSettings';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  createInitialMobileInput,
  loadMobileControls,
  MobileControlSettings,
  MobileInputState,
  saveMobileControls,
} from './data/mobileControls';

export default function App() {
  const [view, setView] = useState<AppView>('creator');
  const [openingStep, setOpeningStep] = useState<OpeningStep>('home_talk');
  const [transportChoice, setTransportChoice] = useState<TransportChoice>('ambulance');
  const [transitProgress, setTransitProgress] = useState(0);

  const [profile, setProfile] = useState<CharacterProfile>(() => {
    const saved = loadSavedCharacters();
    return saved.length > 0 ? saved[0] : createDefaultCharacter('male', 24);
  });
  const [savedCharacters, setSavedCharacters] = useState<CharacterProfile[]>(() =>
    loadSavedCharacters(),
  );

  const [animation, setAnimation] = useState<CharacterAnimation>('idle');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [cameraPresetTick, setCameraPresetTick] = useState(0);
  const [zoomDeltaTick, setZoomDeltaTick] = useState({ delta: 0, seq: 0 });
  const [autoRotate, setAutoRotate] = useState(false);
  const [autoAgePlaying, setAutoAgePlaying] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Open-World Indian City & Enterable Building state
  const [vehicleMode, setVehicleMode] = useState<VehicleMode>('foot');
  const [worldPos, setWorldPos] = useState({ x: -122, z: -50 });
  const [nearestLandmark, setNearestLandmark] = useState<CityLandmark | null>(null);
  const [activeInterior, setActiveInterior] = useState<CityLandmark | null>(null);
  const [nearestObject, setNearestObject] = useState<InteriorInteractiveObject | null>(null);
  const [nearExit, setNearExit] = useState(false);
  const [buildingSave, setBuildingSave] = useState<BuildingSaveState>(() =>
    loadBuildingSaveState(),
  );
  const [teleportTick, setTeleportTick] = useState({ x: -122, z: -50, seq: 0 });
  const [mobileSettings, setMobileSettings] = useState<MobileControlSettings>(() =>
    loadMobileControls(),
  );
  const [controlSettingsOpen, setControlSettingsOpen] = useState(false);
  const mobileInputRef = useRef<MobileInputState>(createInitialMobileInput());

  const handleWorldTelemetry = useCallback(
    (data: {
      x: number;
      z: number;
      nearestLandmark: CityLandmark | null;
      nearestObject: InteriorInteractiveObject | null;
      nearExit: boolean;
    }) => {
      setWorldPos({ x: data.x, z: data.z });
      setNearestLandmark(data.nearestLandmark);
      setNearestObject(data.nearestObject);
      setNearExit(data.nearExit);
    },
    [],
  );

  const interiorLightsOn = activeInterior
    ? !buildingSave.lightsOffIds.includes(activeInterior.id)
    : true;

  const updateBuildingSave = useCallback((updater: (prev: BuildingSaveState) => BuildingSaveState) => {
    setBuildingSave((prev) => {
      const next = updater(prev);
      saveBuildingSaveState(next);
      return next;
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  const handleEnterBuilding = useCallback(
    (lm: CityLandmark) => {
      soundEngine.playDoorSound(true);
      setVehicleMode('foot');
      setActiveInterior(lm);
      setNearestObject(null);
      updateBuildingSave((prev) => ({
        ...prev,
        visitedIds: prev.visitedIds.includes(lm.id)
          ? prev.visitedIds
          : [...prev.visitedIds, lm.id],
      }));
      showToast(`Entered ${lm.name}`);
    },
    [updateBuildingSave, showToast],
  );

  const handleExitBuilding = useCallback(() => {
    if (!activeInterior) return;
    soundEngine.playDoorSound(false);
    const name = activeInterior.name;
    setActiveInterior(null);
    setNearestObject(null);
    setNearExit(false);
    showToast(`Exited ${name}`);
  }, [activeInterior, showToast]);

  const handleToggleLights = useCallback(() => {
    if (!activeInterior) return;
    const id = activeInterior.id;
    updateBuildingSave((prev) => ({
      ...prev,
      lightsOffIds: prev.lightsOffIds.includes(id)
        ? prev.lightsOffIds.filter((x) => x !== id)
        : [...prev.lightsOffIds, id],
    }));
  }, [activeInterior, updateBuildingSave]);

  const handleInteractObject = useCallback(
    (obj: InteriorInteractiveObject) => {
      if (!activeInterior) return;
      soundEngine.playInteractChime();
      let deltaCoins = 0;
      if (obj.actionLabel.includes('+₹500')) deltaCoins = 500;
      else if (obj.actionLabel.includes('-₹300')) deltaCoins = -300;
      else if (obj.actionLabel.includes('-₹250')) deltaCoins = -250;
      else if (obj.actionLabel.includes('-₹180')) deltaCoins = -180;
      else if (obj.actionLabel.includes('-₹160')) deltaCoins = -160;
      else if (obj.actionLabel.includes('₹120')) deltaCoins = -120;
      else if (obj.actionLabel.includes('-₹30')) deltaCoins = -30;

      updateBuildingSave((prev) => {
        const list = prev.completedActions[activeInterior.id] ?? [];
        return {
          ...prev,
          walletCoins: Math.max(0, prev.walletCoins + deltaCoins),
          completedActions: {
            ...prev.completedActions,
            [activeInterior.id]: list.includes(obj.id) ? list : [...list, obj.id],
          },
        };
      });
      showToast(obj.feedbackText);
    },
    [activeInterior, updateBuildingSave, showToast],
  );

  const handleUpdateMobileSettings = useCallback((next: MobileControlSettings) => {
    setMobileSettings(next);
    saveMobileControls(next);
  }, []);

  const handleAdjustZoom = useCallback(
    (delta: number) => {
      setMobileSettings((prev) => {
        const clamped = Math.max(0.65, Math.min(1.65, Number((prev.cameraZoom + delta).toFixed(2))));
        const next = { ...prev, cameraZoom: clamped };
        saveMobileControls(next);
        return next;
      });
    },
    [],
  );

  const handleJump = useCallback(() => {
    soundEngine.playJumpSound();
  }, []);

  const handleAttack = useCallback(() => {
    soundEngine.playAttackSound();
  }, []);

  const handleEnterVehicle = useCallback(
    (mode: 'auto' | 'car') => {
      soundEngine.playVehicleSound(true);
      setVehicleMode(mode);
      showToast(mode === 'auto' ? 'Entered Auto-Rickshaw' : 'Entered Car');
    },
    [showToast],
  );

  const handleExitVehicle = useCallback(() => {
    soundEngine.playVehicleSound(false);
    setVehicleMode('foot');
    showToast('Exited vehicle');
  }, [showToast]);

  // Strictly touchscreen-only: no keyboard shortcuts registered

  // Attempt native Screen Orientation lock to landscape where supported (Android/mobile PWAs)
  useEffect(() => {
    const lockLandscape = () => {
      const orientation = window.screen?.orientation as
        | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
        | undefined;
      if (orientation && typeof orientation.lock === 'function') {
        orientation.lock('landscape').catch(() => {});
      }
    };
    lockLandscape();
    window.addEventListener('pointerdown', lockLandscape, { once: true });
    return () => window.removeEventListener('pointerdown', lockLandscape);
  }, []);

  // Auto-play 0 -> 70 lifetime progression
  useEffect(() => {
    if (!autoAgePlaying || view !== 'creator') return;
    const id = window.setInterval(() => {
      setProfile((prev) => {
        const nextAge = prev.age >= 70 ? 0 : prev.age + 1;
        return { ...prev, age: nextAge };
      });
    }, 240);
    return () => window.clearInterval(id);
  }, [autoAgePlaying, view]);

  // Transit driving progress & ambient sound
  useEffect(() => {
    if (view !== 'opening') {
      soundEngine.stopAmbient();
      return;
    }

    if (openingStep === 'transit') {
      setTransitProgress(0);
      if (transportChoice === 'ambulance') soundEngine.startSiren();
      else soundEngine.stopAmbient();

      const durationMs = transportChoice === 'ambulance' ? 5200 : 6800;
      const start = performance.now();
      const timer = window.setInterval(() => {
        const pct = Math.min(100, ((performance.now() - start) / durationMs) * 100);
        setTransitProgress(pct);
        if (pct >= 100) {
          window.clearInterval(timer);
          setOpeningStep('hospital_wait');
        }
      }, 60);
      return () => {
        window.clearInterval(timer);
        soundEngine.stopAmbient();
      };
    }

    if (openingStep === 'hospital_wait') {
      soundEngine.startHeartbeat();
      return () => soundEngine.stopAmbient();
    }

    soundEngine.stopAmbient();
  }, [view, openingStep, transportChoice]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleSave = () => {
    soundEngine.playSaveChime();
    const next = saveCharacterToStorage(profile);
    setSavedCharacters(next);
    showToast(`Saved ${profile.name} (${profile.id})`);
  };

  const handleStartOpening = () => {
    soundEngine.playClick();
    setAutoAgePlaying(false);
    setOpeningStep('home_talk');
    setView('opening');
  };

  const handleSelectTransport = (choice: TransportChoice) => {
    setTransportChoice(choice);
    setProfile((prev) => ({
      ...prev,
      openingDecisions: {
        transport: choice,
        responseTimeLabel:
          choice === 'ambulance'
            ? 'Fast emergency response'
            : 'Calm family arrival',
        birthChapterMemory:
          choice === 'ambulance'
            ? 'Arrived under flashing red and blue lights as the ambulance cleared the evening road.'
            : 'Arrived steadily in the family car with Father keeping Mother calm beside him.',
        decidedAt: new Date().toISOString(),
      },
    }));
    setOpeningStep('transit');
  };

  const handleSelectBaby = (gender: Gender) => {
    const newborn = createDefaultCharacter(gender, 0, {
      transport: transportChoice,
      responseTimeLabel:
        transportChoice === 'ambulance'
          ? 'Fast emergency response'
          : 'Calm family arrival',
      birthChapterMemory:
        transportChoice === 'ambulance'
          ? 'Arrived under flashing red and blue lights as the ambulance cleared the evening road.'
          : 'Arrived steadily in the family car with Father keeping Mother calm beside him.',
      decidedAt: new Date().toISOString(),
    });
    setProfile(newborn);
    setSavedCharacters(saveCharacterToStorage(newborn));
    setAnimation('idle');
    setCameraPreset('hero');
    setCameraPresetTick((t) => t + 1);
    setView('creator');
    setDockCollapsed(false);
    showToast(`Born: ${newborn.name} · Age 0`);
  };

  const stage = getAgeStage(profile.age);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0a0d12]">
      {/* Full-viewport 3D Canvas */}
      <SceneViewport
        mode={view}
        profile={profile}
        animation={animation}
        cameraPreset={cameraPreset}
        cameraPresetTick={cameraPresetTick}
        zoomDeltaTick={zoomDeltaTick}
        openingStep={openingStep}
        transportChoice={transportChoice}
        autoRotate={autoRotate}
        vehicleMode={vehicleMode}
        teleportTick={teleportTick}
        mobileInputRef={mobileInputRef}
        mobileSettings={mobileSettings}
        activeInterior={activeInterior}
        interiorLightsOn={interiorLightsOn}
        onWorldTelemetry={handleWorldTelemetry}
      />

      {/* Top Navigation Bar — strict 3-zone contract */}
      <header className="fixed top-0 left-0 right-0 h-14 px-6 z-20 flex items-center justify-between gap-8 bg-[#0a0d12]/82 border-b border-white/10">
        {/* Zone 1: Single text wordmark */}
        <button
          onClick={() => {
            soundEngine.playClick();
            setView('creator');
          }}
          className="dtl-display text-lg font-bold tracking-tight text-[#f2efe9] whitespace-nowrap shrink-0 cursor-pointer"
        >
          DTL
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="flex items-center gap-6 text-sm font-medium">
          <button
            onClick={handleStartOpening}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              view === 'opening'
                ? 'text-[#d99b26]'
                : 'text-white/70 hover:text-[#f2efe9]'
            }`}
          >
            Opening Story
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setAutoAgePlaying(false);
              setView('world');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              view === 'world'
                ? 'text-[#d99b26]'
                : 'text-white/70 hover:text-[#f2efe9]'
            }`}
          >
            Open World
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setView('creator');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              view === 'creator'
                ? 'text-[#d99b26]'
                : 'text-white/70 hover:text-[#f2efe9]'
            }`}
          >
            Creator
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setView('saved');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              view === 'saved'
                ? 'text-[#d99b26]'
                : 'text-white/70 hover:text-[#f2efe9]'
            }`}
          >
            Saved
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setView('roadmap');
            }}
            className={`hidden sm:inline-block whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              view === 'roadmap'
                ? 'text-[#d99b26]'
                : 'text-white/70 hover:text-[#f2efe9]'
            }`}
          >
            Chapters
          </button>
        </nav>

        {/* Zone 3: Single primary CTA */}
        <button
          onClick={handleSave}
          className="px-4 py-1.5 text-xs font-semibold bg-[#d99b26] text-[#0a0d12] rounded-md hover:bg-[#e5ab3c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Save Character
        </button>
      </header>

      {/* Quiet top-left character readout inside creator */}
      {view === 'creator' && (
        <div className="fixed top-[72px] left-6 z-10 pointer-events-none flex flex-col gap-0.5">
          <div className="dtl-display text-2xl font-semibold text-[#11161f] tracking-tight">
            {profile.name}
          </div>
          <div className="text-xs text-[#26303d] font-medium flex items-center gap-2">
            <span>{stage.label}</span>
            <span aria-hidden="true">·</span>
            <span className="dtl-mono text-[#9a670a] font-semibold">Age {profile.age}</span>
            <span aria-hidden="true">·</span>
            <span className="hidden sm:inline">{stage.chapterHint}</span>
          </div>
          <div className="text-xs text-[#3b4757] dtl-mono mt-0.5">
            {profile.id}
          </div>
        </div>
      )}

      {/* Subtle audio mute toggle & in-app PWA install trigger top-right below header */}
      <div className="fixed top-[72px] right-6 z-20 flex items-center gap-2">
        <PWAInstallButton
          variant="compact"
          onInstalled={() => showToast('DTL installed on your device')}
        />
        <button
          onClick={handleToggleMute}
          title={muted ? 'Unmute audio' : 'Mute audio'}
          className="p-2 bg-[#0e131b]/90 border border-white/12 rounded-md text-white/75 hover:text-white transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Toast Confirmation */}
      {toast && (
        <div className="fixed top-[72px] left-1/2 -translate-x-1/2 z-40 px-4 py-2 text-xs font-medium bg-[#18202c] border border-[#d99b26]/60 text-[#f2efe9] rounded-md shadow-lg pointer-events-none">
          {toast}
        </div>
      )}

      {/* Open-World South Indian Coastal City HUD */}
      {view === 'world' && (
        <CityHUD
          playerPos={worldPos}
          vehicleMode={vehicleMode}
          nearestLandmark={nearestLandmark}
          activeInterior={activeInterior}
          nearestObject={nearestObject}
          nearExit={nearExit}
          interiorLightsOn={interiorLightsOn}
          saveState={buildingSave}
          mobileSettings={mobileSettings}
          mobileInputRef={mobileInputRef}
          onEnterBuilding={handleEnterBuilding}
          onExitBuilding={handleExitBuilding}
          onToggleLights={handleToggleLights}
          onInteractObject={handleInteractObject}
          onJump={handleJump}
          onAttack={handleAttack}
          onEnterVehicle={handleEnterVehicle}
          onExitVehicle={handleExitVehicle}
          onAdjustZoom={handleAdjustZoom}
          onOpenControlSettings={() => setControlSettingsOpen(true)}
          onTeleport={(x, z) => {
            setActiveInterior(null);
            setTeleportTick((prev) => ({ x, z, seq: prev.seq + 1 }));
          }}
        />
      )}

      {/* Mobile Virtual Joystick & Camera Customization Screen */}
      {controlSettingsOpen && (
        <MobileControlsSettings
          settings={mobileSettings}
          onChange={handleUpdateMobileSettings}
          onClose={() => setControlSettingsOpen(false)}
        />
      )}

      {/* Opening Sequence Overlay */}
      {view === 'opening' && (
        <OpeningStoryOverlay
          step={openingStep}
          transport={transportChoice}
          transitProgress={transitProgress}
          onAdvance={(next) => setOpeningStep(next)}
          onSelectTransport={handleSelectTransport}
          onSelectBaby={handleSelectBaby}
          onSkipToCreator={() => setView('creator')}
        />
      )}

      {/* Character Creator Bottom Control Dock */}
      {view === 'creator' && (
        <CreatorDock
          profile={profile}
          onChange={setProfile}
          animation={animation}
          onAnimationChange={setAnimation}
          cameraPreset={cameraPreset}
          onCameraPreset={(p) => {
            setCameraPreset(p);
            setCameraPresetTick((t) => t + 1);
          }}
          onZoom={(delta) =>
            setZoomDeltaTick((prev) => ({ delta, seq: prev.seq + 1 }))
          }
          autoRotate={autoRotate}
          onToggleAutoRotate={() => setAutoRotate((r) => !r)}
          autoAgePlaying={autoAgePlaying}
          onToggleAutoAge={() => setAutoAgePlaying((p) => !p)}
          onRandomize={() => setProfile((prev) => randomizeCharacter(prev, true))}
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((c) => !c)}
        />
      )}

      {/* Saved Characters Drawer */}
      {view === 'saved' && (
        <SavedLivesDrawer
          saved={savedCharacters}
          activeId={profile.id}
          onLoad={(char) => {
            setProfile(char);
            setView('creator');
            setCameraPreset('hero');
            setCameraPresetTick((t) => t + 1);
            showToast(`Loaded ${char.name}`);
          }}
          onDelete={(id) => {
            const next = deleteCharacterFromStorage(id);
            setSavedCharacters(next);
            showToast('Removed saved character');
          }}
          onClose={() => setView('creator')}
        />
      )}

      {/* Chapters 1–9 Lifetime Roadmap */}
      {view === 'roadmap' && (
        <RoadmapPanel
          profile={profile}
          onJumpToAge={(age) => {
            setProfile((prev) => ({ ...prev, age }));
            setView('creator');
            setCameraPreset('hero');
            setCameraPresetTick((t) => t + 1);
          }}
          onClose={() => setView('creator')}
        />
      )}

      {/* Landscape-only guard shown whenever viewport is in portrait orientation */}
      <div
        role="dialog"
        aria-live="polite"
        aria-label="Rotate device to landscape"
        className="dtl-portrait-guard fixed inset-0 z-50 flex-col items-center justify-center bg-[#0a0d12] px-8 text-center"
      >
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-white/12 bg-[#121720]">
          <Smartphone className="dtl-rotate-icon h-9 w-9 text-[#d99b26]" />
        </div>
        <h2 className="dtl-display text-2xl font-semibold tracking-tight text-[#f2efe9]">
          Rotate to landscape
        </h2>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/65">
          DTL – Daily to Life runs in landscape mode only. Turn your device sideways to continue.
        </p>
      </div>
      {/* Subtle offline status indicator */}
      <OfflineIndicator />
    </div>
  );
}
